import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  useTheme,
} from '@/theme';

export interface HomeRowCardProps {
  title: string;
  subtitle?: string;
  rightPrimary?: string;
  rightSecondary?: string;
  rightColor?: string;
  /** Legacy/optional aliases mapped cleanly to rightPrimary / rightSecondary */
  eyebrow?: string;
  statusLabel?: string;
  statusColor?: string;
  statusBg?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  customIcon?: React.ReactNode;
  thumbnailUri?: string | null;
  tintColor?: string;
  softBg?: string;
  isLocked?: boolean;
  disabled?: boolean;
  hideArrow?: boolean;
  trailing?: React.ReactNode;
  subtitleExtra?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}

/**
 * Row card matching Home Dashboard's ImportantSettingsCard:
 * 40px soft circle icon with crisp textPrimary icon, 14.5px/600 title + 12px/500 subtitle,
 * and right-aligned 14px/700 primary + 11.5px/500 secondary labels inside an 18px rounded card.
 */
export const HomeRowCard: React.FC<HomeRowCardProps> = ({
  title,
  subtitle,
  icon,
  customIcon,
  thumbnailUri,
  isLocked = false,
  disabled = false,
  hideArrow = false,
  trailing,
  subtitleExtra,
  onPress,
  accessibilityLabel,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const handlePress = () => {
    if (!onPress || disabled) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  const surfaceColor = isDark ? colors.card : '#FFFFFF';
  const circleBg = isDark ? 'rgba(167, 139, 250, 0.14)' : '#F3F4F6';
  const borderColor = isDark ? 'transparent' : 'rgba(15, 23, 42, 0.06)';

  return (
    <Pressable
      cssInterop={false}
      onPress={handlePress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress && !disabled ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel || title}
      style={({ pressed }) => [
        styles.listCard,
        {
          backgroundColor: surfaceColor,
          borderColor,
          opacity: pressed && !disabled ? 0.84 : 1,
          transform: [{ scale: pressed && !disabled ? 0.99 : 1 }],
        },
        getPlatformCardShadow(isDark, 'sm'),
      ]}
    >
      {thumbnailUri ? (
        <Image
          source={{ uri: thumbnailUri }}
          style={[styles.rowThumb, { backgroundColor: circleBg }]}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.rowCircle, { backgroundColor: circleBg }]}>
          {customIcon ? (
            customIcon
          ) : icon ? (
            <Ionicons name={icon} size={18} color={colors.textPrimary} />
          ) : null}
        </View>
      )}

      <View style={styles.rowCenter}>
        <View style={styles.titleLine}>
          <Text
            style={[styles.rowTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {isLocked ? (
            <Ionicons
              name="lock-closed-outline"
              size={12.5}
              color={colors.textSecondary}
            />
          ) : null}
        </View>

        {subtitle ? (
          <Text
            style={[styles.rowSubtitle, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}

        {subtitleExtra}
      </View>

      {trailing}

      {!hideArrow && (
        <Ionicons
          name="chevron-forward"
          size={17}
          color={colors.textSecondary}
          style={styles.arrowIcon}
        />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowThumb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    flexShrink: 0,
  },
  rowCenter: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowTitle: {
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '600',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  rowSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  arrowIcon: {
    flexShrink: 0,
  },
});
