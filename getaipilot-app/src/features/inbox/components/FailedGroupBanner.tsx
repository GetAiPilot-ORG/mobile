import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getColors, useTheme } from '@/theme';

interface FailedGroupBannerProps {
  count: number;
  isRetrying?: boolean;
  onRetryAll: () => void;
  onViewReason: () => void;
}

/**
 * Collapses 3+ consecutive failed messages sharing the same failure reason into one action banner.
 */
export const FailedGroupBanner: React.FC<FailedGroupBannerProps> = ({
  count,
  isRetrying = false,
  onRetryAll,
  onViewReason,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const chat = colors.chat;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: chat.failedBannerBg,
          borderColor: chat.failedBannerBorder,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Ionicons name="alert-circle-outline" size={16} color={chat.failedText} />
        <Text
          style={[styles.summary, { color: chat.failedText }]}
          maxFontSizeMultiplier={1.3}
        >
          {count} messages not delivered
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          cssInterop={false}
          onPress={onRetryAll}
          disabled={isRetrying}
          accessibilityRole="button"
          accessibilityLabel={`Retry all ${count} failed messages`}
          style={({ pressed }) => [
            styles.actionBtn,
            { opacity: pressed || isRetrying ? 0.65 : 1 },
          ]}
        >
          <Text
            style={[styles.actionText, { color: chat.failedText }]}
            maxFontSizeMultiplier={1.3}
          >
            {isRetrying ? 'Retrying…' : 'Retry all'}
          </Text>
        </Pressable>

        <Text style={[styles.dot, { color: chat.failedText }]}>·</Text>

        <Pressable
          cssInterop={false}
          onPress={onViewReason}
          accessibilityRole="button"
          accessibilityLabel="View failure reason"
          style={({ pressed }) => [
            styles.actionBtn,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <Text
            style={[styles.actionText, { color: chat.failedText }]}
            maxFontSizeMultiplier={1.3}
          >
            View reason
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summary: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 22,
  },
  actionBtn: {
    minHeight: 32,
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 12.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  dot: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
