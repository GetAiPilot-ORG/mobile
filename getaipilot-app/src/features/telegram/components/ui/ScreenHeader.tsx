import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  rightAction,
}) => {
  const { colors } = useTelegramTheme();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.25}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={2}
              maxFontSizeMultiplier={1.25}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightAction ? <View style={styles.actionWrap}>{rightAction}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: TG_TOKENS.spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TG_TOKENS.spacing.md,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...TG_TOKENS.type.screenTitle,
  },
  subtitle: {
    ...TG_TOKENS.type.caption,
  },
  actionWrap: {
    flexShrink: 0,
  },
});
