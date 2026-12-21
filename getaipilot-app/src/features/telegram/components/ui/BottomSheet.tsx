import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TG_TOKENS, useTelegramTheme } from '../../theme/telegramTokens';

interface BottomSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  title,
  subtitle,
  onClose,
  children,
}) => {
  const { colors } = useTelegramTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View
            style={[styles.handle, { backgroundColor: colors.border }]}
          />
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 2 }}>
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
                  maxFontSizeMultiplier={1.25}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              cssInterop={false}
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: TG_TOKENS.radius.card,
    borderTopRightRadius: TG_TOKENS.radius.card,
    borderTopWidth: 1,
    paddingHorizontal: TG_TOKENS.spacing.screenPadding,
    paddingTop: TG_TOKENS.spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: TG_TOKENS.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TG_TOKENS.spacing.md,
    marginBottom: TG_TOKENS.spacing.lg,
  },
  title: {
    ...TG_TOKENS.type.section,
  },
  subtitle: {
    ...TG_TOKENS.type.caption,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: TG_TOKENS.spacing.md,
    paddingBottom: TG_TOKENS.spacing.md,
  },
});
