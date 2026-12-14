import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export type ToolBadgeVariant = 'Free' | 'Pro' | 'New' | 'Popular';

interface BadgeProps {
  variant: ToolBadgeVariant;
}

/**
 * Semantic status badge for Tools cards (Free, Pro, New, Popular).
 * Fixed 22px height, 6px radius, and 11px uppercase label across all cards.
 */
export const Badge: React.FC<BadgeProps> = ({ variant }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const key = variant.toLowerCase() as 'free' | 'pro' | 'new' | 'popular';
  const palette = colors.tools.badge[key] || colors.tools.badge.free;

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text
        style={[styles.label, { color: palette.text }]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {variant}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    height: 22,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    includeFontPadding: false,
  },
});
