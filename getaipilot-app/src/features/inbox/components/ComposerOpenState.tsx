import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useChatTheme } from '../theme/ChatThemeContext';

interface ComposerOpenStateProps {
  channelLabel?: string;
  value: string;
  isInternalNote: boolean;
  isSending?: boolean;
  showTemplateAction?: boolean;
  showInternalNoteAction?: boolean;
  safeBottomInset?: number;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onPressChannel: () => void;
  onToggleInternalNote: () => void;
  onOpenTemplates?: () => void;
  onPressAttach?: () => void;
}

/**
 * Clean floating capsule composer (Text + Template + Internal Note + Send)
 * with generous bottom margin and safe-area inset.
 */
export const ComposerOpenState: React.FC<ComposerOpenStateProps> = ({
  value,
  isInternalNote,
  isSending = false,
  showTemplateAction = false,
  showInternalNoteAction = true,
  safeBottomInset = 0,
  onChangeText,
  onSend,
  onToggleInternalNote,
  onOpenTemplates,
}) => {
  const theme = useChatTheme();
  const c = theme.composer;
  const note = theme.internalNote;
  const hasText = value.trim().length > 0;
  const canSend = hasText && !isSending;

  return (
    <View
      style={[
        styles.outerWrap,
        {
          paddingBottom: Math.max(safeBottomInset, 14) + 6,
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.bottomBlurStrip,
          { height: Math.max(safeBottomInset, 14) + 48 },
        ]}
      >
        {Platform.OS !== 'android' ? (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: Math.max(safeBottomInset, 14) + 16,
              overflow: 'hidden',
            }}
          >
            <BlurView
              intensity={theme.mode === 'dark' ? 28 : 35}
              tint={theme.mode === 'dark' ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}
        <LinearGradient
          colors={
            theme.mode === 'dark'
              ? [
                  'rgba(0, 0, 0, 0)',
                  'rgba(0, 0, 0, 0.16)',
                  'rgba(0, 0, 0, 0.52)',
                  'rgba(0, 0, 0, 0.82)',
                ]
              : [
                  'rgba(255, 255, 255, 0)',
                  'rgba(255, 255, 255, 0.18)',
                  'rgba(255, 255, 255, 0.58)',
                  'rgba(255, 255, 255, 0.86)',
                ]
          }
          locations={[0, 0.35, 0.72, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      {isInternalNote ? (
        <View
          style={[
            styles.noteBanner,
            {
              backgroundColor: note.bg,
              borderColor: note.borderColor,
            },
          ]}
        >
          <View style={styles.noteLabelRow}>
            <Ionicons
              name="lock-closed-outline"
              size={13}
              color={note.accentColor}
            />
            <Text
              style={[styles.noteLabel, { color: note.accentColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              Internal note · visible only to your team
            </Text>
          </View>
          <Pressable
            cssInterop={false}
            onPress={onToggleInternalNote}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Exit internal note mode"
          >
            <Text
              style={[styles.noteCancel, { color: note.accentColor }]}
              maxFontSizeMultiplier={1.3}
            >
              Cancel
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View
        style={[
          styles.capsule,
          {
            backgroundColor: isInternalNote ? note.bg : c.inputBg,
            borderColor: isInternalNote ? note.borderColor : c.borderColor,
            borderStyle: isInternalNote ? 'dashed' : 'solid',
          },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={
            isInternalNote ? 'Write an internal note…' : c.placeholderText
          }
          placeholderTextColor={
            isInternalNote ? note.accentColor : c.inputPlaceholderColor
          }
          multiline
          textAlignVertical="center"
          maxFontSizeMultiplier={1.3}
          style={[
            styles.input,
            { color: isInternalNote ? note.textColor : c.inputTextColor },
          ]}
        />

        <View style={styles.actionsRow}>
          {showTemplateAction && onOpenTemplates && !isInternalNote ? (
            <Pressable
              cssInterop={false}
              onPress={onOpenTemplates}
              accessibilityRole="button"
              accessibilityLabel="Open templates"
              style={({ pressed }) => [
                styles.iconBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={19}
                color={c.iconColor}
              />
            </Pressable>
          ) : null}

          {showInternalNoteAction ? (
            <Pressable
              cssInterop={false}
              onPress={onToggleInternalNote}
              accessibilityRole="button"
              accessibilityLabel={
                isInternalNote
                  ? 'Switch to customer reply'
                  : 'Switch to internal note'
              }
              style={({ pressed }) => [
                styles.iconBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Ionicons
                name={isInternalNote ? 'lock-closed' : 'lock-closed-outline'}
                size={18}
                color={isInternalNote ? note.accentColor : c.iconColor}
              />
            </Pressable>
          ) : null}

          {c.sendButtonStyle === 'text' ? (
            <Pressable
              cssInterop={false}
              onPress={onSend}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Send"
              style={[
                styles.textSendBtn,
                { opacity: canSend ? 1 : 0.4 },
              ]}
            >
              {isSending ? (
                <ActivityIndicator size="small" color={c.sendIconColor} />
              ) : (
                <Text
                  style={[
                    styles.textSendLabel,
                    {
                      color: isInternalNote
                        ? note.accentColor
                        : c.sendIconColor,
                    },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  Send
                </Text>
              )}
            </Pressable>
          ) : (
            <Pressable
              cssInterop={false}
              onPress={onSend}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={({ pressed }) => [
                styles.roundSendBtn,
                {
                  backgroundColor: isInternalNote
                    ? note.accentColor
                    : c.sendButtonStyle === 'round'
                      ? c.sendButtonBg
                      : c.sendIconColor,
                  opacity: !canSend ? 0.4 : pressed ? 0.8 : 1,
                },
              ]}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="send" size={16} color="#FFFFFF" />
              )}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: 14,
    paddingTop: 8,
    gap: 8,
    backgroundColor: 'transparent',
  },
  bottomBlurStrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  noteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  noteLabelRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  noteCancel: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    maxHeight: 124,
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 4,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 34,
    maxHeight: 100,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  iconBtn: {
    width: 38,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSendBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSendLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});
