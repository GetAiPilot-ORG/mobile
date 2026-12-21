import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

export interface StatStripItem {
  label: string;
  value: string | number;
  onPress?: () => void;
}

interface StatStripProps {
  items: StatStripItem[];
}

export const StatStrip: React.FC<StatStripProps> = ({ items }) => {
  const { colors, cardShadow } = useTelegramTheme();
  const visibleItems = items.slice(0, 3);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        cardShadow,
      ]}
    >
      {visibleItems.map((item, idx) => {
        const inner = (
          <View style={styles.cell}>
            <Text
              style={[styles.value, { color: colors.textPrimary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
            >
              {item.value}
            </Text>
            <Text
              style={[styles.label, { color: colors.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
            >
              {item.label}
            </Text>
          </View>
        );
        return (
          <React.Fragment key={item.label}>
            {idx > 0 ? (
              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />
            ) : null}
            {item.onPress ? (
              <Pressable
                cssInterop={false}
                onPress={item.onPress}
                style={({ pressed }) => [
                  styles.pressableCell,
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityRole="button"
              >
                {inner}
              </Pressable>
            ) : (
              <View style={styles.pressableCell}>{inner}</View>
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: TG_TOKENS.radius.card,
    borderWidth: 1,
    paddingVertical: TG_TOKENS.spacing.md,
    paddingHorizontal: TG_TOKENS.spacing.sm,
  },
  pressableCell: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  cell: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: TG_TOKENS.spacing.xs,
  },
  value: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  label: {
    ...TG_TOKENS.type.caption,
  },
  divider: {
    width: 1,
    height: 28,
  },
});
