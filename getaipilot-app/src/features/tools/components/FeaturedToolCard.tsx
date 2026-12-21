import React from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { ArrowRight01Icon } from '@/constants/icons';
import { Lock } from 'lucide-react-native';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { Badge, ToolBadgeVariant } from './Badge';
import { hexWithAlpha, renderMatchedText } from '../utils/toolHelpers';

interface FeaturedToolCardProps {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof HugeiconsIcon>['icon'];
  image?: any;
  accentColor: string;
  badge: ToolBadgeVariant;
  ctaLabel?: string;
  isLocked?: boolean;
  searchQuery?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Featured tool card with 40px icon tile, single semantic badge,
 * description, primary action, and optional illustration asset.
 */
export const FeaturedToolCard: React.FC<FeaturedToolCardProps> = ({
  title,
  description,
  icon,
  image,
  accentColor,
  badge,
  ctaLabel = 'Open builder',
  isLocked = false,
  searchQuery = '',
  onPress,
  style,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${description}, ${badge}${
        isLocked ? ', locked, requires Pro plan' : ''
      }`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed
            ? colors.tools.cardPressedBg
            : colors.tools.featuredBg,
          borderColor: colors.tools.featuredBorder,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconTile,
            { backgroundColor: hexWithAlpha(accentColor, 0.12) },
          ]}
        >
          <HugeiconsIcon
            icon={icon}
            size={20}
            color={accentColor}
            strokeWidth={1.9}
          />
        </View>

        <View style={styles.badgeGroup}>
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

      <View style={styles.contentRow}>
        <View style={styles.copyColumn}>
          {renderMatchedText(
            title,
            searchQuery,
            [styles.title, { color: colors.textPrimary }],
            { backgroundColor: colors.tools.highlightBg, color: colors.tools.highlightText },
            1
          )}
          {renderMatchedText(
            description,
            searchQuery,
            [styles.description, { color: colors.textSecondary }],
            { backgroundColor: colors.tools.highlightBg, color: colors.tools.highlightText },
            3
          )}

          <View
            style={[
              styles.primaryAction,
              { backgroundColor: colors.tools.chipActiveBg },
            ]}
          >
            <Text
              style={[styles.primaryActionText, { color: colors.tools.chipActiveText }]}
              maxFontSizeMultiplier={1.3}
            >
              {isLocked ? 'Unlock with Pro' : ctaLabel}
            </Text>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={14}
              color={colors.tools.chipActiveText}
              strokeWidth={2.2}
            />
          </View>
        </View>

        {image ? (
          <View style={styles.illustrationWrap}>
            <Image
              source={image}
              style={styles.illustration}
              resizeMode="contain"
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 16,
    minHeight: 196,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeGroup: {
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
  contentRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  copyColumn: {
    flex: 1,
    gap: 4,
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
  primaryAction: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    marginTop: 6,
  },
  primaryActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  illustrationWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  illustration: {
    width: '100%',
    height: '100%',
  },
});
