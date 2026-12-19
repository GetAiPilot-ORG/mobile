import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, getDesignTokens, dsRadius } from '@/theme';

export type PillTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

export interface PillProps {
  label: string;
  tone?: PillTone;
  modeOverride?: 'dark' | 'light';
}

/**
 * Shared Pill/Badge: 12px medium, 22px tall, 10% tint of semantic color, no border.
 */
export const Pill: React.FC<PillProps> = ({
  label,
  tone = 'neutral',
  modeOverride,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  const palette =
    tone === 'success'
      ? { bg: tokens.successSubtle, text: tokens.success }
      : tone === 'warning'
        ? { bg: tokens.warningSubtle, text: tokens.warning }
        : tone === 'danger'
          ? { bg: tokens.dangerSubtle, text: tokens.danger }
          : tone === 'brand'
            ? { bg: tokens.brandSubtle, text: tokens.brand }
            : { bg: tokens.neutralSubtle, text: tokens.textSecondary };

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text
        style={[styles.text, { color: palette.text }]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    height: 22,
    paddingHorizontal: 8,
    borderRadius: dsRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    includeFontPadding: false,
  },
});
