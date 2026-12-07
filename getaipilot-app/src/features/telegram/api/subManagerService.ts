import { supabase } from '../../../lib/supabase';
import { useAuthStore } from '../../../core/store/authStore';
import { authStorage } from '../../../core/storage/authStorage';
import { telegramApi } from './telegramApi';

const TG_SERVICE_URL = (
  process.env.EXPO_PUBLIC_TELEGRAM_SERVICE_URL || 'https://tg.getaipilot.in'
).replace(/\/+$/, '');

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export interface SubManagerPage {
  id: string;
  user_id: string;
  community_id: number | null;
  channel_id: number | null;
  title: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  main_button_text: string | null;
  theme: string | null;
  pixel_id: string | null;
  is_active: boolean;
  linked_account_id: string | null;
  created_at: string;
  subscribers_count: number;
  url: string;
  plans?: SubManagerPlan[];
}

export interface SubManagerPlan {
  id?: string;
  landing_page_id?: string;
  name: string;
  price: number;
  currency: string;
  duration_days: number;
}

export interface SubManagerCommunity {
  id: number;
  telegram_chat_id: number;
  title: string;
  photo_url?: string | null;
  invite_link?: string | null;
  is_active?: boolean;
}

export interface SubManagerTgChat {
  chat_id: number;
  chat_title: string;
  chat_type: string;
  photo_url?: string | null;
  is_admin?: boolean | null;
}

export interface SubManagerLinkedAccount {
  id: string;
  business_name: string;
  client_email: string;
  client_phone?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_ifsc_code?: string;
  business_type?: string;
  razorpay_account_id: string | null;
  razorpay_account_status: string | null;
}

export interface SubManagerPayment {
  id: string;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: string;
  transfer_id: string | null;
  transfer_amount: number | null;
  transfer_status: string | null;
  platform_fee: number | null;
  created_at: string;
  landing_page_id: string;
}

export interface SubManagerPendingEarning {
  id: string;
  amount: number;
  net_earnings: number;
  platform_fee: number;
  gateway_fee: number;
  created_at: string;
  eligible_for_payout_at: string;
  status: string;
}

export interface SubManagerSubscriber {
  id: string;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  landing_page_id: string;
  telegram_user_id: number | null;
  tg_landing_page_users?: {
    email?: string | null;
    full_name?: string | null;
    phone?: string | null;
    metadata?: {
      telegram_first_name?: string;
      telegram_username?: string;
    } | null;
  } | null;
  tg_communities?: {
    title?: string | null;
  } | null;
}

export interface SubManagerDashboardData {
  tgConnected: boolean;
  tgPhone: string | null;
  tgChats: SubManagerTgChat[];
  communities: SubManagerCommunity[];
  pages: SubManagerPage[];
  linkedAccount: SubManagerLinkedAccount | null;
  paymentReady: boolean;
  paymentStatus: string;
  payments: SubManagerPayment[];
  pendingEarnings: SubManagerPendingEarning[];
  grossSales: number;
  netCreatorShare: number;
  platformFees: number;
  availableToWithdraw: number;
  availableBatchesCount: number;
  rollingHold: number;
  activeSubscribers: number;
  totalSubscribers: number;
}

async function ensureSupabaseSession(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token && data?.session?.user?.id) {
      return data.session.user.id;
    }
  } catch {}

  // Hydrate Supabase client from AuthStorage if SecureStore dropped the oversized session JSON
  try {
    const { accessToken, refreshToken } = await authStorage.getSession();
    if (accessToken && refreshToken) {
      const { data: setRes } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (setRes?.session?.user?.id) {
        return setRes.session.user.id;
      }
    }
  } catch {}

  try {
    const { data } = await supabase.auth.refreshSession();
    if (data?.session?.user?.id) return data.session.user.id;
  } catch {}

  return null;
}

async function getCurrentUserId(): Promise<string | null> {
  const sessionUid = await ensureSupabaseSession();
  if (sessionUid) return sessionUid;
  try {
    const { data } = await supabase.auth.getUser();
    if (data?.user?.id) return data.user.id;
  } catch {}
  return useAuthStore.getState().user?.id || null;
}

async function requireAuthenticatedUserId(): Promise<string> {
  const uid = await ensureSupabaseSession();
  if (!uid) {
    throw new Error('Your login session expired. Please sign out and sign in again.');
  }
  return uid;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseJsonSafe(res: Response): Promise<any> {
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return res.json();
  }
  const text = await res.text();
  throw new Error(`Unexpected response (${res.status}): ${text.slice(0, 160)}`);
}

export const subManagerService = {
  // ── 1. Dashboard Data ──────────────────────────────────────────────────────
  getDashboardData: async (): Promise<SubManagerDashboardData> => {
    const userId = await getCurrentUserId();
    const empty: SubManagerDashboardData = {
      tgConnected: false,
      tgPhone: null,
      tgChats: [],
      communities: [],
      pages: [],
      linkedAccount: null,
      paymentReady: false,
      paymentStatus: '',
      payments: [],
      pendingEarnings: [],
      grossSales: 0,
      netCreatorShare: 0,
      platformFees: 0,
      availableToWithdraw: 0,
      availableBatchesCount: 0,
      rollingHold: 0,
      activeSubscribers: 0,
      totalSubscribers: 0,
    };
    if (!userId) return empty;

    const authHeaders = await getAuthHeaders();

    // Fetch Telegram service status + chats (try tg.getaipilot.in, BFF, and Supabase fallback)
    let tgConnected = false;
    let tgPhone: string | null = null;
    let tgChats: SubManagerTgChat[] = [];

    try {
      const statusRes = await fetch(`${TG_SERVICE_URL}/telegram/status`, {
        headers: authHeaders,
      });
      if (statusRes.ok) {
        const statusJson = await parseJsonSafe(statusRes);
        tgConnected = Boolean(statusJson?.connected);
        tgPhone = statusJson?.phone || null;

        if (tgConnected) {
          const chatsRes = await fetch(`${TG_SERVICE_URL}/telegram/chats`, {
            headers: authHeaders,
          });
          if (chatsRes.ok) {
            const chatsJson = await parseJsonSafe(chatsRes);
            const list = Array.isArray(chatsJson?.data)
              ? chatsJson.data
              : Array.isArray(chatsJson?.chats)
                ? chatsJson.chats
                : [];
            tgChats = list;
          }
        }
      }
    } catch {}

    // Fallback to BFF session status & chats if direct tg.getaipilot.in didn't report connected
    if (!tgConnected) {
      try {
        const bffStatus = await telegramApi.getSessionStatus();
        if (bffStatus?.connected && (bffStatus?.user_id || bffStatus?.phone)) {
          tgConnected = true;
          tgPhone = bffStatus.phone || tgPhone;
        }
      } catch {}
    }

    if (tgConnected && tgChats.length === 0) {
      try {
        const bffChats = await telegramApi.getChats();
        if (Array.isArray(bffChats) && bffChats.length > 0) {
          tgChats = bffChats.map((c: any) => ({
            chat_id: Number(c.chat_id ?? c.id),
            chat_title: c.chat_title || c.title || 'Telegram Channel',
            chat_type: c.chat_type || c.type || 'channel',
            photo_url: c.photo_url || null,
            is_admin: c.is_admin ?? null,
          }));
        }
      } catch {}
    }

    // Fallback to Supabase tg_accounts only (never profiles.phone, which is app profile phone)
    if (!tgConnected || !tgPhone) {
      try {
        const { data: acc } = await supabase
          .from('tg_accounts')
          .select('phone, is_active')
          .eq('user_id', userId)
          .maybeSingle();
        if (acc && acc.is_active !== false && Boolean(acc.phone)) {
          tgConnected = true;
          tgPhone = tgPhone || acc.phone;
        }
      } catch {}
    }

    // Fetch Supabase data in parallel (query tg_plans separately to avoid PostgREST FK issues)
    const [pagesRes, commsRes, linkedRes, earningsRes] = await Promise.all([
      supabase
        .from('tg_landing_pages')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('tg_communities')
        .select('id, telegram_chat_id, title, photo_url, invite_link, is_active')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('linked_accounts')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('pending_earnings')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
    ]);

    const rawPages = pagesRes.data || [];
    const communities = (commsRes.data || []) as SubManagerCommunity[];
    const linkedAccount = (linkedRes.data || null) as SubManagerLinkedAccount | null;
    const pendingEarnings = (earningsRes.data || []) as SubManagerPendingEarning[];

    const paymentStatus = String(linkedAccount?.razorpay_account_status || '').toLowerCase();
    const paymentReady =
      Boolean(linkedAccount?.razorpay_account_id) &&
      (paymentStatus === 'active' || paymentStatus === 'activated');

    const pageIds = rawPages.map((p: any) => p.id).filter(Boolean);

    let payments: SubManagerPayment[] = [];
    let subs: any[] = [];
    let plansList: SubManagerPlan[] = [];

    if (pageIds.length > 0) {
      const [payRes, subRes, planRes] = await Promise.all([
        supabase
          .from('payments')
          .select('*')
          .in('landing_page_id', pageIds)
          .order('created_at', { ascending: false })
          .limit(500),
        supabase
          .from('tg_channel_subscriptions')
          .select('id, landing_page_id, status, telegram_user_id')
          .in('landing_page_id', pageIds)
          .not('telegram_user_id', 'is', null)
          .limit(2000),
        supabase
          .from('tg_plans')
          .select('*')
          .in('landing_page_id', pageIds)
          .order('duration_days', { ascending: true }),
      ]);
      payments = (payRes.data || []) as SubManagerPayment[];
      subs = subRes.data || [];
      plansList = (planRes.data || []) as SubManagerPlan[];
    }

    const plansByPage = new Map<string, SubManagerPlan[]>();
    plansList.forEach((pl) => {
      if (!pl.landing_page_id) return;
      const arr = plansByPage.get(pl.landing_page_id) || [];
      arr.push(pl);
      plansByPage.set(pl.landing_page_id, arr);
    });

    const subsPerPage = new Map<string, number>();
    let activeSubscribers = 0;
    subs.forEach((s: any) => {
      if (s.landing_page_id) {
        subsPerPage.set(s.landing_page_id, (subsPerPage.get(s.landing_page_id) || 0) + 1);
      }
      if (s.status === 'active') activeSubscribers++;
    });

    const pages: SubManagerPage[] = rawPages.map((p: any) => ({
      ...p,
      subscribers_count: subsPerPage.get(p.id) || 0,
      url: `https://getaipilot.in/p/${p.slug}`,
      plans: plansByPage.get(p.id) || [],
    }));

    const successfulPayments = payments.filter((p) => p.status === 'success');
    const grossSales = successfulPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const netCreatorShare = successfulPayments.reduce(
      (s, p) => s + (Number(p.transfer_amount) || Number(p.amount) * 0.9),
      0
    );
    const platformFees = successfulPayments.reduce(
      (s, p) => s + (Number(p.platform_fee) || Number(p.amount) * 0.1),
      0
    );

    const now = new Date();
    let availableToWithdraw = 0;
    let availableBatchesCount = 0;
    let rollingHold = 0;

    pendingEarnings.forEach((e) => {
      const eligibleAt = new Date(e.eligible_for_payout_at);
      const net = parseFloat(String(e.net_earnings || 0));
      if (eligibleAt <= now) {
        availableToWithdraw += net;
        availableBatchesCount++;
      } else {
        rollingHold += net;
      }
    });

    return {
      tgConnected,
      tgPhone,
      tgChats,
      communities,
      pages,
      linkedAccount,
      paymentReady,
      paymentStatus,
      payments,
      pendingEarnings,
      grossSales,
      netCreatorShare,
      platformFees,
      availableToWithdraw,
      availableBatchesCount,
      rollingHold,
      activeSubscribers,
      totalSubscribers: subs.length,
    };
  },

  // ── 2. Telegram Session & Channels ─────────────────────────────────────────
  startTelegramLogin: async (phone: string) => {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${TG_SERVICE_URL}/telegram/login/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ phone }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const msg = typeof data.detail === 'string' ? data.detail : data.detail?.message || data.error || 'Failed to send code';
      throw new Error(msg);
    }
    return data;
  },

  verifyTelegramOtp: async (otp: string, attemptId?: string | null) => {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${TG_SERVICE_URL}/telegram/login/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ otp: otp.trim(), ...(attemptId ? { attempt_id: attemptId } : {}) }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok && data.status !== 'needs_password') {
      const msg = typeof data.detail === 'string' ? data.detail : data.detail?.message || data.error || 'OTP verification failed';
      throw new Error(msg);
    }
    return data;
  },

  verifyTelegram2fa: async (phone: string, password: string, attemptId?: string | null) => {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${TG_SERVICE_URL}/telegram/login/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ phone, password, ...(attemptId ? { attempt_id: attemptId } : {}) }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      const msg = typeof data.detail === 'string' ? data.detail : data.detail?.message || data.error || '2FA verification failed';
      throw new Error(msg);
    }
    return data;
  },

  syncTelegramChats: async () => {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(`${TG_SERVICE_URL}/telegram/sync/chats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.detail || 'Failed to sync channels');
    return data;
  },

  logoutTelegram: async () => {
    const authHeaders = await getAuthHeaders();
    await fetch(`${TG_SERVICE_URL}/telegram/logout`, {
      method: 'POST',
      headers: authHeaders,
    }).catch(() => {});
  },

  verifyAndActivateChannel: async (chat: {
    title: string;
    telegram_chat_id: number | string;
    photo_url?: string | null;
  }) => {
    const userId = await requireAuthenticatedUserId();

    const chatIdNum =
      typeof chat.telegram_chat_id === 'string'
        ? parseInt(chat.telegram_chat_id, 10)
        : chat.telegram_chat_id;

    const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
      'verify-telegram-bot',
      { body: { channel_id: chatIdNum } }
    );

    if (verifyError) {
      throw new Error(verifyError.message || 'Failed to verify @Gapsubmanagerbot');
    }
    if (verifyData && !verifyData.is_admin) {
      return {
        isAdmin: false,
        message:
          verifyData.message ||
          'Add @Gapsubmanagerbot as an Administrator with Invite & Remove permissions first.',
      };
    }

    const inviteLink = verifyData?.invite_link || null;
    const { data: existing } = await supabase
      .from('tg_communities')
      .select('id')
      .eq('telegram_chat_id', chatIdNum)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('tg_communities')
        .update({
          title: chat.title || 'Telegram Channel',
          photo_url: chat.photo_url || null,
          ...(inviteLink ? { invite_link: inviteLink } : {}),
          is_active: true,
        })
        .eq('id', existing.id)
        .eq('user_id', userId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('tg_communities').insert({
        user_id: userId,
        telegram_chat_id: chatIdNum,
        title: chat.title || 'Telegram Channel',
        photo_url: chat.photo_url || null,
        invite_link: inviteLink,
        is_active: true,
      });
      if (error) throw error;
    }

    return { isAdmin: true, inviteLink };
  },

  addManualChannel: async (payload: {
    title: string;
    chatId: string;
    inviteLink?: string;
  }) => {
    const userId = await requireAuthenticatedUserId();

    let cleaned = payload.chatId.trim();
    if (!cleaned.startsWith('-100') && !cleaned.startsWith('-')) {
      cleaned = `-100${cleaned}`;
    }
    const chatIdNum = parseInt(cleaned, 10);
    if (Number.isNaN(chatIdNum)) throw new Error('Invalid Telegram Chat ID');

    const { data: existing } = await supabase
      .from('tg_communities')
      .select('id')
      .eq('telegram_chat_id', chatIdNum)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('tg_communities')
        .update({
          title: payload.title.trim(),
          invite_link: payload.inviteLink?.trim() || null,
          is_active: true,
        })
        .eq('id', existing.id)
        .eq('user_id', userId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('tg_communities').insert({
        user_id: userId,
        telegram_chat_id: chatIdNum,
        title: payload.title.trim(),
        invite_link: payload.inviteLink?.trim() || null,
        is_active: true,
      });
      if (error) throw error;
    }
  },

  removeChannel: async (communityId: number) => {
    const userId = await requireAuthenticatedUserId();
    const { error } = await supabase
      .from('tg_communities')
      .delete()
      .eq('id', communityId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  // ── 3. Landing Pages & Plans CRUD ──────────────────────────────────────────
  saveLandingPage: async (payload: {
    id?: string;
    communityId: number;
    channelId?: number | null;
    title: string;
    slug: string;
    description?: string;
    logoUrl?: string;
    buttonText?: string;
    theme?: string;
    pixelId?: string;
    plans: Array<{ id?: string; name: string; price: number; durationDays: number; currency?: string }>;
  }) => {
    const userId = await requireAuthenticatedUserId();

    const { data: linkedAcc } = await supabase
      .from('linked_accounts')
      .select('id, razorpay_account_status')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const statusStr = String(linkedAcc?.razorpay_account_status || '').toLowerCase();
    const isReady = statusStr === 'active' || statusStr === 'activated';

    const cleanSlug = payload.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');

    const pageData = {
      user_id: userId,
      community_id: payload.communityId,
      channel_id: payload.channelId ?? null,
      title: payload.title.trim(),
      slug: cleanSlug,
      description: payload.description?.trim() || null,
      logo_url: payload.logoUrl?.trim() || null,
      main_button_text: payload.buttonText?.trim() || 'Join Channel',
      theme: (payload.theme || 'light').toLowerCase(),
      pixel_id: payload.pixelId?.trim() || null,
      is_active: true,
      linked_account_id: isReady ? linkedAcc?.id : null,
    };

    let pageId = payload.id;
    if (pageId) {
      const { error } = await supabase
        .from('tg_landing_pages')
        .update(pageData)
        .eq('id', pageId)
        .eq('user_id', userId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase
        .from('tg_landing_pages')
        .insert(pageData)
        .select('id')
        .single();
      if (error) throw error;
      pageId = data.id;
    }

    // Sync plans
    if (pageId) {
      const { data: existingPlans } = await supabase
        .from('tg_plans')
        .select('id')
        .eq('landing_page_id', pageId);

      const keepIds = new Set(payload.plans.map((p) => p.id).filter(Boolean));
      const toDelete = (existingPlans || [])
        .map((p: any) => p.id)
        .filter((id: string) => !keepIds.has(id));

      if (toDelete.length > 0) {
        await supabase.from('tg_plans').delete().in('id', toDelete);
      }

      for (const plan of payload.plans) {
        const planRow = {
          landing_page_id: pageId,
          user_id: userId,
          name: plan.name.trim(),
          price: Number(plan.price) || 0,
          currency: plan.currency || 'INR',
          duration_days: Number(plan.durationDays) || 30,
        };
        if (plan.id) {
          const { error } = await supabase
            .from('tg_plans')
            .update(planRow)
            .eq('id', plan.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('tg_plans').insert(planRow);
          if (error) throw error;
        }
      }
    }

    return { id: pageId, slug: cleanSlug };
  },

  togglePageActive: async (pageId: string, currentStatus: boolean) => {
    const userId = await requireAuthenticatedUserId();
    const { error } = await supabase
      .from('tg_landing_pages')
      .update({ is_active: !currentStatus })
      .eq('id', pageId)
      .eq('user_id', userId);
    if (error) throw error;
    return !currentStatus;
  },

  deleteLandingPage: async (pageId: string) => {
    const userId = await requireAuthenticatedUserId();

    const { data: pagePayments } = await supabase
      .from('payments')
      .select('id')
      .eq('landing_page_id', pageId);
    const paymentIds = (pagePayments || []).map((p: any) => p.id);

    if (paymentIds.length > 0) {
      await supabase.from('pending_earnings').delete().in('payment_id', paymentIds);
      await supabase.from('payments').update({ pending_earning_id: null }).in('id', paymentIds);
      await supabase.from('payments').delete().eq('landing_page_id', pageId);
    }

    // Always clean up dependent rows even when there are 0 payments
    await supabase.from('tg_channel_subscriptions').delete().eq('landing_page_id', pageId);
    await supabase.from('tg_payment_links').delete().eq('landing_page_id', pageId);
    await supabase.from('tg_plans').delete().eq('landing_page_id', pageId);

    const { error } = await supabase
      .from('tg_landing_pages')
      .delete()
      .eq('id', pageId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  // ── 4. Subscribers List ────────────────────────────────────────────────────
  getSubscribers: async (pageId?: string): Promise<SubManagerSubscriber[]> => {
    const userId = await getCurrentUserId();
    if (!userId) return [];

    const { data: myPages } = await supabase
      .from('tg_landing_pages')
      .select('id')
      .eq('user_id', userId);
    const myPageIds = (myPages || []).map((p: any) => p.id);
    if (myPageIds.length === 0) return [];

    let query = supabase
      .from('tg_channel_subscriptions')
      .select(`
        id,
        status,
        starts_at,
        expires_at,
        landing_page_id,
        telegram_user_id,
        tg_landing_page_users ( email, full_name, phone, metadata ),
        tg_communities ( title )
      `)
      .in('landing_page_id', myPageIds)
      .order('starts_at', { ascending: false })
      .limit(500);

    if (pageId) {
      query = query.eq('landing_page_id', pageId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as unknown as SubManagerSubscriber[];
  },

  // ── 5. Payouts & Bank KYC ──────────────────────────────────────────────────
  releasePayout: async () => {
    const { data: sessionData, error: sessionErr } = await supabase.auth.refreshSession();
    const session = sessionData?.session;
    if (sessionErr || !session) {
      throw new Error('Session expired. Please log in again.');
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/release-transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ user_token: session.access_token }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to process withdrawal');
    }
    return data;
  },

  saveLinkedAccount: async (formData: {
    client_email: string;
    client_phone: string;
    business_name: string;
    business_type: string;
    bank_account_name: string;
    bank_account_number: string;
    bank_ifsc_code: string;
    address_street?: string;
    address_city?: string;
    address_state?: string;
    address_postal_code?: string;
    tnc_accepted: boolean;
  }) => {
    const { data: sessionData, error: sessionErr } = await supabase.auth.refreshSession();
    const session = sessionData?.session;
    if (sessionErr || !session) {
      throw new Error('Session expired. Please log in again.');
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/create-linked-account`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        ...formData,
        terms_version: '2026-04-01',
        user_token: session.access_token,
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to connect payout bank account');
    }
    return data;
  },

  disconnectLinkedAccount: async (accountId: string) => {
    const userId = await getCurrentUserId();
    if (!userId) throw new Error('Not authenticated');
    const { error } = await supabase
      .from('linked_accounts')
      .update({ is_active: false })
      .eq('id', accountId)
      .eq('user_id', userId);
    if (error) throw error;
  },
};
