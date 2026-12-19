import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useChatTheme } from '../theme/ChatThemeContext';
import { DeliveryStatus, MessageDeliveryState } from './DeliveryStatus';

interface MessageGroupProps {
  isOutbound: boolean;
  isInternalNote?: boolean;
  senderInitial?: string;
  lastOutgoingStatus?: MessageDeliveryState;
  showLastOutgoingDelivery?: boolean;
  children: React.ReactNode;
}

/**
 * Wraps a consecutive run of same-sender messages, handling platform avatar placement
 * (e.g. Messenger last-incoming avatar) and below-group delivery indicators ("Seen" / circles).
 */
export const MessageGroup: React.FC<MessageGroupProps> = ({
  isOutbound,
  isInternalNote = false,
  senderInitial = '?',
  lastOutgoingStatus,
  showLastOutgoingDelivery = false,
  children,
}) => {
  const theme = useChatTheme();
  const showIncomingAvatarSlot =
    !isOutbound && !isInternalNote && theme.bubble.showAvatarOnLastIncoming;

  return (
    <View style={styles.groupWrap}>
      <View
        style={[
          styles.row,
          isOutbound ? styles.rowOutbound : styles.rowInbound,
        ]}
      >
        {showIncomingAvatarSlot ? (
          <View
            style={[
              styles.smallAvatar,
              { backgroundColor: theme.header.avatarBg },
            ]}
          >
            <Text
              style={[
                styles.smallAvatarText,
                { color: theme.header.avatarTextColor },
              ]}
              maxFontSizeMultiplier={1.2}
            >
              {senderInitial}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.bubblesCol,
            isOutbound ? styles.alignEnd : styles.alignStart,
          ]}
        >
          {children}
        </View>
      </View>

      {isOutbound &&
      !isInternalNote &&
      showLastOutgoingDelivery &&
      theme.ticks.style !== 'checks' &&
      lastOutgoingStatus ? (
        <View style={styles.belowDelivery}>
          <DeliveryStatus status={lastOutgoingStatus} placement="below" />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  groupWrap: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  rowOutbound: {
    justifyContent: 'flex-end',
  },
  rowInbound: {
    justifyContent: 'flex-start',
  },
  smallAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginBottom: 4,
  },
  smallAvatarText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bubblesCol: {
    flex: 1,
    minWidth: 0,
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  belowDelivery: {
    alignItems: 'flex-end',
    paddingRight: 4,
  },
});
