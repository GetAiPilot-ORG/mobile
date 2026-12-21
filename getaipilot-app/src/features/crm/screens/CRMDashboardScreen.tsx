import { AppTopBar } from '@/components/AppTopBar';
import { FeaturePlanModal } from '@/components/FeaturePlanModal';
import { usePlatformSubscription } from '@/hooks/usePlatformSubscription';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import * as Haptics from '@/utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { teamApi } from '../../team/api/team.api';
import { crmApi } from '../api/crm.api';

const CRM_ICON = require('../../../../assets/images/products/crm.png');

const isUuid = (val?: string | null) =>
  Boolean(
    val &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        val.trim()
      )
  );

type CrmCategory = 'all' | 'sales' | 'operations' | 'billing';

const CATEGORIES: { key: CrmCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'sales', label: 'Sales' },
  { key: 'operations', label: 'Operations' },
  { key: 'billing', label: 'Billing' },
];

interface CrmEntityTile {
  key: string;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  category: Exclude<CrmCategory, 'all'>;
  route: string;
}

const ENTITY_TILES: CrmEntityTile[] = [
  {
    key: 'contacts',
    label: 'Contacts',
    subtitle: 'Directory & customer profiles',
    icon: 'people-outline',
    category: 'sales',
    route: '/crm/contacts',
  },
  {
    key: 'deals',
    label: 'Deals',
    subtitle: 'Active opportunities & stages',
    icon: 'briefcase-outline',
    category: 'sales',
    route: '/crm/deals',
  },
  {
    key: 'tasks',
    label: 'Tasks',
    subtitle: 'Follow-ups & daily reminders',
    icon: 'checkmark-circle-outline',
    category: 'operations',
    route: '/crm/tasks',
  },
  {
    key: 'billing-profiles',
    label: 'Client Profiles',
    subtitle: 'Tax & company billing details',
    icon: 'card-outline',
    category: 'billing',
    route: '/crm/billing-profiles',
  },
  {
    key: 'payments',
    label: 'Payments',
    subtitle: 'Transactions & receipts',
    icon: 'cash-outline',
    category: 'billing',
    route: '/crm/payments',
  },
  {
    key: 'invoices',
    label: 'Invoices',
    subtitle: 'Automated client billing',
    icon: 'receipt-outline',
    category: 'billing',
    route: '/crm/invoices',
  },
  {
    key: 'quotations',
    label: 'Quotations',
    subtitle: 'Proposals & price estimates',
    icon: 'document-text-outline',
    category: 'billing',
    route: '/crm/quotations',
  },
  {
    key: 'billing-settings',
    label: 'Billing Settings',
    subtitle: 'Tax rates, bank & prefixes',
    icon: 'settings-outline',
    category: 'billing',
    route: '/crm/billing-settings',
  },
];

interface CRMDashboardScreenProps {
  onNavigateSection?: (section: string) => void;
}

export function CRMDashboardScreen({
  onNavigateSection,
}: CRMDashboardScreenProps = {}) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();

  const { data: org, refetch: refetchOrg } = useQuery({
    queryKey: ['crm-organization'],
    queryFn: () => crmApi.getOrganization(),
    retry: 1,
  });

  const {
    data: dashboard,
    refetch: refetchDash,
    isRefetching,
  } = useQuery({
    queryKey: ['crm-dashboard'],
    queryFn: () => crmApi.getDashboard(),
    retry: 1,
  });

  const { data: teamActivity, refetch: refetchTeam } = useQuery({
    queryKey: ['team-activity'],
    queryFn: () => teamApi.getActivity(),
    retry: 1,
  });

  const onRefresh = useCallback(async () => {
    await Promise.all([refetchOrg(), refetchDash(), refetchTeam()]);
  }, [refetchOrg, refetchDash, refetchTeam]);

  const { hasCRM, planLabel } = usePlatformSubscription();
  const [selectedCategory, setSelectedCategory] = useState<CrmCategory>('all');
  const [planModalVisible, setPlanModalVisible] = useState(false);
  const [lockedFeatureName, setLockedFeatureName] = useState('Smart CRM');

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const openLockModal = (name: string) => {
    triggerHaptic();
    setLockedFeatureName(name);
    setPlanModalVisible(true);
  };

  const planTier = org?.subscription_tier || 'free';
  const isPro = planTier !== 'free' || hasCRM;
  const stats = dashboard?.stats;

  const navigateTo = (route: string) => {
    triggerHaptic();
    if (route.startsWith('section:') && onNavigateSection) {
      onNavigateSection(route.replace('section:', ''));
    } else {
      router.push(route as any);
    }
  };

  const openBilling = () => {
    triggerHaptic();
    router.push('/account/plans?category=crm' as any);
  };

  const crmAccent = isDark ? '#2DD4BF' : '#036A5A';
  const crmSoft = isDark ? 'rgba(20, 184, 166, 0.16)' : '#F0FDFA';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  const heroGradient = isDark
    ? (['#06211E', '#0B1D24', '#11172A'] as const)
    : (['#F0FDFA', '#F4FFFC', '#FFFFFF'] as const);

  const orgDisplayName =
    org?.name && !isUuid(org.name) ? org.name : 'Sales & Operations';

  const resolvedPlan =
    (planLabel && planLabel.trim()) || (isPro ? 'Pro' : 'Free');

  const filteredModules = useMemo(
    () =>
      ENTITY_TILES.filter((tile) =>
        selectedCategory === 'all' ? true : tile.category === selectedCategory
      ),
    [selectedCategory]
  );

  const getModuleTint = (category: Exclude<CrmCategory, 'all'>) => {
    if (category === 'sales') {
      return {
        color: isDark ? '#A78BFA' : '#7C3AED',
        bg: isDark ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
      };
    }
    if (category === 'operations') {
      return {
        color: isDark ? '#34D399' : '#059669',
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
      };
    }
    return {
      color: crmAccent,
      bg: crmSoft,
    };
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      <AppTopBar
        title="Smart CRM"
        onBackPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)/products');
          }
        }}
        rightElement={
          <Pressable
            cssInterop={false}
            onPress={openBilling}
            accessibilityRole="button"
            accessibilityLabel={isPro ? 'Pro CRM plan active' : 'Upgrade CRM plan'}
            style={({ pressed }) => [
              styles.planPill,
              {
                backgroundColor: isPro
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ECFDF5'
                  : crmSoft,
                borderWidth: isDark ? 0 : 1,
                borderColor: isPro ? '#A7F3D0' : '#CCFBF1',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name={isPro ? 'sparkles' : 'lock-closed'}
              size={12}
              color={isPro ? '#10B981' : crmAccent}
            />
            <Text
              style={[
                styles.planPillText,
                { color: isPro ? (isDark ? '#4ADE80' : '#15803D') : crmAccent },
              ]}
            >
              {isPro ? 'PRO' : 'UPGRADE'}
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void onRefresh();
            }}
            tintColor={crmAccent}
          />
        }
      >
        {/* 1. Hero Banner (themed cleanly with Home, Social, WhatsApp, Telegram & Voice) */}
        <View
          style={[
            styles.heroCard,
            cardBorderStyle,
            !isDark && { borderColor: '#CCFBF1' },
            getPlatformCardShadow(isDark, 'sm'),
          ]}
        >
          <LinearGradient
            colors={heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Ambient Glow Orbs */}
          <View
            pointerEvents="none"
            style={[
              styles.heroGlowPrimary,
              {
                backgroundColor: isDark
                  ? 'rgba(45, 212, 191, 0.18)'
                  : 'rgba(3, 106, 90, 0.10)',
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.heroGlowSecondary,
              {
                backgroundColor: isDark
                  ? 'rgba(139, 92, 246, 0.14)'
                  : 'rgba(124, 58, 237, 0.06)',
              },
            ]}
          />

          {/* Subtle Watermarks */}
          <View pointerEvents="none" style={styles.watermarkTopRight}>
            <Ionicons name="briefcase-outline" size={34} color={crmAccent} />
          </View>
          <View pointerEvents="none" style={styles.watermarkBottomRight}>
            <Ionicons name="trending-up-outline" size={28} color={crmAccent} />
          </View>
          <View pointerEvents="none" style={styles.watermarkMidRight}>
            <Ionicons name="people-outline" size={24} color={crmAccent} />
          </View>

          {/* Top Eyebrow: Product Icon + Status Pill */}
          <View style={styles.heroTopRow}>
            <View style={styles.heroBrandRow}>
              <View style={[styles.heroIconWrap, { backgroundColor: crmSoft }]}>
                <Image
                  source={CRM_ICON}
                  style={[
                    styles.heroProductImage,
                    isDark && { tintColor: '#2DD4BF' },
                  ]}
                  resizeMode="contain"
                />
              </View>
              <Text style={[styles.heroEyebrow, { color: crmAccent }]}>
                SMART CRM
              </Text>
            </View>

            <Pressable
              cssInterop={false}
              onPress={openBilling}
              accessibilityRole="button"
              accessibilityLabel="CRM workspace status"
              style={({ pressed }) => [
                styles.statusPill,
                {
                  backgroundColor: isPro
                    ? isDark
                      ? 'rgba(34, 197, 94, 0.16)'
                      : '#ECFDF5'
                    : crmSoft,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isPro ? '#22C55E' : '#F59E0B' },
                ]}
              />
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color: isPro
                      ? isDark
                        ? '#4ADE80'
                        : '#15803D'
                      : crmAccent,
                  },
                ]}
              >
                {isPro ? 'Pro Active' : 'Starter'}
              </Text>
            </Pressable>
          </View>

          {/* Headline & Subtitle */}
          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            Your pipeline,{'\n'}under control.
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
            Capture leads, move deals, coordinate your team & automate client billing.
          </Text>

          {/* Hero CTA Buttons */}
          <View style={styles.heroActionsRow}>
            <Pressable
              cssInterop={false}
              onPress={() =>
                isPro
                  ? navigateTo('/products/crm/pipeline')
                  : openLockModal('Sales Pipeline')
              }
              accessibilityRole="button"
              accessibilityLabel="Open sales pipeline"
              style={({ pressed }) => [
                styles.primaryCtaBtn,
                {
                  backgroundColor: colors.buttonPrimary,
                  opacity: pressed ? 0.85 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Ionicons
                name={!isPro ? 'lock-closed' : 'git-network-outline'}
                size={15}
                color={colors.buttonPrimaryForeground}
              />
              <Text
                style={[
                  styles.primaryCtaText,
                  { color: colors.buttonPrimaryForeground },
                ]}
                numberOfLines={1}
              >
                Open pipeline
              </Text>
            </Pressable>

            <Pressable
              cssInterop={false}
              onPress={() => navigateTo('/(tabs)/activity')}
              accessibilityRole="button"
              accessibilityLabel="Open Activity log"
              style={({ pressed }) => [
                styles.secondaryCtaBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderWidth: isDark ? 0 : 1,
                  borderColor: colors.cardBorder,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name="pulse-outline"
                size={15}
                color={colors.textPrimary}
              />
              <Text
                style={[styles.secondaryCtaText, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                Activity log
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2. At a glance (3-column stat tiles) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              At a glance
            </Text>
            <View
              style={[
                styles.metaBadgePill,
                { backgroundColor: colors.card },
                cardBorderStyle,
              ]}
            >
              <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>
                Live CRM
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            {[
              {
                label: 'Contacts',
                value: stats?.totalContacts ?? 0,
                icon: 'people-outline' as const,
                color: isDark ? '#A78BFA' : '#7C3AED',
                bgLight: '#F5F3FF',
                bgDark: 'rgba(139, 92, 246, 0.18)',
                onPress: () => navigateTo('/crm/contacts'),
              },
              {
                label: 'Leads',
                value: stats?.totalLeads ?? 0,
                icon: 'funnel-outline' as const,
                color: crmAccent,
                bgLight: '#F0FDFA',
                bgDark: 'rgba(20, 184, 166, 0.16)',
                onPress: () => navigateTo('/products/crm/leads'),
              },
              {
                label: 'Open deals',
                value: stats?.openDeals ?? 0,
                icon: 'briefcase-outline' as const,
                color: isDark ? '#34D399' : '#059669',
                bgLight: '#ECFDF5',
                bgDark: 'rgba(16, 185, 129, 0.16)',
                onPress: () =>
                  isPro ? navigateTo('/crm/deals') : openLockModal('Open Deals'),
              },
            ].map((item) => (
              <Pressable
                key={item.label}
                cssInterop={false}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}: ${item.value}`}
                style={({ pressed }) => [
                  styles.statTile,
                  { backgroundColor: colors.card },
                  cardBorderStyle,
                  getPlatformCardShadow(isDark, 'sm'),
                  pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
                ]}
              >
                <View style={styles.statTopRow}>
                  <Text
                    style={[styles.statLabel, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  <View
                    style={[
                      styles.statIconBox,
                      { backgroundColor: isDark ? item.bgDark : item.bgLight },
                    ]}
                  >
                    <Ionicons name={item.icon} size={13} color={item.color} />
                  </View>
                </View>
                <Text
                  style={[
                    styles.statValue,
                    {
                      color: colors.textPrimary,
                      fontSize: String(item.value).length > 6 ? 17 : 21,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {item.value}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* 3. Team & Sales Pulse Card (matching WhatsApp/Telegram/Voice highlight cards) */}
        <View style={styles.sectionBlock}>
          <View
            style={[
              styles.usageCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View style={styles.usageTopRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[styles.usageLabel, { color: colors.textSecondary }]}>
                  Revenue & team pulse
                </Text>
                <Text
                  style={[styles.usageOrgTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {orgDisplayName}
                </Text>
              </View>
              <Pressable
                cssInterop={false}
                onPress={() => navigateTo('section:planner')}
                accessibilityRole="button"
                accessibilityLabel="Open Team Planner"
                style={({ pressed }) => [
                  styles.usageTag,
                  { backgroundColor: crmSoft, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Ionicons name="calendar-outline" size={13} color={crmAccent} />
                <Text style={[styles.usageTagText, { color: crmAccent }]}>
                  Planner
                </Text>
              </Pressable>
            </View>

            <View style={styles.usageMetricsRow}>
              {[
                {
                  label: isPro ? 'Won / Invoices' : 'Invoices (Pro)',
                  value: isPro ? (stats?.wonDealsThisMonth ?? 0) : '—',
                  color: isDark ? '#34D399' : '#059669',
                  onPress: () =>
                    isPro
                      ? navigateTo('/crm/invoices')
                      : openLockModal('Automated Invoices'),
                },
                {
                  label: teamActivity
                    ? `Active (${(teamActivity as any)?.wfhToday ?? 0} WFH)`
                    : `Team of ${stats?.teamCount ?? 0}`,
                  value: teamActivity?.presentToday ?? stats?.teamCount ?? 0,
                  color: isDark ? '#38BDF8' : '#0284C7',
                  onPress: () => navigateTo('section:team'),
                },
                {
                  label: 'Due today',
                  value: stats?.tasksDueToday ?? 0,
                  color:
                    (stats?.tasksDueToday ?? 0) > 0
                      ? crmAccent
                      : colors.textPrimary,
                  onPress: () => navigateTo('/crm/tasks'),
                },
              ].map((m) => (
                <Pressable
                  key={m.label}
                  cssInterop={false}
                  onPress={m.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={`${m.label}: ${m.value}`}
                  style={({ pressed }) => [
                    styles.usageMetricPill,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[styles.usageMetricVal, { color: m.color }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {typeof m.value === 'number'
                      ? m.value.toLocaleString()
                      : m.value}
                  </Text>
                  <Text
                    style={[
                      styles.usageMetricLabel,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* 4. Quick Actions ("Make your next move") */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.textPrimary, marginBottom: 8 },
            ]}
          >
            Make your next move
          </Text>
          <View style={styles.quickRow}>
            {[
              {
                title: 'Leads',
                subtitle: 'Prospects',
                icon: 'funnel-outline' as const,
                color: crmAccent,
                bgLight: '#F0FDFA',
                bgDark: 'rgba(20, 184, 166, 0.16)',
                locked: false,
                onPress: () => navigateTo('/products/crm/leads'),
              },
              {
                title: 'Pipeline',
                subtitle: 'Deal stages',
                icon: 'git-network-outline' as const,
                color: isDark ? '#A78BFA' : '#7C3AED',
                bgLight: '#F5F3FF',
                bgDark: 'rgba(139, 92, 246, 0.18)',
                locked: !isPro,
                onPress: () =>
                  isPro
                    ? navigateTo('/products/crm/pipeline')
                    : openLockModal('Sales Pipeline'),
              },
              {
                title: 'Team',
                subtitle: 'Attendance',
                icon: 'people-outline' as const,
                color: isDark ? '#34D399' : '#059669',
                bgLight: '#ECFDF5',
                bgDark: 'rgba(16, 185, 129, 0.16)',
                locked: false,
                onPress: () => navigateTo('section:team'),
              },
            ].map((item) => (
              <Pressable
                key={item.title}
                cssInterop={false}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}: ${item.subtitle}`}
                style={({ pressed }) => [
                  styles.quickTile,
                  { backgroundColor: colors.card },
                  cardBorderStyle,
                  getPlatformCardShadow(isDark, 'sm'),
                  pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
                ]}
              >
                <View style={styles.quickTopRow}>
                  <View
                    style={[
                      styles.quickIconBox,
                      { backgroundColor: isDark ? item.bgDark : item.bgLight },
                    ]}
                  >
                    <Ionicons name={item.icon} size={15} color={item.color} />
                  </View>
                  {item.locked && (
                    <Ionicons
                      name="lock-closed-outline"
                      size={12}
                      color={colors.textTertiary}
                    />
                  )}
                </View>
                <View style={{ gap: 1 }}>
                  <Text
                    style={[styles.quickTitle, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.quickSubtitle, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.subtitle}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* 5. CRM Modules (Grouped Card List with Filter Pills) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              CRM modules
            </Text>
            <Pressable
              cssInterop={false}
              onPress={() => navigateTo('section:planner')}
              hitSlop={8}
              style={styles.headerLinkBtn}
            >
              <Text style={[styles.headerLinkText, { color: colors.link }]}>
                Planner
              </Text>
              <Ionicons name="chevron-forward" size={13} color={colors.link} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillsRow}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  cssInterop={false}
                  onPress={() => {
                    triggerHaptic();
                    setSelectedCategory(cat.key);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.filterPill,
                    {
                      backgroundColor: isSelected
                        ? colors.buttonPrimary
                        : colors.card,
                      borderWidth: isDark ? 0 : 1,
                      borderColor: isSelected
                        ? colors.buttonPrimary
                        : colors.cardBorder,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      {
                        color: isSelected
                          ? colors.buttonPrimaryForeground
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.groupedListCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            {filteredModules.map((tile, idx) => {
              const isFeatureLocked =
                !isPro &&
                (tile.key === 'deals' ||
                  tile.key === 'payments' ||
                  tile.key === 'billing-profiles' ||
                  tile.key === 'invoices');
              const tint = getModuleTint(tile.category);

              return (
                <Pressable
                  key={tile.key}
                  cssInterop={false}
                  onPress={() => {
                    if (isFeatureLocked) {
                      openLockModal(tile.label);
                      return;
                    }
                    navigateTo(tile.route);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={tile.label}
                  style={({ pressed }) => [
                    styles.listRow,
                    idx < filteredModules.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.divider,
                    },
                    pressed && { backgroundColor: colors.surfaceSecondary },
                  ]}
                >
                  <View style={[styles.listIconBox, { backgroundColor: tint.bg }]}>
                    <Ionicons name={tile.icon} size={18} color={tint.color} />
                  </View>

                  <View style={styles.listRowBody}>
                    <View style={styles.listTitleRow}>
                      <Text
                        style={[styles.listTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {tile.label}
                      </Text>
                      {isFeatureLocked && (
                        <Ionicons
                          name="lock-closed-outline"
                          size={12}
                          color={colors.textTertiary}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.listSubtitle,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {tile.subtitle}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={colors.textTertiary}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 6. Compact Workspace / Plan Card (matching Social/WhatsApp/Telegram/Voice) */}
        <View
          style={[
            styles.planCard,
            {
              backgroundColor: isDark ? colors.card : '#F0FDFA',
              borderWidth: isDark ? 0 : 1,
              borderColor: '#CCFBF1',
            },
            getPlatformCardShadow(isDark, 'sm'),
          ]}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              numberOfLines={1}
              style={[styles.planCardTitle, { color: colors.textPrimary }]}
            >
              {resolvedPlan} workspace
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.planCardSub, { color: colors.textSecondary }]}
            >
              {stats?.totalLeads ?? 0} lead
              {(stats?.totalLeads ?? 0) === 1 ? '' : 's'} · Team of{' '}
              {stats?.teamCount ?? 0}
            </Text>
          </View>

          <Pressable
            cssInterop={false}
            onPress={openBilling}
            accessibilityRole="button"
            accessibilityLabel="View CRM plans"
            style={({ pressed }) => [
              styles.planCtaBtn,
              {
                backgroundColor: colors.buttonPrimary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.planCtaText,
                { color: colors.buttonPrimaryForeground },
              ]}
            >
              View plans
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <FeaturePlanModal
        visible={planModalVisible}
        onClose={() => setPlanModalVisible(false)}
        category="crm"
        featureName={lockedFeatureName}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  planPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.pill,
  },
  planPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    padding: 18,
    marginBottom: HOME_SPACING.md,
    borderRadius: HOME_RADIUS.card + 4,
  },
  heroGlowPrimary: {
    position: 'absolute',
    top: -46,
    right: -34,
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  heroGlowSecondary: {
    position: 'absolute',
    bottom: -54,
    right: 30,
    width: 112,
    height: 112,
    borderRadius: 56,
  },
  watermarkTopRight: {
    position: 'absolute',
    top: 14,
    right: 22,
    opacity: 0.08,
    transform: [{ rotate: '-12deg' }],
  },
  watermarkBottomRight: {
    position: 'absolute',
    bottom: 12,
    right: 18,
    opacity: 0.07,
    transform: [{ rotate: '10deg' }],
  },
  watermarkMidRight: {
    position: 'absolute',
    bottom: 20,
    right: 76,
    opacity: 0.06,
    transform: [{ rotate: '-14deg' }],
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 30,
    height: 30,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProductImage: {
    width: 22,
    height: 22,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontWeight: '800',
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18.5,
    marginTop: 5,
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 42,
    borderRadius: HOME_RADIUS.button,
  },
  primaryCtaText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  secondaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 42,
    borderRadius: HOME_RADIUS.button,
  },
  secondaryCtaText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.15,
  },
  sectionBlock: {
    marginBottom: HOME_SPACING.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  headerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  headerLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaBadgePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  metaBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 7,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  statLabel: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '500',
  },
  statIconBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  usageCard: {
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  usageTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  usageLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  usageOrgTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  usageTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  usageTagText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  usageMetricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  usageMetricPill: {
    flex: 1,
    borderRadius: HOME_RADIUS.button,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 2,
  },
  usageMetricVal: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  usageMetricLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 8,
  },
  quickTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  quickSubtitle: {
    fontSize: 11,
  },
  filterPillsRow: {
    gap: 8,
    paddingBottom: 10,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.pill,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  groupedListCard: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  listIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listRowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.15,
  },
  listSubtitle: {
    fontSize: 12,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  planCardTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  planCardSub: {
    fontSize: 12,
  },
  planCtaBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
  },
  planCtaText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
