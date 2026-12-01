import React, { useEffect } from 'react';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../core/api/client";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { formatPlanLabel } from "../lib/utils";

export function usePlatformSubscription() {
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const { data, isLoading } = useQuery({
    queryKey: ["platform-subscription", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return null;

      // 1. Primary: Fetch via BFF API (bypasses RLS safely server-side)
      try {
        const bffRes = await apiClient.get<any>("/mobile/v1/user/subscription");
        if (bffRes && (bffRes.sub || bffRes.isAdmin !== undefined || bffRes.isTester !== undefined || bffRes.latestPaidPayment !== undefined)) {
          return {
            sub: bffRes.sub,
            isAdmin: bffRes.isAdmin || false,
            isTester: Boolean(bffRes.isTester || bffRes.role?.toLowerCase() === 'tester'),
            latestPaidPayment: bffRes.latestPaidPayment || null,
            profileSubscription: bffRes.profileSubscription || null,
          };
        }
      } catch (e) {
        console.warn("[usePlatformSubscription] BFF sub fetch error, falling back:", e);
      }

      // 2. Fallback: Direct Supabase client
      const [subRes, profileRes, paidPaymentRes] = await Promise.all([
        supabase
          .from("app_user_subscriptions")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("is_admin, role, subscription")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("app_subscription_payments")
          .select("id, amount_paise, payment_status, plan_id, plan_name, plan_label, charged_at, created_at, raw")
          .eq("user_id", userId)
          .gt("amount_paise", 0)
          .in("payment_status", ["verified", "captured", "success", "paid"])
          .order("charged_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      return {
        sub: subRes.data,
        isAdmin: Boolean(profileRes.data?.is_admin === true || profileRes.data?.role?.toLowerCase() === 'admin'),
        isTester: Boolean(profileRes.data?.role?.toLowerCase() === 'tester'),
        latestPaidPayment: paidPaymentRes.data || null,
        profileSubscription: profileRes.data?.subscription || null,
      };
    },
  });

  const subData = data?.sub || null;
  const isAdmin = data?.isAdmin || false;
  const isTester = data?.isTester || user?.role?.toLowerCase() === 'tester' || false;
  const latestPaidPayment = data?.latestPaidPayment || null;
  const profileSubscription = data?.profileSubscription || null;

  const now = Date.now();
  const startedAt = subData?.started_at ? new Date(subData.started_at).getTime() : null;
  const expiresAt = subData?.expires_at ? new Date(subData.expires_at).getTime() : null;

  // Check if paid payment transaction has an active validity period
  let paymentExpiresAt: number | null = null;
  if (latestPaidPayment) {
    const rawPlans = (latestPaidPayment as any).raw?.active_plans;
    if (Array.isArray(rawPlans) && rawPlans[0]?.expires_at) {
      paymentExpiresAt = new Date(rawPlans[0].expires_at).getTime();
    } else if (latestPaidPayment.charged_at) {
      paymentExpiresAt = new Date(latestPaidPayment.charged_at).getTime() + 30 * 86400000;
    }
  }

  const isPaidPaymentValid = Boolean(
    latestPaidPayment &&
    latestPaidPayment.amount_paise > 0 &&
    (!paymentExpiresAt || paymentExpiresAt > now)
  );

  const hasPaidSubPrice = Boolean(
    subData &&
    Number(subData.plan_price_paise || 0) > 0 &&
    (!expiresAt || expiresAt > now)
  );

  // Real active subscription check based on actual database records in app_user_subscriptions
  const hasValidStatus = Boolean(
    subData &&
    (subData.subscription_status === 'active' ||
      subData.subscription_status === 'authenticated' ||
      subData.subscription_status === 'created' ||
      subData.status === 'active')
  );

  const isTrial = Boolean(
    hasValidStatus &&
    (!expiresAt || expiresAt > now) &&
    (subData?.plan_id || subData?.plan_label || "")
      .toLowerCase()
      .includes("free_trial")
  );

  // A subscription is genuinely active if:
  // 1. User is Admin
  // 2. User has an active unexpired paid payment transaction (amount_paise > 0)
  // 3. User has a paid subscription price in app_user_subscriptions that is unexpired
  // 4. User is in an active free trial
  const isActive = Boolean(
    isAdmin ||
    isPaidPaymentValid ||
    (hasValidStatus && hasPaidSubPrice) ||
    isTrial
  );

  const trialDaysLeft = isTrial && expiresAt
    ? Math.max(0, Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24)))
    : null;

  // Sync DB status if expiration timestamp has passed but status is still marked active
  useEffect(() => {
    if (
      userId &&
      subData &&
      !isAdmin &&
      expiresAt &&
      expiresAt <= now &&
      (subData.subscription_status === 'active' ||
        subData.subscription_status === 'authenticated' ||
        subData.subscription_status === 'created')
    ) {
      supabase
        .from('app_user_subscriptions')
        .update({ subscription_status: 'expired' })
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) console.warn('Failed to sync expired subscription status in DB:', error);
        });
    }
  }, [userId, subData, isAdmin, expiresAt, now]);


  const rawStatus = subData?.subscription_status || null;
  const subscriptionStatus = isActive ? (rawStatus || "active") : (expiresAt && expiresAt <= now ? "expired" : "none");
  const razorpaySubscriptionId = subData?.razorpay_subscription_id || null;
  const isRecurring = isActive && Boolean(razorpaySubscriptionId);
  
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["platform-subscription"] });
  };

  const planText = `${subData?.plan_id || ''} ${subData?.plan_label || ''}`.toLowerCase();
  const isAllInOne = isAdmin || isTester || (isActive && (
    planText.includes("bundle") ||
    planText.includes("all_in_one") ||
    planText.includes("gap_core") ||
    planText.includes("gap core") ||
    /\bcore\b/.test(planText) ||
    planText.includes("gap_pro") ||
    planText.includes("gap_max") ||
    planText.includes("enterprise") ||
    planText.includes("platinum")
  ));

  const hasWhatsApp = isAllInOne || (isActive && (planText.includes("whatsapp") || planText.startsWith("wa_")));
  const hasTelegram = isAllInOne || (isActive && (planText.includes("telegram") || planText.includes("tg_")));
  const hasCRM = isAllInOne || (isActive && planText.includes("crm"));
  const hasSocial = isAllInOne || (isActive && (planText.includes("social") || planText.includes("spstarter") || planText.includes("spgrowth") || planText.includes("slite")));
  const hasVoice = isAllInOne || (isActive && (planText.includes("voice") || planText.includes("calling") || planText.includes("call_")));

  return {
    isActive,
    loading: authLoading || Boolean(userId && isLoading),
    plan: isActive ? (subData?.plan_id || profileSubscription || (isAdmin ? 'admin' : null)) : null,
    planLabel: isActive
      ? (formatPlanLabel(latestPaidPayment?.plan_label || subData?.plan_label, latestPaidPayment?.plan_id || subData?.plan_id) ||
         formatPlanLabel(profileSubscription) ||
         (isAdmin ? 'Admin' : (isTrial ? 'Free Trial' : 'Pro')))
      : "Free",
    startedAt: startedAt ? new Date(startedAt).toISOString() : null,
    expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    isTrial,
    trialDaysLeft,
    trialEnded: Boolean(isTrial && expiresAt && expiresAt <= now),
    planExpired: !isAdmin && Boolean(expiresAt && expiresAt <= now),
    isAdmin,
    subscriptionStatus,
    refresh,
    hasWhatsApp,
    hasTelegram,
    hasCRM,
    hasSocial,
    hasVoice,
  };
}
