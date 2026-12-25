import { AppTopBar } from '@/components/AppTopBar';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import * as Haptics from '@/utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useWhatsAppBroadcasts } from '../hooks/useWhatsAppBroadcasts';
import { WhatsAppBroadcast } from '../types';

interface WhatsAppBroadcastDetailScreenProps {
  broadcast?: WhatsAppBroadcast;
  broadcastId?: string;
  onBack?: () => void;
}

export const WhatsAppBroadcastDetailScreen: React.FC<
  WhatsAppBroadcastDetailScreenProps
> = ({ broadcast: initialBroadcast, broadcastId, onBack }) => {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const handleBack = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/products/whatsapp');
    }
  };

  const { data: broadcastsData, isLoading } = useWhatsAppBroadcasts();
  const targetId = broadcastId || initialBroadcast?.id;
  const broadcast =
    broadcastsData?.broadcasts.find((b) => b.id === targetId) ||
    initialBroadcast;

  const emeraldAccent = isDark ? '#25D366' : '#059669';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  if (isLoading && !broadcast) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <AppTopBar title="Broadcast details" onBackPress={handleBack} />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={emeraldAccent} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading broadcast analytics...
          </Text>
        </View>
      </View>
    );
  }

  if (!broadcast) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <AppTopBar title="Broadcast details" onBackPress={handleBack} />
        <View style={styles.centerBox}>
          <View
            style={[
              styles.emptyIconCircle,
              {
                backgroundColor: isDark
                  ? 'rgba(37, 211, 102, 0.16)'
                  : '#ECFDF5',
              },
            ]}
          >
            <Ionicons
              name="megaphone-outline"
              size={24}
              color={emeraldAccent}
            />
          </View>
          <Text style={[styles.notFoundTitle, { color: colors.textPrimary }]}>
            Broadcast campaign not found
          </Text>
          <Pressable
            cssInterop={false}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.returnBtn,
              {
                backgroundColor: colors.buttonPrimary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons
              name="chevron-back"
              size={15}
              color={colors.buttonPrimaryForeground}
            />
            <Text
              style={[
                styles.returnBtnText,
                { color: colors.buttonPrimaryForeground },
              ]}
            >
              Return to Broadcasts
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const rawStatus = (broadcast.status || 'queued').toLowerCase();
  const isCompleted = rawStatus === 'completed';
  const isQueued =
    rawStatus === 'queued' ||
    rawStatus === 'preparing' ||
    rawStatus === 'processing';
  const isScheduled = rawStatus === 'scheduled';

  const statusBg = isCompleted
    ? isDark
      ? 'rgba(16, 185, 129, 0.16)'
      : '#ECFDF5'
    : isQueued
      ? isDark
        ? 'rgba(56, 189, 248, 0.16)'
        : '#EFF6FF'
      : isScheduled
        ? isDark
          ? 'rgba(245, 158, 11, 0.16)'
          : '#FFFBEB'
        : isDark
          ? 'rgba(244, 63, 94, 0.16)'
          : '#FFF1F2';

  const statusText = isCompleted
    ? isDark
      ? '#34D399'
      : '#059669'
    : isQueued
      ? isDark
        ? '#38BDF8'
        : '#0284C7'
      : isScheduled
        ? isDark
          ? '#FBBF24'
          : '#D97706'
        : isDark
          ? '#FB7185'
          : '#DC2626';

  const deliveryRate =
    broadcast.sent_count > 0
      ? Math.min(
          100,
          Math.round((broadcast.delivered_count / broadcast.sent_count) * 100)
        )
      : 0;
  const readRate =
    broadcast.sent_count > 0
      ? Math.min(
          100,
          Math.round((broadcast.read_count / broadcast.sent_count) * 100)
        )
      : 0;

  const costInr = (
    (broadcast.actual_cost_paise || broadcast.estimated_cost_paise || 0) / 100
  ).toFixed(2);

  const funnelSteps = [
    {
      label: 'Total Audience',
      value: broadcast.recipients_count.toLocaleString(),
      icon: 'people-outline' as const,
      iconColor: isDark ? '#A78BFA' : '#7C3AED',
      bgColor: isDark ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
    },
    {
      label: 'Dispatched / Sent',
      value: broadcast.sent_count.toLocaleString(),
      icon: 'paper-plane-outline' as const,
      iconColor: isDark ? '#38BDF8' : '#0284C7',
      bgColor: isDark ? 'rgba(56, 189, 248, 0.16)' : '#EFF6FF',
    },
    {
      label: `Delivered (${deliveryRate}%)`,
      value: broadcast.delivered_count.toLocaleString(),
      icon: 'checkmark-done-outline' as const,
      iconColor: emeraldAccent,
      bgColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
    },
    {
      label: `Read / Opened (${readRate}%)`,
      value: broadcast.read_count.toLocaleString(),
      icon: 'mail-open-outline' as const,
      iconColor: isDark ? '#38BDF8' : '#0EA5E9',
      bgColor: isDark ? 'rgba(14, 165, 233, 0.16)' : '#F0F9FF',
    },
    ...(broadcast.failed_count > 0
      ? [
          {
            label: 'Failed / Undelivered',
            value: broadcast.failed_count.toLocaleString(),
            icon: 'alert-circle-outline' as const,
            iconColor: isDark ? '#FB7185' : '#DC2626',
            bgColor: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2',
          },
        ]
      : []),
  ];

  const heroGradient = isDark
    ? (['#0B2320', '#111A2F', '#11172A'] as const)
    : (['#ECFDF5', '#F3FBF8', '#FFFFFF'] as const);

  const detailRows = [
    {
      label: 'Audience Segment',
      value: broadcast.audience_tag || 'All Contacts',
    },
    {
      label: 'Audience Type',
      value: broadcast.audience_type
        ? broadcast.audience_type.charAt(0).toUpperCase() +
          broadcast.audience_type.slice(1).toLowerCase()
        : 'Custom',
    },
    {
      label: 'Cost Incurred',
      value: `₹${costInr}`,
    },
    {
      label: 'Created At',
      value: new Date(broadcast.created_at).toLocaleString(),
    },
    ...(broadcast.scheduled_at
      ? [
          {
            label: 'Scheduled For',
            value: new Date(broadcast.scheduled_at).toLocaleString(),
          },
        ]
      : []),
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppTopBar title={broadcast.name} onBackPress={handleBack} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hero Campaign Summary Card */}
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

          <View style={styles.heroTopRow}>
            <Text style={[styles.heroEyebrow, { color: emeraldAccent }]}>
              EXECUTION SUMMARY
            </Text>
            <View style={[styles.statusPill, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusText, { color: statusText }]}>
                {rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)}
              </Text>
            </View>
          </View>

          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            {broadcast.name}
          </Text>
          <Text
            style={[styles.heroSubtitle, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            Template: {broadcast.template_name} ({broadcast.template_language})
          </Text>

          {/* Delivery progress bar */}
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(15,23,42,0.07)',
              },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${deliveryRate}%`, backgroundColor: emeraldAccent },
              ]}
            />
          </View>

          <View style={styles.heroKpiRow}>
            {[
              {
                label: 'Audience',
                value: broadcast.recipients_count.toLocaleString(),
              },
              { label: 'Delivery', value: `${deliveryRate}%` },
              { label: 'Read', value: `${readRate}%` },
            ].map((kpi) => (
              <View
                key={kpi.label}
                style={[
                  styles.heroKpiPill,
                  { backgroundColor: colors.surfaceSecondary },
                ]}
              >
                <Text
                  style={[styles.heroKpiValue, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {kpi.value}
                </Text>
                <Text
                  style={[styles.heroKpiLabel, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {kpi.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 2. Delivery Funnel */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Delivery funnel
          </Text>
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            {funnelSteps.map((step, index) => (
              <View
                key={step.label}
                style={[
                  styles.funnelRow,
                  index < funnelSteps.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <View
                  style={[styles.funnelIconBox, { backgroundColor: step.bgColor }]}
                >
                  <Ionicons name={step.icon} size={17} color={step.iconColor} />
                </View>
                <Text
                  style={[styles.funnelLabel, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
                <Text style={[styles.funnelVal, { color: colors.textPrimary }]}>
                  {step.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 3. Campaign Details */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Campaign details
          </Text>
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            {detailRows.map((row, idx) => (
              <View
                key={row.label}
                style={[
                  styles.detailRow,
                  idx < detailRows.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <Text
                  style={[styles.detailLabel, { color: colors.textSecondary }]}
                >
                  {row.label}
                </Text>
                <Text
                  style={[styles.detailValue, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 13.5,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  returnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.button,
    marginTop: 4,
  },
  returnBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    gap: HOME_SPACING.md,
  },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    padding: 18,
    borderRadius: HOME_RADIUS.card + 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontSize: 12.5,
    marginTop: 4,
  },
  progressTrack: {
    height: 6,
    borderRadius: HOME_RADIUS.pill,
    overflow: 'hidden',
    marginTop: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: HOME_RADIUS.pill,
  },
  heroKpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  heroKpiPill: {
    flex: 1,
    borderRadius: HOME_RADIUS.button,
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 2,
  },
  heroKpiValue: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroKpiLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  sectionBlock: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  groupedCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  funnelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  funnelIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  funnelLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  funnelVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  detailLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
