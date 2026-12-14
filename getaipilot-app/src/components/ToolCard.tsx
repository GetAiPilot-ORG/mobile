import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { ArrowRight01Icon } from '@/constants/icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { Lock } from 'lucide-react-native';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { soundService } from '../services/soundFeedbackService';
import { Badge, ToolBadgeVariant } from '../features/tools/components/Badge';
import { hexWithAlpha, renderMatchedText } from '../features/tools/utils/toolHelpers';

export interface ToolCardProps {
  title: string;
  category?: string;
  description: string;
  icon: React.ComponentProps<typeof HugeiconsIcon>['icon'];
  image?: any;
  iconBg?: string;
  iconColor?: string;
  badge?: ToolBadgeVariant;
  badgeBg?: string;
  badgeColor?: string;
  isLocked?: boolean;
  searchQuery?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified 2-column grid tool card: 40px 12%-tint icon tile, single semantic Badge,
 * 15px semibold title, 13px 2-line description, scale(0.98) + tint press state.
 */
export const ToolCard: React.FC<ToolCardProps> = ({
  title,
  description,
  icon,
  iconColor,
  badge = 'Free',
  isLocked = false,
  searchQuery = '',
  onPress,
  style,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const resolvedIconColor = iconColor || colors.tools.chipActiveBg;
  const tileBg = hexWithAlpha(resolvedIconColor, 0.12);

  return (
    <Pressable
      cssInterop={false}
      onPress={() => {
        soundService.play('pop');
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${description}, ${badge}${
        isLocked ? ', locked, requires Pro plan' : ''
      }`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed
            ? colors.tools.cardPressedBg
            : colors.tools.cardBg,
          borderColor: colors.tools.cardBorder,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.iconTile, { backgroundColor: tileBg }]}>
          <HugeiconsIcon
            icon={icon}
            size={20}
            color={resolvedIconColor}
            strokeWidth={1.9}
          />
        </View>

        <View style={styles.headerRight}>
          {isLocked && (
            <View
              style={[
                styles.lockPill,
                { backgroundColor: colors.tools.badge.pro.bg },
              ]}
            >
              <Lock
                size={12}
                color={colors.tools.badge.pro.text}
                strokeWidth={2.2}
              />
            </View>
          )}
          <Badge variant={badge} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={styles.titleTextWrap}>
            {renderMatchedText(
              title,
              searchQuery,
              [styles.title, { color: colors.textPrimary }],
              { backgroundColor: colors.tools.highlightBg, color: colors.tools.highlightText },
              1
            )}
          </View>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={14}
            color={colors.textTertiary}
            strokeWidth={2}
          />
        </View>

        {renderMatchedText(
          description,
          searchQuery,
          [styles.description, { color: colors.textSecondary }],
          { backgroundColor: colors.tools.highlightBg, color: colors.tools.highlightText },
          2
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 16,
    minHeight: 156,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockPill: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 4,
    flex: 1,
    justifyContent: 'flex-end',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  titleTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
});
