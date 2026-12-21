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
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

interface CategoryChipsProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

/**
 * Horizontal scrollable category filter chips with 16px leading padding,
 * right-edge gradient fade, purple active fill, and 36px minimum height.
 */
export const CategoryChips: React.FC<CategoryChipsProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={styles.wrapper}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={categories}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.contentContainer}
        renderItem={({ item: category }) => {
          const isActive = selectedCategory === category;

          return (
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  try {
                    Haptics.selectionAsync();
                  } catch {}
                }
                onSelectCategory(category);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${category} category`}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isActive
                    ? colors.tools.chipActiveBg
                    : pressed
                      ? colors.tools.cardPressedBg
                      : colors.tools.chipInactiveBg,
                  borderColor: isActive
                    ? colors.tools.chipActiveBg
                    : colors.tools.chipInactiveBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive
                      ? colors.tools.chipActiveText
                      : colors.tools.chipInactiveText,
                    fontWeight: isActive ? '700' : '600',
                  },
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {category}
              </Text>
            </Pressable>
          );
        }}
      />

      <LinearGradient
        colors={['transparent', colors.tools.pageBg]}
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
    marginBottom: 16,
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
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
  rightFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 32,
  },
});
