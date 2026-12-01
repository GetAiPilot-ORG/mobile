import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { getAccountPalette, safeHaptic } from './AccountUIComponents';
import { HOME_SPACING, HOME_RADIUS, HOME_CONTRAST_COLORS } from '@/theme/homeTokens';

export type AccountTab = 'overview' | 'security' | 'billing' | 'preferences';

interface TabItem {
  id: AccountTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const TABS: TabItem[] = [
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
  const palette = getAccountPalette(isDark);
  const contrast = HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'];

  const handleSelectTab = (tabId: AccountTab) => {
    safeHaptic.impact();
    onChangeTab(tabId);
  };

  return (
    <View style={styles.outerContainer}>
      <View
        style={[
          styles.tabsTrack,
          {
            backgroundColor: isDark ? 'rgba(22, 17, 44, 0.85)' : 'rgba(255, 255, 255, 0.9)',
            borderColor: contrast.cardBorder,
            shadowColor: isDark ? '#8B5CF6' : '#6D28D9',
            shadowOpacity: isDark ? 0.2 : 0.05,
          },
        ]}
      >
        {TABS.map((tab) => {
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
                {
                  backgroundColor: isActive
                    ? isDark
                      ? 'rgba(168, 85, 247, 0.22)'
                      : '#F3E8FF'
                    : 'transparent',
                  borderColor: isActive
                    ? isDark
                      ? 'rgba(192, 132, 252, 0.38)'
                      : 'rgba(124, 58, 237, 0.25)'
                    : 'transparent',
                  opacity: pressed ? 0.75 : 1,
                },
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
    marginBottom: HOME_SPACING.md,
  },
  tabsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    padding: 4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    gap: 4,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
    elevation: 2,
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
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 12,
    letterSpacing: -0.2,
  },
});
