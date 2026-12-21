import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface SkeletonProps {
  rows?: number;
  height?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ rows = 3, height = 64 }) => {
  const { colors } = useTelegramTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    if (!reducedMotion) {
      opacity.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
    }
  }, [reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0.7 : opacity.value,
  }));

  return (
    <View style={styles.stack}>
      {Array.from({ length: rows }).map((_, i) => (
        <Animated.View
          key={i}
          style={[
            styles.item,
            {
              height,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            animStyle,
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: {
    gap: TG_TOKENS.spacing.sm,
  },
  item: {
    borderRadius: TG_TOKENS.radius.card,
    borderWidth: 1,
  },
});
