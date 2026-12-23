import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useWindowDimensions,
} from 'react-native';
import { useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '@/utils/haptics';

import { ChatBotLogo } from './ChatBotLogo';
import { ChatWindow } from './ChatWindow';
import { useTheme } from '@/theme';

const BUTTON_SIZE = 48;
const EDGE_MARGIN = 14;

type ScrollVisibilityListener = (visible: boolean) => void;
const scrollListeners = new Set<ScrollVisibilityListener>();
let scrollIdleTimer: ReturnType<typeof setTimeout> | null = null;

/** Global setter for showing/hiding the floating assistant bubble. */
export const setChatbotVisible = (visible: boolean) => {
  scrollListeners.forEach((listener) => listener(visible));
};

/**
 * Auto-hides the floating assistant bubble while the user is actively scrolling
 * and restores it shortly after scrolling stops, preventing it from obscuring
 * interactive controls during scroll.
 */
export const useChatbotScroll = () => {
  const onScroll = useCallback((_event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setChatbotVisible(false);
    if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
      setChatbotVisible(true);
    }, 650);
  }, []);
  return { onScroll, scrollEventThrottle: 16 };
};

export const Chatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isScrollVisible, setIsScrollVisible] = useState(true);
  const scrollVisibilityAnim = useRef(new Animated.Value(1)).current;
  const { isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const minX = EDGE_MARGIN;
  const maxX = Math.max(EDGE_MARGIN, width - BUTTON_SIZE - EDGE_MARGIN);
  const minY = Math.max(insets.top + 16, 48);
  const maxY = Math.max(minY, height - Math.max(insets.bottom, 16) - 96 - BUTTON_SIZE);

  // Start at bottom-right above the floating nav bar
  const pan = useRef(new Animated.ValueXY({ x: maxX, y: maxY })).current;
  const posRef = useRef({ x: maxX, y: maxY });
  const dragStartRef = useRef({ x: maxX, y: maxY });
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    const listener: ScrollVisibilityListener = (visible) => {
      setIsScrollVisible(visible);
      Animated.timing(scrollVisibilityAnim, {
        toValue: visible ? 1 : 0,
        duration: 180,
        useNativeDriver: false,
      }).start();
    };
    scrollListeners.add(listener);
    return () => {
      scrollListeners.delete(listener);
    };
  }, [scrollVisibilityAnim]);

  useEffect(() => {
    if (!hasInitializedRef.current && width > 0 && height > 0) {
      hasInitializedRef.current = true;
      posRef.current = { x: maxX, y: maxY };
      pan.setValue({ x: maxX, y: maxY });
    } else if (width > 0 && height > 0) {
      const clampedX = Math.min(Math.max(posRef.current.x, minX), maxX);
      const clampedY = Math.min(Math.max(posRef.current.y, minY), maxY);
      posRef.current = { x: clampedX, y: clampedY };
      pan.setValue({ x: clampedX, y: clampedY });
    }
  }, [width, height, minX, maxX, minY, maxY, pan]);

  const handlePress = useCallback(() => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
    setIsOpen(true);
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => true,
        onPanResponderGrant: () => {
          dragStartRef.current = { ...posRef.current };
        },
        onPanResponderMove: (_evt, gestureState) => {
          const nextX = Math.min(Math.max(dragStartRef.current.x + gestureState.dx, minX), maxX);
          const nextY = Math.min(Math.max(dragStartRef.current.y + gestureState.dy, minY), maxY);
          posRef.current = { x: nextX, y: nextY };
          pan.setValue({ x: nextX, y: nextY });
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const movedDistance = Math.hypot(gestureState.dx, gestureState.dy);
          if (movedDistance < 6) {
            handlePress();
            return;
          }

          // Snap to nearest horizontal edge (left or right) while keeping user's chosen vertical Y
          const centerX = posRef.current.x + BUTTON_SIZE / 2;
          const snapX = centerX < width / 2 ? minX : maxX;
          const clampedY = Math.min(Math.max(posRef.current.y, minY), maxY);
          posRef.current = { x: snapX, y: clampedY };

          Animated.spring(pan, {
            toValue: { x: snapX, y: clampedY },
            useNativeDriver: false,
            friction: 7,
            tension: 80,
          }).start();
        },
      }),
    [handlePress, maxX, maxY, minX, minY, pan, width],
  );

  // Hide on auth, onboarding & welcome routes
  const segments = useSegments();
  const isExcludedRoute =
    segments.some((s) => s === '(auth)' || s === 'onboarding' || s === 'welcome');

  if (isExcludedRoute) {
    return null;
  }

  return (
    <>
      {/* Draggable Floating Chat Button (auto-hides during scroll, anchored above tab bar) */}
      <Animated.View
        {...panResponder.panHandlers}
        pointerEvents={isScrollVisible ? 'auto' : 'none'}
        accessibilityRole="button"
        accessibilityLabel="Open Chatbot AI Assistant"
        style={[
          styles.floatingButtonContainer,
          {
            opacity: scrollVisibilityAnim,
            transform: [
              ...pan.getTranslateTransform(),
              {
                scale: scrollVisibilityAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.85, 1],
                }),
              },
            ],
            backgroundColor: isDark ? '#1C1A25' : '#FFFFFF',
          },
          !isDark && {
            shadowColor: '#0F172A',
            shadowOpacity: 0.12,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
            elevation: 4,
          },
        ]}
      >
        <ChatBotLogo
          size={28}
          variant="black"
          isAnimated={true}
          interactive={true}
        />
      </Animated.View>

      {/* Chat Window Dialog / Sheet */}
      {isOpen && (
        <ChatWindow
          onClose={() => setIsOpen(false)}
          isExpanded={isExpanded}
          onToggleExpand={() => setIsExpanded(!isExpanded)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  floatingButtonContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 9998,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Chatbot;
