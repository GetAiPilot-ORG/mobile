import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ACCOUNT_SPACING,
  getAccountPalette,
  safeHaptic,
  useAccountLayout,
} from './AccountUIComponents';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { HOME_RADIUS } from '@/theme';

export type AccountTab = 'overview' | 'security' | 'billing' | 'preferences';

interface TabItem {
  id: AccountTab;
  label: string;
  compactLabel?: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const ACCOUNT_TABS: TabItem[] = [
  { id: 'overview', label: 'Profile', icon: 'person-outline' },
  { id: 'security', label: 'Security', icon: 'shield-checkmark-outline' },
  { id: 'billing', label: 'Billing', icon: 'card-outline' },
  { id: 'preferences', label: 'Preferences', compactLabel: 'Prefs', icon: 'settings-outline' },
];

export interface AccountTabsNavProps {
  activeTab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  isDark: boolean;
}

export const TabSwitcher: React.FC<AccountTabsNavProps> = ({
  activeTab,
  onChangeTab,
  isDark,
}) => {
  const palette = getAccountPalette(isDark);
  const { width } = useAccountLayout();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const effectiveWidth = trackWidth > 0 ? trackWidth : width;
  const isStackedTabs = effectiveWidth < 460;
  const isCompact = effectiveWidth < 330;

  const activeIndex = Math.max(
    0,
    ACCOUNT_TABS.findIndex((t) => t.id === activeTab),
  );

  const slideAnim = useRef(new Animated.Value(activeIndex)).current;

  useEffect(() => {
    if (reducedMotion) {
      slideAnim.setValue(activeIndex);
      return;
    }
    Animated.spring(slideAnim, {
      toValue: activeIndex,
      tension: 210,
      friction: 22,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, reducedMotion, slideAnim]);

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== trackWidth) {
      setTrackWidth(w);
    }
  };

  const trackPadding = ACCOUNT_SPACING.s4;
  const tabWidth = trackWidth > trackPadding * 2
    ? (trackWidth - trackPadding * 2) / ACCOUNT_TABS.length
    : 0;

  const pillTranslateX = slideAnim.interpolate({
    inputRange: ACCOUNT_TABS.map((_, i) => i),
    outputRange: ACCOUNT_TABS.map((_, i) => i * tabWidth),
  });

  const handleSelectTab = (tabId: AccountTab) => {
    if (tabId === activeTab) return;
    safeHaptic.impact();
    onChangeTab(tabId);
  };

  return (
    <View style={[styles.stickyWrapper, { backgroundColor: palette.background }]}>
      <View
        onLayout={handleTrackLayout}
        style={[
          styles.tabsTrack,
          {
            backgroundColor: isDark ? palette.card : '#EAEBF2',
            borderWidth: 1,
            borderColor: palette.border,
          },
        ]}
      >
        {/* Sliding Animated Pill Highlight + Accent Underline */}
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPill,
              {
                width: tabWidth,
                backgroundColor: isDark ? '#232329' : palette.card,
                borderWidth: 1,
                borderColor: isDark
                  ? 'rgba(196, 181, 253, 0.25)'
                  : 'rgba(108, 85, 197, 0.16)',
                transform: [{ translateX: pillTranslateX }],
              },
              !isDark && {
                shadowColor: '#0F172A',
                shadowOpacity: 0.06,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 1,
              },
            ]}
          >
            <View
              style={[
                styles.accentUnderline,
                { backgroundColor: palette.accent },
              ]}
            />
          </Animated.View>
        )}

        {ACCOUNT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const displayLabel = isCompact && tab.compactLabel ? tab.compactLabel : tab.label;
          return (
            <Pressable
              key={tab.id}
              cssInterop={false}
              onPress={() => handleSelectTab(tab.id)}
              accessibilityRole="tab"
              accessibilityLabel={`${tab.label} tab`}
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [
                styles.tabItem,
                {
                  flexDirection: isStackedTabs ? 'column' : 'row',
                  gap: isStackedTabs ? 2 : 5,
                  paddingVertical: isStackedTabs ? 6 : ACCOUNT_SPACING.s8,
                  paddingHorizontal: isStackedTabs ? 2 : ACCOUNT_SPACING.s4,
                  minHeight: isStackedTabs ? 48 : 44,
                },
                pressed && { opacity: 0.78, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons
                name={tab.icon}
                size={isStackedTabs ? 16 : 15}
                color={isActive ? palette.accent : palette.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    fontSize: isCompact ? 10 : isStackedTabs ? 11 : 12,
                    color: isActive ? palette.textPrimary : palette.textSecondary,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                {displayLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export const AccountTabsNav = TabSwitcher;

const styles = StyleSheet.create({
  stickyWrapper: {
    width: '100%',
    paddingTop: ACCOUNT_SPACING.s4,
    paddingBottom: ACCOUNT_SPACING.s12,
  },
  tabsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    padding: ACCOUNT_SPACING.s4,
    borderRadius: HOME_RADIUS.card,
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: ACCOUNT_SPACING.s4,
    bottom: ACCOUNT_SPACING.s4,
    left: ACCOUNT_SPACING.s4,
    borderRadius: HOME_RADIUS.button,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  accentUnderline: {
    width: '44%',
    height: 2.5,
    borderRadius: 2,
    marginBottom: 2,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: ACCOUNT_SPACING.s4,
    paddingVertical: ACCOUNT_SPACING.s8,
    borderRadius: HOME_RADIUS.button,
    minHeight: 44,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 12,
    letterSpacing: -0.2,
  },
});
