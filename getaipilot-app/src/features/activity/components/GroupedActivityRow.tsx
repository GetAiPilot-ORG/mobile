import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { useTheme, getColors } from '@/theme';
import { ChannelBadge } from '../../../components/ChannelBadge';
import { GroupedActivityEntry, NormalizedActivityEntry } from '../utils/activityHelpers';
import { ActivityRow } from './ActivityRow';

interface GroupedActivityRowProps {
  group: GroupedActivityEntry;
  onPressItem: (entry: NormalizedActivityEntry) => void;
  showDivider?: boolean;
}

/**
 * Expandable collapsed row for repeated events (joins, clicks, form submissions)
 * from the same source within a 1-hour window.
 */
export const GroupedActivityRow: React.FC<GroupedActivityRowProps> = ({
  group,
  onPressItem,
  showDivider = true,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [expanded, setExpanded] = useState(false);

  const accent =
    colors.activity.channelAccent[group.accentKey] ||
    colors.activity.channelAccent.system;
  const tileBg = `${accent}1F`;

  return (
    <View style={{ backgroundColor: colors.activity.cardBg }}>
      <Pressable
        cssInterop={false}
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${group.groupTitle}, ${group.groupSub}, ${group.displayTime}`}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed
              ? colors.activity.rowPressedBg
              : colors.activity.cardBg,
          },
        ]}
      >
        <View style={styles.badgeWrap}>
          <ChannelBadge channel={group.accentKey} size={40} />
        </View>

        <View style={styles.centerColumn}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.3}
          >
            {group.groupTitle}
          </Text>

          <View style={styles.subRow}>
            <View style={styles.avatarStack}>
              {group.initialsList.map((initials, idx) => (
                <View
                  key={`${initials}_${idx}`}
                  style={[
                    styles.miniAvatar,
                    {
                      backgroundColor: colors.activity.chipActiveBg,
                      borderColor: colors.activity.cardBg,
                      marginLeft: idx === 0 ? 0 : -6,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.miniAvatarText,
                      { color: colors.activity.chipActiveText },
                    ]}
                    maxFontSizeMultiplier={1.1}
                  >
                    {initials}
                  </Text>
                </View>
              ))}
            </View>
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {expanded ? 'Tap to collapse' : group.groupSub}
            </Text>
          </View>
        </View>

        <View style={styles.rightColumn}>
          <Text
            style={[styles.timeText, { color: colors.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {group.displayTime}
          </Text>
          <View style={styles.chevronWrap}>
            {expanded ? (
              <ChevronDown size={15} color={colors.textSecondary} strokeWidth={2} />
            ) : (
              <ChevronRight size={15} color={colors.textSecondary} strokeWidth={2} />
            )}
          </View>
        </View>
      </Pressable>

      {expanded &&
        group.items.map((child, idx) => (
          <ActivityRow
            key={child.id}
            entry={child}
            onPress={() => onPressItem(child)}
            showDivider={idx < group.items.length - 1 || showDivider}
            indented={true}
          />
        ))}

      {!expanded && showDivider && (
        <View
          style={[styles.insetDivider, { backgroundColor: colors.activity.divider }]}
        />
      )}
    </View>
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
  badgeWrap: {
    marginRight: 12,
    flexShrink: 0,
  },
  centerColumn: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 12,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarText: {
    fontSize: 9,
    fontWeight: '700',
    includeFontPadding: false,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
    flexShrink: 1,
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'flex-start',
    paddingTop: 2,
    paddingRight: 4,
    gap: 4,
    flexShrink: 0,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  chevronWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  insetDivider: {
    height: 1,
    marginLeft: 68,
  },
});
