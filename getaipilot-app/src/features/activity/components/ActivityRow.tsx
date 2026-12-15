import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme, getColors } from '@/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ChannelBadge } from '../../../components/ChannelBadge';
import { NormalizedActivityEntry } from '../utils/activityHelpers';
import { StatusPill } from './StatusPill';

interface ActivityRowProps {
  entry: NormalizedActivityEntry;
  onPress: () => void;
  showDivider?: boolean;
  animateIn?: boolean;
  indented?: boolean;
}

/**
 * Dense activity row preserving the actual sub-product logo in a 40px 12%-tint tile,
 * 15px semibold title, optional 1-line 13px subtitle, StatusPill, and 12px relative time.
 */
export const ActivityRow: React.FC<ActivityRowProps> = ({
  entry,
  onPress,
  showDivider = true,
  animateIn = false,
  indented = false,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();

  const anim = useRef(new Animated.Value(animateIn && !reducedMotion ? 0 : 1)).current;

  useEffect(() => {
    if (!animateIn || reducedMotion) return;
    Animated.timing(anim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [animateIn, anim, reducedMotion]);

  const accent =
    colors.activity.channelAccent[entry.accentKey] ||
    colors.activity.channelAccent.system;
  const tileBg = `${accent}1F`; // ~12% tint

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  const a11yStatus = entry.statusLabel ? `, ${entry.statusLabel}` : '';
  const a11ySub = entry.displaySub ? `, ${entry.displaySub}` : '';

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [{ translateY }],
        backgroundColor: colors.activity.cardBg,
      }}
    >
      <Pressable
        cssInterop={false}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${entry.displayTitle}${a11ySub}${a11yStatus}, ${entry.displayTime}`}
        style={({ pressed }) => [
          styles.row,
          indented && styles.indentedRow,
          {
            backgroundColor: pressed
              ? colors.activity.rowPressedBg
              : colors.activity.cardBg,
          },
        ]}
      >
        <View style={styles.badgeWrap}>
          <ChannelBadge channel={entry.accentKey} size={40} />
        </View>

        <View style={styles.centerColumn}>
          <View style={styles.titleLine}>
            <Text
              style={[styles.title, { color: colors.textPrimary }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.3}
            >
              {entry.displayTitle}
            </Text>
            {entry.statusVariant && (
              <StatusPill
                variant={entry.statusVariant}
                label={entry.statusLabel || undefined}
              />
            )}
          </View>

          {entry.displaySub ? (
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={1}
              ellipsizeMode="middle"
              maxFontSizeMultiplier={1.3}
            >
              {entry.displaySub}
            </Text>
          ) : null}
        </View>

        <View style={styles.rightColumn}>
          <Text
            style={[styles.timeText, { color: colors.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {entry.displayTime}
          </Text>
        </View>
      </Pressable>

      {showDivider && (
        <View
          style={[
            styles.insetDivider,
            indented && styles.indentedDivider,
            { backgroundColor: colors.activity.divider },
          ]}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 64,
  },
  indentedRow: {
    paddingLeft: 28,
  },
  badgeWrap: {
    marginRight: 12,
    flexShrink: 0,
  },
  centerColumn: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 12,
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  rightColumn: {
    alignSelf: 'flex-start',
    paddingTop: 2,
    paddingRight: 4,
    flexShrink: 0,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  insetDivider: {
    height: 1,
    marginLeft: 68,
  },
  indentedDivider: {
    marginLeft: 80,
  },
});
