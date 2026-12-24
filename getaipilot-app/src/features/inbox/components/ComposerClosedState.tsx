import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOME_RADIUS } from '@/theme';
import { useChatTheme } from '../theme/ChatThemeContext';

interface ComposerClosedStateProps {
  channelLabel?: string;
  safeBottomInset?: number;
  onPressChannel: () => void;
  onPressWhy: () => void;
  onSendTemplate: () => void;
  onAddInternalNote: () => void;
}

/**
 * Platform-neutral 24h closed footer using our own systemBanner tokens.
 */
export const ComposerClosedState: React.FC<ComposerClosedStateProps> = ({
  channelLabel,
  safeBottomInset = 0,
  onPressChannel,
  onPressWhy,
  onSendTemplate,
  onAddInternalNote,
}) => {
  const theme = useChatTheme();
  const sys = theme.systemBanner;

  return (
    <>
      <View
        style={[
          styles.container,
          {
            backgroundColor: sys.bg,
            borderTopColor: sys.borderColor,
            paddingBottom: Math.max(safeBottomInset, 10),
          },
        ]}
      >
        <View style={styles.topLine}>
          <Pressable
            cssInterop={false}
            onPress={onPressChannel}
            accessibilityRole="button"
            accessibilityLabel={`Active channel ${channelLabel || theme.platformLabel}. Tap to switch`}
            style={({ pressed }) => [
              styles.channelChip,
              {
                backgroundColor: theme.composer.inputBg,
                borderColor: sys.borderColor,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text
              style={[styles.channelChipText, { color: sys.textColor }]}
              maxFontSizeMultiplier={1.2}
            >
              {channelLabel || theme.platformLabel}
            </Text>
            <Ionicons name="chevron-down" size={12} color={sys.mutedTextColor} />
          </Pressable>

          <View style={styles.noticeRow}>
            <Ionicons
              name="lock-closed-outline"
              size={14}
              color={sys.warningColor}
            />
            <Text
              style={[styles.noticeTitle, { color: sys.textColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              24h window closed
            </Text>
            <Pressable
              cssInterop={false}
              onPress={onPressWhy}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Why is the 24 hour window closed?"
              style={styles.whyBtn}
            >
              <Text
                style={[styles.whyText, { color: sys.accentColor }]}
                maxFontSizeMultiplier={1.3}
              >
                Why?
              </Text>
            </Pressable>
          </View>
        </View>

        <Text
          style={[styles.subCopy, { color: sys.mutedTextColor }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          Free-form replies are paused. Send a template instead.
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            cssInterop={false}
            onPress={onSendTemplate}
            accessibilityRole="button"
            accessibilityLabel="Send template"
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: sys.accentColor,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={styles.primaryBtnText} maxFontSizeMultiplier={1.3}>
              Send template
            </Text>
          </Pressable>

          <Pressable
            cssInterop={false}
            onPress={onAddInternalNote}
            accessibilityRole="button"
            accessibilityLabel="Add internal note"
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                borderColor: sys.borderColor,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text
              style={[styles.secondaryBtnText, { color: sys.textColor }]}
              maxFontSizeMultiplier={1.3}
            >
              Add internal note
            </Text>
          </Pressable>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 6,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  channelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  channelChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  noticeRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  noticeTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  whyBtn: {
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  whyText: {
    fontSize: 12.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  subCopy: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
