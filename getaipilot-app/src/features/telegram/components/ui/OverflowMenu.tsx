import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';
import { BottomSheet } from './BottomSheet';

export interface OverflowAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  confirmTitle?: string;
  confirmMessage?: string;
  onPress: () => void;
}

interface OverflowMenuProps {
  visible: boolean;
  title: string;
  actions: OverflowAction[];
  onClose: () => void;
}

export const OverflowMenu: React.FC<OverflowMenuProps> = ({
  visible,
  title,
  actions,
  onClose,
}) => {
  const { colors } = useTelegramTheme();

  const handleAction = (action: OverflowAction) => {
    onClose();
    if (action.destructive || action.confirmTitle) {
      Alert.alert(
        action.confirmTitle || action.label,
        action.confirmMessage || `Are you sure you want to ${action.label.toLowerCase()}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: action.label,
            style: action.destructive ? 'destructive' : 'default',
            onPress: action.onPress,
          },
        ]
      );
      return;
    }
    action.onPress();
  };

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View
        style={[
          styles.list,
          { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
        ]}
      >
        {actions.map((action, idx) => {
          const tint = action.destructive ? colors.danger : colors.textPrimary;
          return (
            <React.Fragment key={action.label}>
              <Pressable
                cssInterop={false}
                onPress={() => handleAction(action)}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityRole="button"
              >
                <Ionicons name={action.icon} size={18} color={tint} />
                <Text
                  style={[styles.label, { color: tint }]}
                  maxFontSizeMultiplier={1.25}
                >
                  {action.label}
                </Text>
              </Pressable>
              {idx < actions.length - 1 ? (
                <View
                  style={[styles.divider, { backgroundColor: colors.border }]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  list: {
    borderRadius: TG_TOKENS.radius.control,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    minHeight: 48,
    paddingHorizontal: TG_TOKENS.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: TG_TOKENS.spacing.md,
  },
  label: {
    ...TG_TOKENS.type.body,
  },
  divider: {
    height: 1,
    marginLeft: 46,
  },
});
