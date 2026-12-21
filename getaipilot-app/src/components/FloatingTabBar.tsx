import { useReducedMotion } from '@/hooks/useReducedMotion';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Home01Icon,
  Message01Icon,
  UserGroupIcon,
  Calendar01Icon,
  TelescopeIcon,
  Activity01Icon,
  ShieldCheckIcon,
  Mail01Icon,
} from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { soundService } from '../services/soundFeedbackService';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme, getColors, getDesignTokens, HOME_RADIUS } from '@/theme';
import { useAuth } from '../contexts/AuthContext';
import { TabMotion } from './TabMotion';

interface TabItemConfig {
  label: string;
  icon: any;
}

const TAB_CONFIG: Record<string, TabItemConfig> = {
  index: {
    label: 'Home',
    icon: Home01Icon,
  },
  inbox: {
    label: 'Inbox',
    icon: Message01Icon,
  },
  team: {
    label: 'Team',
    icon: UserGroupIcon,
  },
  planner: {
    label: 'Planner',
    icon: Calendar01Icon,
  },
  tools: {
    label: 'Tools',
    icon: TelescopeIcon,
  },
  activity: {
    label: 'Activity',
    icon: Activity01Icon,
  },
  admin: {
    label: 'Admin',
    icon: ShieldCheckIcon,
  },
  communication: {
    label: 'Connect',
    icon: Mail01Icon,
  },
};

export interface FloatingTabBarProps {
  state: any;
  descriptors: any;
  navigation?: any;
  emitter?: any;
  navigateToTab?: (key: string) => void;
  insets?: any;
}

const tabSpringAnimation = {
  duration: 180,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

export function FloatingTabBar({ state, descriptors, navigation, emitter, navigateToTab }: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const { user, profile } = useAuth();
  const hookNavigation = useNavigation();
  const nav = navigation || hookNavigation;

  const [slotsRowWidth, setSlotsRowWidth] = useState(0);
  const [pillTranslateX] = useState(() => new Animated.Value(0));
  const pillInitializedRef = useRef(false);

  const userRole = (user?.role || profile?.role || '').toLowerCase();
  const isAdmin = Boolean(
    userRole === 'admin' ||
    (user as any)?.is_admin === true ||
    profile?.is_admin === true
  );

  // Bottom floating offset based on safe area + generous breathing margin
  const bottomOffset = Math.max(insets.bottom + 24, 38);

  // Filter visible routes: Home, Inbox, Tools, Activity, and Admin ONLY for admin users
  const visibleRoutes = (state?.routes && descriptors ? state.routes : []).filter((route: any) => {
    const descriptor = descriptors[route.key];
    const options = descriptor ? descriptor.options : {};

    // Explicitly hide products, account, fleet from bottom bar
    if (route.name === 'products' || route.name === 'account' || route.name === 'fleet') {
      return false;
    }

    // Admin tab should ONLY show when the user is admin
    if (route.name === 'admin') {
      return Boolean(isAdmin);
    }

    return options.href !== null && !!TAB_CONFIG[route.name];
  });

  const currentRouteName = state?.routes?.[state?.index]?.name;
  const activeVisibleIndex = visibleRoutes.findIndex((r: any) => r.name === currentRouteName);
  const hasActiveMatch = activeVisibleIndex >= 0;
  const slotGap = 6;
  const slotCount = visibleRoutes.length;
  const slotWidth =
    slotsRowWidth > 0 && slotCount > 0
      ? (slotsRowWidth - slotGap * (slotCount - 1)) / slotCount
      : 0;

  useEffect(() => {
    if (slotWidth <= 0 || !hasActiveMatch) return;
    const targetX = activeVisibleIndex * (slotWidth + slotGap);

    if (!pillInitializedRef.current || reducedMotion) {
      pillTranslateX.setValue(targetX);
      pillInitializedRef.current = true;
      return;
    }

    Animated.spring(pillTranslateX, {
      toValue: targetX,
      tension: 220,
      friction: 24,
      useNativeDriver: true,
    }).start();
  }, [activeVisibleIndex, hasActiveMatch, slotWidth, reducedMotion, pillTranslateX]);

  if (!state?.routes || !descriptors) {
    return null;
  }

  const handleSlotsRowLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - slotsRowWidth) >= 0.5) {
      setSlotsRowWidth(w);
    }
  };

  const webRootStyle = Platform.OS === 'web'
    ? ({ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 9999 } as any)
    : undefined;

  const tabBarBackground = colors.card;
  const activeColor = isDark ? colors.textPrimary : colors.accent;
  const activePillBg = isDark ? 'rgba(139, 92, 246, 0.26)' : colors.accentSoft;
  const activePillBorder = isDark
    ? 'rgba(167, 139, 250, 0.45)'
    : 'rgba(128, 112, 197, 0.28)';

  const tabBarShadow = Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: isDark ? 0.65 : 0.20,
      shadowRadius: 16,
    },
    android: {
      elevation: isDark ? 14 : 10,
      shadowColor: '#000000',
    },
    web: {
      overflow: 'visible',
      boxShadow: isDark
        ? '0 0 28px rgba(0, 0, 0, 0.65)'
        : '0 0 24px rgba(0, 0, 0, 0.20)',
    } as ViewStyle,
    default: {},
  });

  return (
    <View style={[styles.dockRoot, webRootStyle]} pointerEvents="box-none">
      {/* Floating Pill Tab Bar with frosted glassmorphic background */}
      <View style={[styles.floatingWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
        <View
          style={[
            styles.tabBarShadowWrapper,
            Platform.OS === 'android'
              ? { backgroundColor: tabBarBackground }
              : undefined,
            tabBarShadow,
          ]}
        >
          <View
            style={[
              styles.tabBarContainer,
              {
                backgroundColor: Platform.OS === 'android'
                  ? tabBarBackground
                  : isDark
                    ? 'rgba(17, 23, 42, 0.90)'
                    : 'rgba(255, 255, 255, 0.88)',
                borderWidth: isDark ? 0 : 0.5,
                borderColor: isDark
                  ? 'transparent'
                  : 'rgba(0, 0, 0, 0.14)',
                ...(Platform.OS === 'web'
                  ? ({
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                    } as any)
                  : {}),
              },
            ]}
          >
            <BlurView
              intensity={isDark ? 45 : 65}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(167, 139, 250, 0.16)', 'rgba(255, 255, 255, 0.02)', 'transparent']
                  : ['rgba(255, 255, 255, 0.72)', 'rgba(255, 255, 255, 0.18)', 'transparent']
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View
              pointerEvents="none"
              style={[
                styles.glassTopRim,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.22)'
                    : 'rgba(255, 255, 255, 0.85)',
                },
              ]}
            />
            <View style={styles.slotsRow} onLayout={handleSlotsRowLayout}>
              {slotWidth > 0 && hasActiveMatch && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.slidingPill,
                    {
                      width: slotWidth,
                      backgroundColor: activePillBg,
                      borderWidth: 0,
                      transform: [{ translateX: pillTranslateX }],
                    },
                  ]}
                />
              )}
              {visibleRoutes.map((route: { key: string; name: string }, index: number) => {
                const descriptor = descriptors[route.key];
                const options = descriptor ? descriptor.options : ({} as any);
                const isFocused = activeVisibleIndex === index;
                const config = TAB_CONFIG[route.name];

                const onPress = () => {
                  soundService.play('click');
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }

                  if (!reducedMotion) LayoutAnimation.configureNext(tabSpringAnimation);

                  const event = emitter
                    ? emitter.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                      })
                    : nav?.emit?.({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                      });

                  if (!isFocused && !event?.defaultPrevented) {
                    if (navigateToTab) {
                      navigateToTab(route.key);
                    } else if (nav?.navigate) {
                      nav.navigate(route.name);
                    }
                  }
                };

                const onLongPress = () => {
                  if (emitter) {
                    emitter.emit({
                      type: 'tabLongPress',
                      target: route.key,
                    });
                  } else if (nav?.emit) {
                    nav.emit({
                      type: 'tabLongPress',
                      target: route.key,
                    });
                  }
                };

                const IconComponent = config?.icon || Home01Icon;

                return (
                  <View key={route.key} style={styles.tabSlot}>
                    <TabMotion active={isFocused} style={styles.tabMotionFill}>
                      <Pressable
                        cssInterop={false}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isFocused }}
                        accessibilityLabel={options?.tabBarAccessibilityLabel || config.label}
                        testID={options?.tabBarButtonTestID}
                        onPress={onPress}
                        onLongPress={onLongPress}
                        style={({ pressed }) => [
                          styles.tabButton,
                          isFocused && slotWidth <= 0
                            ? [
                                styles.tabButtonActive,
                                {
                                  backgroundColor: activePillBg,
                                  borderColor: activePillBorder,
                                },
                              ]
                            : styles.tabButtonInactive,
                          pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
                        ]}
                      >
                        <View style={styles.iconWrap}>
                          <HugeiconsIcon
                            icon={IconComponent}
                            size={19}
                            color={isFocused ? activeColor : colors.textMuted}
                            strokeWidth={isFocused ? 2.2 : 1.8}
                          />
                        </View>
                        <Text
                          style={[
                            styles.tabLabel,
                            {
                              color: isFocused ? activeColor : colors.textMuted,
                              fontWeight: isFocused ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {config.label}
                        </Text>
                      </Pressable>
                    </TabMotion>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockRoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  floatingWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 10000,
  },
  tabBarShadowWrapper: {
    width: '100%',
    maxWidth: 440,
    borderRadius: HOME_RADIUS.pill,
    overflow: 'visible',
  },
  tabBarContainer: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    height: 64,
    borderRadius: HOME_RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  glassTopRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    zIndex: 2,
  },
  slotsRow: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    gap: 6,
    zIndex: 3,
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: HOME_RADIUS.pill,
  },
  tabSlot: {
    flex: 1,
    minWidth: 0,
    zIndex: 1,
  },
  tabMotionFill: {
    width: '100%',
  },
  tabButton: {
    width: '100%',
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 3,
  },
  tabButtonActive: {
    borderWidth: 1,
  },
  tabButtonInactive: {
    backgroundColor: 'transparent',
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: -0.1,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export interface BottomTabItem {
  key: string;
  label: string;
  icon: LucideIcon;
}

export interface BottomTabBarProps {
  items: BottomTabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  safeBottomInset?: number;
  modeOverride?: 'dark' | 'light';
}

/**
 * Opaque bottom tab bar: surface fill, 1px top border, 4 items,
 * active = brand icon + label, inactive = textTertiary, safe-area inset.
 */
export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  items,
  activeKey,
  onSelect,
  safeBottomInset,
  modeOverride,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);
  const insets = useSafeAreaInsets();
  const bottomInset = safeBottomInset !== undefined ? safeBottomInset : insets.bottom;

  return (
    <View
      style={[
        bottomTabStyles.bar,
        {
          backgroundColor: tokens.surface,
          borderTopColor: tokens.border,
          paddingBottom: Math.max(bottomInset, 8),
        },
      ]}
    >
      {items.slice(0, 4).map((item) => {
        const isActive = item.key === activeKey;
        const color = isActive ? tokens.brand : tokens.textTertiary;
        const IconComp = item.icon;
        return (
          <Pressable
            key={item.key}
            cssInterop={false}
            onPress={() => onSelect(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              bottomTabStyles.item,
              { opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <IconComp size={20} strokeWidth={1.5} color={color} />
            <Text
              style={[
                bottomTabStyles.label,
                {
                  color,
                  fontWeight: isActive ? '600' : '500',
                },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const bottomTabStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
});
