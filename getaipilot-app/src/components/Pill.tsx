import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, getColors } from '@/theme';

export type PillTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

export interface PillProps {
  label: string;
  tone?: PillTone;
}

/**
 * Shared semantic Pill: 12px sentence-case text, no border, soft 10% tinted background.
 */
export const Pill: React.FC<PillProps> = ({ label, tone = 'neutral' }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const palette =
    tone === 'success'
      ? colors.activity.status.success
      : tone === 'warning'
      ? colors.activity.status.inProgress
      : tone === 'danger'
      ? colors.activity.status.error
      : tone === 'brand'
      ? { bg: colors.tools.badge.pro.bg, text: colors.tools.badge.pro.text }
      : colors.activity.status.neutral;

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
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    includeFontPadding: false,
  },
});
