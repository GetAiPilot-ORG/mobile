import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ProductHeading, ProductButton, ProductEmpty, useProductPalette } from "@/components/ProductUI";
import { useTheme } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppScreen } from '../../src/components/AppScreen';
import { AppTopBar } from '../../src/components/AppTopBar';
import { useAuth } from '../../src/contexts/AuthContext';
import { useRazorpay } from '../../src/contexts/RazorpayContext';
import {
  calculateGapProPricing,
  GAP_PRO_INTERVALS,
  GapProInterval,
  isAddonPlan,
  PlanCategory,
  PricingPlan,
  PricingService,
} from '../../src/core/pricing/pricingService';
import { usePlatformSubscription } from '../../src/hooks/usePlatformSubscription';
import {
  ReferralDiscountInfo,
  captureReferralParam,
  checkAndCompleteReferralReward,
  getActiveReferralDiscount,
  isGapProPlan,
  savePendingReferralCode,
  linkReferrerManually,
  getPendingReferralCode,
  STORAGE_KEY_REFERRER_CODE,
  STORAGE_KEY_PENDING_REFERRAL,
} from '../../src/services/referralService';
import { ThemedAlert } from '../../src/contexts/ThemedDialogContext';
import { supabase } from '../../src/lib/supabase';

type MainTab = 'pro' | 'modular';

interface EngineMeta {
  key: PlanCategory;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  lightBg: string;
  darkBg: string;
}

const MODULAR_ENGINES: EngineMeta[] = [
  { key: 'calling', label: 'Voice AI', icon: 'call-outline', color: '#A855F7', lightBg: '#FAF5FF', darkBg: '#2E1065' },
  { key: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp', color: '#10B981', lightBg: '#F0FDF4', darkBg: '#064E3B' },
  { key: 'telegram', label: 'Telegram', icon: 'paper-plane-outline', color: '#0284C7', lightBg: '#F0F9FF', darkBg: '#0C4A6E' },
  { key: 'crm', label: 'Smart CRM', icon: 'people-outline', color: '#F59E0B', lightBg: '#FFFBEB', darkBg: '#451A03' },
  { key: 'social', label: 'Social Pilot', icon: 'share-social-outline', color: '#EC4899', lightBg: '#FDF2F8', darkBg: '#500724' },
];

/**
 * Returns dynamic theme color for any given plan
 */
function getPlanTheme(plan: PricingPlan) {
  if (isGapProPlan(plan)) {
    return {
      color: '#8B5CF6',
      lightBg: '#E7DEFA',
      darkBg: '#1E1930',
      badge: 'ALL-IN-ONE VIP',
      icon: 'diamond' as keyof typeof Ionicons.glyphMap,
    };
  }

  const cat = (plan.category || '').toLowerCase();
  const name = (plan.plan_name || '').toLowerCase();
  const label = (plan.plan_label || '').toLowerCase();

  if (cat === 'crm' || name.includes('crm') || label.includes('crm') || name.includes('extra_user') || label.includes('extra seat')) {
    return {
      color: '#F59E0B',
      lightBg: '#FFFBEB',
      darkBg: '#451A03',
      badge: 'SMART CRM',
      icon: 'people' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'calling' || cat === 'voice' || (isAddonPlan(plan) && !name.includes('crm') && !label.includes('crm'))) {
    return {
      color: '#A855F7',
      lightBg: '#FAF5FF',
      darkBg: '#2E1065',
      badge: 'VOICE AGENTS',
      icon: 'call' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'whatsapp') {
    return {
      color: '#10B981',
      lightBg: '#F0FDF4',
      darkBg: '#064E3B',
      badge: 'META CLOUD API',
      icon: 'logo-whatsapp' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'telegram') {
    return {
      color: '#0284C7',
      lightBg: '#F0F9FF',
      darkBg: '#0C4A6E',
      badge: 'TELEGRAM HUB',
      icon: 'paper-plane' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'social') {
    return {
      color: '#EC4899',
      lightBg: '#FDF2F8',
      darkBg: '#500724',
      badge: 'OMNICHANNEL',
      icon: 'share-social' as keyof typeof Ionicons.glyphMap,
    };
  }

  return {
    color: '#0284C7',
    lightBg: '#F0F9FF',
    darkBg: '#0C4A6E',
    badge: 'ECOSYSTEM',
    icon: 'shield-checkmark' as keyof typeof Ionicons.glyphMap,
  };
}

const REFERRAL_DISCOUNT_PERCENT = 5;

function applyReferralDiscount(
  amountInRupees: number,
  hasDiscount: boolean,
): number {
  if (!hasDiscount) return amountInRupees;

  return Math.max(
    1,
    Math.round(
      amountInRupees * (1 - REFERRAL_DISCOUNT_PERCENT / 100),
    ),
  );
}

export default function OverallPricingScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const colors = useProductPalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();
  const { openRazorpayCheckout } = useRazorpay();
  const params = useLocalSearchParams<{ category?: string; ref?: string; referral?: string }>();

  // Main Segmented Tab: GAP Pro vs Modular Engines
  const [activeTab, setActiveTab] = useState<MainTab>(
    params.category && params.category !== 'all' && params.category !== 'all-in-one'
      ? 'modular'
      : 'pro'
  );

  // Selected Modular Engine Filter
  const [selectedEngine, setSelectedEngine] = useState<PlanCategory>(
    params.category && params.category !== 'all' && params.category !== 'all-in-one'
      ? (params.category as PlanCategory)
      : 'calling'
  );

  // GAP Pro Billing Interval: Monthly | Quarterly | Half-Yearly | Yearly
  const [gapProInterval, setGapProInterval] = useState<GapProInterval>('month');

  // Currently Selected Plan ID (for the card highlight state)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Detail modal state
  const [detailModalPlan, setDetailModalPlan] = useState<PricingPlan | null>(null);

  const [routeCategory, setRouteCategory] = useState(params.category);
  if (routeCategory !== params.category) {
    setRouteCategory(params.category);
    const modular = Boolean(params.category && params.category !== 'all' && params.category !== 'all-in-one');
    setActiveTab(modular ? 'modular' : 'pro');
    setSelectedEngine(modular ? params.category as PlanCategory : 'calling');
  }

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/products');
    }
  };

  const openDetailModal = (plan: PricingPlan) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDetailModalPlan(plan);
  };

  const {
    isActive: isSubActive,
    plan: activePlanId,
    planLabel,
    subscriptionStatus,
    expiresAt,
    refresh: refreshSub,
  } = usePlatformSubscription();

  const isThisPlanActive = useMemo(() => {
    return (plan: PricingPlan): boolean => {
      if (!isSubActive) return false;

      const activePlanLower = (activePlanId || '').toLowerCase().trim();
      const planIdLower = (plan.id || '').toLowerCase().trim();
      const planNameLower = (plan.plan_name || '').toLowerCase().trim();
      const planLabelLower = (plan.plan_label || '').toLowerCase().trim();
      const currentLabelLower = (planLabel || '').toLowerCase().trim();

      // 1. Direct match on plan_id, plan_name or label
      if (
        (activePlanLower && (planIdLower === activePlanLower || planNameLower === activePlanLower)) ||
        (currentLabelLower && planLabelLower === currentLabelLower)
      ) {
        return true;
      }

      // 2. Both are GAP Pro / All-in-One plans
      const isCardPro =
        planIdLower.includes('all_in_one') ||
        planIdLower.includes('gap_') ||
        planNameLower.includes('all_in_one') ||
        planNameLower.includes('gap_pro') ||
        planLabelLower.includes('all-in-one') ||
        planLabelLower.includes('gap pro');

      const isSubPro =
        activePlanLower.includes('all_in_one') ||
        activePlanLower.includes('gap_') ||
        activePlanLower.includes('pro') ||
        currentLabelLower.includes('gap') ||
        currentLabelLower.includes('all-in-one');

      if (isCardPro && isSubPro) {
        return true;
      }

      // 3. Substring match for engine plans
      if (
        activePlanLower.length >= 5 &&
        (planIdLower.includes(activePlanLower) || activePlanLower.includes(planIdLower))
      ) {
        return true;
      }

      return false;
    };
  }, [isSubActive, activePlanId, planLabel]);

  const { user } = useAuth();

  const [referralCodeInput, setReferralCodeInput] = useState<string>('');
  const [isDiscountApplied, setIsDiscountApplied] = useState<boolean>(false);
  const [appliedReferralCode, setAppliedReferralCode] = useState<string>('');
  const [isApplyingReferral, setIsApplyingReferral] = useState<boolean>(false);
  const [referralApplyError, setReferralApplyError] = useState<string | null>(null);

  const urlRefParam = (params.ref || params.referral || '').trim();
  const hasUrlReferralParam = Boolean(urlRefParam && urlRefParam.length >= 3);

  const { data: referralDiscount, refetch: refetchDiscount } = useQuery<ReferralDiscountInfo>({
    queryKey: ['active-referral-discount', user?.id],
    queryFn: () => getActiveReferralDiscount(user?.id),
    staleTime: 0,
  });

  // Initialize and auto-detect referral code from URL param or storage

  useEffect(() => {
    let isMounted = true;

    const initReferral = async () => {
      try {
        const storageCode = await getPendingReferralCode();
        const savedCode = await AsyncStorage.getItem(
          STORAGE_KEY_REFERRER_CODE,
        );
        const discountActiveFlag = await AsyncStorage.getItem(
          '@referral_discount_active',
        );

        const detected = (
          urlRefParam ||
          storageCode ||
          savedCode ||
          ''
        )
          .trim()
          .toUpperCase();

        // If arrived via URL, preserve pending code and referrer code
        if (hasUrlReferralParam) {
          await savePendingReferralCode(urlRefParam);
          await AsyncStorage.setItem(
            STORAGE_KEY_REFERRER_CODE,
            detected,
          );
        }

        // Only mark applied if the user has activated it via Apply button or stored flag
        const shouldBeApplied = Boolean(discountActiveFlag === 'true');

        if (!isMounted) return;

        if (detected) {
          setReferralCodeInput(detected);
        }

        if (shouldBeApplied) {
          setIsDiscountApplied(true);
          setAppliedReferralCode(detected);
        }
      } catch (error) {
        console.warn('[Pricing] initReferral error:', error);
      }
    };

    void initReferral();

    return () => {
      isMounted = false;
    };
  }, [
    hasUrlReferralParam,
    urlRefParam,
    referralDiscount?.hasDiscount,
    referralDiscount?.discountPercent,
  ]);

  // Active referral discount is true if applied locally
  const hasReferralDiscount = isDiscountApplied;
  const discountPercent = hasReferralDiscount ? 5 : 0;

  const handleApplyReferralDiscount = async () => {
    const code = referralCodeInput.trim().toUpperCase();
    if (!code || code.length < 3) {
      setReferralApplyError('Please enter a valid referral code.');
      return;
    }
    setReferralApplyError(null);
    setIsApplyingReferral(true);
    try {
      await savePendingReferralCode(code);
      await AsyncStorage.setItem('@referral_discount_active', 'true');
      await AsyncStorage.setItem(STORAGE_KEY_REFERRER_CODE, code);
      setAppliedReferralCode(code);
      setIsDiscountApplied(true);

      if (user?.id) {
        try {
          await linkReferrerManually(user.id, code);
        } catch (e) {
          console.warn('[Pricing] Manual link error:', e);
        }
      }

      await refetchDiscount();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert('5% Discount Applied!', `Referral code "${code}" applied. You save 5% on all GAP Pro plans!`);
    } catch (e) {
      console.warn('[Pricing] Error applying referral code:', e);
      // Still apply the 5% discount locally for immediate user feedback
      setIsDiscountApplied(true);
      setAppliedReferralCode(code);
    } finally {
      setIsApplyingReferral(false);
    }
  };

  const handleRemoveReferralDiscount = async () => {
    setIsDiscountApplied(false);
    setAppliedReferralCode('');
    try {
      await AsyncStorage.removeItem('@referral_discount_active');
      await AsyncStorage.removeItem(STORAGE_KEY_PENDING_REFERRAL);
      await refetchDiscount();
    } catch (e) {
      console.warn('[Pricing] Error removing referral discount:', e);
    }
  };

  const copyReferralCode = async (codeToCopy: string) => {
    if (!codeToCopy) return;
    try {
      await Clipboard.setStringAsync(codeToCopy);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert('Code Copied!', `Referral code "${codeToCopy}" has been copied to your clipboard.`);
    } catch (e) {
      console.warn('[Pricing] Error copying code:', e);
    }
  };

  // Query all active plans from DB / BFF
  const {
    data: allPlans = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<PricingPlan[]>({
    queryKey: ['ecosystem-pricing-plans-all'],
    queryFn: () => PricingService.getPlans('all'),
    staleTime: 60 * 1000,
  });

  const onRefresh = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Promise.all([refetch(), refreshSub(), refetchDiscount()]);
  };

  // GAP Pro Plans
  const gapProPlans = useMemo(() => {
    return allPlans
      .filter((p) => isGapProPlan(p))
      .sort((a, b) => a.amount - b.amount);
  }, [allPlans]);

  // Modular Plans for selected engine
  const currentModularPlans = useMemo(() => {
    return allPlans
      .filter((p) => {
        if (isGapProPlan(p)) return false;
        const name = (p.plan_name || '').toLowerCase();
        const label = (p.plan_label || '').toLowerCase();
        const isCrmPlan =
          p.category === 'crm' ||
          name.includes('crm') ||
          label.includes('crm') ||
          name.includes('extra_user') ||
          label.includes('extra seat');

        if (selectedEngine === 'calling') {
          return (p.category === 'calling' || p.category === 'voice') && !isCrmPlan;
        }
        if (selectedEngine === 'crm') {
          return isCrmPlan;
        }
        return p.category === selectedEngine;
      })
      .sort((a, b) => a.amount - b.amount);
  }, [allPlans, selectedEngine]);

  // Active displayed plans
  const displayedPlans = useMemo(() => {
    return activeTab === 'pro' ? gapProPlans : currentModularPlans;
  }, [activeTab, gapProPlans, currentModularPlans]);

  const selectedPlan = useMemo(() => {
    return displayedPlans.find((p) => p.id === selectedPlanId) || displayedPlans.find((p) => p.is_popular) || displayedPlans[0];
  }, [displayedPlans, selectedPlanId]);

  const selectedTheme = useMemo(() => {
    return selectedPlan ? getPlanTheme(selectedPlan) : { color: '#6C55C5' };
  }, [selectedPlan]);

  const currentTabThemeColor = useMemo(() => {
    if (activeTab === 'pro') return '#8B5CF6';
    const found = MODULAR_ENGINES.find((e) => e.key === selectedEngine);
    return found ? found.color : '#0284C7';
  }, [activeTab, selectedEngine]);

  const handleCheckout = (planToBuy?: PricingPlan) => {
    const plan = planToBuy || selectedPlan;
    if (!plan) return;

    if (isThisPlanActive(plan)) {
      Alert.alert(
        'Plan Already Active',
        `You already have an active subscription for ${plan.plan_label || plan.plan_name}.`
      );
      return;
    }

    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const isAddon = isAddonPlan(plan);
    const isVoicePlan =
      (plan.category === 'calling' ||
        plan.category === 'voice' ||
        plan.id.startsWith('calling') ||
        plan.id.startsWith('call_')) &&
      !plan.plan_name?.toLowerCase().includes('crm') &&
      !plan.plan_label?.toLowerCase().includes('crm');

    const theme = getPlanTheme(plan);
    const isPro = isGapProPlan(plan);

    // GAP Pro interval calculation with duration discounts
    if (isPro) {
      const proPricing = calculateGapProPricing(
        plan.amount,
        gapProInterval,
        hasReferralDiscount ? discountPercent : 0
      );
      const amountInRupees = proPricing.totalChargedRupees;
      const planDisplayName = `${plan.plan_label || plan.plan_name} (${proPricing.option.label})`;

      openRazorpayCheckout({
        amount: amountInRupees,
        currency: plan.currency || 'INR',
        product: 'ecosystem',
        planId: plan.id,
        planName: `GetAiPilot - ${planDisplayName}`,
        billingInterval: gapProInterval,
        description: `${planDisplayName} Subscription · ${proPricing.option.days} Days Quotas`,
        themeColor: theme.color,
        notes: {
          referral_code: hasReferralDiscount ? (appliedReferralCode || referralCodeInput || '') : '',
          discount_percent: hasReferralDiscount ? '5' : '0',
          discount_amount: hasReferralDiscount ? String(Math.round(proPricing.originalPeriodRupees * 0.05)) : '0',
        },
        onSuccess: async () => {
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }

          if (user?.id) {
            try {
              // 1. Reward flat ₹100 cash to referrer
              await checkAndCompleteReferralReward(user.id, plan.id, amountInRupees);

              // 2. If referral discount was applied, record in both tables:
              if (hasReferralDiscount) {
                const codeToSave = (appliedReferralCode || referralCodeInput || '').trim().toUpperCase();
                const savedRupees = Math.round(proPricing.originalPeriodRupees * 0.05);

                // Table 1: app_user_subscriptions (active user subscription profile)
                await supabase
                  .from('app_user_subscriptions')
                  .update({
                    referral_code: codeToSave,
                    discount_percent: 5,
                    has_referral_discount: true,
                  })
                  .eq('user_id', user.id);

                // Table 2: app_subscription_payments (latest payment transaction record)
                await supabase
                  .from('app_subscription_payments')
                  .update({
                    referral_code: codeToSave,
                    discount_percent: 5,
                    discount_amount: savedRupees,
                  })
                  .eq('user_id', user.id)
                  .order('charged_at', { ascending: false })
                  .limit(1);
              }
            } catch (refErr) {
              console.warn('[Pricing] Referral reward and table update notice:', refErr);
            }
          }

          Alert.alert(
            'Subscription Activated',
            `Your ${proPricing.option.label} subscription to ${planDisplayName} has been confirmed. Quotas are active in your workspace for ${proPricing.option.days} days.`,
            [{ text: 'Great!' }]
          );
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['platform-subscription'] }),
            queryClient.invalidateQueries({ queryKey: ['ecosystem-pricing-plans-all'] }),
            queryClient.invalidateQueries({ queryKey: ['active-referral-discount'] }),
            queryClient.invalidateQueries({ queryKey: ['social', 'entitlements'] }),
            queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
            queryClient.invalidateQueries({ queryKey: ['voice'] }),
            queryClient.invalidateQueries({ queryKey: ['voice', 'overview'] }),
            queryClient.invalidateQueries({ queryKey: ['voice', 'numbers'] }),
          ]);
        },
      });
      return;
    }

    const baseAmountInRupees = Math.round(plan.amount / 100);

    const amountInRupees = applyReferralDiscount(
      baseAmountInRupees,
      hasReferralDiscount,
    );

    const planDisplayName = plan.plan_label || plan.plan_name;



    // Standard modular plan checkout=

    // const amountInRupees = baseAmountInRupees;
    // const planDisplayName = plan.plan_label || plan.plan_name;


    const dur = (plan.duration || '').toLowerCase();
    const billingInterval: 'month' | 'quarterly' | 'six_months' | 'year' =
      dur.includes('year')
        ? 'year'
        : dur.includes('quarter')
          ? 'quarterly'
          : dur.includes('6')
            ? 'six_months'
            : 'month';

    openRazorpayCheckout({
      amount: amountInRupees,
      currency: plan.currency || 'INR',
      product: isVoicePlan ? 'calling' : plan.category || 'ecosystem',
      planId: plan.id,
      planName: `GetAiPilot - ${planDisplayName}`,
      billingInterval,
      description: plan.description || `${planDisplayName} Subscription`,
      themeColor: theme.color,
      notes: {
        referral_code: hasReferralDiscount ? (appliedReferralCode || referralCodeInput || '') : '',
        discount_percent: hasReferralDiscount ? '5' : '0',
        discount_amount: hasReferralDiscount ? String(Math.round(baseAmountInRupees * 0.05)) : '0',
      },
      onSuccess: async () => {
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        if (user?.id && hasReferralDiscount) {
          try {
            const codeToSave = (appliedReferralCode || referralCodeInput || '').trim().toUpperCase();
            const savedRupees = Math.round(baseAmountInRupees * 0.05);

            // Table 1: app_user_subscriptions (active user subscription profile)
            await supabase
              .from('app_user_subscriptions')
              .update({
                referral_code: codeToSave,
                discount_percent: 5,
                has_referral_discount: true,
              })
              .eq('user_id', user.id);

            // Table 2: app_subscription_payments (latest payment transaction record)
            await supabase
              .from('app_subscription_payments')
              .update({
                referral_code: codeToSave,
                discount_percent: 5,
                discount_amount: savedRupees,
              })
              .eq('user_id', user.id)
              .order('charged_at', { ascending: false })
              .limit(1);
          } catch (refErr) {
            console.warn('[Pricing] Modular subscription referral update notice:', refErr);
          }
        }

        Alert.alert(
          'Subscription Activated',
          `Your subscription to ${planDisplayName} has been confirmed. Quotas are active in your workspace.`,
          [{ text: 'Great!' }]
        );
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['platform-subscription'] }),
          queryClient.invalidateQueries({ queryKey: ['ecosystem-pricing-plans-all'] }),
          queryClient.invalidateQueries({ queryKey: ['active-referral-discount'] }),
          queryClient.invalidateQueries({ queryKey: ['social', 'entitlements'] }),
          queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
          queryClient.invalidateQueries({ queryKey: ['voice'] }),
          queryClient.invalidateQueries({ queryKey: ['voice', 'overview'] }),
          queryClient.invalidateQueries({ queryKey: ['voice', 'numbers'] }),
        ]);
      },
    });
  };

  return (
    <AppScreen safeArea={false} backgroundColor={isDark ? '#0F172A' : '#F8FAFC'}>
      <AppTopBar
        title="Plans"
        showBack={true}
        onBackPress={handleBack}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={currentTabThemeColor}
          />
        }
      >
        {/* Title Header matching ProductUI */}
        <ProductHeading
          title={"Simple, transparent\npricing."}
          description="Choose the perfect plan for your business. Upgrade or switch engines anytime."
        />

        {/* Active Subscription Banner if user already has an active subscription */}
        {isSubActive && (
          <View
            style={{
              backgroundColor: colors.mint,
              borderRadius: 24,
              padding: 18,
              marginBottom: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: colors.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="shield-checkmark" size={22} color="#10B981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                  Current Plan
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text, marginTop: 2 }}>
                  {planLabel || 'GAP Pro'}
                </Text>
              </View>
            </View>
            <View style={{ backgroundColor: '#10B981', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.6 }}>ACTIVE</Text>
            </View>
          </View>
        )}

        {/* Top Segmented Switcher */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.card,
            borderRadius: 30,
            padding: 4,
            marginBottom: 16,
          }}
        >
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveTab('pro');
            }}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: activeTab === 'pro' ? colors.buttonPrimary : 'transparent',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: activeTab === 'pro' ? '600' : '500',
                color: activeTab === 'pro' ? colors.buttonPrimaryForeground : colors.textSecondary,
              }}
            >
              All-in-One Pro
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveTab('modular');
            }}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: activeTab === 'modular' ? colors.buttonPrimary : 'transparent',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: activeTab === 'modular' ? '600' : '500',
                color: activeTab === 'modular' ? colors.buttonPrimaryForeground : colors.textSecondary,
              }}
            >
              Single Engines
            </Text>
          </Pressable>
        </View>

        {/* Sub-Filters: Interval Cadence for Pro, or Engine Chips for Modular */}
        {activeTab === 'pro' ? (
          <View style={{ marginBottom: 16 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingRight: 16 }}
            >
              {GAP_PRO_INTERVALS.map((inv) => {
                const isSelected = gapProInterval === inv.key;
                return (
                  <Pressable
                    key={inv.key}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setGapProInterval(inv.key);
                    }}
                    style={{
                      paddingHorizontal: 13,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(139, 92, 246, 0.22)'
                          : colors.lavender
                        : colors.card,
                      borderWidth: 1,
                      borderColor: isSelected
                        ? isDark
                          ? 'rgba(167, 139, 250, 0.5)'
                          : colors.accent
                        : isDark
                          ? 'rgba(255,255,255,0.08)'
                          : 'transparent',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: isSelected ? '600' : '500',
                        color: isSelected ? colors.accent : colors.textSecondary,
                      }}
                    >
                      {inv.label}
                    </Text>
                    {Boolean(inv.badge) && (
                      <View
                        style={{
                          backgroundColor: isSelected ? colors.accent : (isDark ? '#334155' : '#E2E8F0'),
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 10,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9,
                            fontWeight: '700',
                            color: isSelected ? '#FFFFFF' : colors.textSecondary,
                          }}
                        >
                          {inv.badge}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : (
          <View style={{ marginBottom: 16 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {MODULAR_ENGINES.map((eng) => {
                const isSelected = selectedEngine === eng.key;
                return (
                  <Pressable
                    key={eng.key}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedEngine(eng.key);
                    }}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 9,
                      borderRadius: 20,
                      backgroundColor: isSelected ? colors.lavender : colors.card,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <Ionicons
                      name={eng.icon}
                      size={15}
                      color={isSelected ? colors.accent : colors.textSecondary}
                    />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: isSelected ? '600' : '500',
                        color: isSelected ? colors.accent : colors.textSecondary,
                      }}
                    >
                      {eng.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* LOADING STATE */}
        {isLoading ? (
          <View className="py-16 items-center gap-3">
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              Loading verified packages...
            </Text>
          </View>
        ) : displayedPlans.length === 0 ? (
          <ProductEmpty
            title="No plans available"
            description="Switch tabs or refresh to load verified plans."
            action="Refresh"
            onAction={onRefresh}
          />
        ) : (
          /* PLAN CARDS LIST */
          <View className="gap-3.5 my-1">
            {displayedPlans.map((plan) => {
              const isSelected = plan.id === selectedPlan?.id;
              const isPro = isGapProPlan(plan);
              const isAddon = isAddonPlan(plan);
              const isPopular = Boolean(plan.is_popular);
              const theme = getPlanTheme(plan);

              // Pro Interval Calculations
              const proPricing = isPro
                ? calculateGapProPricing(
                  plan.amount,
                  gapProInterval,
                  hasReferralDiscount ? discountPercent : 0
                )
                : null;

              const baseAmountInRupees = Math.round(plan.amount / 100);
              //  const isEligibleForDiscount = hasReferralDiscount;
              const isEligibleForDiscount = hasReferralDiscount && isPro;
              const discountedPriceRupees = isEligibleForDiscount
                ? Math.max(1, Math.round(baseAmountInRupees * (1 - discountPercent / 100)))
                : baseAmountInRupees;

              const formattedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.baseMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(
                    applyReferralDiscount(
                      Math.round(plan.amount / 100),
                      hasReferralDiscount,
                    ) * 100,
                    plan.currency,
                  )

              const formattedDiscountedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.finalMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(
                    applyReferralDiscount(
                      Math.round(plan.amount / 100),
                      hasReferralDiscount,
                    ) * 100,
                    plan.currency,
                  )

              const formattedDuration = isPro
                ? '/mo'
                : PricingService.formatDuration(plan.duration || 'monthly');

              // Features to display on selected card
              const featuresToShow =
                Array.isArray(plan.features) && plan.features.length > 0
                  ? plan.features.slice(0, 4)
                  : [
                    isPro ? 'All 5 AI Engines Included' : `${plan.plan_label} Quotas`,
                    Boolean(plan.included_call_minutes)
                      ? `${plan.included_call_minutes} AI Calling Minutes`
                      : 'Unlimited bot automation',
                    Boolean(plan.included_numbers)
                      ? `${plan.included_numbers} Virtual Dedicated Line`
                      : 'Instant priority cloud server',
                  ];

              /* ----------------------------------------------------------------- */
              /* STATE 1: SELECTED CARD                                             */
              /* ----------------------------------------------------------------- */
              if (isSelected) {
                return (
                  <Pressable
                    key={plan.id}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedPlanId(plan.id);
                    }}
                    className="rounded-3xl p-5 border-2 shadow-sm"
                    style={{
                      backgroundColor: isDark ? theme.darkBg : theme.lightBg,
                      borderColor: theme.color,
                    }}
                  >
                    {/* Top Row: Title + Badge + Arrow + Check */}
                    <View className="flex-row items-center justify-between mb-3.5">
                      <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                        <Text
                          className="text-[17px] font-medium tracking-tight"
                          style={{ color: colors.text }}
                        >
                          {plan.plan_label || plan.plan_name}
                        </Text>

                        {isPopular ? (
                          <View
                            className="px-2.5 py-0.5 rounded-full"
                            style={{ backgroundColor: colors.buttonPrimary }}>
                            <Text className="text-[9px] font-medium text-white">
                              MOST POPULAR
                            </Text>
                          </View>
                        ) : isPro ? (
                          <View
                            className="px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: isDark
                                ? 'rgba(167, 139, 250, 0.2)'
                                : `${theme.color}25`,
                            }}
                          >
                            <Text
                              className="text-[9px] font-bold"
                              style={{ color: isDark ? '#C4B5FD' : theme.color }}
                            >
                              BEST VALUE
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            openDetailModal(plan);
                          }}
                          className="w-8 h-8 rounded-full items-center justify-center active:scale-95"
                          style={{ backgroundColor: colors.buttonPrimary }}
                        >
                          <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                        </Pressable>
                        <View
                          className="w-7 h-7 rounded-full items-center justify-center"
                          style={{ backgroundColor: theme.color }}
                        >
                          <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                        </View>
                      </View>
                    </View>

                    {/* Middle Row: Features on Left, Large Price on Right */}
                    <View className="flex-row items-center justify-between gap-3">
                      <View className="flex-1 gap-2">
                        {featuresToShow.map((feat, fIdx) => (
                          <View key={fIdx} className="flex-row items-center gap-2">
                            <View
                              className="w-4 h-4 rounded-full items-center justify-center"
                              style={{
                                backgroundColor: isDark
                                  ? 'rgba(167, 139, 250, 0.22)'
                                  : `${theme.color}25`,
                              }}
                            >
                              <Ionicons
                                name="checkmark"
                                size={10}
                                color={isDark ? '#C4B5FD' : theme.color}
                              />
                            </View>
                            <Text
                              className="text-xs font-semibold"
                              style={{ color: colors.text }}
                              numberOfLines={1}
                            >
                              {feat}
                            </Text>
                          </View>
                        ))}
                      </View>

                      <View className="items-end pl-2">
                        {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount) ? (
                          <View className="items-end">
                            <Text
                              className="text-2xl font-medium tracking-tight"
                              style={{ color: colors.text }}
                            >
                              {formattedDiscountedPrice}
                            </Text>
                            <Text
                              className="text-xs line-through font-semibold"
                              style={{ color: colors.textMuted }}
                            >
                              {formattedPrice}
                            </Text>
                          </View>
                        ) : (
                          <Text
                            className="text-2xl font-medium tracking-tight"
                            style={{ color: colors.text }}
                          >
                            {formattedPrice}
                          </Text>
                        )}
                        <Text
                          className="text-[11px] font-bold mt-0.5"
                          style={{ color: isDark ? '#C4B5FD' : theme.color }}
                        >
                          {isAddon ? '/30 days' : formattedDuration}
                        </Text>
                      </View>
                    </View>

                    {/* Bottom Billing Note if discounted */}
                    {isPro && proPricing && proPricing.option.discountPercent > 0 && (
                      <View
                        className="mt-3.5 pt-2.5 border-t flex-row items-center justify-between"
                        style={{ borderTopColor: `${theme.color}30` }}
                      >
                        <Text className="text-[11px] font-bold" style={{ color: theme.color }}>
                          Total ₹{proPricing.totalChargedRupees.toLocaleString('en-IN')} for {proPricing.option.months} mos
                        </Text>
                        <Text className="text-[10px] font-medium text-emerald-500">
                          Save ₹{proPricing.totalSavedRupees.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    )}

                    {/* Direct 1-Tap Razorpay Button on Card */}
                    {isThisPlanActive(plan) ? (
                      <View
                        className="mt-3.5 py-3 px-4 rounded-2xl items-center justify-center border"
                        style={{
                          backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.08)',
                          borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.25)',
                        }}
                      >
                        <View className="flex-row items-center gap-1.5">
                          <Ionicons name="checkmark-circle" size={15} color="#10B981" />
                          <Text className="text-emerald-500 text-xs font-black tracking-wider">
                            ACTIVE CURRENT PLAN
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleCheckout(plan);
                        }}
                        className="mt-3.5 py-3 rounded-2xl items-center justify-center flex-row gap-2 active:opacity-90 shadow-sm"
                        style={{ backgroundColor: theme.color }}
                      >
                        <Ionicons name="card-outline" size={15} color="#FFFFFF" />
                        <Text className="text-white text-xs font-black tracking-wider">
                          PAY WITH RAZORPAY
                        </Text>
                      </Pressable>
                    )}
                  </Pressable>
                );
              }

              /* ----------------------------------------------------------------- */
              /* STATE 2: UNSELECTED CARD                                           */
              /* ----------------------------------------------------------------- */
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedPlanId(plan.id);
                  }}
                  className="rounded-2xl p-4 border flex-row items-center justify-between shadow-sm active:opacity-85"
                  style={{
                    backgroundColor: isDark ? '#1D1A27' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                  }}
                >
                  {/* Left: Dynamic Colored Ring Indicator + Title & Subtitle */}
                  <View className="flex-row items-center gap-3.5 flex-1 min-w-0 mr-2">
                    <View
                      className="w-5 h-5 rounded-full border-2 items-center justify-center"
                      style={{ borderColor: theme.color }}
                    />

                    <View className="flex-1 min-w-0">
                      <View className="flex-row items-center gap-2">
                        <Text
                          className="text-[15px] font-extrabold tracking-tight"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {plan.plan_label || plan.plan_name}
                        </Text>
                        {isThisPlanActive(plan) && (
                          <View className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                            <Text className="text-[9px] font-black text-emerald-500 tracking-wider">
                              ACTIVE
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        className="text-[11.5px] mt-0.5"
                        style={{ color: colors.textMuted }}
                        numberOfLines={1}
                      >
                        {plan.description || (isPro ? 'All-in-One VIP Suite' : `${theme.badge} Module`)}
                      </Text>
                    </View>
                  </View>

                  {/* Right: Price + Chevron Button */}
                  <View className="flex-row items-center gap-3">
                    <View className="items-end">
                      <Text
                        className="text-lg font-medium tracking-tight"
                        style={{ color: colors.text }}
                      >
                        {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount)
                          ? formattedDiscountedPrice
                          : formattedPrice}
                      </Text>
                      <Text className="text-[9.5px] font-medium" style={{ color: colors.textMuted }}>
                        {isAddon ? '/30-day' : formattedDuration}
                      </Text>
                    </View>

                    <View
                      className="w-7 h-7 rounded-full items-center justify-center"
                      style={{ backgroundColor: `${theme.color}15` }}
                    >
                      <Ionicons
                        name="chevron-forward"
                        size={15}
                        color={theme.color}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating Bottom Sticky CTA Button */}
      <View
        className="px-5 py-3 border-t"
        style={{
          backgroundColor: isDark ? '#14131B' : '#FFFFFF',
          borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
        }}
      >
        {selectedPlan && isThisPlanActive(selectedPlan) ? (
          <View
            className="w-full py-3 rounded-2xl items-center justify-center flex-col gap-0.5 border"
            style={{
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
              borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
            }}
          >
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text className="text-emerald-500 text-[14px] font-black tracking-wide">
                Current Plan is Active
              </Text>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => handleCheckout()}
            disabled={!selectedPlan}
            className="w-full py-3.5 rounded-2xl items-center justify-center flex-col gap-0.5 active:opacity-90 shadow-md"
            style={{
              backgroundColor: colors.buttonPrimary,
              shadowColor: selectedTheme.color,
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <View className="flex-row items-center gap-2">
              <Text className="text-[15px] font-medium" style={{ color: colors.buttonPrimaryForeground }}>
                {selectedPlan
                  ? `Continue to Purchase · ${isGapProPlan(selectedPlan)
                    ? PricingService.formatPrice(
                      calculateGapProPricing(
                        selectedPlan.amount,
                        gapProInterval,
                        hasReferralDiscount ? discountPercent : 0
                      ).totalChargedRupees * 100,
                      selectedPlan.currency
                    )
                    : PricingService.formatPrice(
                      applyReferralDiscount(
                        Math.round(selectedPlan.amount / 100),
                        hasReferralDiscount,
                      ) * 100,
                      selectedPlan.currency,
                    )
                  }`
                  : 'Continue to Purchase'}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </View>
            <View className="flex-row items-center gap-1 opacity-90">
              <Ionicons name="shield-checkmark" size={10} color="#FFFFFF" />
              <Text className="text-[10px] font-bold text-white tracking-wider">
                RAZORPAY SECURE SDK · UPI & CARDS
              </Text>
            </View>
          </Pressable>
        )}
      </View>

      {/* ========================================================================= */}
      {/* DETAIL MODAL / SHEET                                                      */}
      {/* ========================================================================= */}
      <Modal
        visible={Boolean(detailModalPlan)}
        animationType={reducedMotion ? 'none' : 'fade'}
        transparent={true}
        onRequestClose={() => setDetailModalPlan(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View
            style={{
              flex: 1,
              marginTop: 80,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              paddingHorizontal: 20,
              paddingTop: 20,
            }}
          >
            {detailModalPlan && (() => {
              const plan = detailModalPlan;
              const theme = getPlanTheme(plan);
              const isPro = isGapProPlan(plan);
              const proPricing = isPro
                ? calculateGapProPricing(
                  plan.amount,
                  gapProInterval,
                  hasReferralDiscount ? discountPercent : 0
                )
                : null;

              const baseAmountInRupees = Math.round(plan.amount / 100);
              const isEligibleForDiscount = hasReferralDiscount && isPro;
              const discountedPriceRupees = isEligibleForDiscount
                ? Math.max(1, Math.round(baseAmountInRupees * (1 - discountPercent / 100)))
                : baseAmountInRupees;

              const formattedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.baseMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(plan.amount, plan.currency);

              const formattedDiscountedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.finalMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(discountedPriceRupees * 100, plan.currency);

              const finalChargedRupees = isPro && proPricing
                ? proPricing.totalChargedRupees
                : discountedPriceRupees;

              return (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3 flex-1 mr-2">
                      <View
                        className="w-12 h-12 rounded-2xl items-center justify-center"
                        style={{ backgroundColor: `${theme.color}20` }}
                      >
                        <Ionicons name={theme.icon} size={24} color={theme.color} />
                      </View>
                      <View className="flex-1">
                        <Text
                          className="text-lg font-medium tracking-tight"
                          style={{ color: colors.text }}
                        >
                          {plan.plan_label || plan.plan_name}
                        </Text>
                        <View className="flex-row items-center gap-1.5 mt-0.5">
                          <View
                            className="px-2 py-0.5 rounded-md"
                            style={{ backgroundColor: `${theme.color}15` }}
                          >
                            <Text
                              className="text-[10px] font-medium"
                              style={{ color: theme.color }}
                            >
                              {theme.badge}
                            </Text>
                          </View>
                          {plan.is_popular && (
                            <View className="px-2 py-0.5 rounded-md bg-[#F59E0B]">
                              <Text className="text-[9.5px] font-medium text-white">
                                POPULAR
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>

                    <Pressable
                      onPress={() => setDetailModalPlan(null)}
                      className="w-8 h-8 rounded-full items-center justify-center"
                      style={{ backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }}
                    >
                      <Ionicons name="close" size={18} color={colors.text} />
                    </Pressable>
                  </View>

                  {/* Price & Billing Summary Box */}
                  <View
                    className="p-4 rounded-2xl border"
                    style={{
                      backgroundColor: isDark ? theme.darkBg : theme.lightBg,
                      borderColor: `${theme.color}40`,
                    }}
                  >
                    <View className="flex-row items-baseline justify-between mb-1">
                      <View className="flex-row items-baseline gap-2">
                        <Text
                          className="text-3xl font-medium"
                          style={{ color: colors.text }}
                        >
                          {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount)
                            ? formattedDiscountedPrice
                            : formattedPrice}
                        </Text>
                        {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount) && (
                          <Text
                            className="text-base line-through font-semibold"
                            style={{ color: colors.textMuted }}
                          >
                            {formattedPrice}
                          </Text>
                        )}
                        <Text
                          className="text-xs font-bold"
                          style={{ color: theme.color }}
                        >
                          {isPro ? '/month' : `/${plan.duration || 'monthly'}`}
                        </Text>
                      </View>

                      {isPro && proPricing && proPricing.option.discountPercent > 0 && (
                        <View className="px-2.5 py-1 rounded-full bg-emerald-500">
                          <Text className="text-[10px] font-medium text-white">
                            SAVE {proPricing.option.discountPercent}%
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text
                      className="text-xs font-semibold mt-1"
                      style={{ color: colors.textSecondary }}
                    >
                      {isPro && proPricing
                        ? gapProInterval === 'month'
                          ? 'Billed monthly • 30-day renewal cycle'
                          : `Total ₹${proPricing.totalChargedRupees.toLocaleString('en-IN')} billed for ${proPricing.option.months} months (₹${proPricing.totalSavedRupees.toLocaleString('en-IN')} saved)`
                        : plan.billing_note || plan.description || 'Production-grade workspace quotas.'}
                    </Text>
                  </View>

                  {/* Quotas Overview Pills */}
                  {(Boolean(plan.included_call_minutes) ||
                    Boolean(plan.included_numbers) ||
                    Boolean(plan.included_channels)) && (
                      <View className="gap-2">
                        <Text
                          className="text-[11px] font-medium"
                          style={{ color: colors.textMuted }}
                        >
                          RESOURCE QUOTAS
                        </Text>
                        <View className="flex-row flex-wrap gap-2">
                          {Boolean(plan.included_call_minutes) && (
                            <View
                              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border"
                              style={{
                                backgroundColor: isDark ? 'rgba(168, 85, 247, 0.15)' : '#FAF5FF',
                                borderColor: 'rgba(168, 85, 247, 0.3)',
                              }}
                            >
                              <Ionicons name="mic" size={13} color="#A855F7" />
                              <Text className="text-xs font-bold text-[#A855F7]">
                                {plan.included_call_minutes} AI Calling Minutes
                              </Text>
                            </View>
                          )}

                          {Boolean(plan.included_numbers) && (
                            <View
                              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border"
                              style={{
                                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#F0FDF4',
                                borderColor: 'rgba(16, 185, 129, 0.3)',
                              }}
                            >
                              <Ionicons name="call" size={13} color="#10B981" />
                              <Text className="text-xs font-bold text-[#10B981]">
                                {plan.included_numbers} Dedicated Virtual Line
                              </Text>
                            </View>
                          )}

                          {Boolean(plan.included_channels) && (
                            <View
                              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border"
                              style={{
                                backgroundColor: isDark ? 'rgba(236, 72, 153, 0.15)' : '#FDF2F8',
                                borderColor: 'rgba(236, 72, 153, 0.3)',
                              }}
                            >
                              <Ionicons name="share-social" size={13} color="#EC4899" />
                              <Text className="text-xs font-bold text-[#EC4899]">
                                {plan.included_channels} Connected Channels
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}

                  {/* Complete Features Checklist */}
                  <View className="gap-2.5">
                    <Text
                      className="text-[11px] font-medium"
                      style={{ color: colors.textMuted }}
                    >
                      ALL INCLUDED CAPABILITIES
                    </Text>
                    {(Array.isArray(plan.features) && plan.features.length > 0
                      ? plan.features
                      : [
                        'Instant workspace activation',
                        'Automated cloud API access',
                        '24/7 autonomous monitoring',
                        'GST invoice delivery via email',
                      ]
                    ).map((feat, idx) => (
                      <View key={idx} className="flex-row items-start gap-2.5">
                        <View
                          className="w-5 h-5 rounded-full items-center justify-center mt-0.5"
                          style={{ backgroundColor: `${theme.color}25` }}
                        >
                          <Ionicons name="checkmark" size={12} color={theme.color} />
                        </View>
                        <Text
                          className="text-[13px] font-semibold leading-5 flex-1"
                          style={{ color: colors.text }}
                        >
                          {feat}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Purchase Button Inside Modal */}
                  <Pressable
                    onPress={() => {
                      setDetailModalPlan(null);
                      handleCheckout(plan);
                    }}
                    className="w-full py-3.5 rounded-2xl items-center justify-center flex-col gap-0.5 active:opacity-90 shadow-lg mt-2"
                    style={{
                      backgroundColor: colors.buttonPrimary,
                      shadowColor: theme.color,
                      shadowOpacity: 0.4,
                      shadowRadius: 10,
                      elevation: 5,
                    }}
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="text-[15px] font-medium" style={{ color: colors.buttonPrimaryForeground }}>
                        Purchase Plan · ₹{finalChargedRupees.toLocaleString('en-IN')}
                      </Text>
                      <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                    </View>
                    <View className="flex-row items-center gap-1 opacity-90">
                      <Ionicons name="shield-checkmark" size={10} color="#FFFFFF" />
                      <Text className="text-[10px] font-medium" style={{ color: colors.buttonPrimaryForeground }}>
                        PAY VIA RAZORPAY SDK
                      </Text>
                    </View>
                  </Pressable>
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 10,
  },
});