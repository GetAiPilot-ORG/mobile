import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { useTheme, getColors } from '@/theme';

interface SectionHeaderProps {
  title: string;
}

/**
 * Sticky recency section header for the Inbox SectionList.
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const horizontalPad = 12;

  return (
    <View
      style={[
        styles.container,
        { paddingHorizontal: horizontalPad, backgroundColor: colors.inbox.sectionHeaderBg },
      ]}
    >
      <Text
        style={[
          styles.title,
          { color: colors.inbox.sectionHeaderText },
        ]}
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
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
