import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useChatTheme } from '../theme/ChatThemeContext';

interface SystemBannerProps {
  isWindowClosed?: boolean;
  windowLabel?: string;
  isBotPaused?: boolean;
  assignedLabel: string;
  onPressWindow?: () => void;
  onPressBot?: () => void;
  onPressAssign?: () => void;
}

/**
 * Platform-neutral product status strip under the chat header using our own tokens,
 * so 24h window / bot / assignment controls never look like fake native platform features.
 */
export const SystemBanner: React.FC<SystemBannerProps> = ({
  isWindowClosed = false,
  windowLabel,
  isBotPaused = false,
  assignedLabel,
  onPressWindow,
  onPressBot,
  onPressAssign,
}) => {
  const theme = useChatTheme();
  const sys = theme.systemBanner;

  const dotColor = isWindowClosed
    ? sys.warningColor
    : isBotPaused
      ? sys.mutedTextColor
      : sys.accentColor;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: sys.bg,
          borderBottomColor: sys.borderColor,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />

      <Text
        style={[styles.text, { color: sys.mutedTextColor }]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {windowLabel ? (
          <Text
            onPress={onPressWindow}
            style={{ color: isWindowClosed ? sys.warningColor : sys.textColor, fontWeight: '600' }}
          >
            {windowLabel}
          </Text>
        ) : null}
        {windowLabel ? ' · ' : ''}
        <Text onPress={onPressBot} style={{ color: sys.textColor, fontWeight: '500' }}>
          {isBotPaused ? 'Bot paused' : 'Bot active'}
        </Text>
        {' · '}
        <Text
          onPress={onPressAssign}
          style={{ color: sys.accentColor, fontWeight: '600', textDecorationLine: 'underline' }}
        >
          {assignedLabel}
        </Text>
      </Text>

      {onPressWindow && isWindowClosed ? (
        <Pressable
          cssInterop={false}
          onPress={onPressWindow}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="View 24 hour policy"
        >
          <Text
            style={[styles.whyLink, { color: sys.accentColor }]}
            maxFontSizeMultiplier={1.3}
          >
            Policy
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  text: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    lineHeight: 16,
  },
  whyLink: {
    fontSize: 12,
    fontWeight: '600',
  },
});
