import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '@/utils/haptics';
import { useRouter } from 'expo-router';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import {
  WhatsAppAccount,
  WhatsAppBroadcast,
  WhatsAppConnection,
  WhatsAppUsage,
} from '../types';

type WhatsAppTab = 'home' | 'broadcasts' | 'contacts' | 'templates';

interface WhatsAppOverviewTabProps {
  connection?: WhatsAppConnection;
  connectedAccounts: WhatsAppAccount[];
  activeAccount?: WhatsAppAccount;
  isConnected: boolean;
  isLoading: boolean;
  totalContactsCount: number;
  approvedTemplatesCount: number;
  deliveryRate: string;
  usage?: WhatsAppUsage;
  broadcasts: WhatsAppBroadcast[];
  hasWhatsApp: boolean;
  planLabel?: string;
  onSelectTab: (tab: WhatsAppTab) => void;
  onConnectPress: () => void;
  onSwitchAccountPress: () => void;
  onOpenLockModal: (featureName: string) => void;
}

const WHATSAPP_ICON = require('../../../../assets/images/products/whatsapp.png');

export const WhatsAppOverviewTab: React.FC<WhatsAppOverviewTabProps> = ({
  connection,
  connectedAccounts,
  activeAccount,
  isConnected,
  isLoading,
  totalContactsCount,
  approvedTemplatesCount,
  deliveryRate,
  usage,
  broadcasts,
  hasWhatsApp,
  planLabel = 'Free',
  onSelectTab,
  onConnectPress,
  onSwitchAccountPress,
  onOpenLockModal,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const emeraldAccent = isDark ? '#34D399' : '#059669';
  const emeraldSoft = isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  const displayedNumbers: Array<{
    id: string;
    name: string;
    phone: string;
    quality?: string;
    limit?: string;
    isActive: boolean;
  }> =
    connectedAccounts.length > 0
      ? connectedAccounts.map((acc) => ({
          id: acc.id,
          name: acc.name || 'WhatsApp Business',
          phone: acc.display_phone_number,
          quality: acc.quality_rating,
          limit: acc.messaging_limit,
          isActive: activeAccount ? activeAccount.id === acc.id : true,
        }))
      : isConnected && connection?.phone_number
        ? [
            {
              id: 'primary',
              name: connection.display_name || 'WhatsApp Business',
              phone: connection.phone_number,
              quality: connection.quality_rating,
              limit: connection.messaging_limit,
              isActive: true,
            },
          ]
        : [];

  const isCompactNumbers =
    displayedNumbers.length <= 2 && width >= 340 && fontScale <= 1.2;

  const handleCopyPhone = async (phone: string) => {
    if (!phone) return;
    await Clipboard.setStringAsync(phone);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    }
  };

  const openLockedOrTab = (tab: WhatsAppTab, featureName: string) => {
    if (!hasWhatsApp && (tab === 'templates' || tab === 'broadcasts')) {
      onOpenLockModal(featureName);
      return;
    }
    onSelectTab(tab);
  };

  const resolvedPlan =
    planLabel && planLabel.trim().length > 0 ? planLabel.trim() : 'Free';

  const heroGradient = isDark
    ? (['#0B2320', '#111A2F', '#11172A'] as const)
    : (['#ECFDF5', '#F3FBF8', '#FFFFFF'] as const);

  return (
    <View style={styles.root}>
      {/* 1. Hero Banner (Home glassmorphic aesthetic + Social Pilot Overview layout) */}
      <View
        style={[
          styles.heroCard,
          cardBorderStyle,
          !isDark && { borderColor: '#D1FAE5' },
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
                ? 'rgba(37, 211, 102, 0.16)'
                : 'rgba(16, 185, 129, 0.10)',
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

        {/* Subtle Channel Watermarks (matching SocialOverviewTab) */}
        <View pointerEvents="none" style={styles.watermarkTopRight}>
          <Ionicons name="logo-whatsapp" size={34} color={emeraldAccent} />
        </View>
        <View pointerEvents="none" style={styles.watermarkBottomRight}>
          <Ionicons name="megaphone-outline" size={28} color={emeraldAccent} />
        </View>
        <View pointerEvents="none" style={styles.watermarkMidRight}>
          <Ionicons name="chatbubbles-outline" size={24} color={emeraldAccent} />
        </View>

        {/* Top Eyebrow: Product Icon + Status Pill */}
        <View style={styles.heroTopRow}>
          <View style={styles.heroBrandRow}>
            <View style={[styles.heroIconWrap, { backgroundColor: emeraldSoft }]}>
              <Image
                source={WHATSAPP_ICON}
                style={styles.heroProductImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.heroEyebrow, { color: emeraldAccent }]}>
              WHATSAPP HUB
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isConnected
                  ? emeraldSoft
                  : isDark
                    ? 'rgba(245, 158, 11, 0.16)'
                    : '#FEF3C7',
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isConnected ? '#22C55E' : '#F59E0B' },
              ]}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: isConnected ? emeraldAccent : isDark ? '#FDE68A' : '#B45309' },
              ]}
            >
              {isLoading ? 'Checking' : isConnected ? 'Connected' : 'Setup'}
            </Text>
          </View>
        </View>

        {/* Headline & Subtitle */}
        <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
          Messages that{'\n'}bring people closer.
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Broadcast Meta-approved templates, manage contacts & reply live.
        </Text>

        {/* Hero CTA Buttons */}
        <View style={styles.heroActionsRow}>
          <Pressable
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              if (isConnected) {
                openLockedOrTab('broadcasts', 'WhatsApp Broadcast Campaigns');
              } else {
                onConnectPress();
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={isConnected ? 'New broadcast' : 'Connect WhatsApp'}
            style={({ pressed }) => [
              styles.primaryCtaBtn,
              {
                backgroundColor: colors.buttonPrimary,
                opacity: pressed ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            {!hasWhatsApp ? (
              <Ionicons
                name="lock-closed"
                size={14}
                color={colors.buttonPrimaryForeground}
              />
            ) : (
              <Ionicons
                name={isConnected ? 'megaphone-outline' : 'logo-whatsapp'}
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
              {isConnected ? 'New broadcast' : 'Connect WhatsApp'}
            </Text>
          </Pressable>

          <Pressable
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              router.push('/(tabs)/inbox' as any);
            }}
            accessibilityRole="button"
            accessibilityLabel="Open Unified Inbox"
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
              name="chatbubbles-outline"
              size={15}
              color={colors.textPrimary}
            />
            <Text
              style={[styles.secondaryCtaText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              Live inbox
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Connected Numbers ("Your numbers", matching SocialOverviewTab "Your channels") */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Your numbers
          </Text>
          <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={
              connectedAccounts.length > 1
                ? 'Switch WhatsApp number'
                : 'Connect WhatsApp number'
            }
            onPress={() => {
              triggerHaptic();
              if (connectedAccounts.length > 1) {
                onSwitchAccountPress();
              } else {
                onConnectPress();
              }
            }}
            hitSlop={8}
            style={styles.headerLinkBtn}
          >
            <Text style={[styles.headerLinkText, { color: colors.link }]}>
              {connectedAccounts.length > 1 ? 'Switch' : 'Connect'}
            </Text>
            <Ionicons name="chevron-forward" size={13} color={colors.link} />
          </Pressable>
        </View>

        {displayedNumbers.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: emeraldSoft }]}>
              <Ionicons name="logo-whatsapp" size={22} color={emeraldAccent} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Connect your WhatsApp number
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Link Meta Cloud API to send broadcasts, sync templates, and automate chats.
            </Text>
            <Pressable
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                onConnectPress();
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
                Connect WhatsApp
              </Text>
            </Pressable>
          </View>
        ) : isCompactNumbers ? (
          <View style={styles.numbersRow}>
            {displayedNumbers.map((num) => (
              <NumberCard
                key={num.id}
                name={num.name}
                phone={num.phone}
                quality={num.quality}
                isActive={num.isActive}
                isDark={isDark}
                colors={colors}
                emeraldAccent={emeraldAccent}
                emeraldSoft={emeraldSoft}
                cardBorderStyle={cardBorderStyle}
                flex={1}
                onPress={() =>
                  connectedAccounts.length > 1
                    ? onSwitchAccountPress()
                    : void handleCopyPhone(num.phone)
                }
              />
            ))}
            {displayedNumbers.length === 1 && (
              <AddNumberCard
                isDark={isDark}
                colors={colors}
                emeraldAccent={emeraldAccent}
                cardBorderStyle={cardBorderStyle}
                flex={1}
                onPress={() => {
                  triggerHaptic();
                  onConnectPress();
                }}
              />
            )}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalBleed}
            contentContainerStyle={styles.horizontalScrollContent}
          >
            {displayedNumbers.map((num) => (
              <NumberCard
                key={num.id}
                name={num.name}
                phone={num.phone}
                quality={num.quality}
                isActive={num.isActive}
                isDark={isDark}
                colors={colors}
                emeraldAccent={emeraldAccent}
                emeraldSoft={emeraldSoft}
                cardBorderStyle={cardBorderStyle}
                width={196}
                onPress={() =>
                  connectedAccounts.length > 1
                    ? onSwitchAccountPress()
                    : void handleCopyPhone(num.phone)
                }
              />
            ))}
            <AddNumberCard
              isDark={isDark}
              colors={colors}
              emeraldAccent={emeraldAccent}
              cardBorderStyle={cardBorderStyle}
              width={118}
              onPress={() => {
                triggerHaptic();
                onConnectPress();
              }}
            />
          </ScrollView>
        )}
      </View>

      {/* 3. At a glance (3-column stat tiles matching SocialOverviewTab) */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            At a glance
          </Text>
          <View
            style={[
              styles.metaBadgePill,
              {
                backgroundColor: colors.card,
              },
              cardBorderStyle,
            ]}
          >
            <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>
              Meta Cloud API
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          {[
            {
              label: 'Contacts',
              value: totalContactsCount,
              icon: 'people-outline' as const,
              color: emeraldAccent,
              bgLight: '#ECFDF5',
              bgDark: 'rgba(16, 185, 129, 0.16)',
              onPress: () => openLockedOrTab('contacts', 'WhatsApp Contacts'),
            },
            {
              label: 'Templates',
              value: approvedTemplatesCount,
              icon: 'document-text-outline' as const,
              color: isDark ? '#A78BFA' : '#7C3AED',
              bgLight: '#F5F3FF',
              bgDark: 'rgba(139, 92, 246, 0.18)',
              onPress: () =>
                openLockedOrTab('templates', 'WhatsApp Message Templates'),
            },
            {
              label: 'Delivery',
              value: deliveryRate,
              icon: 'trending-up-outline' as const,
              color: isDark ? '#38BDF8' : '#0284C7',
              bgLight: '#EFF6FF',
              bgDark: 'rgba(14, 165, 233, 0.18)',
              onPress: () =>
                openLockedOrTab('broadcasts', 'WhatsApp Broadcast Campaigns'),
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

      {/* 4. Messaging Balance & Throughput Card */}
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
                Messaging balance
              </Text>
              <Text style={[styles.usageBalance, { color: colors.textPrimary }]}>
                {isLoading && !usage
                  ? 'Loading…'
                  : '₹' +
                    (usage?.credits_balance ?? 0).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
              </Text>
            </View>
            <View style={[styles.usageTag, { backgroundColor: emeraldSoft }]}>
              <Ionicons name="wallet-outline" size={14} color={emeraldAccent} />
              <Text style={[styles.usageTagText, { color: emeraldAccent }]}>
                Wallet
              </Text>
            </View>
          </View>

          <View style={styles.usageMetricsRow}>
            {[
              {
                label: 'Sent',
                value: usage?.messages_sent ?? 0,
                color: colors.textPrimary,
              },
              {
                label: 'Delivered',
                value: usage?.messages_delivered ?? 0,
                color: emeraldAccent,
              },
              {
                label: 'Failed',
                value: usage?.messages_failed ?? 0,
                color: (usage?.messages_failed ?? 0) > 0 ? colors.destructive : colors.textPrimary,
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
        </View>
      </View>

      {/* 5. Quick Actions ("Keep growing", matching SocialOverviewTab "Keep creating") */}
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
              title: 'Broadcasts',
              subtitle: 'Campaigns',
              icon: 'megaphone-outline' as const,
              color: '#F59E0B',
              bgLight: '#FFFBEB',
              bgDark: 'rgba(245, 158, 11, 0.16)',
              onPress: () =>
                openLockedOrTab('broadcasts', 'WhatsApp Broadcast Campaigns'),
            },
            {
              title: 'Live inbox',
              subtitle: 'Chats',
              icon: 'chatbubbles-outline' as const,
              color: isDark ? '#38BDF8' : '#0EA5E9',
              bgLight: '#F0F9FF',
              bgDark: 'rgba(14, 165, 233, 0.18)',
              onPress: () => router.push('/(tabs)/inbox' as any),
            },
            {
              title: 'Templates',
              subtitle: 'Meta sync',
              icon: 'document-text-outline' as const,
              color: isDark ? '#A78BFA' : '#7C3AED',
              bgLight: '#F5F3FF',
              bgDark: 'rgba(139, 92, 246, 0.18)',
              onPress: () =>
                openLockedOrTab('templates', 'WhatsApp Message Templates'),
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
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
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
                  numberOfLines={1}
                  style={[styles.quickTitle, { color: colors.textPrimary }]}
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.quickSubtitle, { color: colors.textSecondary }]}
                >
                  {item.subtitle}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* 6. Recent Broadcasts (matching SocialOverviewTab "Recent activity") */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Recent broadcasts
          </Text>
          <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel="See all broadcasts"
            onPress={() => {
              triggerHaptic();
              openLockedOrTab('broadcasts', 'WhatsApp Broadcast Campaigns');
            }}
            hitSlop={8}
            style={styles.headerLinkBtn}
          >
            <Text style={[styles.headerLinkText, { color: colors.link }]}>
              See all
            </Text>
            <Ionicons name="chevron-forward" size={13} color={colors.link} />
          </Pressable>
        </View>

        {!broadcasts.length ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Your next message starts here
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Pick an approved template and send your first WhatsApp broadcast.
            </Text>
            <Pressable
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                openLockedOrTab('broadcasts', 'WhatsApp Broadcast Campaigns');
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
                View broadcasts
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
            {broadcasts.slice(0, 4).map((broadcast, index) => {
              const rawStatus = (broadcast.status || 'completed').toLowerCase();
              const isCompleted = rawStatus === 'completed' || rawStatus === 'sent';
              const isFailed = rawStatus === 'failed' || rawStatus === 'cancelled';
              const isScheduled =
                rawStatus === 'scheduled' || rawStatus === 'queued';

              const statusColor = isCompleted
                ? emeraldAccent
                : isFailed
                  ? colors.destructive
                  : isScheduled
                    ? colors.accent
                    : colors.warning;

              const statusBg = isCompleted
                ? emeraldSoft
                : isFailed
                  ? colors.destructiveSoft
                  : isScheduled
                    ? colors.accentSoft
                    : colors.warningSoft;

              const timeRaw = broadcast.scheduled_at || broadcast.created_at;
              const formattedDate = timeRaw
                ? new Date(timeRaw).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                  })
                : null;

              return (
                <Pressable
                  key={broadcast.id || index}
                  cssInterop={false}
                  onPress={() => {
                    triggerHaptic();
                    if (!hasWhatsApp) {
                      onOpenLockModal('WhatsApp Broadcast Campaigns');
                      return;
                    }
                    router.push(
                      (`/products/whatsapp/broadcasts/${broadcast.id}`) as any
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${broadcast.name}, ${broadcast.recipients_count} recipients`}
                  style={({ pressed }) => [
                    styles.listRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.divider,
                    },
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <View
                    style={[
                      styles.listIconBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(245, 158, 11, 0.16)'
                          : '#FFFBEB',
                      },
                    ]}
                  >
                    <Ionicons
                      name="megaphone-outline"
                      size={17}
                      color="#F59E0B"
                    />
                  </View>

                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.listRowTitle, { color: colors.textPrimary }]}
                    >
                      {broadcast.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.listRowMeta,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {broadcast.recipients_count} recipients
                      {formattedDate ? ` · ${formattedDate}` : ''}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.listStatusPill,
                      { backgroundColor: statusBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.listStatusText,
                        { color: statusColor },
                      ]}
                    >
                      {rawStatus}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={colors.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* 7. Compact Workspace / Plan Card (matching SocialOverviewTab bottom card) */}
      <View
        style={[
          styles.planCard,
          {
            backgroundColor: isDark ? colors.card : '#ECFDF5',
            borderWidth: isDark ? 0 : 1,
            borderColor: '#D1FAE5',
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
            {displayedNumbers.length} number
            {displayedNumbers.length === 1 ? '' : 's'} ·{' '}
            {approvedTemplatesCount} approved templates
          </Text>
        </View>

        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            router.push('/account/plans' as any);
          }}
          accessibilityRole="button"
          accessibilityLabel="View WhatsApp plans"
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
    </View>
  );
};

const NumberCard: React.FC<{
  name: string;
  phone: string;
  quality?: string;
  isActive: boolean;
  isDark: boolean;
  colors: ReturnType<typeof getColors>;
  emeraldAccent: string;
  emeraldSoft: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({
  name,
  phone,
  quality,
  isActive,
  isDark,
  colors,
  emeraldAccent,
  emeraldSoft,
  cardBorderStyle,
  width,
  flex,
  onPress,
}) => (
  <Pressable
    cssInterop={false}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={`${name}, ${phone}`}
    style={({ pressed }) => [
      {
        flex,
        width,
        minWidth: 0,
        opacity: pressed ? 0.84 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      },
    ]}
  >
    <View
      style={[
        styles.numberCard,
        { backgroundColor: colors.card },
        cardBorderStyle,
        getPlatformCardShadow(isDark, 'sm'),
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.numberTintOrb,
          { backgroundColor: '#25D366', opacity: isDark ? 0.09 : 0.06 },
        ]}
      />
      <View style={[styles.numberIconCircle, { backgroundColor: emeraldSoft }]}>
        <Ionicons name="logo-whatsapp" size={19} color={emeraldAccent} />
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={styles.numberTitleRow}>
          <Text
            numberOfLines={1}
            style={[styles.numberName, { color: colors.textPrimary }]}
          >
            {name}
          </Text>
          {isActive ? (
            <View style={[styles.activeDot, { backgroundColor: '#22C55E' }]} />
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={[styles.numberPhone, { color: colors.textSecondary }]}
        >
          {phone}
        </Text>
        {quality && quality !== 'UNKNOWN' ? (
          <Text
            numberOfLines={1}
            style={[styles.numberQuality, { color: emeraldAccent }]}
          >
            {quality} quality
          </Text>
        ) : null}
      </View>
    </View>
  </Pressable>
);

const AddNumberCard: React.FC<{
  isDark: boolean;
  colors: ReturnType<typeof getColors>;
  emeraldAccent: string;
  cardBorderStyle: object;
  width?: number;
  flex?: number;
  onPress: () => void;
}> = ({
  isDark,
  colors,
  emeraldAccent,
  cardBorderStyle,
  width,
  flex,
  onPress,
}) => (
  <Pressable
    cssInterop={false}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Connect another WhatsApp number"
    style={({ pressed }) => [
      {
        flex,
        width,
        minWidth: 0,
        opacity: pressed ? 0.84 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      },
    ]}
  >
    <View
      style={[
        styles.addNumberCard,
        { backgroundColor: colors.card },
        cardBorderStyle,
        getPlatformCardShadow(isDark, 'sm'),
      ]}
    >
      <Ionicons name="add-circle-outline" size={18} color={emeraldAccent} />
      <Text
        style={[styles.addNumberText, { color: colors.textSecondary }]}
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
  numbersRow: {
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
  numberCard: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  numberTintOrb: {
    position: 'absolute',
    right: -12,
    top: -12,
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  numberIconCircle: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  numberTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  numberName: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  numberPhone: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  numberQuality: {
    fontSize: 10.5,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  addNumberCard: {
    width: '100%',
    minHeight: 62,
    flexDirection: 'row',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  addNumberText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  metaBadgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  metaBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  statTile: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 6,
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
    width: 22,
    height: 22,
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
  listRowTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  listRowMeta: {
    fontSize: 11.5,
  },
  listStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  listStatusText: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  emptyCard: {
    borderRadius: 14,
    padding: 18,
    alignItems: 'flex-start',
    gap: 6,
  },
  emptyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  emptyDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  emptyActionBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
  },
  emptyActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  planCard: {
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  planCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.25,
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
