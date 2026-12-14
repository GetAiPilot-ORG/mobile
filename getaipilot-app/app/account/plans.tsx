import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ProductEmpty, useProductPalette } from "@/components/ProductUI";
import { getColors, useTheme } from '@/theme';
import { HOME_CONTRAST_COLORS, HOME_RADIUS, HOME_SPACING } from '@/theme/homeTokens';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from '@/utils/haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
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
}

const MODULAR_ENGINES: EngineMeta[] = [
  { key: 'calling', label: 'Voice AI', icon: 'call-outline', color: '#A855F7' },
  { key: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp', color: '#10B981' },
  { key: 'telegram', label: 'Telegram', icon: 'paper-plane-outline', color: '#0284C7' },
  { key: 'crm', label: 'Smart CRM', icon: 'people-outline', color: '#F59E0B' },
  { key: 'social', label: 'Social Pilot', icon: 'share-social-outline', color: '#EC4899' },
];

/**
 * Returns icon, badge, and subtle category accent tokens for any given plan
 */
function getPlanTheme(plan: PricingPlan) {
  if (isGapProPlan(plan)) {
    return {
      color: '#111111',
      darkAccent: '#FFFFFF',
      badge: 'ALL-IN-ONE VIP',
      icon: 'diamond' as keyof typeof Ionicons.glyphMap,
    };
  }

  const cat = (plan.category || '').toLowerCase();
  const name = (plan.plan_name || '').toLowerCase();
  const label = (plan.plan_label || '').toLowerCase();

  if (cat === 'crm' || name.includes('crm') || label.includes('crm') || name.includes('extra_user') || label.includes('extra seat')) {
    return {
      color: '#D97706',
      darkAccent: '#FBBF24',
      badge: 'SMART CRM',
      icon: 'people' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'calling' || cat === 'voice' || (isAddonPlan(plan) && !name.includes('crm') && !label.includes('crm'))) {
    return {
      color: '#7C3AED',
      darkAccent: '#C084FC',
      badge: 'VOICE AGENTS',
      icon: 'call' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'whatsapp') {
    return {
      color: '#059669',
      darkAccent: '#34D399',
      badge: 'META CLOUD API',
      icon: 'logo-whatsapp' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'telegram') {
    return {
      color: '#0284C7',
      darkAccent: '#38BDF8',
      badge: 'TELEGRAM HUB',
      icon: 'paper-plane' as keyof typeof Ionicons.glyphMap,
    };
  }
  if (cat === 'social') {
    return {
      color: '#DB2777',
      darkAccent: '#F472B6',
      badge: 'OMNICHANNEL',
      icon: 'share-social' as keyof typeof Ionicons.glyphMap,
    };
  }

  return {
    color: '#0284C7',
    darkAccent: '#38BDF8',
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
  const appColors = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const colors = useProductPalette();
  const contrast = HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();
  const { openRazorpayCheckout } = useRazorpay();
  const params = useLocalSearchParams<{ category?: string; ref?: string; referral?: string }>();

  // Subtle floating animation for the 3D Crown artwork (matches Home & Profile)
  const crownFloatAnim = useRef(new Animated.Value(0)).current;
  const crownTiltAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(crownFloatAnim, {
            toValue: -6,
            duration: 2400,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(crownTiltAnim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(crownFloatAnim, {
            toValue: 2,
            duration: 2400,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(crownTiltAnim, {
            toValue: -1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [crownFloatAnim, crownTiltAnim, reducedMotion]);

  const crownRotateDeg = crownTiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-3deg', '3deg'],
  });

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
    activePlans = [],
    subscriptionStatus,
    expiresAt,
    refresh: refreshSub,
  } = usePlatformSubscription();

  const isThisPlanActive = useMemo(() => {
    const normalize = (s?: string | null) =>
      (s || '')
        .toLowerCase()
        .replace(/getaipilot\s*-\s*/gi, '')
        .trim();

    const activeEntries =
      activePlans.length > 0
        ? activePlans
        : activePlanId || planLabel
          ? [{ planId: activePlanId || '', planLabel: planLabel || '', expiresAt: null }]
          : [];

    const getGapTier = (s: string): 'core' | 'pro' | 'max' | 'enterprise' | 'scale' | null => {
      if (/\bgap[_\s-]*max\b|\ball[_\s-]*in[_\s-]*one[_\s-]*max\b/.test(s)) return 'max';
      if (/\bgap[_\s-]*pro\b|\ball[_\s-]*in[_\s-]*one[_\s-]*pro\b/.test(s)) return 'pro';
      if (/\bgap[_\s-]*core\b|\ball[_\s-]*in[_\s-]*one[_\s-]*bundle\b/.test(s)) return 'core';
      if (/\bgap[_\s-]*enterprise\b/.test(s)) return 'enterprise';
      if (/\bgap[_\s-]*scale\b/.test(s)) return 'scale';
      return null;
    };

    return (plan: PricingPlan): boolean => {
      if (!isSubActive || activeEntries.length === 0) return false;

      const planIdLower = (plan.id || '').toLowerCase().trim();
      const planNameLower = (plan.plan_name || '').toLowerCase().trim();
      const planLabelLower = (plan.plan_label || '').toLowerCase().trim();
      const normCardId = normalize(plan.id);
      const normCardName = normalize(plan.plan_name);
      const normCardLabel = normalize(plan.plan_label);
      const cardCombined = `${planIdLower} ${planNameLower} ${planLabelLower}`;
      const cardTier = getGapTier(cardCombined);

      const isCardPro =
        Boolean(cardTier) ||
        planIdLower.includes('all_in_one') ||
        planNameLower.includes('all_in_one') ||
        planLabelLower.includes('all-in-one');

      return activeEntries.some((entry) => {
        const entryIdLower = (entry.planId || '').toLowerCase().trim();
        const entryLabelLower = (entry.planLabel || '').toLowerCase().trim();
        const normEntryId = normalize(entry.planId);
        const normEntryLabel = normalize(entry.planLabel);
        const entryCombined = `${entryIdLower} ${entryLabelLower}`;
        const entryTier = getGapTier(entryCombined);

        // If either side specifies a concrete GAP tier (Core, Pro, Max, Scale, Enterprise),
        // they must match that exact tier — never treat GAP Core as GAP Max.
        if (cardTier && entryTier) {
          return cardTier === entryTier;
        }
        if ((cardTier && !entryTier) || (!cardTier && entryTier)) {
          // Only allow exact ID match if one side has an explicit tier and the other doesn't
          return Boolean(
            (entryIdLower && (planIdLower === entryIdLower || planNameLower === entryIdLower)) ||
            (entryLabelLower && (planLabelLower === entryLabelLower || planNameLower === entryLabelLower))
          );
        }

        // 1. Direct match on plan_id, plan_name or label
        if (
          (entryIdLower && (planIdLower === entryIdLower || planNameLower === entryIdLower)) ||
          (entryLabelLower && (planLabelLower === entryLabelLower || planNameLower === entryLabelLower)) ||
          (normEntryId && (normCardId === normEntryId || normCardName === normEntryId || normCardLabel === normEntryId)) ||
          (normEntryLabel && (normCardLabel === normEntryLabel || normCardName === normEntryLabel))
        ) {
          return true;
        }

        // 2. Legacy untiered All-in-One plans
        const isEntryLegacyAllInOne =
          entryIdLower.includes('all_in_one') ||
          entryLabelLower.includes('all-in-one');

        if (isCardPro && isEntryLegacyAllInOne) {
          return true;
        }

        // 3. Substring match for modular engine plans
        if (
          normEntryId.length >= 4 &&
          (normCardId.includes(normEntryId) ||
            normEntryId.includes(normCardId) ||
            (normCardName.length >= 4 && (normCardName.includes(normEntryId) || normEntryId.includes(normCardName))))
        ) {
          return true;
        }

        return false;
      });
    };
  }, [isSubActive, activePlans, activePlanId, planLabel]);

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
    return (
      displayedPlans.find((p) => p.id === selectedPlanId) ||
      displayedPlans.find((p) => isThisPlanActive(p)) ||
      displayedPlans.find((p) => p.is_popular) ||
      displayedPlans[0]
    );
  }, [displayedPlans, selectedPlanId, isThisPlanActive]);

  const currentTabThemeColor = appColors.buttonPrimary;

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
        themeColor: appColors.buttonPrimary,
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
      themeColor: appColors.buttonPrimary,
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

  const pageBg = appColors.background;
  const cardSurface = isDark ? '#121215' : '#FFFFFF';
  const surfaceBorder = appColors.cardBorder;
  const mutedChipBg = isDark ? '#18181C' : '#F6F7F9';
  const primaryBtnBg = appColors.buttonPrimary;
  const primaryBtnFg = appColors.buttonPrimaryForeground;
  const primaryBtnSubFg = isDark ? 'rgba(0,0,0,0.72)' : 'rgba(255,255,255,0.85)';
  const accentViolet = isDark ? '#FFFFFF' : '#000000';

  const cardBoxShadow = Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.52 : 0.12,
      shadowRadius: 14,
    },
    android: {
      elevation: isDark ? 10 : 6,
      shadowColor: '#000000',
    },
    web: {
      boxShadow: isDark
        ? '0 6px 22px rgba(0, 0, 0, 0.52)'
        : '0 6px 18px rgba(0, 0, 0, 0.10)',
    } as ViewStyle,
    default: {},
  });

  return (
    <AppScreen safeArea={false} backgroundColor={pageBg}>
      <AppTopBar
        title="Plans"
        showBack={true}
        onBackPress={handleBack}
      />

      <ScrollView
        style={{ flex: 1, backgroundColor: pageBg }}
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
        {/* ─── 1. 3D HERO BANNER (Matches Home & Profile Aesthetics) ─────────── */}
        <View style={[styles.cardShadowWrapper, { backgroundColor: cardSurface }, cardBoxShadow]}>
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: cardSurface,
              },
            ]}
          >
            <LinearGradient
              colors={
                isDark
                  ? (['#121215', '#18181C'] as const)
                  : (['#FFFFFF', '#FFFFFF'] as const)
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Top Specular Glass Reflection */}
            <LinearGradient
              colors={
                isDark
                  ? (['rgba(255, 255, 255, 0.06)', 'transparent'] as const)
                  : (['rgba(255, 255, 255, 0.45)', 'transparent'] as const)
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 0.7, y: 0.55 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* Subtle Ambient Aura */}
            <View
              style={[
                styles.heroAmbientGlow,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.03)'
                    : 'rgba(0, 0, 0, 0.025)',
                },
              ]}
              pointerEvents="none"
            />

            <View style={styles.heroContentRow}>
              <View style={styles.heroTextCol}>
                {/* Top Pill Tag */}
                <View
                  style={[
                    styles.heroPillTag,
                    {
                      backgroundColor: mutedChipBg,
                      borderColor: surfaceBorder,
                    },
                  ]}
                >
                  <Text style={[styles.heroPillTagText, { color: appColors.textPrimary }]}>
                    ✦ GETAIPILOT PLANS
                  </Text>
                </View>

                <Text style={[styles.heroTitle, { color: appColors.textPrimary }]}>
                  Simple, transparent{"\n"}pricing.
                </Text>
                <Text style={[styles.heroSubtitle, { color: appColors.textSecondary }]}>
                  Choose the perfect plan for your business. Upgrade or switch engines anytime.
                </Text>

                {/* Compact Current Tier Indicator Pill */}
                <View
                  style={[
                    styles.heroCurrentTierPill,
                    {
                      backgroundColor: mutedChipBg,
                      borderColor: isSubActive
                        ? 'rgba(16, 185, 129, 0.45)'
                        : surfaceBorder,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: isSubActive ? '#10B981' : primaryBtnBg },
                    ]}
                  />
                  <Text style={[styles.heroCurrentTierText, { color: appColors.textPrimary }]}>
                    {isSubActive
                      ? activePlans.length > 1
                        ? `${activePlans.length} Plans Active`
                        : `${planLabel || 'GAP Pro'} Active`
                      : 'Currently on Free Plan'}
                  </Text>
                </View>
              </View>

              {/* Right 3D Floating Crown Artwork */}
              <View style={styles.heroArtworkCol}>
                <Animated.View
                  style={[
                    styles.floatingCrownWrapper,
                    {
                      transform: [
                        { translateY: crownFloatAnim },
                        { rotate: crownRotateDeg },
                      ],
                    },
                  ]}
                >
                  <Image
                    source={require('../../assets/images/plans-crown.png')}
                    style={styles.crownImage}
                    resizeMode="contain"
                  />
                </Animated.View>
              </View>
            </View>
          </View>
        </View>

        {/* ─── 2. ACTIVE SUBSCRIPTION BANNER (When Active) ─────────────────── */}
        {isSubActive && (
          <View style={[styles.cardShadowWrapper, { backgroundColor: cardSurface }, cardBoxShadow]}>
            <View
              style={[
                styles.activeBannerCard,
                {
                  backgroundColor: cardSurface,
                },
              ]}
            >
              <LinearGradient
                colors={
                  isDark
                    ? (['#121215', '#18181C'] as const)
                    : (['#FFFFFF', '#F6F7F9'] as const)
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.activeBannerRow}>
                <View style={styles.activeBannerLeft}>
                  <View
                    style={[
                      styles.activeBannerSquircle,
                      {
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.22)'
                          : 'rgba(16, 185, 129, 0.12)',
                      },
                    ]}
                  >
                    <Ionicons name="shield-checkmark" size={20} color="#10B981" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activeBannerEyebrow}>
                      {activePlans.length > 1
                        ? `CURRENT ACTIVE PLANS (${activePlans.length})`
                        : 'CURRENT ACTIVE PLAN'}
                    </Text>
                    <Text
                      style={[styles.activeBannerTitle, { color: appColors.textPrimary }]}
                      numberOfLines={2}
                    >
                      {activePlans.length > 1
                        ? activePlans.map((p) => p.planLabel || p.planId).join(' · ')
                        : planLabel || 'GAP Pro'}
                    </Text>
                  </View>
                </View>
                <View style={styles.activeBannerBadge}>
                  <View style={styles.activeBannerBadgeDot} />
                  <Text style={styles.activeBannerBadgeText}>ACTIVE</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ─── 3. FLOATING PILL SEGMENTED SWITCHER ─────────────────────────── */}
        <View
          style={[
            styles.tabsTrack,
            {
              backgroundColor: cardSurface,
            },
            cardBoxShadow,
          ]}
        >
          <Pressable
            cssInterop={false}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveTab('pro');
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'pro' }}
            style={({ pressed }) => [
              styles.tabItem,
              {
                backgroundColor:
                  activeTab === 'pro'
                    ? primaryBtnBg
                    : 'transparent',
                borderColor:
                  activeTab === 'pro'
                    ? primaryBtnBg
                    : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="diamond-outline"
              size={15}
              color={activeTab === 'pro' ? primaryBtnFg : appColors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color:
                    activeTab === 'pro'
                      ? primaryBtnFg
                      : appColors.textSecondary,
                  fontWeight: activeTab === 'pro' ? '700' : '500',
                },
              ]}
            >
              All-in-One Pro
            </Text>
          </Pressable>

          <Pressable
            cssInterop={false}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveTab('modular');
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'modular' }}
            style={({ pressed }) => [
              styles.tabItem,
              {
                backgroundColor:
                  activeTab === 'modular'
                    ? primaryBtnBg
                    : 'transparent',
                borderColor:
                  activeTab === 'modular'
                    ? primaryBtnBg
                    : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="grid-outline"
              size={15}
              color={activeTab === 'modular' ? primaryBtnFg : appColors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color:
                    activeTab === 'modular'
                      ? primaryBtnFg
                      : appColors.textSecondary,
                  fontWeight: activeTab === 'modular' ? '700' : '500',
                },
              ]}
            >
              Single Engines
            </Text>
          </Pressable>
        </View>

        {/* ─── 4. SUB-FILTERS: BILLING INTERVAL OR MODULAR ENGINE PILLS ────── */}
        {activeTab === 'pro' ? (
          <View style={styles.subFilterContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subFilterScroll}
            >
              {GAP_PRO_INTERVALS.map((inv) => {
                const isSelected = gapProInterval === inv.key;
                return (
                  <Pressable
                    key={inv.key}
                    cssInterop={false}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setGapProInterval(inv.key);
                    }}
                    style={({ pressed }) => [
                      styles.filterChip,
                      {
                        backgroundColor: isSelected ? primaryBtnBg : cardSurface,
                        borderColor: isSelected ? primaryBtnBg : surfaceBorder,
                        opacity: pressed ? 0.82 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isSelected ? primaryBtnFg : appColors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {inv.label}
                    </Text>
                    {Boolean(inv.badge) && (
                      <View
                        style={[
                          styles.filterBadgePill,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? 'rgba(0, 0, 0, 0.14)'
                                : 'rgba(255, 255, 255, 0.22)'
                              : mutedChipBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterBadgeText,
                            {
                              color: isSelected ? primaryBtnFg : appColors.textSecondary,
                            },
                          ]}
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
          <View style={styles.subFilterContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subFilterScroll}
            >
              {MODULAR_ENGINES.map((eng) => {
                const isSelected = selectedEngine === eng.key;
                return (
                  <Pressable
                    key={eng.key}
                    cssInterop={false}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedEngine(eng.key);
                    }}
                    style={({ pressed }) => [
                      styles.filterChip,
                      {
                        backgroundColor: isSelected ? primaryBtnBg : cardSurface,
                        borderColor: isSelected ? primaryBtnBg : surfaceBorder,
                        opacity: pressed ? 0.82 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={eng.icon}
                      size={15}
                      color={isSelected ? primaryBtnFg : appColors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isSelected ? primaryBtnFg : appColors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {eng.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ─── 5. LOADING / EMPTY / PLAN CARDS LIST ────────────────────────── */}
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={primaryBtnBg} />
            <Text style={[styles.loadingText, { color: appColors.textSecondary }]}>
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
          <View style={styles.plansList}>
            {displayedPlans.map((plan) => {
              const isSelected = plan.id === selectedPlan?.id;
              const isPro = isGapProPlan(plan);
              const isAddon = isAddonPlan(plan);
              const isPopular = Boolean(plan.is_popular);
              const theme = getPlanTheme(plan);
              const activeAccent = isDark ? theme.darkAccent : theme.color;

              // Pro Interval Calculations
              const proPricing = isPro
                ? calculateGapProPricing(
                  plan.amount,
                  gapProInterval,
                  hasReferralDiscount ? discountPercent : 0,
                )
                : null;

              const baseAmountInRupees = Math.round(plan.amount / 100);
              const isEligibleForDiscount = hasReferralDiscount && isPro;

              const formattedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.baseMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(
                    applyReferralDiscount(
                      Math.round(plan.amount / 100),
                      hasReferralDiscount,
                    ) * 100,
                    plan.currency,
                  );

              const formattedDiscountedPrice =
                isPro && proPricing
                  ? PricingService.formatPrice(proPricing.finalMonthlyRupees * 100, plan.currency)
                  : PricingService.formatPrice(
                    applyReferralDiscount(
                      Math.round(plan.amount / 100),
                      hasReferralDiscount,
                    ) * 100,
                    plan.currency,
                  );

              const formattedDuration = isPro
                ? '/mo'
                : PricingService.formatDuration(plan.duration || 'monthly');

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
              /* STATE 1: SELECTED PLAN CARD (3D Gradient + Glass Specular)         */
              /* ----------------------------------------------------------------- */
              if (isSelected) {
                return (
                  <View
                    key={plan.id}
                    style={[
                      styles.cardShadowWrapper,
                      { backgroundColor: cardSurface },
                      cardBoxShadow,
                    ]}
                  >
                    <Pressable
                      cssInterop={false}
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedPlanId(plan.id);
                      }}
                      style={({ pressed }) => [
                        styles.selectedCard,
                        {
                          backgroundColor: cardSurface,
                          opacity: pressed ? 0.96 : 1,
                        },
                      ]}
                    >
                      <LinearGradient
                        colors={
                          isDark
                            ? (['#121215', '#18181C'] as const)
                            : (['#FFFFFF', '#FAFAFB'] as const)
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />

                      {/* Specular Glass Highlight */}
                      <LinearGradient
                        colors={
                          isDark
                            ? (['rgba(255, 255, 255, 0.05)', 'transparent'] as const)
                            : (['rgba(255, 255, 255, 0.4)', 'transparent'] as const)
                        }
                        start={{ x: 0.5, y: 0 }}
                        end={{ x: 0.5, y: 0.5 }}
                        style={styles.cardSpecularOverlay}
                        pointerEvents="none"
                      />

                      {/* Expanded Card Pricing & Subscription SVG Graphic Backdrop */}
                      <View style={styles.selectedCardGraphicLayer} pointerEvents="none">
                        <Svg width={210} height={160} viewBox="0 0 210 160">
                          <Circle
                            cx={168}
                            cy={28}
                            r={88}
                            stroke={isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.055)'}
                            strokeWidth={1}
                            fill="none"
                          />
                          <Circle
                            cx={168}
                            cy={28}
                            r={62}
                            stroke={isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(0, 0, 0, 0.075)'}
                            strokeWidth={1}
                            strokeDasharray="4 4"
                            fill="none"
                          />
                          <Circle
                            cx={168}
                            cy={28}
                            r={36}
                            fill={isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)'}
                          />
                          {/* Stylized Subscription Card & Diamond Crest */}
                          <Rect
                            x={124}
                            y={58}
                            width={68}
                            height={44}
                            rx={6}
                            transform="rotate(-8 158 80)"
                            stroke={isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.065)'}
                            strokeWidth={1.1}
                            fill={isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(0, 0, 0, 0.02)'}
                          />
                          <Line
                            x1={134}
                            y1={74}
                            x2={176}
                            y2={68}
                            stroke={isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)'}
                            strokeWidth={1.2}
                          />
                          <Path
                            d="M 54 148 Q 112 78 206 96"
                            stroke={isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.05)'}
                            strokeWidth={1.1}
                            fill="none"
                          />
                          <Circle
                            cx={108}
                            cy={44}
                            r={2.5}
                            fill={isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.14)'}
                          />
                          <Circle
                            cx={142}
                            cy={84}
                            r={2}
                            fill={isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.12)'}
                          />
                        </Svg>
                      </View>

                      {/* Pricing & Subscription Watermark Graphics */}
                      <View style={styles.selectedCardWatermark} pointerEvents="none">
                        <Ionicons
                          name={
                            isThisPlanActive(plan)
                              ? 'shield-checkmark'
                              : isPro
                                ? 'diamond'
                                : isPopular
                                  ? 'ribbon'
                                  : 'pricetag'
                          }
                          size={68}
                          color={isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.045)'}
                        />
                        <Ionicons
                          name="sparkles"
                          size={22}
                          color={isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'}
                          style={{ position: 'absolute', top: -8, left: -14 }}
                        />
                      </View>

                      {/* Top Row: Squircle Icon + Title + Badges + Info Button */}
                      <View style={styles.selectedHeaderRow}>
                        <View style={styles.selectedTitleCluster}>
                          <View
                            style={[
                              styles.planSquircleIcon,
                              {
                                backgroundColor: mutedChipBg,
                                borderColor: surfaceBorder,
                              },
                            ]}
                          >
                            <Ionicons name={theme.icon} size={18} color={activeAccent} />
                          </View>

                          <View style={{ flex: 1, gap: 4 }}>
                            <Text
                              style={[styles.selectedPlanName, { color: appColors.textPrimary }]}
                              numberOfLines={1}
                            >
                              {plan.plan_label || plan.plan_name}
                            </Text>
                            <View style={styles.badgeInlineRow}>
                              {isPopular ? (
                                <View
                                  style={[
                                    styles.planTagPill,
                                    { backgroundColor: primaryBtnBg },
                                  ]}
                                >
                                  <Text style={[styles.planTagPillWhiteText, { color: primaryBtnFg }]}>
                                    MOST POPULAR
                                  </Text>
                                </View>
                              ) : isPro ? (
                                <View
                                  style={[
                                    styles.planTagPill,
                                    {
                                      backgroundColor: mutedChipBg,
                                    },
                                  ]}
                                >
                                  <Text style={[styles.planTagPillAccentText, { color: appColors.textPrimary }]}>
                                    BEST VALUE
                                  </Text>
                                </View>
                              ) : (
                                <View
                                  style={[
                                    styles.planTagPill,
                                    {
                                      backgroundColor: mutedChipBg,
                                    },
                                  ]}
                                >
                                  <Text style={[styles.planTagPillAccentText, { color: appColors.textPrimary }]}>
                                    {theme.badge}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                        </View>

                        <View style={styles.selectedRightActions}>
                          <Pressable
                            cssInterop={false}
                            onPress={(e) => {
                              e.stopPropagation();
                              openDetailModal(plan);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`View details for ${plan.plan_label || plan.plan_name}`}
                            style={({ pressed }) => [
                              styles.infoCircleBtn,
                              {
                                backgroundColor: mutedChipBg,
                                borderColor: surfaceBorder,
                                opacity: pressed ? 0.75 : 1,
                              },
                            ]}
                          >
                            <Ionicons name="arrow-forward" size={14} color={appColors.textPrimary} />
                          </Pressable>

                          <View
                            style={[
                              styles.selectedCheckCircle,
                              { backgroundColor: primaryBtnBg },
                            ]}
                          >
                            <Ionicons name="checkmark" size={14} color={primaryBtnFg} />
                          </View>
                        </View>
                      </View>

                      {/* Divider */}
                      <View
                        style={[
                          styles.cardDivider,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.1)'
                              : 'rgba(0, 0, 0, 0.08)',
                          },
                        ]}
                      />

                      {/* Middle Row: Features on Left, Prominent Price on Right */}
                      <View style={styles.selectedBodyRow}>
                        <View style={styles.featuresColumn}>
                          {featuresToShow.map((feat, fIdx) => (
                            <View key={fIdx} style={styles.featureRow}>
                              <View
                                style={[
                                  styles.featureCheckCircle,
                                  {
                                    backgroundColor: mutedChipBg,
                                  },
                                ]}
                              >
                                <Ionicons name="checkmark" size={10} color={appColors.textPrimary} />
                              </View>
                              <Text
                                style={[styles.featureText, { color: appColors.textPrimary }]}
                                numberOfLines={1}
                              >
                                {feat}
                              </Text>
                            </View>
                          ))}
                        </View>

                        <View style={styles.priceColumn}>
                          {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount) ? (
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={[styles.selectedPriceText, { color: appColors.textPrimary }]}>
                                {formattedDiscountedPrice}
                              </Text>
                              <Text style={[styles.strikethroughPrice, { color: appColors.textSecondary }]}>
                                {formattedPrice}
                              </Text>
                            </View>
                          ) : (
                            <Text style={[styles.selectedPriceText, { color: appColors.textPrimary }]}>
                              {formattedPrice}
                            </Text>
                          )}
                          <Text style={[styles.selectedDurationText, { color: appColors.textSecondary }]}>
                            {isAddon ? '/30 days' : formattedDuration}
                          </Text>
                        </View>
                      </View>

                      {/* Bottom Billing Note if discounted */}
                      {isPro && proPricing && proPricing.option.discountPercent > 0 && (
                        <View
                          style={[
                            styles.savingsBar,
                            {
                              backgroundColor: mutedChipBg,
                              borderColor: surfaceBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.savingsTotalText, { color: appColors.textPrimary }]}>
                            Total ₹{proPricing.totalChargedRupees.toLocaleString('en-IN')} for{' '}
                            {proPricing.option.months} mos
                          </Text>
                          <View style={styles.savingsPill}>
                            <Text style={styles.savingsPillText}>
                              Save ₹{proPricing.totalSavedRupees.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        </View>
                      )}

                      {/* Active Plan Indicator or Full Capability Comparison Link */}
                      {isThisPlanActive(plan) ? (
                        <View
                          style={[
                            styles.cardActivePillBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(16, 185, 129, 0.16)'
                                : 'rgba(16, 185, 129, 0.12)',
                              borderColor: isDark
                                ? 'rgba(52, 211, 153, 0.35)'
                                : 'rgba(16, 185, 129, 0.3)',
                            },
                          ]}
                        >
                          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                          <Text style={styles.cardActivePillText}>ACTIVE CURRENT PLAN</Text>
                        </View>
                      ) : (
                        <Pressable
                          cssInterop={false}
                          onPress={(e) => {
                            e.stopPropagation();
                            openDetailModal(plan);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`View full capabilities for ${plan.plan_label || plan.plan_name}`}
                          style={({ pressed }) => [
                            styles.cardDetailsLinkBtn,
                            {
                              backgroundColor: mutedChipBg,
                              borderColor: surfaceBorder,
                              opacity: pressed ? 0.78 : 1,
                            },
                          ]}
                        >
                          <Text style={[styles.cardDetailsLinkText, { color: appColors.textPrimary }]}>
                            View all quotas & capabilities
                          </Text>
                          <Ionicons name="arrow-forward" size={14} color={appColors.textPrimary} />
                        </Pressable>
                      )}
                    </Pressable>
                  </View>
                );
              }

              /* ----------------------------------------------------------------- */
              /* STATE 2: UNSELECTED CARD (Clean Elevated Surface)                  */
              /* ----------------------------------------------------------------- */
              return (
                <Pressable
                  key={plan.id}
                  cssInterop={false}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedPlanId(plan.id);
                  }}
                  style={({ pressed }) => [
                    styles.unselectedCard,
                    {
                      backgroundColor: cardSurface,
                      opacity: pressed ? 0.85 : 1,
                    },
                    cardBoxShadow,
                  ]}
                >
                  <View style={styles.unselectedLeft}>
                    <View
                      style={[
                        styles.unselectedIconBox,
                        {
                          backgroundColor: mutedChipBg,
                          borderColor: surfaceBorder,
                        },
                      ]}
                    >
                      <Ionicons name={theme.icon} size={17} color={activeAccent} />
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.unselectedNameRow}>
                        <Text
                          style={[styles.unselectedPlanName, { color: appColors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {plan.plan_label || plan.plan_name}
                        </Text>
                        {isThisPlanActive(plan) && (
                          <View style={styles.unselectedActiveBadge}>
                            <Text style={styles.unselectedActiveBadgeText}>ACTIVE</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[styles.unselectedSubtitle, { color: appColors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {plan.description || (isPro ? 'All-in-One VIP Suite' : `${theme.badge} Module`)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.unselectedRight}>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.unselectedPriceText, { color: appColors.textPrimary }]}>
                        {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount)
                          ? formattedDiscountedPrice
                          : formattedPrice}
                      </Text>
                      <Text style={[styles.unselectedDurationText, { color: appColors.textSecondary }]}>
                        {isAddon ? '/30-day' : formattedDuration}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.unselectedChevronCircle,
                        {
                          backgroundColor: mutedChipBg,
                        },
                      ]}
                    >
                      <Ionicons name="chevron-forward" size={14} color={appColors.textPrimary} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ─── FLOATING BOTTOM STICKY CHECKOUT BAR ───────────────────────────── */}
      <View
        style={[
          styles.bottomCheckoutBar,
          {
            backgroundColor: cardSurface,
            // borderTopColor: surfaceBorder,
            paddingBottom: Math.max(insets.bottom + 16, 28),
          },
        ]}
      >
        {selectedPlan && isThisPlanActive(selectedPlan) ? (
          <View
            style={[
              styles.bottomActiveBanner,
              {
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                borderColor: isDark ? 'rgba(52, 211, 153, 0.35)' : '#A7F3D0',
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={18} color="#10B981" />
            <Text style={styles.bottomActiveText}>Current Plan is Active</Text>
          </View>
        ) : (
          <Pressable
            cssInterop={false}
            onPress={() => handleCheckout()}
            disabled={!selectedPlan}
            accessibilityRole="button"
            accessibilityLabel="Continue to Purchase"
            style={({ pressed }) => [
              styles.bottomCheckoutBtn,
              {
                backgroundColor: primaryBtnBg,
                opacity: !selectedPlan ? 0.5 : pressed ? 0.88 : 1,
              },
            ]}
          >
            <View style={styles.bottomCheckoutTopRow}>
              <Text style={[styles.bottomCheckoutTitle, { color: primaryBtnFg }]}>
                {selectedPlan
                  ? `Continue to Purchase · ${isGapProPlan(selectedPlan)
                    ? PricingService.formatPrice(
                      calculateGapProPricing(
                        selectedPlan.amount,
                        gapProInterval,
                        hasReferralDiscount ? discountPercent : 0,
                      ).totalChargedRupees * 100,
                      selectedPlan.currency,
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
              <Ionicons name="arrow-forward" size={16} color={primaryBtnFg} />
            </View>
            <View style={styles.bottomCheckoutSubRow}>
              <Ionicons name="shield-checkmark" size={11} color={primaryBtnSubFg} />
              <Text style={[styles.bottomCheckoutSubtitle, { color: primaryBtnSubFg }]}>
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
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: cardSurface,
                borderColor: surfaceBorder,
                paddingBottom: Math.max(insets.bottom + 14, 26),
              },
            ]}
          >
            {/* Drag Handle Pill */}
            <View style={styles.modalHandleWrapper}>
              <View
                style={[
                  styles.modalHandle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.18)'
                      : 'rgba(0,0,0,0.14)',
                  },
                ]}
              />
            </View>

            {detailModalPlan && (() => {
              const plan = detailModalPlan;
              const theme = getPlanTheme(plan);
              const activeAccent = isDark ? theme.darkAccent : theme.color;
              const isPro = isGapProPlan(plan);
              const proPricing = isPro
                ? calculateGapProPricing(
                  plan.amount,
                  gapProInterval,
                  hasReferralDiscount ? discountPercent : 0,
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

              const finalChargedRupees =
                isPro && proPricing ? proPricing.totalChargedRupees : discountedPriceRupees;

              return (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalScrollContent}
                >
                  {/* Modal Header */}
                  <View style={styles.modalHeaderRow}>
                    <View style={styles.modalHeaderLeft}>
                      <View
                        style={[
                          styles.modalSquircleIcon,
                          {
                            backgroundColor: mutedChipBg,
                            borderColor: surfaceBorder,
                          },
                        ]}
                      >
                        <Ionicons name={theme.icon} size={22} color={activeAccent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.modalTitle, { color: appColors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {plan.plan_label || plan.plan_name}
                        </Text>
                        <View style={styles.modalBadgesRow}>
                          <View
                            style={[
                              styles.modalBadgePill,
                              {
                                backgroundColor: mutedChipBg,
                                borderWidth: 0.2,
                                borderColor: surfaceBorder,
                              },
                            ]}
                          >
                            <Text style={[styles.modalBadgeText, { color: appColors.textPrimary }]}>
                              {theme.badge}
                            </Text>
                          </View>
                          {plan.is_popular && (
                            <View style={[styles.modalPopularPill, { backgroundColor: primaryBtnBg }]}>
                              <Text style={[styles.modalPopularText, { color: primaryBtnFg }]}>POPULAR</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>

                    <Pressable
                      cssInterop={false}
                      onPress={() => setDetailModalPlan(null)}
                      accessibilityRole="button"
                      accessibilityLabel="Close plan details"
                      style={({ pressed }) => [
                        styles.modalCloseBtn,
                        {
                          backgroundColor: mutedChipBg,
                          borderWidth: 0.2,
                          borderColor: surfaceBorder,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Ionicons name="close" size={18} color={appColors.textPrimary} />
                    </Pressable>
                  </View>

                  {/* Price & Billing Summary Box */}
                  <View
                    style={[
                      styles.modalSummaryCard,
                      {
                        backgroundColor: cardSurface,
                        borderColor: surfaceBorder,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isDark
                          ? (['#121215', '#000000'] as const)
                          : (['#F6F7F9', '#FFFFFF'] as const)
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.modalPriceTopRow}>
                      <View style={styles.modalPriceCluster}>
                        <Text style={[styles.modalPriceBig, { color: appColors.textPrimary }]}>
                          {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount)
                            ? formattedDiscountedPrice
                            : formattedPrice}
                        </Text>
                        {(isPro ? proPricing?.hasDiscount : isEligibleForDiscount) && (
                          <Text style={[styles.modalPriceStrike, { color: appColors.textSecondary }]}>
                            {formattedPrice}
                          </Text>
                        )}
                        <Text style={[styles.modalDuration, { color: appColors.textSecondary }]}>
                          {isPro ? '/month' : `/${plan.duration || 'monthly'}`}
                        </Text>
                      </View>

                      {isPro && proPricing && proPricing.option.discountPercent > 0 && (
                        <View style={styles.modalSavePill}>
                          <Text style={styles.modalSaveText}>
                            SAVE {proPricing.option.discountPercent}%
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={[styles.modalBillingNote, { color: appColors.textSecondary }]}>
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
                      <View style={{ gap: 8 }}>
                        <Text style={[styles.modalSectionEyebrow, { color: appColors.textSecondary }]}>
                          RESOURCE QUOTAS
                        </Text>
                        <View style={styles.quotasWrap}>
                          {Boolean(plan.included_call_minutes) && (
                            <View
                              style={[
                                styles.quotaChip,
                                {
                                  backgroundColor: mutedChipBg,
                                  borderColor: surfaceBorder,
                                },
                              ]}
                            >
                              <Ionicons name="mic" size={13} color={appColors.textPrimary} />
                              <Text style={[styles.quotaChipText, { color: appColors.textPrimary }]}>
                                {plan.included_call_minutes} AI Calling Minutes
                              </Text>
                            </View>
                          )}

                          {Boolean(plan.included_numbers) && (
                            <View
                              style={[
                                styles.quotaChip,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(16, 185, 129, 0.16)'
                                    : '#ECFDF5',
                                  borderColor: 'rgba(16, 185, 129, 0.32)',
                                },
                              ]}
                            >
                              <Ionicons name="call" size={13} color="#10B981" />
                              <Text style={[styles.quotaChipText, { color: '#10B981' }]}>
                                {plan.included_numbers} Dedicated Virtual Line
                              </Text>
                            </View>
                          )}

                          {Boolean(plan.included_channels) && (
                            <View
                              style={[
                                styles.quotaChip,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(236, 72, 153, 0.16)'
                                    : '#FDF2F8',
                                  borderColor: 'rgba(236, 72, 153, 0.32)',
                                },
                              ]}
                            >
                              <Ionicons name="share-social" size={13} color="#EC4899" />
                              <Text style={[styles.quotaChipText, { color: '#EC4899' }]}>
                                {plan.included_channels} Connected Channels
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}

                  {/* Complete Features Checklist */}
                  <View style={{ gap: 10 }}>
                    <Text style={[styles.modalSectionEyebrow, { color: contrast.textMuted }]}>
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
                      <View key={idx} style={styles.modalFeatureRow}>
                        <View
                          style={[
                            styles.modalFeatureCheck,
                            {
                              backgroundColor: mutedChipBg,
                            },
                          ]}
                        >
                          <Ionicons name="checkmark" size={12} color={appColors.textPrimary} />
                        </View>
                        <Text style={[styles.modalFeatureText, { color: appColors.textPrimary }]}>
                          {feat}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Purchase Button Inside Modal */}
                  <Pressable
                    cssInterop={false}
                    onPress={() => {
                      setDetailModalPlan(null);
                      handleCheckout(plan);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Purchase plan for ₹${finalChargedRupees}`}
                    style={({ pressed }) => [
                      styles.modalPurchaseBtn,
                      {
                        backgroundColor: primaryBtnBg,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <View style={styles.bottomCheckoutTopRow}>
                      <Text style={[styles.bottomCheckoutTitle, { color: primaryBtnFg }]}>
                        Purchase Plan · ₹{finalChargedRupees.toLocaleString('en-IN')}
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color={primaryBtnFg} />
                    </View>
                    <View style={styles.bottomCheckoutSubRow}>
                      <Ionicons name="shield-checkmark" size={11} color={primaryBtnSubFg} />
                      <Text style={[styles.bottomCheckoutSubtitle, { color: primaryBtnSubFg }]}>PAY VIA RAZORPAY SDK</Text>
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
    paddingHorizontal: HOME_SPACING.md,
    paddingTop: HOME_SPACING.sm,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: HOME_SPACING.md,
  },

  /* ─── 1. Hero Card (Matches ModernHeroBanner & AccountHeader) ──────────── */
  cardShadowWrapper: {
    borderRadius: HOME_RADIUS.large,
    overflow: 'visible',
  },
  heroCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    overflow: 'hidden',
    padding: HOME_SPACING.md,
    position: 'relative',
  },
  heroAmbientGlow: {
    position: 'absolute',
    right: -30,
    top: -20,
    width: 150,
    height: 150,
    borderRadius: HOME_RADIUS.pill,
  },
  heroContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
    gap: 8,
  },
  heroPillTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  heroPillTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  heroCurrentTierPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    marginTop: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  heroCurrentTierText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroArtworkCol: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCrownWrapper: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownImage: {
    width: '100%',
    height: '100%',
  },

  /* ─── 2. Active Banner ────────────────────────────────────────────────── */
  activeBannerCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    overflow: 'hidden',
    padding: 16,
  },
  activeBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  activeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  activeBannerSquircle: {
    width: 42,
    height: 42,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBannerEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.7,
  },
  activeBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  activeBannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  activeBannerBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  activeBannerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },

  /* ─── 3. Floating Segmented Switcher (Matches AccountTabsNav) ───────────── */
  tabsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HOME_RADIUS.pill,
    padding: 5,
    borderWidth: 0,
    gap: 5,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 0,
    gap: 6,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: -0.1,
  },

  /* ─── 4. Sub-Filters ──────────────────────────────────────────────────── */
  subFilterContainer: {
    marginVertical: -2,
  },
  subFilterScroll: {
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 6,
    paddingRight: 12,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
        shadowColor: '#000000',
      },
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
      } as ViewStyle,
      default: {},
    }),
  },
  filterChipText: {
    fontSize: 12.5,
  },
  filterBadgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.pill,
  },
  filterBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },

  /* ─── 5. Loading & Plan List ──────────────────────────────────────────── */
  loadingState: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  plansList: {
    gap: 14,
  },

  /* ─── Selected Plan Card ──────────────────────────────────────────────── */
  selectedCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  cardSpecularOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
  },
  selectedCardGraphicLayer: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 210,
    height: 160,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  selectedCardWatermark: {
    position: 'absolute',
    right: 14,
    bottom: 42,
    transform: [{ rotate: '-10deg' }],
  },
  selectedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  planSquircleIcon: {
    width: 42,
    height: 42,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPlanName: {
    fontSize: 17.5,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  badgeInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planTagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.pill,
  },
  planTagPillWhiteText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  planTagPillAccentText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  selectedRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCheckCircle: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDivider: {
    height: 1,
    marginVertical: 14,
  },
  selectedBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  featuresColumn: {
    flex: 1,
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  priceColumn: {
    alignItems: 'flex-end',
    paddingLeft: 6,
  },
  selectedPriceText: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  strikethroughPrice: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  selectedDurationText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  savingsBar: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savingsTotalText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  savingsPill: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
  },
  savingsPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardActivePillBtn: {
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardActivePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.6,
  },
  cardDetailsLinkBtn: {
    marginTop: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardDetailsLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* ─── Unselected Plan Card ────────────────────────────────────────────── */
  unselectedCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  unselectedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  unselectedIconBox: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unselectedNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unselectedPlanName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  unselectedActiveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  unselectedActiveBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.4,
  },
  unselectedSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  unselectedRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  unselectedPriceText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  unselectedDurationText: {
    fontSize: 10,
    fontWeight: '600',
  },
  unselectedChevronCircle: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ─── Sticky Bottom Checkout Bar ──────────────────────────────────────── */
  bottomCheckoutBar: {
    paddingHorizontal: HOME_SPACING.md,
    paddingTop: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
        shadowColor: '#000000',
      },
    })
  },
  bottomActiveBanner: {
    width: '100%',
    paddingVertical: 14,
    marginBottom: 6,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  bottomActiveText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.2,
  },
  bottomCheckoutBtn: {
    width: '100%',
    paddingVertical: 13,
    marginBottom: 6,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,

  },
  bottomCheckoutTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomCheckoutTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  bottomCheckoutSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bottomCheckoutSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.6,
  },

  /* ─── Detail Modal Sheet ──────────────────────────────────────────────── */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
    borderTopLeftRadius: HOME_RADIUS.large,
    borderTopRightRadius: HOME_RADIUS.large,
    borderTopWidth: 0.2,
    borderLeftWidth: 0.2,
    borderRightWidth: 0.2,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  modalHandleWrapper: {
    alignItems: 'center',
    paddingBottom: 14,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalScrollContent: {
    gap: 16,
    paddingBottom: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalSquircleIcon: {
    width: 48,
    height: 48,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  modalBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  modalBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
  },
  modalBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  modalPopularPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: '#F59E0B',
  },
  modalPopularText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSummaryCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0.2,
    padding: 16,
    overflow: 'hidden',
  },
  modalPriceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalPriceCluster: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  modalPriceBig: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  modalPriceStrike: {
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  modalDuration: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  modalSavePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#10B981',
  },
  modalSaveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalBillingNote: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  modalSectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  quotasWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quotaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  quotaChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalFeatureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  modalFeatureCheck: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  modalFeatureText: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 20,
    flex: 1,
  },
  modalPurchaseBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    marginTop: 6,
    marginBottom: 8,

  },
});