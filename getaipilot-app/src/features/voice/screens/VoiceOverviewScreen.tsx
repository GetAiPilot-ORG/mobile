import { Ionicons } from '@expo/vector-icons';
import { FeaturePlanModal } from '@/components/FeaturePlanModal';
import { usePlatformSubscription } from '@/hooks/usePlatformSubscription';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import React, { useState } from 'react';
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
import { VoiceOverview, voiceApi } from '../api/voiceApi';
import { VoicePlanExpiredBanner } from '../components';
import { openVoiceWebBilling } from '../utils/voiceBilling';

interface Props {
  onNavigateTab?: (
    tab: 'overview' | 'calls' | 'campaigns' | 'contacts'
  ) => void;
  onOpenTriggerCall?: (assistantId?: string) => void;
  onOpenCreateCampaign?: () => void;
  onOpenCreateAssistant?: () => void;
  onEditAssistant?: (assistant: any) => void;
}

const VOICE_ICON = require('../../../../assets/images/products/voice.png');

const EMPTY: VoiceOverview = {
  totalAssistants: 0,
  activeCampaigns: 0,
  totalCalls: 0,
  creditBalance: 0,
  creditBalanceDisplay: '0 AI Mins',
};

export const VoiceOverviewScreen: React.FC<Props> = ({
  onNavigateTab,
  onOpenTriggerCall,
  onOpenCreateCampaign,
  onOpenCreateAssistant,
  onEditAssistant,
}) => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { hasVoice, planLabel } = usePlatformSubscription();
  const [planModalVisible, setPlanModalVisible] = useState(false);
  const [lockedFeatureName, setLockedFeatureName] = useState('AI Voice Calls');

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

  const {
    data = EMPTY,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['voice', 'overview'],
    queryFn: voiceApi.getOverview,
  });

  const { data: assistants = [] } = useQuery({
    queryKey: ['voice', 'assistants'],
    queryFn: () => voiceApi.getAssistants(),
  });

  const { data: numbers = [] } = useQuery({
    queryKey: ['voice', 'numbers'],
    queryFn: () => voiceApi.getNumbers(),
  });

  const navigate = (tab: 'overview' | 'calls' | 'campaigns' | 'contacts') => {
    triggerHaptic();
    onNavigateTab?.(tab);
  };

  const activeCampaignsCount = data?.activeCampaigns ?? 0;
  const creditDisplay =
    data?.creditBalanceDisplay || `${data?.creditBalance ?? 0} AI Mins`;
  const totalAssistantsCount = data?.totalAssistants ?? assistants.length ?? 0;
  const totalCallsCount = data?.totalCalls ?? 0;
  const rawMinutes =
    typeof data?.creditBalance === 'number'
      ? data.creditBalance
      : parseInt(creditDisplay.replace(/\D/g, '') || '0', 10);

  const resolvedPlan =
    planLabel && planLabel.trim().length > 0 ? planLabel.trim() : 'Free';
  const hasActiveSetup = numbers.length > 0 || assistants.length > 0;

  const voiceAccent = isDark ? '#A78BFA' : '#7C3AED';
  const voiceSoft = isDark ? 'rgba(167, 139, 250, 0.16)' : '#F5F3FF';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  const heroGradient = isDark
    ? (['#1A1134', '#14162F', '#11172A'] as const)
    : (['#F5F3FF', '#FAF8FF', '#FFFFFF'] as const);

  const isCompactLines = numbers.length <= 1;

  return (
    <>
      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
              queryClient.invalidateQueries({ queryKey: ['voice', 'assistants'] });
              queryClient.invalidateQueries({ queryKey: ['voice', 'numbers'] });
            }}
            tintColor={voiceAccent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {data?.isPlanExpired && (
          <VoicePlanExpiredBanner
            overview={data}
            onNavigateToLines={() => navigate('contacts')}
          />
        )}

        {/* 1. Hero Banner (themed cleanly with Home, Social Pilot, WhatsApp & Telegram) */}
        <View
          style={[
            styles.heroCard,
            cardBorderStyle,
            !isDark && { borderColor: '#EDE9FE' },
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
                  ? 'rgba(167, 139, 250, 0.18)'
                  : 'rgba(124, 58, 237, 0.10)',
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.heroGlowSecondary,
              {
                backgroundColor: isDark
                  ? 'rgba(56, 189, 248, 0.12)'
                  : 'rgba(14, 165, 233, 0.06)',
              },
            ]}
          />

          {/* Subtle Watermarks */}
          <View pointerEvents="none" style={styles.watermarkTopRight}>
            <Ionicons name="mic-outline" size={34} color={voiceAccent} />
          </View>
          <View pointerEvents="none" style={styles.watermarkBottomRight}>
            <Ionicons name="call-outline" size={28} color={voiceAccent} />
          </View>
          <View pointerEvents="none" style={styles.watermarkMidRight}>
            <Ionicons name="radio-outline" size={24} color={voiceAccent} />
          </View>

          {/* Top Eyebrow: Product Icon + Status Pill */}
          <View style={styles.heroTopRow}>
            <View style={styles.heroBrandRow}>
              <View style={[styles.heroIconWrap, { backgroundColor: voiceSoft }]}>
                <Image
                  source={VOICE_ICON}
                  style={styles.heroProductImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={[styles.heroEyebrow, { color: voiceAccent }]}>
                VOICE PILOT
              </Text>
            </View>

            <Pressable
              cssInterop={false}
              onPress={() => navigate('contacts')}
              accessibilityRole="button"
              accessibilityLabel={
                hasActiveSetup ? 'Voice gateway ready' : 'Setup voice lines'
              }
              style={({ pressed }) => [
                styles.statusPill,
                {
                  backgroundColor: hasActiveSetup
                    ? isDark
                      ? 'rgba(34, 197, 94, 0.16)'
                      : '#ECFDF5'
                    : isDark
                      ? 'rgba(245, 158, 11, 0.16)'
                      : '#FEF3C7',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: hasActiveSetup ? '#22C55E' : '#F59E0B' },
                ]}
              />
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color: hasActiveSetup
                      ? isDark
                        ? '#4ADE80'
                        : '#15803D'
                      : isDark
                        ? '#FDE68A'
                        : '#B45309',
                  },
                ]}
              >
                {hasActiveSetup ? 'Ready' : 'Setup'}
              </Text>
            </Pressable>
          </View>

          {/* Headline & Subtitle */}
          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            A better way{'\n'}to call.
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
            Deploy 24/7 AI voice agents for inbound support, campaigns & call tracking.
          </Text>

          {/* Hero CTA Buttons */}
          <View style={styles.heroActionsRow}>
            <Pressable
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                if (!hasVoice) {
                  openLockModal('AI Voice Calls');
                  return;
                }
                onOpenTriggerCall?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="Make a call"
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
                name={!hasVoice ? 'lock-closed' : 'call-outline'}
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
                Make a call
              </Text>
            </Pressable>

            <Pressable
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                if (!hasVoice) {
                  openLockModal('AI Calling Minutes');
                  return;
                }
                openVoiceWebBilling(queryClient, isDark);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add minutes"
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
                name={!hasVoice ? 'lock-closed-outline' : 'flash-outline'}
                size={15}
                color={colors.textPrimary}
              />
              <Text
                style={[styles.secondaryCtaText, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                Add minutes
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2. Phone Lines ("Your phone lines", matching Your channels / Your numbers) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Your phone lines
            </Text>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel="Manage phone lines"
              onPress={() => navigate('contacts')}
              hitSlop={8}
              style={styles.headerLinkBtn}
            >
              <Text style={[styles.headerLinkText, { color: colors.link }]}>
                {numbers.length > 0 ? 'Manage' : 'Setup'}
              </Text>
              <Ionicons name="chevron-forward" size={13} color={colors.link} />
            </Pressable>
          </View>

          {numbers.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card },
                cardBorderStyle,
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              <View style={[styles.emptyIconCircle, { backgroundColor: voiceSoft }]}>
                <Ionicons name="phone-portrait-outline" size={22} color={voiceAccent} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No phone lines yet
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                Connect or claim a dedicated calling line to start inbound & outbound AI calls.
              </Text>
              <Pressable
                cssInterop={false}
                onPress={() => navigate('contacts')}
                style={({ pressed }) => [
                  styles.emptyActionBtn,
                  {
                    backgroundColor: colors.buttonPrimary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.emptyActionText,
                    { color: colors.buttonPrimaryForeground },
                  ]}
                >
                  Manage lines
                </Text>
              </Pressable>
            </View>
          ) : isCompactLines ? (
            <View style={styles.linesRow}>
              {numbers.map((number: any, idx: number) => (
                <PhoneLineCard
                  key={number.id ?? `num-${idx}`}
                  phoneNumber={number.phone_number || 'Voice Line'}
                  status={number.status || 'Active'}
                  isDark={isDark}
                  colors={colors}
                  voiceAccent={voiceAccent}
                  voiceSoft={voiceSoft}
                  cardBorderStyle={cardBorderStyle}
                  flex={1}
                  onPress={() => navigate('contacts')}
                />
              ))}
              <AddLineCard
                colors={colors}
                voiceAccent={voiceAccent}
                cardBorderStyle={cardBorderStyle}
                flex={1}
                onPress={() => navigate('contacts')}
              />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.horizontalBleed}
              contentContainerStyle={styles.horizontalScrollContent}
            >
              {numbers.map((number: any, idx: number) => (
                <PhoneLineCard
                  key={number.id ?? `num-${idx}`}
                  phoneNumber={number.phone_number || 'Voice Line'}
                  status={number.status || 'Active'}
                  isDark={isDark}
                  colors={colors}
                  voiceAccent={voiceAccent}
                  voiceSoft={voiceSoft}
                  cardBorderStyle={cardBorderStyle}
                  width={186}
                  onPress={() => navigate('contacts')}
                />
              ))}
              <AddLineCard
                colors={colors}
                voiceAccent={voiceAccent}
                cardBorderStyle={cardBorderStyle}
                width={116}
                onPress={() => navigate('contacts')}
              />
            </ScrollView>
          )}
        </View>

        {/* 3. At a glance (3-column stat tiles) */}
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
                Voice Gateway
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            {[
              {
                label: 'Assistants',
                value: totalAssistantsCount,
                icon: 'sparkles-outline' as const,
                color: voiceAccent,
                bgLight: '#F5F3FF',
                bgDark: 'rgba(167, 139, 250, 0.16)',
                onPress: () => {
                  if (!hasVoice) {
                    openLockModal('AI Voice Assistants');
                    return;
                  }
                  onOpenCreateAssistant?.();
                },
              },
              {
                label: 'Campaigns',
                value: activeCampaignsCount,
                icon: 'megaphone-outline' as const,
                color: isDark ? '#34D399' : '#059669',
                bgLight: '#ECFDF5',
                bgDark: 'rgba(16, 185, 129, 0.16)',
                onPress: () => navigate('campaigns'),
              },
              {
                label: 'Calls',
                value: totalCallsCount,
                icon: 'call-outline' as const,
                color: isDark ? '#38BDF8' : '#0284C7',
                bgLight: '#EFF6FF',
                bgDark: 'rgba(56, 189, 248, 0.16)',
                onPress: () => navigate('calls'),
              },
            ].map((item) => (
              <Pressable
                key={item.label}
                cssInterop={false}
                onPress={() => {
                  triggerHaptic();
                  item.onPress();
                }}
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

        {/* 4. Calling Balance Card (matching WhatsApp Balance & Telegram Revenue cards) */}
        <View style={styles.sectionBlock}>
          <Pressable
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              if (!hasVoice) {
                openLockModal('AI Calling Minutes');
                return;
              }
              openVoiceWebBilling(queryClient, isDark);
            }}
            accessibilityRole="button"
            accessibilityLabel="Add AI calling minutes"
            style={({ pressed }) => [
              styles.usageCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
              pressed && { opacity: 0.9 },
            ]}
          >
            <View style={styles.usageTopRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[styles.usageLabel, { color: colors.textSecondary }]}>
                  Your calling balance
                </Text>
                <Text
                  style={[styles.usageBalance, { color: colors.textPrimary }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {rawMinutes.toLocaleString()}{' '}
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '600',
                      color: colors.textSecondary,
                    }}
                  >
                    AI mins
                  </Text>
                </Text>
              </View>
              <View style={[styles.usageTag, { backgroundColor: voiceSoft }]}>
                <Ionicons
                  name={!hasVoice ? 'lock-closed-outline' : 'flash-outline'}
                  size={13}
                  color={voiceAccent}
                />
                <Text style={[styles.usageTagText, { color: voiceAccent }]}>
                  Top up
                </Text>
              </View>
            </View>

            <View style={styles.usageMetricsRow}>
              {[
                {
                  label: 'Phone lines',
                  value: numbers.length,
                  color: voiceAccent,
                },
                {
                  label: 'Assistants',
                  value: totalAssistantsCount,
                  color: colors.textPrimary,
                },
                {
                  label: 'Campaigns',
                  value: activeCampaignsCount,
                  color: isDark ? '#34D399' : '#059669',
                },
              ].map((m) => (
                <View
                  key={m.label}
                  style={[
                    styles.usageMetricPill,
                    { backgroundColor: colors.surfaceSecondary },
                  ]}
                >
                  <Text
                    style={[styles.usageMetricVal, { color: m.color }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {m.value.toLocaleString()}
                  </Text>
                  <Text
                    style={[styles.usageMetricLabel, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {m.label}
                  </Text>
                </View>
              ))}
            </View>
          </Pressable>
        </View>

        {/* 5. Quick Actions ("Get started", matching Social/WhatsApp/Telegram quick row) */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.textPrimary, marginBottom: 8 },
            ]}
          >
            Get started
          </Text>
          <View style={styles.quickRow}>
            {[
              {
                title: 'New assistant',
                subtitle: 'AI agent',
                icon: 'sparkles-outline' as const,
                color: voiceAccent,
                bgLight: '#F5F3FF',
                bgDark: 'rgba(167, 139, 250, 0.16)',
                locked: !hasVoice,
                onPress: () => {
                  if (!hasVoice) {
                    openLockModal('AI Voice Assistants');
                    return;
                  }
                  onOpenCreateAssistant?.();
                },
              },
              {
                title: 'New campaign',
                subtitle: 'Outbound',
                icon: 'megaphone-outline' as const,
                color: isDark ? '#34D399' : '#059669',
                bgLight: '#ECFDF5',
                bgDark: 'rgba(16, 185, 129, 0.16)',
                locked: !hasVoice,
                onPress: () => {
                  if (!hasVoice) {
                    openLockModal('Voice Campaigns');
                    return;
                  }
                  if (onOpenCreateCampaign) {
                    onOpenCreateCampaign();
                  } else {
                    navigate('campaigns');
                  }
                },
              },
              {
                title: 'Call history',
                subtitle: 'Logs & audio',
                icon: 'call-outline' as const,
                color: '#F59E0B',
                bgLight: '#FFFBEB',
                bgDark: 'rgba(245, 158, 11, 0.16)',
                locked: false,
                onPress: () => navigate('calls'),
              },
            ].map((item) => (
              <Pressable
                key={item.title}
                cssInterop={false}
                onPress={() => {
                  triggerHaptic();
                  item.onPress();
                }}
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

        {/* 6. Grouped Assistants List */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Your assistants
            </Text>
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (!hasVoice) {
                  openLockModal('Custom AI Voice Assistants');
                  return;
                }
                triggerHaptic();
                onOpenCreateAssistant?.();
              }}
              hitSlop={8}
              style={styles.headerLinkBtn}
            >
              <Text style={[styles.headerLinkText, { color: colors.link }]}>
                Add new
              </Text>
              <Ionicons name="chevron-forward" size={13} color={colors.link} />
            </Pressable>
          </View>

          {assistants.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card },
                cardBorderStyle,
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              <View style={[styles.emptyIconCircle, { backgroundColor: voiceSoft }]}>
                <Ionicons name="sparkles-outline" size={22} color={voiceAccent} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {isLoading
                  ? 'Loading assistants…'
                  : 'Your first assistant starts here'}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                Set up a voice, persona, and instructions for your AI calls.
              </Text>
              <Pressable
                cssInterop={false}
                onPress={() => {
                  if (!hasVoice) {
                    openLockModal('Custom AI Voice Assistants');
                    return;
                  }
                  triggerHaptic();
                  onOpenCreateAssistant?.();
                }}
                style={({ pressed }) => [
                  styles.emptyActionBtn,
                  {
                    backgroundColor: colors.buttonPrimary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.emptyActionText,
                    { color: colors.buttonPrimaryForeground },
                  ]}
                >
                  Create assistant
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.groupedListCard,
                { backgroundColor: colors.card },
                cardBorderStyle,
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              {assistants.map((assistant: any, idx: number) => (
                <Pressable
                  key={assistant.id}
                  cssInterop={false}
                  onPress={() => {
                    if (!hasVoice) {
                      openLockModal('AI Voice Calls');
                      return;
                    }
                    triggerHaptic();
                    onOpenTriggerCall?.(assistant.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={assistant.name}
                  style={({ pressed }) => [
                    styles.listRow,
                    idx < assistants.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.divider,
                    },
                    pressed && { backgroundColor: colors.surfaceSecondary },
                  ]}
                >
                  <View style={[styles.listIconBox, { backgroundColor: voiceSoft }]}>
                    <Ionicons
                      name="sparkles-outline"
                      size={18}
                      color={voiceAccent}
                    />
                  </View>

                  <View style={styles.listRowBody}>
                    <View style={styles.listTitleRow}>
                      <Text
                        style={[styles.listTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {assistant.name}
                      </Text>
                      {!hasVoice && (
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
                      Tap to start a call
                    </Text>
                  </View>

                  <Pressable
                    cssInterop={false}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${assistant.name}`}
                    style={({ pressed }) => [
                      styles.editPill,
                      {
                        backgroundColor: colors.surfaceSecondary,
                        borderWidth: isDark ? 0 : 1,
                        borderColor: colors.cardBorder,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (!hasVoice) {
                        openLockModal('Custom AI Voice Assistants');
                        return;
                      }
                      triggerHaptic();
                      onEditAssistant?.(assistant);
                    }}
                  >
                    <Ionicons
                      name="create-outline"
                      size={13}
                      color={colors.textPrimary}
                    />
                    <Text
                      style={[styles.editPillText, { color: colors.textPrimary }]}
                    >
                      Edit
                    </Text>
                  </Pressable>

                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={colors.textTertiary}
                  />
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* 7. Compact Workspace / Plan Card (matching Social/WhatsApp/Telegram) */}
        <View
          style={[
            styles.planCard,
            {
              backgroundColor: isDark ? colors.card : '#F5F3FF',
              borderWidth: isDark ? 0 : 1,
              borderColor: '#EDE9FE',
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
              {assistants.length} assistant{assistants.length === 1 ? '' : 's'} ·{' '}
              {numbers.length} phone line{numbers.length === 1 ? '' : 's'}
            </Text>
          </View>

          <Pressable
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              router.push('/account/plans?category=calling' as any);
            }}
            accessibilityRole="button"
            accessibilityLabel="View Voice Pilot plans"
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
        category="calling"
        featureName={lockedFeatureName}
      />
    </>
  );
};

const PhoneLineCard: React.FC<{
  phoneNumber: string;
  status: string;
  isDark: boolean;
  colors: ReturnType<typeof getColors>;
  voiceAccent: string;
  voiceSoft: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({
  phoneNumber,
  status,
  isDark,
  colors,
  voiceAccent,
  voiceSoft,
  cardBorderStyle,
  width,
  flex,
  onPress,
}) => {
  const isActive = status.toLowerCase().includes('active');
  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Phone line ${phoneNumber}`}
      style={({ pressed }) => [
        width ? { width } : { flex: flex ?? 1 },
        { minWidth: 0 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
      ]}
    >
      <View
        style={[
          styles.lineCard,
          { backgroundColor: colors.card },
          cardBorderStyle,
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        <View style={styles.lineCardTop}>
          <View style={[styles.lineAvatar, { backgroundColor: voiceSoft }]}>
            <Ionicons
              name="phone-portrait-outline"
              size={15}
              color={voiceAccent}
            />
          </View>
          <View
            style={[
              styles.lineStatusPill,
              {
                backgroundColor: isActive
                  ? isDark
                    ? 'rgba(34, 197, 94, 0.16)'
                    : '#ECFDF5'
                  : voiceSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.lineStatusText,
                {
                  color: isActive
                    ? isDark
                      ? '#4ADE80'
                      : '#15803D'
                    : voiceAccent,
                },
              ]}
              numberOfLines={1}
            >
              {status}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.lineNumber, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {phoneNumber}
        </Text>
      </View>
    </Pressable>
  );
};

const AddLineCard: React.FC<{
  colors: ReturnType<typeof getColors>;
  voiceAccent: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({ colors, voiceAccent, cardBorderStyle, width, flex, onPress }) => (
  <Pressable
    cssInterop={false}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Add or manage phone line"
    style={({ pressed }) => [
      width ? { width } : { flex: flex ?? 1 },
      { minWidth: 0 },
      pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
    ]}
  >
    <View
      style={[
        styles.addLineCard,
        { backgroundColor: colors.card },
        cardBorderStyle,
      ]}
    >
      <Ionicons name="add-circle-outline" size={20} color={voiceAccent} />
      <Text
        style={[styles.addLineText, { color: colors.textSecondary }]}
        numberOfLines={1}
      >
        Add line
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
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
  emptyCard: {
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12.5,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 300,
  },
  emptyActionBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
  },
  emptyActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  linesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  horizontalBleed: {
    marginHorizontal: -16,
  },
  horizontalScrollContent: {
    paddingHorizontal: 16,
    gap: 10,
    paddingBottom: 4,
  },
  lineCard: {
    borderRadius: 14,
    padding: 12,
    minHeight: 82,
    justifyContent: 'space-between',
    gap: 10,
  },
  lineCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lineAvatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.pill,
  },
  lineStatusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  lineNumber: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  addLineCard: {
    borderRadius: 14,
    padding: 12,
    minHeight: 82,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addLineText: {
    fontSize: 12,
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
  usageBalance: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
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
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.sm,
  },
  editPillText: {
    fontSize: 11.5,
    fontWeight: '600',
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
