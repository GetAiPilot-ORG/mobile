import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { getColors, HOME_RADIUS, useTheme } from '@/theme';

interface ListCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const ListCard: React.FC<ListCardProps> = ({ children, style }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
});
