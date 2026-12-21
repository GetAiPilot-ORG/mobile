import React, { useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { usePlatformSubscription } from '@/hooks/usePlatformSubscription';
import { FeaturePlanModal } from '@/components/FeaturePlanModal';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import {
  TELEGRAM_FEATURES,
  TelegramCategory as FeatureCategory,
} from '../config/telegramFeatures';
import { TelegramToolKey } from '../types';

type TelegramCategory = 'all' | FeatureCategory;

const CATEGORIES: { key: TelegramCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'automation', label: 'Automation' },
  { key: 'monetization', label: 'Monetize' },
  { key: 'growth', label: 'Growth' },
];

const TELEGRAM_ICON = require('../../../../assets/images/products/telegram.png');

interface OverviewScreenProps {
  summary: any;
  realRevenue: number;
  deepLinksCount: number;
  botsList: any[];
  botsTargetTab?: string;
  chats: any[];
  forwardRules: any[];
  subManagerPages: any[];
  subPlans: any[];
  isRefetching: boolean;
  onRefresh: () => void;
  onNavigate: (tab: string) => void;
  onOpenModal: (
    key: TelegramToolKey | 'sub_manager_create' | 'tracker_connect' | 'tracker_links'
  ) => void;
  isConnected?: boolean;
  connectedLabel?: string | null;
  activeSubscribersCount?: number;
  totalJoinsCount?: number;
  planLabel?: string;
  onOpenConnectModal?: () => void;
}

interface ChannelDisplayItem {
  id: string;
  title: string;
  subtitle: string;
  kind: 'Bot' | 'Channel';
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  summary,
  realRevenue,
  deepLinksCount,
  botsList,
  botsTargetTab = 'bots',
  chats,
  forwardRules,
  subManagerPages,
  onNavigate,
  onOpenModal,
  isConnected,
  connectedLabel,
  activeSubscribersCount = 0,
  totalJoinsCount,
  planLabel: propPlanLabel,
  onOpenConnectModal,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const { hasTelegram, planLabel: hookPlanLabel } = usePlatformSubscription();

  const [selectedCategory, setSelectedCategory] =
    useState<TelegramCategory>('all');
  const [lockedModal, setLockedModal] = useState<{
    visible: boolean;
    title: string;
  } | null>(null);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const gateAction = (title: string, action: () => void) => {
    triggerHaptic();
    if (!hasTelegram) {
      setLockedModal({ visible: true, title });
      return;
    }
    action();
  };

  const telegramAccent = isDark ? '#38BDF8' : '#0284C7';
  const telegramSoft = isDark ? 'rgba(56, 189, 248, 0.16)' : '#EFF6FF';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  const heroGradient = isDark
    ? (['#091B2E', '#0F1A33', '#11172A'] as const)
    : (['#EFF6FF', '#F5FAFF', '#FFFFFF'] as const);

  const resolvedConnected =
    typeof isConnected === 'boolean'
      ? isConnected
      : botsList.length > 0 || chats.length > 0;

  const resolvedPlan =
    (propPlanLabel && propPlanLabel.trim()) ||
    (hookPlanLabel && hookPlanLabel.trim()) ||
    'Free';

  const resolvedJoins =
    typeof totalJoinsCount === 'number'
      ? totalJoinsCount
      : Number(summary?.totalJoins ?? summary?.total_joins ?? 0);

  const channelItems: ChannelDisplayItem[] = useMemo(() => {
    const items: ChannelDisplayItem[] = [];
    const seen = new Set<string>();

    (botsList || []).forEach((bot: any, idx: number) => {
      const id = String(bot?.id ?? bot?.bot_id ?? `bot-${idx}`);
      if (seen.has(`bot:${id}`)) return;
      seen.add(`bot:${id}`);
      const name =
        bot?.bot_name ||
        bot?.support_name ||
        bot?.name ||
        (bot?.bot_username ? `@${bot.bot_username}` : 'Telegram Bot');
      const handle = bot?.bot_username
        ? `@${String(bot.bot_username).replace(/^@/, '')}`
        : 'Connected bot';
      items.push({ id: `bot-${id}`, title: name, subtitle: handle, kind: 'Bot' });
    });

    (chats || []).forEach((chat: any, idx: number) => {
      const id = String(chat?.id ?? chat?.channel_id ?? `chat-${idx}`);
      if (seen.has(`chat:${id}`)) return;
      seen.add(`chat:${id}`);
      const title =
        chat?.channel_name ||
        chat?.title ||
        chat?.name ||
        (chat?.username ? `@${chat.username}` : 'Telegram Channel');
      const subtitle = chat?.username
        ? `@${String(chat.username).replace(/^@/, '')}`
        : chat?.channel_id
          ? `ID ${String(chat.channel_id).slice(-8)}`
          : 'Synced channel';
      items.push({
        id: `chat-${id}`,
        title,
        subtitle,
        kind: 'Channel',
      });
    });

    return items;
  }, [botsList, chats]);

  const filteredTools = useMemo(
    () =>
      TELEGRAM_FEATURES.filter((feature) =>
        selectedCategory === 'all' ? true : feature.category === selectedCategory
      ),
    [selectedCategory]
  );

  const getCategoryTint = (category: FeatureCategory) => {
    if (category === 'automation') {
      return {
        color: telegramAccent,
        bg: telegramSoft,
      };
    }
    if (category === 'monetization') {
      return {
        color: isDark ? '#34D399' : '#059669',
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
      };
    }
    return {
      color: isDark ? '#A78BFA' : '#7C3AED',
      bg: isDark ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
    };
  };

  const handleConnectAction = () => {
    triggerHaptic();
    if (onOpenConnectModal) {
      onOpenConnectModal();
    } else {
      onOpenModal('tracker_connect');
    }
  };

  const isCompactChannels = channelItems.length <= 1;

  return (
    <View style={styles.root}>
      {/* 1. Hero Banner (themed cleanly with Home, Social Pilot & WhatsApp) */}
      <View
        style={[
          styles.heroCard,
          cardBorderStyle,
          !isDark && { borderColor: '#DBEAFE' },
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
                ? 'rgba(56, 189, 248, 0.16)'
                : 'rgba(14, 165, 233, 0.10)',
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
          <Ionicons name="paper-plane-outline" size={34} color={telegramAccent} />
        </View>
        <View pointerEvents="none" style={styles.watermarkBottomRight}>
          <Ionicons name="git-compare-outline" size={28} color={telegramAccent} />
        </View>
        <View pointerEvents="none" style={styles.watermarkMidRight}>
          <Ionicons name="people-outline" size={24} color={telegramAccent} />
        </View>

        {/* Top Eyebrow: Product Icon + Status Pill */}
        <View style={styles.heroTopRow}>
          <View style={styles.heroBrandRow}>
            <View style={[styles.heroIconWrap, { backgroundColor: telegramSoft }]}>
              <Image
                source={TELEGRAM_ICON}
                style={styles.heroProductImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.heroEyebrow, { color: telegramAccent }]}>
              TELEGRAM PILOT
            </Text>
          </View>

          <Pressable
            cssInterop={false}
            onPress={handleConnectAction}
            accessibilityRole="button"
            accessibilityLabel={
              resolvedConnected ? 'Telegram connected' : 'Setup Telegram connection'
            }
            style={({ pressed }) => [
              styles.statusPill,
              {
                backgroundColor: resolvedConnected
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
                { backgroundColor: resolvedConnected ? '#22C55E' : '#F59E0B' },
              ]}
            />
            <Text
              style={[
                styles.statusPillText,
                {
                  color: resolvedConnected
                    ? isDark
                      ? '#4ADE80'
                      : '#15803D'
                    : isDark
                      ? '#FDE68A'
                      : '#B45309',
                },
              ]}
              numberOfLines={1}
            >
              {resolvedConnected
                ? connectedLabel
                  ? `@${String(connectedLabel).replace(/^@/, '')}`
                  : 'Connected'
                : 'Setup'}
            </Text>
          </Pressable>
        </View>

        {/* Headline & Subtitle */}
        <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
          Automate channels{'\n'}& grow communities.
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Mirror posts, track invite joins, and monetize VIP groups in one hub.
        </Text>

        {/* Hero CTA Buttons */}
        <View style={styles.heroActionsRow}>
          <Pressable
            cssInterop={false}
            onPress={() => {
              if (resolvedConnected) {
                gateAction('Auto Forward', () => onNavigate('automations'));
              } else {
                handleConnectAction();
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={
              resolvedConnected ? 'Add forward rule' : 'Connect Telegram'
            }
            style={({ pressed }) => [
              styles.primaryCtaBtn,
              {
                backgroundColor: colors.buttonPrimary,
                opacity: pressed ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            {resolvedConnected && !hasTelegram ? (
              <Ionicons
                name="lock-closed"
                size={14}
                color={colors.buttonPrimaryForeground}
              />
            ) : (
              <Ionicons
                name={resolvedConnected ? 'add-circle-outline' : 'paper-plane-outline'}
                size={16}
                color={colors.buttonPrimaryForeground}
              />
            )}
            <Text
              style={[
                styles.primaryCtaText,
                { color: colors.buttonPrimaryForeground },
              ]}
              numberOfLines={1}
            >
              {resolvedConnected ? 'Add forward rule' : 'Connect Telegram'}
            </Text>
          </Pressable>

          <Pressable
            cssInterop={false}
            onPress={() =>
              gateAction('Broadcast', () => onNavigate('broadcast'))
            }
            accessibilityRole="button"
            accessibilityLabel="Open Telegram Broadcast"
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
              name="megaphone-outline"
              size={15}
              color={colors.textPrimary}
            />
            <Text
              style={[styles.secondaryCtaText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              Broadcast
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Connected Bots & Channels */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Bots & channels
          </Text>
          <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={
              channelItems.length > 0 ? 'Manage bots and channels' : 'Connect Telegram'
            }
            onPress={() => {
              triggerHaptic();
              if (channelItems.length > 0) {
                onNavigate(botsTargetTab);
              } else {
                handleConnectAction();
              }
            }}
            hitSlop={8}
            style={styles.headerLinkBtn}
          >
            <Text style={[styles.headerLinkText, { color: colors.link }]}>
              {channelItems.length > 0 ? 'Manage' : 'Connect'}
            </Text>
            <Ionicons name="chevron-forward" size={13} color={colors.link} />
          </Pressable>
        </View>

        {channelItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: telegramSoft }]}>
              <Ionicons name="paper-plane-outline" size={22} color={telegramAccent} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Connect your Telegram bot or channel
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Link your Telegram session or bot token to automate forwarding, tracking & VIP groups.
            </Text>
            <Pressable
              cssInterop={false}
              onPress={handleConnectAction}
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
                Connect Telegram
              </Text>
            </Pressable>
          </View>
        ) : isCompactChannels ? (
          <View style={styles.channelsRow}>
            {channelItems.map((item) => (
              <ChannelCard
                key={item.id}
                title={item.title}
                subtitle={item.subtitle}
                kind={item.kind}
                isDark={isDark}
                colors={colors}
                telegramAccent={telegramAccent}
                telegramSoft={telegramSoft}
                cardBorderStyle={cardBorderStyle}
                flex={1}
                onPress={() => {
                  triggerHaptic();
                  onNavigate(item.kind === 'Bot' ? botsTargetTab : 'bots');
                }}
              />
            ))}
            <AddChannelCard
              colors={colors}
              telegramAccent={telegramAccent}
              cardBorderStyle={cardBorderStyle}
              flex={1}
              onPress={handleConnectAction}
            />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalBleed}
            contentContainerStyle={styles.horizontalScrollContent}
          >
            {channelItems.map((item) => (
              <ChannelCard
                key={item.id}
                title={item.title}
                subtitle={item.subtitle}
                kind={item.kind}
                isDark={isDark}
                colors={colors}
                telegramAccent={telegramAccent}
                telegramSoft={telegramSoft}
                cardBorderStyle={cardBorderStyle}
                width={186}
                onPress={() => {
                  triggerHaptic();
                  onNavigate(item.kind === 'Bot' ? botsTargetTab : 'bots');
                }}
              />
            ))}
            <AddChannelCard
              colors={colors}
              telegramAccent={telegramAccent}
              cardBorderStyle={cardBorderStyle}
              width={116}
              onPress={handleConnectAction}
            />
          </ScrollView>
        )}
      </View>

      {/* 3. At a glance (3-column stat tiles matching SocialOverviewTab & WhatsAppOverviewTab) */}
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
              Live sync
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          {[
            {
              label: 'Channels',
              value: chats.length,
              icon: 'megaphone-outline' as const,
              color: telegramAccent,
              bgLight: '#EFF6FF',
              bgDark: 'rgba(56, 189, 248, 0.16)',
              onPress: () => onNavigate('bots'),
            },
            {
              label: 'Bots',
              value: botsList.length,
              icon: 'hardware-chip-outline' as const,
              color: isDark ? '#A78BFA' : '#7C3AED',
              bgLight: '#F5F3FF',
              bgDark: 'rgba(139, 92, 246, 0.18)',
              onPress: () => onNavigate(botsTargetTab),
            },
            {
              label: 'Rules',
              value: forwardRules.length,
              icon: 'git-compare-outline' as const,
              color: isDark ? '#34D399' : '#059669',
              bgLight: '#ECFDF5',
              bgDark: 'rgba(16, 185, 129, 0.16)',
              onPress: () =>
                gateAction('Auto Forward', () => onNavigate('automations')),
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

      {/* 4. Revenue & Growth Card (matching WhatsApp Balance Card) */}
      <View style={styles.sectionBlock}>
        <Pressable
          cssInterop={false}
          onPress={() =>
            gateAction('Subscriptions', () => onNavigate('sub_manager'))
          }
          accessibilityRole="button"
          accessibilityLabel="Open SubManager revenue overview"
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
                Total revenue
              </Text>
              <Text style={[styles.usageBalance, { color: colors.textPrimary }]}>
                ₹{Math.round(realRevenue).toLocaleString('en-IN')}
              </Text>
            </View>
            <View
              style={[
                styles.usageTag,
                {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.16)'
                    : '#ECFDF5',
                },
              ]}
            >
              <Ionicons
                name="diamond-outline"
                size={14}
                color={isDark ? '#34D399' : '#059669'}
              />
              <Text
                style={[
                  styles.usageTagText,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
              >
                SubManager
              </Text>
            </View>
          </View>

          <View style={styles.usageMetricsRow}>
            {[
              {
                label: 'VIP members',
                value: activeSubscribersCount,
                color: isDark ? '#34D399' : '#059669',
              },
              {
                label: 'Tracked joins',
                value: resolvedJoins,
                color: telegramAccent,
              },
              {
                label: 'Deep links',
                value: deepLinksCount,
                color: colors.textPrimary,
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

      {/* 5. Quick Actions ("Keep growing", matching Social & WhatsApp Overviews) */}
      <View style={styles.sectionBlock}>
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.textPrimary, marginBottom: 8 },
          ]}
        >
          Keep growing
        </Text>
        <View style={styles.quickRow}>
          {[
            {
              title: 'Join link',
              subtitle: 'Trackers',
              icon: 'link-outline' as const,
              color: telegramAccent,
              bgLight: '#EFF6FF',
              bgDark: 'rgba(56, 189, 248, 0.16)',
              onPress: () =>
                gateAction('Join Tracking', () => onOpenModal('tracker_links')),
            },
            {
              title: 'VIP page',
              subtitle: 'Paywalls',
              icon: 'card-outline' as const,
              color: isDark ? '#34D399' : '#059669',
              bgLight: '#ECFDF5',
              bgDark: 'rgba(16, 185, 129, 0.16)',
              onPress: () =>
                gateAction('Subscriptions', () =>
                  onOpenModal('sub_manager_create')
                ),
            },
            {
              title: 'Broadcast',
              subtitle: 'Campaigns',
              icon: 'megaphone-outline' as const,
              color: '#F59E0B',
              bgLight: '#FFFBEB',
              bgDark: 'rgba(245, 158, 11, 0.16)',
              onPress: () =>
                gateAction('Broadcast', () => onNavigate('broadcast')),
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
              <View
                style={[
                  styles.quickIconBox,
                  { backgroundColor: isDark ? item.bgDark : item.bgLight },
                ]}
              >
                <Ionicons name={item.icon} size={15} color={item.color} />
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

      {/* 6. Grouped Tools List with Category Filter Pills */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            All tools
          </Text>
          <View
            style={[
              styles.metaBadgePill,
              { backgroundColor: colors.card },
              cardBorderStyle,
            ]}
          >
            <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>
              {filteredTools.length} tools
            </Text>
          </View>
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
          {filteredTools.map((feature, idx) => {
            const tint = getCategoryTint(feature.category);
            return (
              <Pressable
                key={feature.id}
                cssInterop={false}
                onPress={() =>
                  gateAction(feature.title, () => onNavigate(feature.route))
                }
                accessibilityRole="button"
                accessibilityLabel={feature.title}
                style={({ pressed }) => [
                  styles.listRow,
                  idx < filteredTools.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.divider,
                  },
                  pressed && { backgroundColor: colors.surfaceSecondary },
                ]}
              >
                <View style={[styles.listIconBox, { backgroundColor: tint.bg }]}>
                  <HugeiconsIcon
                    icon={feature.icon}
                    size={19}
                    color={tint.color}
                    strokeWidth={1.8}
                  />
                </View>

                <View style={styles.listRowBody}>
                  <View style={styles.listTitleRow}>
                    <Text
                      style={[styles.listTitle, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {feature.title}
                    </Text>
                    {!hasTelegram && (
                      <Ionicons
                        name="lock-closed-outline"
                        size={12}
                        color={colors.textTertiary}
                      />
                    )}
                  </View>
                  <Text
                    style={[styles.listSubtitle, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {feature.description}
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

      {/* 7. Compact Workspace / Plan Card (matching Social & WhatsApp Overviews) */}
      <View
        style={[
          styles.planCard,
          {
            backgroundColor: isDark ? colors.card : '#EFF6FF',
            borderWidth: isDark ? 0 : 1,
            borderColor: '#DBEAFE',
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
            {chats.length} channel{chats.length === 1 ? '' : 's'} ·{' '}
            {subManagerPages.length} VIP page
            {subManagerPages.length === 1 ? '' : 's'}
          </Text>
        </View>

        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            router.push('/account/plans' as any);
          }}
          accessibilityRole="button"
          accessibilityLabel="View Telegram plans"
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

      <FeaturePlanModal
        visible={Boolean(lockedModal?.visible)}
        onClose={() => setLockedModal(null)}
        featureName={lockedModal?.title || 'Telegram Tool'}
        category="telegram"
      />
    </View>
  );
};

const ChannelCard: React.FC<{
  title: string;
  subtitle: string;
  kind: 'Bot' | 'Channel';
  isDark: boolean;
  colors: ReturnType<typeof getColors>;
  telegramAccent: string;
  telegramSoft: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({
  title,
  subtitle,
  kind,
  isDark,
  colors,
  telegramAccent,
  telegramSoft,
  cardBorderStyle,
  width,
  flex,
  onPress,
}) => {
  const isBot = kind === 'Bot';
  const badgeColor = isBot ? (isDark ? '#A78BFA' : '#7C3AED') : telegramAccent;
  const badgeBg = isBot
    ? isDark
      ? 'rgba(139, 92, 246, 0.18)'
      : '#F5F3FF'
    : telegramSoft;

  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${kind} ${title}`}
      style={({ pressed }) => [
        width ? { width } : { flex: flex ?? 1 },
        { minWidth: 0 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
      ]}
    >
      <View
        style={[
          styles.channelCard,
          { backgroundColor: colors.card },
          cardBorderStyle,
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        <View style={styles.channelCardTop}>
          <View style={[styles.channelAvatar, { backgroundColor: badgeBg }]}>
            <Ionicons
              name={isBot ? 'hardware-chip-outline' : 'paper-plane-outline'}
              size={15}
              color={badgeColor}
            />
          </View>
          <View style={[styles.kindPill, { backgroundColor: badgeBg }]}>
            <Text style={[styles.kindPillText, { color: badgeColor }]}>
              {kind}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 10 }}>
          <Text
            style={[styles.channelTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text
            style={[styles.channelSub, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

const AddChannelCard: React.FC<{
  colors: ReturnType<typeof getColors>;
  telegramAccent: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({ colors, telegramAccent, cardBorderStyle, width, flex, onPress }) => (
  <Pressable
    cssInterop={false}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Connect another Telegram bot or channel"
    style={({ pressed }) => [
      width ? { width } : { flex: flex ?? 1 },
      { minWidth: 0 },
      pressed && { opacity: 0.84, transform: [{ scale: 0.98 }] },
    ]}
  >
    <View
      style={[
        styles.addChannelCard,
        { backgroundColor: colors.card },
        cardBorderStyle,
      ]}
    >
      <Ionicons name="add-circle-outline" size={20} color={telegramAccent} />
      <Text
        style={[styles.addChannelText, { color: colors.textSecondary }]}
        numberOfLines={1}
      >
        Connect
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  root: {
    width: '100%',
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
    maxWidth: 150,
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
  channelsRow: {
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
  channelCard: {
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  channelCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  channelAvatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.pill,
  },
  kindPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  channelTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  channelSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  addChannelCard: {
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addChannelText: {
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
