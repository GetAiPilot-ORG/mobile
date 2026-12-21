import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useChatTheme } from '../theme/ChatThemeContext';

export type MessageDeliveryState =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed';

interface DeliveryStatusProps {
  status?: MessageDeliveryState;
  placement?: 'inside' | 'below';
}

/**
 * Theme-driven delivery indicator: checks (WhatsApp/Telegram),
 * "Seen" text (Instagram), or circle indicators (Messenger).
 */
export const DeliveryStatus: React.FC<DeliveryStatusProps> = ({
  status = 'sent',
  placement = 'inside',
}) => {
  const theme = useChatTheme();
  const { ticks } = theme;

  if (ticks.style === 'seenText') {
    if (placement !== 'below') return null;
    if (status === 'failed') {
      return (
        <Text
          style={[styles.seenText, { color: ticks.failedColor }]}
          maxFontSizeMultiplier={1.3}
        >
          Not delivered
        </Text>
      );
    }
    if (status !== 'read') return null;
    return (
      <Text
        style={[styles.seenText, { color: ticks.readColor }]}
        maxFontSizeMultiplier={1.3}
      >
        {ticks.seenLabel || 'Seen'}
      </Text>
    );
  }

  if (ticks.style === 'circle') {
    if (placement !== 'below') return null;
    if (status === 'failed') {
      return (
        <Ionicons
          name="alert-circle"
          size={13}
          color={ticks.failedColor}
          style={styles.circleIcon}
        />
      );
    }
    if (status === 'read') {
      return (
        <Ionicons
          name="checkmark-circle"
          size={13}
          color={ticks.readColor}
          style={styles.circleIcon}
        />
      );
    }
    if (status === 'delivered') {
      return (
        <Ionicons
          name="checkmark-circle-outline"
          size={13}
          color={ticks.deliveredColor}
          style={styles.circleIcon}
        />
      );
    }
    return (
      <Ionicons
        name="ellipse-outline"
        size={12}
        color={ticks.sentColor}
        style={styles.circleIcon}
      />
    );
  }

  // 'checks' style (inside bubble)
  if (placement !== 'inside') return null;

  switch (status) {
    case 'read':
      return (
        <Ionicons
          name="checkmark-done"
          size={13}
          color={ticks.readColor}
          style={styles.checkIcon}
        />
      );
    case 'delivered':
      return (
        <Ionicons
          name="checkmark-done"
          size={13}
          color={ticks.deliveredColor}
          style={styles.checkIcon}
        />
      );
    case 'failed':
      return (
        <Ionicons
          name="alert-circle"
          size={13}
          color={ticks.failedColor}
          style={styles.checkIcon}
        />
      );
    case 'pending':
      return (
        <Ionicons
          name="time-outline"
          size={12}
          color={ticks.sentColor}
          style={styles.checkIcon}
        />
      );
    case 'sent':
    default:
      return (
        <Ionicons
          name="checkmark"
          size={13}
          color={ticks.sentColor}
          style={styles.checkIcon}
        />
      );
  }
};

const styles = StyleSheet.create({
  checkIcon: {
    marginLeft: 2,
  },
  circleIcon: {
    marginTop: 2,
  },
  seenText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    marginTop: 2,
  },
});
