import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme, getColors } from '@/theme';

export type SummaryMetricFilter = 'today' | 'clicks' | 'messages' | null;

export interface SummaryMetricItem {
  key: Exclude<SummaryMetricFilter, null>;
  label: string;
  value: number | string;
  delta?: string;
  deltaPositive?: boolean;
}

export interface ActiveChannelFallbackItem {
  key: string;
  label: string;
  count: number;
}

interface SummaryCardProps {
  isAllPlatforms: boolean;
  platformLabel: string;
  platformLogo: any;
  accentColor: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  metrics: SummaryMetricItem[];
  activeMetricFilter: SummaryMetricFilter;
  onSelectMetricFilter: (filter: SummaryMetricFilter) => void;
  topChannelsFallback: ActiveChannelFallbackItem[];
  onSelectChannelFallback: (channelKey: string) => void;
  onPressFooterCta: () => void;
}

/**
 * Collapsible "Today at a glance" summary card with 3 tappable feed-filtering metrics
 * (or top 3 active channels when metric counts are unavailable) and "Connect more apps" CTA.
 */
export const SummaryCard: React.FC<SummaryCardProps> = ({
  isAllPlatforms,
  platformLabel,
  platformLogo,
  accentColor,
  collapsed,
  onToggleCollapse,
  metrics,
  activeMetricFilter,
  onSelectMetricFilter,
  topChannelsFallback,
  onSelectChannelFallback,
  onPressFooterCta,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const hasAnyMetricData = metrics.some((m) =>
    typeof m.value === 'number' ? m.value > 0 : Boolean(m.value && m.value !== '0')
  );

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.activity.cardBg,
          borderColor: colors.activity.cardBorder,
        },
      ]}
    >
      {/* Collapsible Header */}
      <Pressable
        cssInterop={false}
        onPress={onToggleCollapse}
        accessibilityRole="button"
        accessibilityLabel={`${isAllPlatforms ? 'Today at a glance' : `${platformLabel} summary`}, ${
          collapsed ? 'collapsed, tap to expand' : 'expanded, tap to collapse'
        }`}
        style={({ pressed }) => [
          styles.headerRow,
          pressed && { backgroundColor: colors.activity.rowPressedBg },
        ]}
      >
        <View
          style={[
            styles.logoTile,
            { backgroundColor: `${accentColor}1F` },
          ]}
        >
          {isAllPlatforms ? (
            <Ionicons name="pulse-outline" size={20} color={accentColor} />
          ) : (
            <Image
              source={platformLogo}
              style={styles.logoImage}
              resizeMode="contain"
            />
          )}
        </View>

        <View style={styles.headerTextCol}>
          <Text
            style={[styles.cardTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {isAllPlatforms ? 'Today at a glance' : `${platformLabel} summary`}
          </Text>
          <Text
            style={[styles.cardSubtitle, { color: colors.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {collapsed
              ? 'Tap to view key metrics'
              : 'Tap any metric below to filter feed'}
          </Text>
        </View>

        <View style={styles.collapseIconWrap}>
          {collapsed ? (
            <ChevronDown size={18} color={colors.textSecondary} strokeWidth={2} />
          ) : (
            <ChevronUp size={18} color={colors.textSecondary} strokeWidth={2} />
          )}
        </View>
      </Pressable>

      {!collapsed && (
        <>
          {/* Metrics Row (or Top 3 Active Channels Fallback) */}
          <View
            style={[
              styles.metricsRow,
              { borderColor: colors.activity.divider },
            ]}
          >
            {hasAnyMetricData
              ? metrics.map((metric) => {
                  const isSelected = activeMetricFilter === metric.key;
                  return (
                    <Pressable
                      key={metric.key}
                      cssInterop={false}
                      onPress={() =>
                        onSelectMetricFilter(isSelected ? null : metric.key)
                      }
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${metric.label}: ${metric.value}${
                        metric.delta ? `, ${metric.delta}` : ''
                      }`}
                      style={({ pressed }) => [
                        styles.metricBtn,
                        isSelected && {
                          backgroundColor: colors.activity.chipActiveBg,
                        },
                        pressed &&
                          !isSelected && {
                            backgroundColor: colors.activity.rowPressedBg,
                          },
                      ]}
                    >
                      <View style={styles.metricValueRow}>
                        <Text
                          style={[
                            styles.metricValue,
                            {
                              color: isSelected
                                ? colors.activity.chipActiveText
                                : colors.textPrimary,
                            },
                          ]}
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.3}
                        >
                          {metric.value}
                        </Text>
                        {metric.delta ? (
                          <Text
                            style={[
                              styles.deltaText,
                              {
                                color: metric.deltaPositive
                                  ? colors.activity.deltaPositive
                                  : colors.activity.deltaNegative,
                              },
                            ]}
                            maxFontSizeMultiplier={1.3}
                          >
                            {metric.delta}
                          </Text>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.metricLabel,
                          {
                            color: isSelected
                              ? colors.activity.chipActiveText
                              : colors.textSecondary,
                          },
                        ]}
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.3}
                      >
                        {metric.label}
                      </Text>
                    </Pressable>
                  );
                })
              : topChannelsFallback.slice(0, 3).map((ch) => (
                  <Pressable
                    key={ch.key}
                    cssInterop={false}
                    onPress={() => onSelectChannelFallback(ch.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${ch.label}: ${ch.count} events`}
                    style={({ pressed }) => [
                      styles.metricBtn,
                      pressed && { backgroundColor: colors.activity.rowPressedBg },
                    ]}
                  >
                    <Text
                      style={[styles.metricValue, { color: colors.textPrimary }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.3}
                    >
                      {ch.count}
                    </Text>
                    <Text
                      style={[styles.metricLabel, { color: colors.textSecondary }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.3}
                    >
                      {ch.label}
                    </Text>
                  </Pressable>
                ))}
          </View>

          {/* Footer CTA */}
          <Pressable
            cssInterop={false}
            onPress={onPressFooterCta}
            accessibilityRole="button"
            accessibilityLabel={
              isAllPlatforms ? 'Connect more apps' : `Open ${platformLabel}`
            }
            style={({ pressed }) => [
              styles.footerBtn,
              pressed && { backgroundColor: colors.activity.rowPressedBg },
            ]}
          >
            <Text
              style={[
                styles.footerText,
                { color: colors.activity.purplePrimary },
              ]}
              maxFontSizeMultiplier={1.3}
            >
              {isAllPlatforms ? 'Connect more apps' : `Open ${platformLabel}`}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.activity.purplePrimary}
            />
          </Pressable>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    minHeight: 64,
    gap: 12,
  },
  logoTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoImage: {
    width: 26,
    height: 26,
    borderRadius: 7,
  },
  headerTextCol: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: '400',
  },
  collapseIconWrap: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  metricBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  deltaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 44,
  },
  footerText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
