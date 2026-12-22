import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from '@/utils/haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

export interface SegmentedTabItem<T extends string = string> {
  key: T;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  count?: number | null;
}

interface SegmentedTabsProps<T extends string = string> {
  items: SegmentedTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
}

export function SegmentedTabs<T extends string = string>({
  items,
  activeKey,
  onChange,
}: SegmentedTabsProps<T>) {
  const { isDark, colors } = useTelegramTheme();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<any>(null);
  const itemLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);
  const initializedRef = useRef(false);

  const syncIndicator = (key: string, animate: boolean) => {
    const layout = itemLayouts.current[key];
    if (!layout) return;
    if (!animate || reducedMotion || !initializedRef.current) {
      indicatorX.value = layout.x;
      indicatorW.value = layout.width;
      initializedRef.current = true;
    } else {
      indicatorX.value = withTiming(layout.x, { duration: 180 });
      indicatorW.value = withTiming(layout.width, { duration: 180 });
    }
  };

  useEffect(() => {
    syncIndicator(activeKey, true);
    const layout = itemLayouts.current[activeKey];
    if (layout && scrollRef.current && containerWidth > 0) {
      const targetX = Math.max(
        0,
        layout.x - containerWidth / 2 + layout.width / 2
      );
      scrollRef.current.scrollTo({ x: targetX, animated: !reducedMotion });
    }
  }, [activeKey, containerWidth, reducedMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorW.value,
    opacity: indicatorW.value > 0 ? 1 : 0,
  }));

  const showLeftFade = scrollX > 8;
  const showRightFade =
    contentWidth > containerWidth + 8 &&
    scrollX + containerWidth < contentWidth - 8;

  const trackFadeTransparent = isDark
    ? 'rgba(19,21,28,0)'
    : 'rgba(236,238,243,0)';

  const handleLayoutItem = (key: string) => (e: LayoutChangeEvent) => {
    itemLayouts.current[key] = {
      x: e.nativeEvent.layout.x,
      width: e.nativeEvent.layout.width,
    };
    if (key === activeKey) {
      syncIndicator(key, false);
    }
  };

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: colors.track,
          borderColor: colors.border,
        },
      ]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={(w) => setContentWidth(w)}
        onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.slidingPill,
            {
              backgroundColor: colors.surfaceRaised,
              borderColor: colors.border,
              ...(isDark
                ? {}
                : {
                    shadowColor: '#0F172A',
                    shadowOpacity: 0.06,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  }),
            },
            indicatorStyle,
          ]}
        />

        {items.map((item) => {
          const isSelected = item.key === activeKey;
          return (
            <Pressable
              key={item.key}
              cssInterop={false}
              onLayout={handleLayoutItem(item.key)}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                    () => {}
                  );
                }
                onChange(item.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              style={styles.tab}
            >
              {item.icon ? (
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={isSelected ? colors.textPrimary : colors.textMuted}
                />
              ) : null}
              <Text
                style={[
                  styles.tabText,
                  {
                    color: isSelected
                      ? colors.textPrimary
                      : colors.textSecondary,
                    fontWeight: isSelected ? '600' : '500',
                  },
                ]}
                maxFontSizeMultiplier={1.25}
              >
                {item.label}
                {item.count !== undefined && item.count !== null
                  ? ` (${item.count})`
                  : ''}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {showLeftFade ? (
        <LinearGradient
          colors={[colors.track, trackFadeTransparent]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.edgeFade, styles.leftFade]}
          pointerEvents="none"
        />
      ) : null}
      {showRightFade ? (
        <LinearGradient
          colors={[trackFadeTransparent, colors.track]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.edgeFade, styles.rightFade]}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    borderRadius: TG_TOKENS.radius.control,
    borderWidth: 1,
    padding: TG_TOKENS.spacing.xs,
    marginBottom: TG_TOKENS.spacing.lg,
    overflow: 'hidden',
  },
  scrollContent: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: TG_TOKENS.spacing.xs,
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: TG_TOKENS.radius.control - 2,
    borderWidth: 1,
  },
  tab: {
    minHeight: 36,
    paddingHorizontal: TG_TOKENS.spacing.md,
    paddingVertical: TG_TOKENS.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 1,
  },
  tabText: {
    fontSize: 13,
  },
  edgeFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 24,
  },
  leftFade: {
    left: 0,
  },
  rightFade: {
    right: 0,
  },
});
