import { useReducedMotion } from '@/hooks/useReducedMotion';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, ViewStyle } from 'react-native';

interface TabMotionProps {
  active: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Gives every shared navigation tab the same quiet, interruptible feedback. */
export function TabMotion({ active, style, children }: TabMotionProps) {
  const reducedMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(active ? 1 : 0));

  useEffect(() => {
    progress.stopAnimation();

    if (reducedMotion) {
      progress.setValue(active ? 1 : 0);
      return;
    }

    Animated.timing(progress, {
      toValue: active ? 1 : 0,
      duration: active ? 220 : 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    return () => progress.stopAnimation();
  }, [active, progress, reducedMotion]);

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        reducedMotion
          ? undefined
          : {
              opacity: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.72, 1],
              }),
            },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface TabTransitionViewProps {
  activeKey: string;
  items?: readonly (string | { key: string })[];
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Smooth directional slide + fade transition when switching tab panels. */
export function TabTransitionView({
  activeKey,
  items,
  style,
  children,
}: TabTransitionViewProps) {
  const reducedMotion = useReducedMotion();
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const prevKeyRef = useRef(activeKey);

  useEffect(() => {
    if (prevKeyRef.current === activeKey) return;

    const order = (items || []).map((item) =>
      typeof item === 'string' ? item : item.key
    );
    const prevIdx = order.indexOf(prevKeyRef.current);
    const nextIdx = order.indexOf(activeKey);
    prevKeyRef.current = activeKey;

    if (reducedMotion) {
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
      return;
    }

    const direction = nextIdx === -1 || prevIdx === -1 || nextIdx >= prevIdx ? 1 : -1;
    fadeAnim.setValue(0.35);
    slideAnim.setValue(direction * 16);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 260,
        friction: 26,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeKey, fadeAnim, items, reducedMotion, slideAnim]);

  return (
    <Animated.View
      style={[
        style,
        reducedMotion
          ? undefined
          : {
              opacity: fadeAnim,
              transform: [{ translateX: slideAnim }],
            },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
