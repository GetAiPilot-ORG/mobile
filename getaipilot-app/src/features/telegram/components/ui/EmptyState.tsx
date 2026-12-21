import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';
import { PrimaryButton } from './PrimaryButton';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: keyof typeof Ionicons.glyphMap;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon = 'add',
}) => {
  const { colors, cardShadow } = useTelegramTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        cardShadow,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.track, borderColor: colors.border },
        ]}
      >
        <Ionicons name={icon} size={22} color={colors.textSecondary} />
      </View>
      <Text
        style={[styles.title, { color: colors.textPrimary }]}
        maxFontSizeMultiplier={1.25}
      >
        {title}
      </Text>
      <Text
        style={[styles.description, { color: colors.textSecondary }]}
        maxFontSizeMultiplier={1.25}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <PrimaryButton
            label={actionLabel}
            icon={actionIcon}
            onPress={onAction}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: TG_TOKENS.radius.card,
    borderWidth: 1,
    paddingVertical: TG_TOKENS.spacing.xl,
    paddingHorizontal: TG_TOKENS.spacing.lg,
    alignItems: 'center',
    gap: TG_TOKENS.spacing.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    ...TG_TOKENS.type.section,
    textAlign: 'center',
  },
  description: {
    ...TG_TOKENS.type.caption,
    textAlign: 'center',
    maxWidth: 280,
  },
  actionWrap: {
    marginTop: TG_TOKENS.spacing.sm,
  },
});
