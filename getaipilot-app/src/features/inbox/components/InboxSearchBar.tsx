import React from 'react';
import { View, TextInput, Pressable, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { Search01Icon, Cancel01Icon } from '@/constants/icons';
import { SlidersHorizontal } from 'lucide-react-native';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

interface InboxSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  onOpenFilterSheet: () => void;
  activeFilterCount: number;
}

export const InboxSearchBar: React.FC<InboxSearchBarProps> = ({
  value,
  onChangeText,
  onClear,
  onOpenFilterSheet,
  activeFilterCount,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;

  return (
    <View style={[styles.container, isCompact && { paddingHorizontal: 12, gap: 8 }]}>
      {/* Search Input Box */}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.inbox.searchBg,
            borderWidth: isDark ? 0 : 1,
            borderColor: colors.inbox.searchBorder,
          },
        ]}
      >
        <HugeiconsIcon
          icon={Search01Icon}
          size={18}
          color={colors.textSecondary}
          strokeWidth={2}
        />
        <TextInput
          style={[styles.input, { color: colors.textPrimary }]}
          placeholder="Search conversations..."
          placeholderTextColor={colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={1.3}
          accessibilityLabel="Search conversations by name, handle, or message content"
        />
        {value.length > 0 && (
          <Pressable
            onPress={onClear}
            hitSlop={8}
            style={styles.clearBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear search text"
          >
            <HugeiconsIcon
              icon={Cancel01Icon}
              size={15}
              color={colors.textSecondary}
              strokeWidth={2}
            />
          </Pressable>
        )}
      </View>

      {/* Filter Button (same 44px height, radius, border; purple dot when filters active) */}
      <Pressable
        cssInterop={false}
        onPress={() => {
          if (Platform.OS !== 'web') {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch { }
          }
          onOpenFilterSheet();
        }}
        accessibilityRole="button"
        accessibilityLabel={`Open conversation filters, ${activeFilterCount} active`}
        style={({ pressed }) => [
          styles.filterBtn,
          {
            backgroundColor: pressed
              ? colors.inbox.rowPressedBg
              : activeFilterCount > 0
                ? colors.inbox.chipActiveBg
                : colors.inbox.searchBg,
            borderWidth: isDark ? 0 : 1,
            borderColor: colors.inbox.searchBorder,
          },
        ]}
      >
        <SlidersHorizontal
          size={17}
          color={activeFilterCount > 0 ? colors.inbox.chipActiveText : colors.textPrimary}
          strokeWidth={2.2}
        />
        {activeFilterCount > 0 && (
          <View
            style={[
              styles.activeFilterDot,
              {
                backgroundColor: colors.inbox.purplePrimary,
                borderColor: colors.inbox.pageBg,
              },
            ]}
          />
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  inputContainer: {
    flex: 1,
    minWidth: 0,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.card,
    paddingLeft: 12,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontSize: 14,
    fontWeight: '500',
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  clearBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtn: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeFilterDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
});


