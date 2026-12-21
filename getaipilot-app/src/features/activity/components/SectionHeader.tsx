import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, getColors } from '@/theme';

interface SectionHeaderProps {
  title: string;
}

/**
 * Sticky recency section header (Today / Yesterday / This week / Earlier).
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.activity.sectionHeaderBg },
      ]}
    >
      <Text
        style={[styles.title, { color: colors.activity.sectionHeaderText }]}
        maxFontSizeMultiplier={1.3}
        accessibilityRole="header"
      >
        {title}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
