import React from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors } from '@/theme';

export interface ActivityChannelChipItem {
  key: string;
  label: string;
  count: number;
}

interface ChannelChipsProps {
  channels: ActivityChannelChipItem[];
  selectedChannel: string;
  onSelectChannel: (key: string) => void;
}

/**
 * Scrollable channel filter chips with 16px leading padding, right-edge fade,
 * purple active tint, and count shown only for the active chip.
 */
export const ChannelChips: React.FC<ChannelChipsProps> = ({
  channels,
  selectedChannel,
  onSelectChannel,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={styles.wrapper}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={channels}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.contentContainer}
        renderItem={({ item }) => {
          const isActive = selectedChannel === item.key;

          return (
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  try {
                    Haptics.selectionAsync();
                  } catch {}
                }
                onSelectChannel(item.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={
                isActive
                  ? `${item.label}, ${item.count} events`
                  : `${item.label} channel`
              }
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isActive
                    ? colors.activity.chipActiveBg
                    : pressed
                      ? colors.activity.rowPressedBg
                      : colors.activity.chipInactiveBg,
                  borderColor: isActive
                    ? colors.activity.chipActiveBg
                    : colors.activity.chipInactiveBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive
                      ? colors.activity.chipActiveText
                      : colors.activity.chipInactiveText,
                    fontWeight: isActive ? '700' : '600',
                  },
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {item.label}
              </Text>

              {isActive && (
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: colors.activity.chipActiveCountBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      { color: colors.activity.chipActiveText },
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {item.count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        }}
      />

      <LinearGradient
        colors={['transparent', colors.activity.pageBg]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.rightFade}
        pointerEvents="none"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  contentContainer: {
    paddingLeft: 16,
    paddingRight: 36,
    gap: 8,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
  countBadge: {
    minWidth: 20,
    minHeight: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rightFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 32,
  },
});
