import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {
  useTheme,
  getDesignTokens,
  dsRadius,
  dsSpacing,
  getTypeStyle,
} from '@/theme';

export type InputVariant = 'default' | 'filled';

export interface InputProps extends TextInputProps {
  variant?: InputVariant;
  label?: string;
  error?: string;
  helperText?: string;
  className?: string;
  containerClassName?: string;
  modeOverride?: 'dark' | 'light';
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  placeholderTextColor,
  style,
  modeOverride,
  onFocus,
  onBlur,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? tokens.danger
    : focused
      ? tokens.brand
      : tokens.border;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text
          style={[
            getTypeStyle('label', { color: tokens.textSecondary }),
            styles.label,
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
      ) : null}

      <TextInput
        placeholderTextColor={placeholderTextColor || tokens.textTertiary}
        accessibilityLabel={props.accessibilityLabel || label || props.placeholder}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        maxFontSizeMultiplier={1.3}
        style={[
          styles.input,
          getTypeStyle('body', { color: tokens.textPrimary }),
          {
            backgroundColor: tokens.surfaceRaised,
            borderColor,
            borderRadius: dsRadius.input,
          },
          style,
        ]}
        {...props}
      />

      {error ? (
        <Text
          style={[
            getTypeStyle('caption', { color: tokens.danger }),
            styles.helper,
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            getTypeStyle('caption', { color: tokens.textSecondary }),
            styles.helper,
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: dsSpacing.s8,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: dsSpacing.s12,
    paddingVertical: dsSpacing.s12,
    borderWidth: 1,
  },
  helper: {
    marginTop: dsSpacing.s4,
  },
});
