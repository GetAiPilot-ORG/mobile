import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from '@/utils/haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface PrimaryButtonProps {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  variant?: 'solid' | 'tonal' | 'text';
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  icon,
  onPress,
  loading = false,
  disabled = false,
  compact = false,
  variant = 'solid',
}) => {
  const { colors } = useTelegramTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bg =
    variant === 'solid'
      ? colors.accent
      : variant === 'tonal'
      ? colors.surfaceRaised
      : 'transparent';
  const fg =
    variant === 'solid'
      ? colors.onAccent
      : colors.textPrimary;

  return (
    <Animated.View style={animStyle}>
      <Pressable
        cssInterop={false}
        onPressIn={() => {
          if (!reducedMotion && !disabled && !loading) {
            scale.value = withTiming(0.98, { duration: 90 });
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.value = withTiming(1, { duration: 120 });
          }
        }}
        onPress={() => {
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
              () => {}
            );
          }
          onPress();
        }}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.button,
          compact && styles.compact,
          {
            backgroundColor: bg,
            borderWidth: variant === 'tonal' ? 1 : 0,
            borderColor: colors.border,
            opacity: disabled || loading ? 0.55 : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={fg} />
        ) : (
          <>
            {icon ? (
              <Ionicons
                name={icon}
                size={compact ? 15 : 17}
                color={fg}
              />
            ) : null}
            <Text
              style={[
                styles.label,
                compact && styles.compactLabel,
                { color: fg },
              ]}
              maxFontSizeMultiplier={1.25}
            >
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: TG_TOKENS.radius.control,
    paddingHorizontal: TG_TOKENS.spacing.lg,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  compact: {
    minHeight: 38,
    paddingHorizontal: TG_TOKENS.spacing.md,
    paddingVertical: 7,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  compactLabel: {
    fontSize: 13,
  },
});
