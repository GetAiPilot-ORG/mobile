import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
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

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.inbox.sectionHeaderBg },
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
