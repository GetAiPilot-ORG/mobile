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
import { safeHaptic } from './AccountUIComponents';
import { HOME_RADIUS, HOME_CONTRAST_COLORS } from '@/theme/homeTokens';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type AccountTab = 'overview' | 'security' | 'billing' | 'preferences';

interface TabItem {
  id: AccountTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const ACCOUNT_TABS: TabItem[] = [
  { id: 'overview', label: 'Profile', icon: 'person-outline' },
  { id: 'security', label: 'Security', icon: 'shield-checkmark-outline' },
  { id: 'billing', label: 'Billing', icon: 'card-outline' },
  { id: 'preferences', label: 'Preferences', icon: 'settings-outline' },
];

interface AccountTabsNavProps {
  activeTab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  isDark: boolean;
}

export const AccountTabsNav: React.FC<AccountTabsNavProps> = ({
  activeTab,
  onChangeTab,
  isDark,
}) => {
  const contrast = HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'];
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);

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

  const trackPadding = 4;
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
    <View style={styles.outerContainer}>
      <View
        onLayout={handleTrackLayout}
        style={[
          styles.tabsTrack,
          {
            backgroundColor: isDark ? '#16112C' : '#FFFFFF',
            borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
            borderColor: 'rgba(255, 255, 255, 0.06)',
            shadowColor: isDark ? '#000000' : '#6D28D9',
            shadowOpacity: isDark ? 0.2 : 0.045,
          },
        ]}
      >
        {/* Sliding Animated Pill Highlight */}
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPill,
              {
                width: tabWidth,
                backgroundColor: isDark
                  ? 'rgba(168, 85, 247, 0.24)'
                  : '#F3E8FF',
                transform: [{ translateX: pillTranslateX }],
              },
            ]}
          />
        )}

        {ACCOUNT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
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
                { opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <Ionicons
                name={tab.icon}
                size={14}
                color={isActive ? (isDark ? '#C084FC' : '#7C3AED') : contrast.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? (isDark ? '#FFFFFF' : '#7C3AED') : contrast.textSecondary,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    width: '100%',
    marginBottom: 14,
  },
  tabsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    padding: 4,
    borderRadius: HOME_RADIUS.pill,
    position: 'relative',
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
    elevation: 2,
  },
  slidingPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.pill,
    minHeight: 38,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 12,
    letterSpacing: -0.2,
  },
});
