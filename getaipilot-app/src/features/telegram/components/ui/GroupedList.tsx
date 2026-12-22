import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface GroupedListProps<T> {
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  dividerInsetLeft?: number;
  style?: ViewStyle;
}

export function GroupedList<T>({
  items,
  keyExtractor,
  renderItem,
  dividerInsetLeft = 68,
  style,
}: GroupedListProps<T>) {
  const { colors, cardShadow } = useTelegramTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        cardShadow,
        style,
      ]}
    >
      {items.map((item, idx) => (
        <React.Fragment key={keyExtractor(item, idx)}>
          {renderItem(item, idx)}
          {idx < items.length - 1 ? (
            <View
              style={[
                styles.divider,
                {
                  marginLeft: dividerInsetLeft,
                  backgroundColor: colors.border,
                },
              ]}
            />
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: TG_TOKENS.radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
  },
});
