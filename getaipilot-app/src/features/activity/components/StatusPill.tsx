import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, getColors } from '@/theme';
import { ActivityStatusVariant } from '../utils/activityHelpers';

interface StatusPillProps {
  variant: ActivityStatusVariant;
  label?: string;
}

/**
 * Canonical 4-state activity status pill (Success, In progress, Neutral, Error).
 * Fixed 22px height, 6px radius, and 11px label.
 */
export const StatusPill: React.FC<StatusPillProps> = ({ variant, label }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const palette =
    variant === 'Success'
      ? colors.activity.status.success
      : variant === 'In progress'
      ? colors.activity.status.inProgress
      : variant === 'Error'
      ? colors.activity.status.error
      : colors.activity.status.neutral;

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text
        style={[styles.label, { color: palette.text }]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {label || variant}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
});
