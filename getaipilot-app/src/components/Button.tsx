import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { useTheme, getDesignTokens, dsRadius, getTypeStyle } from '@/theme';
import { soundService } from '../services/soundFeedbackService';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  icon?: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  modeOverride?: 'dark' | 'light';
}

export const Button: React.FC<ButtonProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  icon,
  style,
  modeOverride,
  onPress,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  const height = size === 'xs' ? 36 : 48;
  const paddingHorizontal = size === 'xs' ? 12 : size === 'sm' ? 14 : 16;

  const getTextColor = () => {
    if (variant === 'primary' || variant === 'destructive') return '#FFFFFF';
    if (variant === 'ghost') return tokens.brand;
    return tokens.textPrimary;
  };

  const handlePress = (e: any) => {
    soundService.play(variant === 'destructive' ? 'radar' : 'click');
    onPress?.(e);
  };

  return (
    <Pressable
      cssInterop={false}
      disabled={disabled || isLoading}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel || label}
      accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          paddingHorizontal,
          borderRadius: dsRadius.button,
          width: fullWidth ? '100%' : undefined,
          opacity: disabled ? 0.45 : isLoading ? 0.75 : 1,
        },
        variant === 'primary' && {
          backgroundColor: pressed ? tokens.brandPressed : tokens.brand,
        },
        variant === 'secondary' && {
          backgroundColor: pressed ? tokens.surface : tokens.surfaceRaised,
          borderWidth: 1,
          borderColor: tokens.border,
        },
        variant === 'destructive' && {
          backgroundColor: tokens.danger,
          opacity: pressed ? 0.85 : 1,
        },
        variant === 'ghost' && {
          backgroundColor: pressed ? tokens.brandSubtle : 'transparent',
        },
        style,
      ]}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={getTextColor()} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              getTypeStyle('label', { color: getTextColor() }),
              styles.labelText,
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  labelText: {
    fontWeight: '600',
  },
});
