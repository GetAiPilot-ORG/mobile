import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
} from '@/theme';

interface ImportantSettingsCardProps {
  isDark: boolean;
  planLabel?: string;
  isActive?: boolean;
  deviceCount?: number;
  themeMode: 'light' | 'dark' | 'system';
  onSelectTheme: (mode: 'light' | 'dark' | 'system') => void;
  onOpenRoute: (route: string) => void;
  onOpenAccountTab: (tab: 'overview' | 'security' | 'billing' | 'preferences') => void;
}

interface QuickCircleAction {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface SettingListItem {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  rightPrimary: string;
  rightSecondary: string;
  onPress: () => void;
}

/**
 * Minimalist fintech-inspired Important Settings section at the bottom of the dashboard:
 * 4 circular quick-action buttons + separated rounded list rows + "See all" pill.
 */
export const ImportantSettingsCard: React.FC<ImportantSettingsCardProps> = ({
  isDark,
  planLabel,
  isActive = false,
  deviceCount = 1,
  themeMode,
  onSelectTheme,
  onOpenRoute,
  onOpenAccountTab,
}) => {
  const colors = getColors(isDark);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const resolvedPlan =
    isActive && planLabel && planLabel.toLowerCase() !== 'free'
      ? planLabel
      : 'Free';

  const nextThemeMode = (): 'light' | 'dark' | 'system' => {
    if (themeMode === 'light') return 'dark';
    if (themeMode === 'dark') return 'system';
    return 'light';
  };

  const themeDisplay =
    themeMode.charAt(0).toUpperCase() + themeMode.slice(1);

  const quickActions: QuickCircleAction[] = [
    {
      id: 'plans',
      label: 'Plans',
      icon: 'diamond-outline',
      onPress: () => onOpenRoute('/account/plans'),
    },
    {
      id: 'security',
      label: 'Security',
      icon: 'shield-checkmark-outline',
      onPress: () => onOpenAccountTab('security'),
    },
    {
      id: 'billing',
      label: 'Billing',
      icon: 'receipt-outline',
      onPress: () => onOpenAccountTab('billing'),
    },
    {
      id: 'more',
      label: 'More',
      icon: 'ellipsis-horizontal',
      onPress: () => onOpenAccountTab('overview'),
    },
  ];

  const items: SettingListItem[] = [
    {
      id: 'plans-row',
      icon: 'diamond-outline',
      title: 'Plans & Subscriptions',
      subtitle: 'Manage active tier & quotas',
      rightPrimary: resolvedPlan,
      rightSecondary: isActive ? 'Active' : 'Sandbox',
      onPress: () => onOpenRoute('/account/plans'),
    },
    {
      id: 'devices-row',
      icon: 'hardware-chip-outline',
      title: 'Devices & Sessions',
      subtitle: 'Mobile, desktop & web logins',
      rightPrimary: `${deviceCount} active`,
      rightSecondary: 'Security',
      onPress: () => onOpenAccountTab('security'),
    },
    {
      id: 'notifications-row',
      icon: 'notifications-outline',
      title: 'Notifications & Alerts',
      subtitle: 'Push & critical bot alerts',
      rightPrimary: 'Manage',
      rightSecondary: 'Preferences',
      onPress: () => onOpenAccountTab('preferences'),
    },
    {
      id: 'theme-row',
      icon:
        themeMode === 'light'
          ? 'sunny-outline'
          : themeMode === 'dark'
            ? 'moon-outline'
            : 'phone-portrait-outline',
      title: 'Appearance',
      subtitle: 'Tap to switch theme mode',
      rightPrimary: themeDisplay,
      rightSecondary: 'Theme',
      onPress: () => onSelectTheme(nextThemeMode()),
    },
    {
      id: 'help-row',
      icon: 'book-outline',
      title: 'Help Center & Docs',
      subtitle: 'Guides, APIs & FAQs',
      rightPrimary: 'Support',
      rightSecondary: '24/7 Docs',
      onPress: () => onOpenRoute('/account/help'),
    },
  ];

  const surfaceColor = isDark ? colors.card : '#FFFFFF';
  const circleBg = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';
  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(15, 23, 42, 0.06)';
  const seeAllBg = isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6';

  return (
    <View style={styles.outerWrap}>
      {/* 4 Circular Quick-Action Buttons */}
      <View style={styles.quickRow}>
        {quickActions.map((action) => (
          <Pressable
            key={action.id}
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              action.onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [
              styles.quickItem,
              {
                opacity: pressed ? 0.78 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <View
              style={[
                styles.quickCircle,
                {
                  backgroundColor: surfaceColor,
                  borderColor,
                },
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              <Ionicons
                name={action.icon}
                size={20}
                color={colors.textPrimary}
              />
            </View>
            <Text
              style={[styles.quickLabel, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Section Header + "See all" Pill */}
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Important Settings
        </Text>
        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onOpenAccountTab('overview');
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="See all profile settings"
          style={({ pressed }) => [
            styles.seeAllPill,
            {
              backgroundColor: seeAllBg,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Text style={[styles.seeAllText, { color: colors.textPrimary }]}>
            See all
          </Text>
        </Pressable>
      </View>

      {/* Individual Rounded Pill Rows */}
      <View style={styles.listStack}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            cssInterop={false}
            onPress={() => {
              triggerHaptic();
              item.onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            style={({ pressed }) => [
              styles.listCard,
              {
                backgroundColor: surfaceColor,
                borderColor,
                opacity: pressed ? 0.84 : 1,
                transform: [{ scale: pressed ? 0.99 : 1 }],
              },
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View style={[styles.rowCircle, { backgroundColor: circleBg }]}>
              <Ionicons
                name={item.icon}
                size={18}
                color={colors.textPrimary}
              />
            </View>

            <View style={styles.rowCenter}>
              <Text
                style={[styles.rowTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {item.subtitle}
              </Text>
            </View>

            <View style={styles.rowRight}>
              <Text
                style={[styles.rightPrimary, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {item.rightPrimary}
              </Text>
              <Text
                style={[styles.rightSecondary, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {item.rightSecondary}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.lg,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: HOME_SPACING.lg,
  },
  quickItem: {
    alignItems: 'center',
    gap: 8,
    minWidth: 64,
  },
  quickCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: HOME_SPACING.sm + 2,
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  seeAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listStack: {
    gap: 10,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowCenter: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rowSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  rowRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    flexShrink: 0,
  },
  rightPrimary: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  rightSecondary: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '500',
  },
});
