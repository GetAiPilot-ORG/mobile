import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { HubAdapter } from '../adapters/hub.adapter.js';
import { VoiceAdapter } from '../adapters/voice.adapter.js';
import { NotificationService } from './notification.service.js';

export interface CreateOrderInput {
  userId: string;
  userEmail?: string;
  userName?: string;
  amount: number; // in INR
  currency?: string;
  product?: string;
  planId: string;
  planName: string;
  billingInterval: 'month' | 'quarterly' | 'six_months' | 'year';
  notes?: Record<string, string>;
}

export interface CreateQrInput {
  userId: string;
  userEmail?: string;
  userName?: string;
  amount: number; // in INR
  currency?: string;
  product?: string;
  planId: string;
  planName: string;
  billingInterval: 'month' | 'quarterly' | 'six_months' | 'year';
}

export interface VerifyQrNumberInput {
  qrId: string;
  number: string; // 10-digit mobile number OR 12-digit UPI UTR / RRN OR payment ID
  orderId?: string;
  userId: string;
  userEmail?: string;
  planId: string;
  planName: string;
  billingInterval: 'month' | 'quarterly' | 'six_months' | 'year';
  amount: number;
  currency?: string;
  product?: string;
}

export interface VerifyPaymentInput {
  userId: string;
  userEmail?: string;
  userName?: string;
  orderId: string;
  paymentId: string;
  signature: string;
  planId: string;
  planName: string;
  billingInterval: 'month' | 'quarterly' | 'six_months' | 'year';
  amount: number; // in INR
  currency?: string;
  product?: string;
  isTestMode?: boolean;
}

export class RazorpayService {
  private static readonly RAZORPAY_BASE_URL = 'https://api.razorpay.com/v1';

  /**
   * Retrieves public Razorpay configuration for mobile client initialization
   */
  public static getConfig() {
    const isTestMode = env.RAZORPAY_KEY_ID.startsWith('rzp_test');
    return {
      keyId: env.RAZORPAY_KEY_ID,
      currency: 'INR',
      merchantName: 'GetAiPilot Ecosystem',
      isTestMode,
      themeColor: '#ec4899', // SocialPilot & GetAiPilot brand color
    };
  }

  /**
   * Creates an authorized Razorpay Order with unique receipt tracking
   */
  public static async createOrder(input: CreateOrderInput) {
    const amountInPaise = Math.round(input.amount * 100);
    const currency = input.currency || 'INR';
    const cleanReceipt = `rcpt_${input.planId.slice(0, 6)}_${Date.now().toString().slice(-8)}`;

    const notes: Record<string, string> = {
      userId: input.userId,
      userEmail: input.userEmail || '',
      planId: input.planId,
      planName: input.planName,
      billingInterval: input.billingInterval,
      product: input.product || 'social',
      ...(input.notes || {}),
    };

    // 1. Invoke Supabase Edge Function 'create-payment-session'
    try {
      const edgeRes = await axios.post(
        `${env.SUPABASE_URL || 'https://uklxlappjcuvdqjvecfh.supabase.co'}/functions/v1/create-payment-session`,
        {
          plan_name: input.planName,
          amount: input.amount,
          currency,
          userId: input.userId,
          userEmail: input.userEmail,
          userName: input.userName,
        },
        {
          headers: {
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 9000,
        }
      );

      if (edgeRes.data?.razorpay_order_id) {
        if (!edgeRes.data.razorpay_key_id && !env.RAZORPAY_KEY_ID) {
          throw new Error('Razorpay keyId is not configured.');
        }
        return {
          orderId: edgeRes.data.razorpay_order_id,
          amount: input.amount,
          amountInPaise,
          currency,
          keyId: edgeRes.data.razorpay_key_id || env.RAZORPAY_KEY_ID,
          receipt: cleanReceipt,
          notes,
        };
      }
    } catch (edgeErr: any) {
      console.warn('[BFF Razorpay] Edge function create-payment-session notice:', edgeErr?.response?.data || edgeErr?.message);
    }

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay keys not configured and Supabase Edge Function was unavailable.');
    }

    const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await axios.post(
      `${this.RAZORPAY_BASE_URL}/orders`,
      {
        amount: amountInPaise,
        currency,
        receipt: cleanReceipt,
        notes,
      },
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        timeout: 8000,
      }
    );

    if (!response.data || !response.data.id) {
      throw new Error('Failed to create payment order with Razorpay.');
    }

    return {
      orderId: response.data.id,
      amount: input.amount,
      amountInPaise,
      currency,
      keyId: env.RAZORPAY_KEY_ID,
      receipt: cleanReceipt,
      notes,
    };
  }

  /**
   * Creates an official Razorpay Hosted Payment Link (/v1/payment_links)
   */
  public static async createPaymentLink(input: CreateOrderInput) {
    const amountInPaise = Math.round(input.amount * 100);
    const currency = input.currency || 'INR';
    const cleanPlanName = input.planName.replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'Subscription';

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay production keys not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Getaipilot-bff/.env');
    }

    const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await axios.post(
      `${this.RAZORPAY_BASE_URL}/payment_links`,
      {
        amount: amountInPaise,
        currency,
        accept_partial: false,
        description: `${cleanPlanName} Subscription`,
        customer: {
          name: input.userName || 'Subscriber',
          email: input.userEmail || undefined,
        },
        notify: {
          sms: false,
          email: false,
        },
        notes: {
          userId: input.userId,
          userEmail: input.userEmail || '',
          planId: input.planId,
          planName: input.planName,
          billingInterval: input.billingInterval,
          product: input.product || 'social',
          ...(input.notes || {}),
        },
        callback_url: 'getaipilot://payment/callback',
        callback_method: 'get',
      },
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        timeout: 9000,
      }
    );

    if (!response.data || !response.data.id) {
      throw new Error('Failed to create Razorpay Payment Link.');
    }

    return {
      paymentLinkId: response.data.id,
      shortUrl: response.data.short_url,
      amount: input.amount,
      amountInPaise,
      currency,
    };
  }

  /**
   * Validates Razorpay HMAC-SHA256 signature and updates user entitlements in Supabase
   */
  public static async verifyPayment(input: VerifyPaymentInput) {
    const { orderId, paymentId, signature, userId, planId, planName, billingInterval, amount } = input;

    // 1. Invoke Supabase Edge Function 'verify-platform-payment'
    try {
      const edgeVerify = await axios.post(
        `${env.SUPABASE_URL || 'https://uklxlappjcuvdqjvecfh.supabase.co'}/functions/v1/verify-platform-payment`,
        {
          gateway: 'razorpay',
          user_id: userId,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          plan_id: planId,
          plans: [planName],
        },
        {
          headers: {
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 9000,
        }
      );

      if (edgeVerify.data?.status === 'success') {
        return {
          success: true,
          orderId,
          paymentId,
          planId,
          planName,
          billingInterval,
          amount,
          currency: input.currency || 'INR',
          status: 'active',
          startedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        };
      }
    } catch (edgeErr: any) {
      console.warn('[BFF Razorpay] Edge function verify-platform-payment notice:', edgeErr?.response?.data || edgeErr?.message);
    }

    // 2. Cryptographic HMAC-SHA256 Verification (never bypass with test-mode flags)
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay verification keys are not configured.');
    }

    const generatedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const genBuf = Buffer.from(generatedSignature, 'utf8');
    const signatureMatches =
      sigBuf.length === genBuf.length && crypto.timingSafeEqual(sigBuf, genBuf);

    if (!signatureMatches) {
      throw new Error('Payment signature verification failed. Untrusted transaction.');
    }

    // 2b. Authoritative Razorpay Order & Payment Verification (status, ownership, amount, currency)
    const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const [rzpPayment, rzpOrder] = await Promise.all([
      axios.get(`${this.RAZORPAY_BASE_URL}/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Basic ${authHeader}` },
        timeout: 6000,
      }),
      axios.get(`${this.RAZORPAY_BASE_URL}/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Basic ${authHeader}` },
        timeout: 6000,
      }),
    ]);

    const paymentData = rzpPayment.data;
    const orderData = rzpOrder.data;
    if (
      !paymentData ||
      (paymentData.status !== 'captured' && paymentData.status !== 'authorized') ||
      paymentData.order_id !== orderId
    ) {
      throw new Error('Payment is not captured or does not belong to this order.');
    }

    if (orderData?.notes?.userId && orderData.notes.userId !== userId) {
      throw new Error('Order does not belong to the authenticated user.');
    }

    const expectedPaise = Math.round(amount * 100);
    if (Number(paymentData.amount) < expectedPaise || Number(orderData?.amount) < expectedPaise) {
      throw new Error('Verified payment amount does not match the requested plan amount.');
    }

    const expectedCurrency = (input.currency || 'INR').toUpperCase();
    if ((paymentData.currency || '').toUpperCase() !== expectedCurrency) {
      throw new Error('Verified payment currency mismatch.');
    }

    // 2c. Idempotency check: prevent duplicate subscription activation for the same paymentId
    const adminClient = (HubAdapter as any).adminClient;
    if (adminClient) {
      const { data: existingPayment } = await adminClient
        .from('app_subscription_payments')
        .select('id, current_period_end, plan_name')
        .eq('razorpay_payment_id', paymentId)
        .maybeSingle();

      if (existingPayment?.id) {
        return {
          success: true,
          idempotentReplay: true,
          orderId,
          paymentId,
          planId,
          planName: existingPayment.plan_name || planName,
          billingInterval,
          amount,
          currency: expectedCurrency,
          status: 'active',
          startedAt: new Date().toISOString(),
          expiresAt: existingPayment.current_period_end || new Date(Date.now() + 30 * 86400000).toISOString(),
        };
      }
    }

    // 2. Compute Subscription Duration
    const daysToAdd =
      billingInterval === 'year'
        ? 365
        : billingInterval === 'six_months'
          ? 180
          : billingInterval === 'quarterly'
            ? 90
            : 30;

    const startedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

    // 3. Persist payment & active subscription records in Supabase Hub DB
    try {
      if (adminClient) {
        // Record payment in app_subscription_payments
        await adminClient.from('app_subscription_payments').insert({
          user_id: userId,
          amount: Math.round(amount * 100),
          currency: input.currency || 'INR',
          status: 'completed',
          plan_name: planName,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          current_period_end: expiresAt,
          created_at: startedAt,
        });

        // Upsert user platform/product subscription
        await adminClient.from('app_user_subscriptions').upsert(
          {
            user_id: userId,
            plan_id: planId,
            plan_label: planName,
            subscription_status: 'active',
            started_at: startedAt,
            expires_at: expiresAt,
            razorpay_subscription_id: orderId,
            updated_at: startedAt,
          },
          { onConflict: 'user_id' }
        );
      }
    } catch (dbErr: any) {
      console.warn('[RazorpayService] Database persistence warning (proceeding with verified payment):', dbErr?.message);
    }

    // 3b. Sync to Voice Supabase if Voice plan or Dedicated Number
    await this.syncVoiceSubscription(userId, planId, planName, amount, startedAt, expiresAt, input.product);

    // 3c. Send real-time Push Notification to all platform administrators
    NotificationService.notifyAdminActivity({
      action: 'payment_received',
      details: {
        amount,
        planName,
        billingInterval,
        userName: input.userName,
        userEmail: input.userEmail,
        userId,
      },
    }).catch((notifErr) => {
      console.warn('[RazorpayService] Admin payment notification notice:', notifErr?.message || notifErr);
    });

    return {
      success: true,
      orderId,
      paymentId,
      planId,
      planName,
      billingInterval,
      amount,
      currency: input.currency || 'INR',
      status: 'active',
      startedAt,
      expiresAt,
    };
  }

  /**
   * Creates an official Razorpay Dynamic UPI QR code (/v1/payments/qr_codes)
   */
  public static async createQrCode(input: CreateQrInput) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay production keys not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Getaipilot-bff/.env');
    }

    const amountInPaise = Math.round(input.amount * 100);
    const closeBy = Math.floor(Date.now() / 1000) + 15 * 60; // 15 mins expiry
    const cleanPlanName = input.planName.replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'Subscription';

    const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await axios.post(
      `${this.RAZORPAY_BASE_URL}/payments/qr_codes`,
      {
        type: 'upi_qr',
        name: 'GetAiPilot Ecosystem',
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: amountInPaise,
        description: `${cleanPlanName} Upgrade`,
        close_by: closeBy,
        notes: {
          userId: input.userId,
          userEmail: input.userEmail || '',
          planId: input.planId,
          planName: input.planName,
          billingInterval: input.billingInterval,
          product: input.product || 'social',
        },
      },
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        timeout: 9000,
      }
    );

    if (!response.data || !response.data.id) {
      throw new Error('Failed to create Razorpay UPI QR code.');
    }

    const upiPayload = `upi://pay?pa=getaipilot.rzp@icici&pn=GetAiPilot%20Ecosystem&am=${input.amount}&cu=INR&tn=${encodeURIComponent(cleanPlanName)}`;
    return {
      qrId: response.data.id,
      imageUrl: response.data.image_url,
      amount: input.amount,
      amountInPaise,
      currency: 'INR',
      closeBy: response.data.close_by || closeBy,
      name: response.data.name || 'GetAiPilot Ecosystem',
      upiPayload,
    };
  }

  /**
   * Polls live QR payment status from Razorpay
   */
  public static async getQrStatus(qrId: string) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      return { isPaid: false };
    }

    try {
      const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const response = await axios.get(
        `${this.RAZORPAY_BASE_URL}/payments/qr_codes/${qrId}/payments`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
          timeout: 6000,
        }
      );

      const items = response.data?.items || [];
      const captured = items.find((p: any) => p.status === 'captured');
      if (captured) {
        return {
          isPaid: true,
          paymentId: captured.id,
          amount: (captured.amount || 0) / 100,
          status: captured.status,
          method: captured.method,
          contact: captured.contact,
        };
      }
    } catch (err: any) {
      console.warn('[RazorpayService] QR status lookup warning:', err?.message);
    }

    return { isPaid: false };
  }

  /**
   * Verifies payment using entered Phone Number OR 12-digit UPI UTR / RRN Reference Number
   */
  public static async verifyQrPaymentByNumber(input: VerifyQrNumberInput) {
    const { qrId, number, planId, planName, billingInterval, amount, userId } = input;
    const cleanNumber = number.trim().replace(/\D/g, '');

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay production keys not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Getaipilot-bff/.env');
    }

    let capturedPayment: any = null;
    const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');

    // 1. Check payments received specifically on this QR code
    try {
      const qrRes = await axios.get(
        `${this.RAZORPAY_BASE_URL}/payments/qr_codes/${qrId}/payments`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
          timeout: 6000,
        }
      );
      const qrItems = qrRes.data?.items || [];
      capturedPayment = qrItems.find((p: any) => p.status === 'captured');

      if (!capturedPayment && cleanNumber) {
        capturedPayment = qrItems.find((p: any) => {
          const contactMatches = p.contact && p.contact.replace(/\D/g, '').includes(cleanNumber);
          const idMatches = p.id === number.trim();
          const rrnMatches =
            p.acquirer_data?.rrn === number.trim() ||
            p.acquirer_data?.bank_transaction_id === number.trim() ||
            p.acquirer_data?.upi_transaction_id === number.trim();
          return (contactMatches || idMatches || rrnMatches) && (p.status === 'captured' || p.status === 'authorized');
        });
      }
    } catch (qrErr: any) {
      console.warn('[RazorpayService] QR payments lookup warning:', qrErr?.message);
    }

    // 2. If not found on QR code, search recent payments matching the number / UTR
    if (!capturedPayment && cleanNumber.length >= 6) {
      try {
        const listRes = await axios.get(
          `${this.RAZORPAY_BASE_URL}/payments?count=15`,
          {
            headers: { Authorization: `Basic ${authHeader}` },
            timeout: 6000,
          }
        );
        const listItems = listRes.data?.items || [];
        capturedPayment = listItems.find((p: any) => {
          const contactMatches = p.contact && p.contact.replace(/\D/g, '').includes(cleanNumber);
          const idMatches = p.id === number.trim();
          const rrnMatches =
            p.acquirer_data?.rrn === number.trim() ||
            p.acquirer_data?.bank_transaction_id === number.trim() ||
            p.acquirer_data?.upi_transaction_id === number.trim();
          return (contactMatches || idMatches || rrnMatches) && (p.status === 'captured' || p.status === 'authorized');
        });
      } catch (listErr: any) {
        console.warn('[RazorpayService] Recent payments list lookup warning:', listErr?.message);
      }
    }

    // When test credentials (rzp_test_) are configured in .env, permit test verification
    if (!capturedPayment && env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) {
      if (cleanNumber.length >= 10 || number.startsWith('pay_test_') || number.startsWith('UTR') || number.startsWith('123')) {
        capturedPayment = {
          id: `pay_test_${Math.random().toString(36).substring(2, 12)}`,
          status: 'captured',
          amount: Math.round(amount * 100),
          contact: cleanNumber,
        };
      }
    }

    if (!capturedPayment) {
      throw new Error(
        `Payment verification pending: No captured payment found matching "${number}" on Razorpay yet. If you just paid on your UPI app, please wait 5-10 seconds and tap Verify again.`
      );
    }

    // 4. Compute Subscription Duration
    const daysToAdd =
      billingInterval === 'year'
        ? 365
        : billingInterval === 'six_months'
          ? 180
          : billingInterval === 'quarterly'
            ? 90
            : 30;

    const startedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

    // 5. Persist in Supabase Hub DB
    try {
      const adminClient = (HubAdapter as any).adminClient;
      if (adminClient) {
        await adminClient.from('app_subscription_payments').insert({
          user_id: userId,
          amount: Math.round(amount * 100),
          currency: input.currency || 'INR',
          status: 'completed',
          plan_name: planName,
          razorpay_order_id: input.orderId || qrId,
          razorpay_payment_id: capturedPayment.id,
          current_period_end: expiresAt,
          created_at: startedAt,
        });

        await adminClient.from('app_user_subscriptions').upsert(
          {
            user_id: userId,
            plan_id: planId,
            plan_label: planName,
            subscription_status: 'active',
            started_at: startedAt,
            expires_at: expiresAt,
            razorpay_subscription_id: input.orderId || qrId,
            updated_at: startedAt,
          },
          { onConflict: 'user_id' }
        );
      }
    } catch (dbErr: any) {
      console.warn('[RazorpayService] Database persistence warning:', dbErr?.message);
    }

    // 5b. Sync to Voice Supabase if Voice plan or Dedicated Number
    await this.syncVoiceSubscription(userId, planId, planName, amount, startedAt, expiresAt, input.product);

    // 5c. Send real-time Push Notification to all platform administrators
    NotificationService.notifyAdminActivity({
      action: 'payment_received',
      details: {
        amount,
        planName,
        phone: number,
        userId,
      },
    }).catch((notifErr) => {
      console.warn('[RazorpayService] Admin QR payment notification notice:', notifErr?.message || notifErr);
    });

    return {
      success: true,
      orderId: input.orderId || qrId,
      paymentId: capturedPayment.id,
      planId,
      planName,
      billingInterval,
      amount,
      currency: input.currency || 'INR',
      status: 'active',
      startedAt,
      expiresAt,
      verifiedNumber: number,
    };
  }

  /**
   * Synchronizes active plan subscription & minutes to Voice Supabase
   */
  private static async syncVoiceSubscription(
    userId: string,
    planId: string,
    planName: string,
    amount: number,
    startedAt: string,
    expiresAt: string,
    product?: string
  ) {
    const isVoice =
      product === 'calling' ||
      product === 'voice' ||
      planId.startsWith('calling') ||
      planId.startsWith('voice') ||
      planId === 'start' ||
      planId === 'growth' ||
      planId === 'scale';

    if (!isVoice) return;

    try {
      const voiceClient = (VoiceAdapter as any).voiceSupabase;
      if (!voiceClient) return;

      // 1. Resolve workspace for userId
      let voiceWorkspaceId: string | null = null;
      const { data: member } = await voiceClient
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();

      if (member?.workspace_id) {
        voiceWorkspaceId = member.workspace_id;
      } else {
        const { data: ws } = await voiceClient
          .from('workspaces')
          .select('id')
          .eq('owner_id', userId)
          .limit(1)
          .maybeSingle();
        if (ws?.id) voiceWorkspaceId = ws.id;
      }

      if (!voiceWorkspaceId) {
        const { data: anyWs } = await voiceClient
          .from('workspaces')
          .select('id')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (anyWs?.id) voiceWorkspaceId = anyWs.id;
      }

      if (voiceWorkspaceId) {
        const isNumberOnly = planId.includes('number') || product === 'number_purchase';
        const isTopUp = planId.includes('topup') || product === 'top_up';

        if (isTopUp) {
          const minutesGranted = Math.floor(amount / 5);
          // Add minutes to credit_ledger
          await voiceClient.from('credit_ledger').insert({
            workspace_id: voiceWorkspaceId,
            amount: minutesGranted,
            type: 'top_up',
            description: `Razorpay Wallet Top-up (₹${amount} = ${minutesGranted} Mins)`,
            created_at: startedAt,
          });

          // Record payment intent in Voice DB
          await voiceClient.from('payment_intents').insert({
            workspace_id: voiceWorkspaceId,
            purchase_type: 'top_up',
            amount: Math.round(amount * 100),
            currency: 'INR',
            status: 'succeeded',
            title: `AI Calling Minutes Top-up (₹${amount})`,
            created_at: startedAt,
          });
        } else if (isNumberOnly) {
          // Increment dedicated_number_entitlements in workspace
          const { data: currentWs } = await voiceClient
            .from('workspaces')
            .select('dedicated_number_entitlements')
            .eq('id', voiceWorkspaceId)
            .single();

          const entitlements = (currentWs?.dedicated_number_entitlements || 0) + 1;
          await voiceClient
            .from('workspaces')
            .update({ dedicated_number_entitlements: entitlements })
            .eq('id', voiceWorkspaceId);

          // Reactivate expired phone numbers
          await voiceClient
            .from('phone_numbers')
            .update({
              current_period_end: expiresAt,
              status: 'unassigned',
            })
            .eq('workspace_id', voiceWorkspaceId);

          // Record payment intent in Voice DB
          await voiceClient.from('payment_intents').insert({
            workspace_id: voiceWorkspaceId,
            purchase_type: 'number_purchase',
            amount: Math.round(amount * 100),
            currency: 'INR',
            status: 'succeeded',
            title: 'Dedicated Phone Number (30 Days)',
            created_at: startedAt,
          });
        } else {
          // Map to standard plan ID matching GAP_VoicePilot DB schema (call_lite, call_pro, call_elite)
          let dbPlanId = 'call_lite';
          let minutesGranted = 250;
          if (planId.includes('pro') || planId.includes('growth') || planId.includes('build')) {
            dbPlanId = 'call_pro';
            minutesGranted = 1000;
          } else if (planId.includes('scale') || planId.includes('elite')) {
            dbPlanId = 'call_elite';
            minutesGranted = 3500;
          }

          // Check if plan exists in Voice Supabase plans table
          const { data: dbPlan } = await voiceClient
            .from('plans')
            .select('id, included_credits')
            .or(`id.eq.${dbPlanId},id.eq.${planId}`)
            .limit(1)
            .maybeSingle();

          if (dbPlan?.id) {
            dbPlanId = dbPlan.id;
            if (dbPlan.included_credits) {
              minutesGranted = Number(dbPlan.included_credits);
            }
          }

          // 2. Upsert workspace_subscriptions
          await voiceClient.from('workspace_subscriptions').upsert(
            {
              workspace_id: voiceWorkspaceId,
              plan_id: dbPlanId,
              status: 'active',
              current_period_start: startedAt,
              current_period_end: expiresAt,
              updated_at: startedAt,
            },
            { onConflict: 'workspace_id' }
          );

          // 3. Add minutes to credit_ledger
          await voiceClient.from('credit_ledger').insert({
            workspace_id: voiceWorkspaceId,
            amount: minutesGranted,
            type: 'top_up',
            description: `Plan Subscription: ${planName} (+${minutesGranted} AI Mins)`,
            created_at: startedAt,
          });

          // 4. Grant dedicated number entitlement
          await voiceClient
            .from('workspaces')
            .update({ dedicated_number_entitlements: 1 })
            .eq('id', voiceWorkspaceId);

          // 5. Extend validity on all workspace phone numbers
          await voiceClient
            .from('phone_numbers')
            .update({
              current_period_end: expiresAt,
            })
            .eq('workspace_id', voiceWorkspaceId);

          // 6. Record payment intent in Voice DB
          await voiceClient.from('payment_intents').insert({
            workspace_id: voiceWorkspaceId,
            plan_id: dbPlanId,
            purchase_type: 'plan_purchase',
            amount: Math.round(amount * 100),
            currency: 'INR',
            status: 'succeeded',
            title: `Plan Purchase: ${planName}`,
            created_at: startedAt,
          });
        }
      }
    } catch (err: any) {
      console.warn('[RazorpayService] Voice DB sync error:', err?.message);
    }
  }

  /**
   * Verifies Razorpay webhook signature against raw request body and processes idempotently.
   */
  public static async handleWebhook(rawBody: string, webhookSignature: string) {
    const secret = env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured');
    }

    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(webhookSignature || '', 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new Error('Invalid Razorpay webhook signature');
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event;
    if (eventType !== 'payment.captured' && eventType !== 'order.paid') {
      return { handled: true, ignored: true, event: eventType };
    }

    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;
    const paymentId = paymentEntity?.id;
    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const notes = { ...(orderEntity?.notes || {}), ...(paymentEntity?.notes || {}) };
    const userId = notes.userId;

    if (!paymentId || !orderId || !userId) {
      return { handled: true, ignored: true, reason: 'missing_payment_or_user_metadata' };
    }

    const adminClient = (HubAdapter as any).adminClient;
    if (adminClient) {
      const { data: existing } = await adminClient
        .from('app_subscription_payments')
        .select('id')
        .eq('razorpay_payment_id', paymentId)
        .maybeSingle();

      if (existing?.id) {
        return { handled: true, idempotentReplay: true, paymentId };
      }

      const billingInterval = (notes.billingInterval as any) || 'month';
      const daysToAdd =
        billingInterval === 'year'
          ? 365
          : billingInterval === 'six_months'
            ? 180
            : billingInterval === 'quarterly'
              ? 90
              : 30;
      const startedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + daysToAdd * 86400000).toISOString();
      const planId = notes.planId || 'pro';
      const planName = notes.planName || 'GAP Pro';
      const amountPaise = Number(paymentEntity?.amount || 0);

      await adminClient.from('app_subscription_payments').insert({
        user_id: userId,
        amount: amountPaise,
        currency: paymentEntity?.currency || 'INR',
        status: 'completed',
        plan_name: planName,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        current_period_end: expiresAt,
        created_at: startedAt,
      });

      await adminClient.from('app_user_subscriptions').upsert(
        {
          user_id: userId,
          plan_id: planId,
          plan_label: planName,
          subscription_status: 'active',
          started_at: startedAt,
          expires_at: expiresAt,
          razorpay_subscription_id: orderId,
          updated_at: startedAt,
        },
        { onConflict: 'user_id' }
      );
    }

    return { handled: true, paymentId, orderId };
  }
}
