import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface StatusDotProps {
  status: 'success' | 'danger' | 'muted';
  label?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, label }) => {
  const { colors } = useTelegramTheme();
  const dotColor =
    status === 'success'
      ? colors.success
      : status === 'danger'
      ? colors.danger
      : colors.textMuted;

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      {label ? (
        <Text
          style={[styles.label, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={1.25}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    ...TG_TOKENS.type.caption,
    fontWeight: '500',
  },
});
