import { useEffect } from 'react';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../core/api/client";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { formatPlanLabel } from "../lib/utils";

export interface ActivePlanItem {
  planId: string;
  planLabel: string;
  expiresAt: string | null;
}

function parseJsonOrCsvList(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  const str = String(raw).trim();
  if (!str) return [];
  if (str.startsWith('[') && str.endsWith(']')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v ?? '').trim()).filter(Boolean);
      }
    } catch {
      // Fallback to single string
    }
  }
  return [str];
}

function isFreePlaceholder(planId?: string | null, planLabel?: string | null): boolean {
  const idLower = (planId || '').trim().toLowerCase();
  const labelLower = (planLabel || '').trim().toLowerCase();
  return (
    (idLower === 'free' || idLower === 'none' || idLower === '') &&
    (labelLower === 'free' || labelLower === 'none' || labelLower === '')
  );
}

function normalizePlanDedupKey(planId?: string | null, planLabel?: string | null): string {
  const formatted = formatPlanLabel(planLabel, planId) || planLabel || planId || '';
  return formatted
    .toLowerCase()
    .replace(/getaipilot\s*-\s*/gi, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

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
        if (
          bffRes &&
          (bffRes.sub ||
            bffRes.isAdmin !== undefined ||
            bffRes.isTester !== undefined ||
            bffRes.paidPayments !== undefined ||
            bffRes.latestPaidPayment !== undefined)
        ) {
          const bffPayments = Array.isArray(bffRes.paidPayments)
            ? bffRes.paidPayments
            : bffRes.latestPaidPayment
              ? [bffRes.latestPaidPayment]
              : [];

          return {
            sub: bffRes.sub,
            isAdmin: bffRes.isAdmin || false,
            isTester: Boolean(bffRes.isTester || bffRes.role?.toLowerCase() === 'tester'),
            paidPayments: bffPayments,
            profileSubscription: bffRes.profileSubscription || null,
          };
        }
      } catch (e) {
        console.warn("[usePlatformSubscription] BFF sub fetch error, falling back:", e);
      }

      // 2. Fallback: Direct Supabase client (select only existing columns)
      const [subRes, profileRes, paidPaymentsRes] = await Promise.all([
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
          .select("id, amount_paise, payment_status, plan_id, plan_label, charged_at, created_at, raw")
          .eq("user_id", userId)
          .gt("amount_paise", 0)
          .in("payment_status", ["verified", "captured", "success", "paid"])
          .order("charged_at", { ascending: false })
          .limit(20),
      ]);

      return {
        sub: subRes.data,
        isAdmin: Boolean(profileRes.data?.is_admin === true || profileRes.data?.role?.toLowerCase() === 'admin'),
        isTester: Boolean(profileRes.data?.role?.toLowerCase() === 'tester'),
        paidPayments: paidPaymentsRes.data || [],
        profileSubscription: profileRes.data?.subscription || null,
      };
    },
  });

  const subData = data?.sub || null;
  const isAdmin = data?.isAdmin || false;
  const isTester = data?.isTester || user?.role?.toLowerCase() === 'tester' || false;
  const paidPayments: any[] = Array.isArray(data?.paidPayments) ? data.paidPayments : [];
  const profileSubscription = data?.profileSubscription || null;

  const now = Date.now();
  const startedAt = subData?.started_at ? new Date(subData.started_at).getTime() : null;
  const expiresAt = subData?.expires_at ? new Date(subData.expires_at).getTime() : null;

  // Real active subscription status on app_user_subscriptions
  const rawSubStatus = (subData?.subscription_status || subData?.status || '').toString().trim().toLowerCase();
  const hasValidStatus = Boolean(
    subData &&
    (rawSubStatus === 'active' ||
      rawSubStatus === 'authenticated' ||
      rawSubStatus === 'created' ||
      rawSubStatus === 'verified' ||
      (rawSubStatus === '' && !isFreePlaceholder(subData.plan_id, subData.plan_label) && (!expiresAt || expiresAt > now)))
  );

  // Collect deduplicated active plans
  const activePlansMap = new Map<string, ActivePlanItem>();
  const addActivePlan = (id?: string | null, label?: string | null, exp?: string | null) => {
    const cleanId = (id || '').trim();
    const cleanLabel = (label || '').trim();
    if (isFreePlaceholder(cleanId, cleanLabel)) return;
    if (exp) {
      const expTs = new Date(exp).getTime();
      if (!isNaN(expTs) && expTs <= now) return;
    }
    const formatted = formatPlanLabel(cleanLabel, cleanId) || cleanLabel || cleanId;
    const key = normalizePlanDedupKey(cleanId, cleanLabel) || (cleanId || cleanLabel).toLowerCase();
    if (!key) return;

    if (!activePlansMap.has(key)) {
      activePlansMap.set(key, {
        planId: cleanId || cleanLabel,
        planLabel: formatted,
        expiresAt: exp || null,
      });
    }
  };

  // A. Primary authoritative source: app_user_subscriptions
  let hasActiveSubRecord = false;
  if (hasValidStatus && subData) {
    let rawObj = subData.raw;
    if (typeof rawObj === 'string') {
      try {
        rawObj = JSON.parse(rawObj);
      } catch {
        rawObj = null;
      }
    }
    const subRawPlans: any[] = Array.isArray(rawObj?.active_plans) ? rawObj.active_plans : [];

    // Parse primary plan_id / plan_label columns
    const ids = parseJsonOrCsvList(subData.plan_id);
    const labels = parseJsonOrCsvList(subData.plan_label);
    const maxLen = Math.max(ids.length, labels.length);

    const hasExplicitTopLevelPlans =
      maxLen > 0 &&
      Array.from({ length: maxLen }).some(
        (_, i) => !isFreePlaceholder(ids[i] || '', labels[i] || ''),
      );

    if (hasExplicitTopLevelPlans) {
      // Match per-plan expiry from raw.active_plans if available, otherwise use subData.expires_at
      for (let i = 0; i < maxLen; i++) {
        const pid = ids[i] || labels[i] || '';
        const plabel = labels[i] || ids[i] || '';
        if (isFreePlaceholder(pid, plabel)) continue;

        const pidNorm = normalizePlanDedupKey(pid, plabel);
        const matchingRaw = subRawPlans.find((ap) => {
          const apNorm = normalizePlanDedupKey(ap?.plan_id, ap?.plan_label);
          return (
            (ap?.plan_id && ap.plan_id.toLowerCase() === pid.toLowerCase()) ||
            (apNorm && pidNorm && apNorm === pidNorm)
          );
        });

        const rawExpTs = matchingRaw?.expires_at ? new Date(matchingRaw.expires_at).getTime() : null;
        const topExpTs = subData.expires_at ? new Date(subData.expires_at).getTime() : null;
        let itemExp: string | null = matchingRaw?.expires_at || subData.expires_at || null;
        if (rawExpTs && topExpTs && !isNaN(rawExpTs) && !isNaN(topExpTs)) {
          itemExp = topExpTs >= rawExpTs ? subData.expires_at : matchingRaw.expires_at;
        }
        const itemExpTs = itemExp ? new Date(itemExp).getTime() : null;
        if (!itemExpTs || itemExpTs > now) {
          hasActiveSubRecord = true;
          addActivePlan(pid, plabel, itemExp);
        }
      }
    } else if (subRawPlans.length > 0) {
      // Fallback to raw.active_plans when top-level plan_id / plan_label is empty
      for (const ap of subRawPlans) {
        const apExp = ap?.expires_at || subData.expires_at || null;
        const apExpTs = apExp ? new Date(apExp).getTime() : null;
        if (!apExpTs || apExpTs > now) {
          if (!isFreePlaceholder(ap?.plan_id, ap?.plan_label)) {
            hasActiveSubRecord = true;
            addActivePlan(ap?.plan_id, ap?.plan_label, apExp);
          }
        }
      }
    }
  }

  // B. Fallback: app_subscription_payments (used only if subData had no active plans)
  let hasValidPaidPayment = false;
  let latestPaymentExpiresAt: number | null = null;

  for (const payment of paidPayments) {
    if (!payment || Number(payment.amount_paise || 0) <= 0) continue;

    const rawPlans = payment.raw?.active_plans;
    if (Array.isArray(rawPlans) && rawPlans.length > 0) {
      for (const ap of rawPlans) {
        const apExp = ap?.expires_at || null;
        const apExpTs = apExp ? new Date(apExp).getTime() : null;
        if (!apExpTs || apExpTs > now) {
          if (!isFreePlaceholder(ap?.plan_id, ap?.plan_label)) {
            hasValidPaidPayment = true;
            if (!hasActiveSubRecord) {
              addActivePlan(ap?.plan_id, ap?.plan_label, apExp);
            }
            if (apExpTs && (!latestPaymentExpiresAt || apExpTs > latestPaymentExpiresAt)) {
              latestPaymentExpiresAt = apExpTs;
            }
          }
        }
      }
    } else {
      const fallbackExp = payment.charged_at
        ? new Date(new Date(payment.charged_at).getTime() + 30 * 86400000).toISOString()
        : null;
      const fallbackExpTs = fallbackExp ? new Date(fallbackExp).getTime() : null;
      if (!fallbackExpTs || fallbackExpTs > now) {
        if (!isFreePlaceholder(payment.plan_id, payment.plan_label)) {
          hasValidPaidPayment = true;
          if (!hasActiveSubRecord) {
            addActivePlan(payment.plan_id, payment.plan_label, fallbackExp);
          }
          if (fallbackExpTs && (!latestPaymentExpiresAt || fallbackExpTs > latestPaymentExpiresAt)) {
            latestPaymentExpiresAt = fallbackExpTs;
          }
        }
      }
    }
  }

  const activePlans = Array.from(activePlansMap.values());

  const isTrial = Boolean(
    hasValidStatus &&
    (!expiresAt || expiresAt > now) &&
    (subData?.plan_id || subData?.plan_label || "")
      .toLowerCase()
      .includes("free_trial")
  );

  // Active if user is Admin, Tester, has any unexpired paid payment, has active sub record, or is on an active free trial
  const isActive = Boolean(
    isAdmin ||
    isTester ||
    hasValidPaidPayment ||
    hasActiveSubRecord ||
    isTrial
  );

  const resolvedExpiresAt =
    expiresAt && expiresAt > now
      ? expiresAt
      : latestPaymentExpiresAt || expiresAt;

  const trialDaysLeft = isTrial && resolvedExpiresAt
    ? Math.max(0, Math.ceil((resolvedExpiresAt - now) / (1000 * 60 * 60 * 24)))
    : null;

  // Sync DB status if expiration timestamp has passed (and no active sub record/paid payment remains)
  useEffect(() => {
    if (
      userId &&
      subData &&
      !isAdmin &&
      !hasActiveSubRecord &&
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
  }, [userId, subData, isAdmin, hasActiveSubRecord, expiresAt, now]);

  const rawStatus = subData?.subscription_status || null;
  const subscriptionStatus = isActive
    ? (rawStatus || "active")
    : (expiresAt && expiresAt <= now ? "expired" : "none");

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["platform-subscription"] });
  };

  // Evaluate feature entitlements across ALL active plans
  const allPlanTokens = activePlans
    .map((p) => `${p.planId} ${p.planLabel}`)
    .join(' ')
    .toLowerCase();
  const planText = `${allPlanTokens} ${subData?.plan_id || ''} ${subData?.plan_label || ''}`.toLowerCase();

  const isAllInOne = isAdmin || isTester || (isActive && (
    planText.includes("bundle") ||
    planText.includes("all_in_one") ||
    planText.includes("gap_core") ||
    planText.includes("gap core") ||
    /\bcore\b/.test(planText) ||
    planText.includes("gap_pro") ||
    planText.includes("gap_max") ||
    planText.includes("enterprise") ||
    planText.includes("platinum") ||
    planText.includes("scale")
  ));

  const hasWhatsApp = isAllInOne || (isActive && (planText.includes("whatsapp") || /\bwa_/.test(planText)));
  const hasTelegram = isAllInOne || (isActive && (planText.includes("telegram") || /\btg_/.test(planText)));
  const hasCRM = isAllInOne || (isActive && planText.includes("crm"));
  const hasSocial = isAllInOne || (isActive && (planText.includes("social") || planText.includes("spstarter") || planText.includes("spgrowth") || planText.includes("slite")));
  const hasVoice = isAllInOne || (isActive && (planText.includes("voice") || planText.includes("calling") || /\bcall_/.test(planText)));

  // Single active plan -> show exact plan name; multiple active plans -> show "Bundle"
  let resolvedPlanLabel = "Free";
  if (isActive) {
    if (activePlans.length > 1) {
      resolvedPlanLabel = "Bundle";
    } else if (activePlans.length === 1) {
      resolvedPlanLabel = activePlans[0].planLabel || activePlans[0].planId;
    } else {
      resolvedPlanLabel =
        formatPlanLabel(subData?.plan_label, subData?.plan_id) ||
        formatPlanLabel(profileSubscription) ||
        (isAdmin ? 'Admin' : (isTrial ? 'Free Trial' : 'Pro'));
    }
  }

  return {
    isActive,
    loading: authLoading || Boolean(userId && isLoading),
    plan: isActive ? (subData?.plan_id || activePlans[0]?.planId || profileSubscription || (isAdmin ? 'admin' : null)) : null,
    planLabel: resolvedPlanLabel,
    activePlans,
    startedAt: startedAt ? new Date(startedAt).toISOString() : null,
    expiresAt: resolvedExpiresAt ? new Date(resolvedExpiresAt).toISOString() : null,
    isTrial,
    trialDaysLeft,
    trialEnded: Boolean(isTrial && resolvedExpiresAt && resolvedExpiresAt <= now),
    planExpired: !isAdmin && !hasActiveSubRecord && !hasValidPaidPayment && Boolean(expiresAt && expiresAt <= now),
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
