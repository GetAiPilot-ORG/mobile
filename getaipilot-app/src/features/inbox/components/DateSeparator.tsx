import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useChatTheme } from '../theme/ChatThemeContext';

interface DateSeparatorProps {
  dateInput: string | Date;
}

/**
 * Formats an ISO timestamp into "Today", "Yesterday", or "Dec 4" (plus year if older).
 */
export function formatDateSeparatorLabel(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';

  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export const DateSeparator: React.FC<DateSeparatorProps> = ({ dateInput }) => {
  const theme = useChatTheme();
  const label = formatDateSeparatorLabel(dateInput);

  if (!label) return null;

  return (
    <View style={styles.wrapper} accessible accessibilityLabel={label}>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.dateSeparator.bg,
            borderRadius: theme.dateSeparator.radius,
          },
        ]}
      >
        <Text
          style={[styles.label, { color: theme.dateSeparator.textColor }]}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
});
