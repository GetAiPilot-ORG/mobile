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
  LayoutRectangle,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import { useTheme, getColors } from '@/theme';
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

  const [slotLayouts, setSlotLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const [hasPillReady, setHasPillReady] = useState(false);
  const [pillLeft] = useState(() => new Animated.Value(0));
  const [pillWidth] = useState(() => new Animated.Value(0));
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
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r: any) => r.name === currentRouteName)
  );
  const activeRouteKey = visibleRoutes[activeVisibleIndex]?.key as string | undefined;
  const activeLayout = activeRouteKey ? slotLayouts[activeRouteKey] : undefined;

  useEffect(() => {
    if (!activeLayout || activeLayout.width <= 0) return;

    if (!pillInitializedRef.current || reducedMotion) {
      pillLeft.setValue(activeLayout.x);
      pillWidth.setValue(activeLayout.width);
      pillInitializedRef.current = true;
      setHasPillReady(true);
      return;
    }

    Animated.parallel([
      Animated.spring(pillLeft, {
        toValue: activeLayout.x,
        tension: 220,
        friction: 24,
        useNativeDriver: false,
      }),
      Animated.spring(pillWidth, {
        toValue: activeLayout.width,
        tension: 220,
        friction: 24,
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeLayout?.x, activeLayout?.width, reducedMotion, pillLeft, pillWidth]);

  if (!state?.routes || !descriptors) {
    return null;
  }

  const handleSlotLayout = (key: string, layout: LayoutRectangle) => {
    setSlotLayouts((prev) => {
      const existing = prev[key];
      if (
        existing &&
        Math.abs(existing.x - layout.x) < 0.5 &&
        Math.abs(existing.width - layout.width) < 0.5
      ) {
        return prev;
      }
      return { ...prev, [key]: { x: layout.x, width: layout.width } };
    });
  };

  const webRootStyle = Platform.OS === 'web'
    ? ({ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 9999 } as any)
    : undefined;

  const tabBarBackground = isDark ? '#181720' : '#FFFFFF';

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
      {/* Soft gradient fade behind floating bottom nav for seamless scroll blending */}
      <LinearGradient
        colors={[
          'transparent',
          isDark ? 'rgba(20, 19, 27, 0.72)' : 'rgba(248, 249, 253, 0.85)',
          isDark ? '#14131B' : '#F8F9FD',
        ]}
        locations={[0, 0.5, 1]}
        style={styles.bottomGradientFade}
        pointerEvents="none"
      />

      {/* Floating Pill Tab Bar with frosted glassmorphic background */}
      <View style={[styles.floatingWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
        {/* Keep shadow outside the clipped glass container. */}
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
                    ? 'rgba(18, 18, 22, 0.96)'
                    : 'rgba(255, 255, 255, 0.97)',
                borderWidth: 1,
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : 'rgba(15, 23, 42, 0.08)',
                ...(Platform.OS === 'web'
                  ? ({
                    backdropFilter: 'blur(24px)',
                    WebkitBackdropFilter: 'blur(24px)',
                  } as any)
                  : {}),
              },
            ]}
          >
            <BlurView
              intensity={isDark ? 75 : 90}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.02)', 'transparent']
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
            <View style={styles.slotsRow}>
              {hasPillReady && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.slidingPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.14)'
                        : colors.accentSoft,
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(255, 255, 255, 0.14)'
                        : 'rgba(15, 23, 42, 0.08)',
                      left: pillLeft,
                      width: pillWidth,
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
                  <View
                    key={route.key}
                    collapsable={false}
                    onLayout={(e) => handleSlotLayout(route.key, e.nativeEvent.layout)}
                    style={styles.tabSlotWrapper}
                  >
                    <TabMotion active={isFocused}>
                      {isFocused ? (
                        <Pressable
                          cssInterop={false}
                          accessibilityRole="button"
                          accessibilityState={{ selected: true }}
                          accessibilityLabel={options?.tabBarAccessibilityLabel || config.label}
                          testID={options?.tabBarButtonTestID}
                          onPress={onPress}
                          onLongPress={onLongPress}
                          style={({ pressed }) => [
                            styles.activePill,
                            {
                              backgroundColor: hasPillReady ? 'transparent' : colors.accentSoft,
                              transform: [{ scale: pressed && !reducedMotion ? 0.96 : 1 }],
                            },
                          ]}
                        >
                          <HugeiconsIcon
                            icon={IconComponent}
                            size={18}
                            color={isDark ? '#A1A1AA' : '#52525B'}
                            strokeWidth={2.2}
                          />
                          <Text
                            style={[
                              styles.activeLabel,
                              { color: isDark ? '#A1A1AA' : '#52525B' },
                            ]}
                            numberOfLines={1}
                          >
                            {config.label}
                          </Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          cssInterop={false}
                          accessibilityRole="button"
                          accessibilityState={{ selected: false }}
                          accessibilityLabel={options?.tabBarAccessibilityLabel || config.label}
                          testID={options?.tabBarButtonTestID}
                          onPress={onPress}
                          onLongPress={onLongPress}
                          style={({ pressed }) => [
                            styles.inactiveButton,
                            {
                              backgroundColor: 'transparent',
                              transform: [{ scale: pressed && !reducedMotion ? 0.94 : 1 }],
                            },
                          ]}
                        >
                          <HugeiconsIcon
                            icon={IconComponent}
                            size={19}
                            color={isDark ? '#A1A1AA' : '#52525B'}
                            strokeWidth={1.8}
                          />
                          <Text
                            style={[
                              styles.inactiveLabel,
                              { color: isDark ? '#A1A1AA' : '#52525B' },
                            ]}
                            numberOfLines={1}
                          >
                            {config.label}
                          </Text>
                        </Pressable>
                      )}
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
  bottomGradientFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 100,
    zIndex: 9998,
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
    maxWidth: 420,
    borderRadius: 31,
    overflow: 'visible',
  },
  tabBarContainer: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    height: 62,
    borderRadius: 31,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 0.5,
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
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    position: 'relative',
    gap: 6,
    zIndex: 3,
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 25,
  },
  tabSlotWrapper: {
    zIndex: 1,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 25,
    gap: 6,
  },
  activeLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  inactiveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    minWidth: 50,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 25,
    gap: 3,
  },
  inactiveLabel: {
    fontSize: 11, // At least 11px for WCAG AA readability as requested
    fontWeight: '600',
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
});
