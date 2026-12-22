import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  useTheme,
} from '@/theme';
import { WhatsAppBroadcast } from '../types';

interface BroadcastCardProps {
  broadcast: WhatsAppBroadcast;
  onPress?: (broadcast: WhatsAppBroadcast) => void;
}

export const BroadcastCard: React.FC<BroadcastCardProps> = ({
  broadcast,
  onPress,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const cost = (
    (broadcast.actual_cost_paise ?? broadcast.estimated_cost_paise ?? 0) / 100
  ).toFixed(2);

  const rawStatus = (broadcast.status || 'queued').toLowerCase();
  const statusLabel = rawStatus.replace(/_/g, ' ');
  const capitalizedStatus =
    statusLabel.charAt(0).toUpperCase() + statusLabel.slice(1);

  const isCompleted = rawStatus === 'completed';
  const isQueued =
    rawStatus === 'queued' ||
    rawStatus === 'preparing' ||
    rawStatus === 'processing';
  const isScheduled = rawStatus === 'scheduled';

  const statusPalette = isCompleted
    ? {
        color: isDark ? '#34D399' : '#059669',
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
        icon: 'checkmark-done-outline' as const,
      }
    : isQueued
      ? {
          color: isDark ? '#38BDF8' : '#0284C7',
          bg: isDark ? 'rgba(56, 189, 248, 0.16)' : '#EFF6FF',
          icon: 'paper-plane-outline' as const,
        }
      : isScheduled
        ? {
            color: isDark ? '#FBBF24' : '#D97706',
            bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB',
            icon: 'time-outline' as const,
          }
        : {
            color: isDark ? '#FB7185' : '#DC2626',
            bg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2',
            icon: 'alert-circle-outline' as const,
          };

  const deliveryRate =
    broadcast.recipients_count > 0
      ? Math.min(
          100,
          Math.round((broadcast.delivered_count / broadcast.recipients_count) * 100)
        )
      : 0;

  return (
    <Pressable
      cssInterop={false}
      onPress={() => onPress?.(broadcast)}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={broadcast.name}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderWidth: isDark ? 0 : 1,
          borderColor: colors.cardBorder,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
        getPlatformCardShadow(isDark, 'sm'),
      ]}
    >
      {/* Top Row: Icon, Campaign Name, Status Pill & Chevron */}
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: statusPalette.bg }]}>
          <Ionicons
            name={statusPalette.icon}
            size={18}
            color={statusPalette.color}
          />
        </View>

        <View style={styles.titleCol}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {broadcast.name}
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {broadcast.template_name} · ₹{cost}
          </Text>
        </View>

        <View style={[styles.statusPill, { backgroundColor: statusPalette.bg }]}>
          <Text
            style={[styles.statusText, { color: statusPalette.color }]}
            numberOfLines={1}
          >
            {capitalizedStatus}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={15}
          color={colors.textTertiary}
        />
      </View>

      {/* Sub-metrics Row */}
      <View style={styles.metricsRow}>
        {[
          {
            label: 'Recipients',
            value: broadcast.recipients_count.toLocaleString(),
            color: colors.textPrimary,
          },
          {
            label: `Delivered (${deliveryRate}%)`,
            value: broadcast.delivered_count.toLocaleString(),
            color: isDark ? '#34D399' : '#059669',
          },
          {
            label: 'Read',
            value: broadcast.read_count.toLocaleString(),
            color: isDark ? '#38BDF8' : '#0284C7',
          },
        ].map((item) => (
          <View
            key={item.label}
            style={[
              styles.metricPill,
              { backgroundColor: colors.surfaceSecondary },
            ]}
          >
            <Text
              style={[styles.metricValue, { color: item.color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
            <Text
              style={[styles.metricLabel, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricPill: {
    flex: 1,
    borderRadius: HOME_RADIUS.button,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 2,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '500',
  },
});
