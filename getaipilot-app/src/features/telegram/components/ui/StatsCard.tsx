import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getColors, HOME_RADIUS, useTheme } from '@/theme';

export interface StatsCardItem {
  label: string;
  value: string | number;
  onPress?: () => void;
}

interface StatsCardProps {
  items: StatsCardItem[];
}

export const StatsCard: React.FC<StatsCardProps> = ({ items }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      {items.map((item, idx) => {
        const inner = (
          <View style={styles.cell}>
            <Text
              style={[styles.value, { color: colors.text }]}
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
            {idx > 0 && (
              <View
                style={[styles.divider, { backgroundColor: colors.cardBorder }]}
              />
            )}
            {item.onPress ? (
              <Pressable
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
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  pressableCell: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  cell: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
  divider: {
    width: 1,
    height: 28,
  },
});
