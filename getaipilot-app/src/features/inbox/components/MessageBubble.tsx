import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { NormalizedMessage, InboxChannel } from '../types';
import { useAuthStore } from '../../../core/store/authStore';
import { useChatTheme } from '../theme/ChatThemeContext';
import { DeliveryStatus } from './DeliveryStatus';
import {
  TemplateMessageCard,
  humanizeTemplateName,
} from './TemplateMessageCard';

interface MessageBubbleProps {
  message: NormalizedMessage;
  channel?: InboxChannel;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
  hideFailureLine?: boolean;
  scrollY?: number;
  viewportHeight?: number;
  onRetry?: (message: NormalizedMessage) => void;
  onShowFailureDetails?: (message: NormalizedMessage) => void;
  onLongPress?: (message: NormalizedMessage) => void;
}

const RAW_TEMPLATE_REGEX = /^\[Template:\s*([^\]]+)\]\s*(.*)$/is;

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isFirstInGroup = true,
  isLastInGroup = true,
  hideFailureLine = false,
  scrollY = 0,
  viewportHeight = 700,
  onRetry,
  onShowFailureDetails,
  onLongPress,
}) => {
  const theme = useChatTheme();
  const [bubbleTopY, setBubbleTopY] = useState(0);

  const user = useAuthStore((s) => s.user);
  const currentUserId = user?.id;
  const currentUserName = user?.name;
  const currentUserEmail = user?.email;
  const currentEmailPrefix = currentUserEmail
    ? currentUserEmail.split('@')[0]
    : '';

  const isOutbound = message.direction === 'outbound';
  const isBot = Boolean(
    message.is_bot_reply ||
      message.sender?.type === 'bot' ||
      message.sender_type === 'bot' ||
      message.sender_type === 'ai_agent'
  );
  const isInternalNote = Boolean(message.is_internal_note);

  const rawSenderName = (message.sender?.name || '').trim();
  const isMe =
    isOutbound &&
    !isBot &&
    ((message.sender_user_id &&
      currentUserId &&
      message.sender_user_id === currentUserId) ||
      rawSenderName === 'You' ||
      rawSenderName === 'Agent Support' ||
      (currentUserName &&
        rawSenderName.toLowerCase() === currentUserName.toLowerCase()) ||
      (currentEmailPrefix &&
        rawSenderName.toLowerCase() === currentEmailPrefix.toLowerCase()) ||
      !message.sender_user_id);

  const outgoingTeammateOrBotLabel = isBot
    ? 'Bot'
    : !isMe && rawSenderName && rawSenderName !== 'Agent Support'
      ? rawSenderName
      : null;

  const senderForA11y = isInternalNote
    ? 'Internal note'
    : isOutbound
      ? outgoingTeammateOrBotLabel || 'You'
      : rawSenderName || 'Customer';

  const dateObj = new Date(message.created_at);
  const time = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const isFailed = message.status === 'failed';
  const statusLabel = message.status || 'sent';

  const rawMatch = (message.content || '').trim().match(RAW_TEMPLATE_REGEX);
  const isTemplateMessage = Boolean(message.template || rawMatch);
  const templateName = message.template?.name || rawMatch?.[1];
  const templateBody =
    message.template?.body ||
    (rawMatch && rawMatch[2] ? rawMatch[2].trim() : undefined);

  const firstImage = message.media?.find((m) => m.type === 'image' && m.url);

  const readableContentForA11y = isTemplateMessage
    ? `Template ${humanizeTemplateName(templateName)}${templateBody ? `: ${templateBody}` : ''}`
    : message.content || 'Message';

  const accessibilityLabel = `${senderForA11y}, ${readableContentForA11y}, ${time}, ${statusLabel}`;

  // Internal notes always look clearly different (dashed amber border + amber tint + "Internal note" label)
  if (isInternalNote) {
    const noteAuthor =
      outgoingTeammateOrBotLabel ||
      (rawSenderName && rawSenderName !== 'You' ? rawSenderName : 'Team');
    return (
      <Pressable
        cssInterop={false}
        onLongPress={() => onLongPress?.(message)}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.internalNoteWrapper,
          { marginBottom: isLastInGroup ? 8 : 3 },
        ]}
      >
        <View
          style={[
            styles.internalNoteBubble,
            {
              backgroundColor: theme.internalNote.bg,
              borderColor: theme.internalNote.borderColor,
            },
          ]}
        >
          <View style={styles.internalNoteHeader}>
            <Ionicons
              name="lock-closed-outline"
              size={12}
              color={theme.internalNote.accentColor}
            />
            <Text
              style={[
                styles.internalNoteTitle,
                { color: theme.internalNote.accentColor },
              ]}
              maxFontSizeMultiplier={1.3}
            >
              Internal note · {noteAuthor}
            </Text>
          </View>
          <Text
            style={[styles.messageText, { color: theme.internalNote.textColor }]}
            maxFontSizeMultiplier={1.3}
          >
            {message.content}
          </Text>
          <Text
            style={[
              styles.timestampText,
              styles.internalNoteTime,
              { color: theme.internalNote.accentColor },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            {time}
          </Text>
        </View>
      </Pressable>
    );
  }

  const { bubble: b, timestamp: ts } = theme;
  const groupedRadii = isOutbound
    ? {
        borderTopLeftRadius: b.radius,
        borderBottomLeftRadius: b.radius,
        borderTopRightRadius: isFirstInGroup ? b.radius : b.groupedInnerRadius,
        borderBottomRightRadius: isLastInGroup ? b.radius : b.groupedInnerRadius,
      }
    : {
        borderTopRightRadius: b.radius,
        borderBottomRightRadius: b.radius,
        borderTopLeftRadius: isFirstInGroup ? b.radius : b.groupedInnerRadius,
        borderBottomLeftRadius: isLastInGroup ? b.radius : b.groupedInnerRadius,
      };

  const showTail = b.hasTail && (!b.tailOnFirstOnly || isFirstInGroup);
  const useOutgoingGradient = isOutbound && Boolean(b.outgoingGradient);

  // Screen-relative gradient shift for Instagram-style fixed background gradient
  const screenProgress = b.fixedGradientToScreen
    ? Math.max(0, Math.min(1, (bubbleTopY - scrollY) / Math.max(viewportHeight, 1)))
    : 0;
  const gradStart = b.fixedGradientToScreen
    ? { x: 0, y: Math.max(-0.4, screenProgress - 0.5) }
    : { x: 0, y: 0 };
  const gradEnd = b.fixedGradientToScreen
    ? { x: 1, y: Math.min(1.4, screenProgress + 0.5) }
    : { x: 1, y: 1 };

  const showInsideMeta = ts.placement === 'inside';

  const bubbleInner = (
    <>
      {isFirstInGroup && isOutbound && outgoingTeammateOrBotLabel ? (
        <Text
          style={[styles.senderLabel, { color: ts.colorOutgoing }]}
          maxFontSizeMultiplier={1.3}
        >
          {outgoingTeammateOrBotLabel}
        </Text>
      ) : null}

      {firstImage ? (
        <Image
          source={{ uri: firstImage.url }}
          style={styles.mediaImage}
          resizeMode="cover"
        />
      ) : null}

      {isTemplateMessage ? (
        <TemplateMessageCard
          name={templateName}
          headerText={message.template?.header?.text}
          body={templateBody}
          footer={message.template?.footer}
          buttons={message.template?.buttons}
          isOutbound={isOutbound}
        />
      ) : message.content ? (
        <Text
          style={[
            styles.messageText,
            { color: isOutbound ? b.outgoingText : b.incomingText },
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {message.content}
        </Text>
      ) : null}

      {showInsideMeta ? (
        <View style={styles.metaRow}>
          <Text
            style={[
              styles.timestampText,
              {
                fontSize: ts.size,
                color: isOutbound ? ts.colorOutgoing : ts.colorIncoming,
              },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            {time}
          </Text>
          {isOutbound ? (
            <DeliveryStatus status={message.status} placement="inside" />
          ) : null}
        </View>
      ) : null}
    </>
  );

  return (
    <View
      onLayout={(e) => {
        if (b.fixedGradientToScreen) {
          setBubbleTopY(e.nativeEvent.layout.y);
        }
      }}
      style={[
        styles.wrapper,
        isOutbound ? styles.outboundAlign : styles.inboundAlign,
        { marginBottom: isLastInGroup ? 8 : 3 },
      ]}
    >
      <View style={styles.bubbleRow}>
        {showTail && !isOutbound ? (
          <View style={styles.tailLeft} pointerEvents="none">
            <Svg width="8" height="12" viewBox="0 0 8 12">
              <Path d="M8 0 L0 0 Q6 4 8 12 Z" fill={b.incomingBg} />
            </Svg>
          </View>
        ) : null}

        <Pressable
          cssInterop={false}
          onLongPress={() => onLongPress?.(message)}
          accessibilityLabel={accessibilityLabel}
          style={({ pressed }) => [
            styles.bubblePressable,
            {
              maxWidth: b.maxWidthPercent,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          {useOutgoingGradient && b.outgoingGradient ? (
            <LinearGradient
              colors={b.outgoingGradient}
              start={gradStart}
              end={gradEnd}
              style={[
                styles.bubbleBox,
                groupedRadii,
                {
                  paddingHorizontal: b.paddingHorizontal,
                  paddingVertical: b.paddingVertical,
                },
              ]}
            >
              {bubbleInner}
            </LinearGradient>
          ) : (
            <View
              style={[
                styles.bubbleBox,
                groupedRadii,
                {
                  backgroundColor: isOutbound ? b.outgoingBg : b.incomingBg,
                  borderWidth: !isOutbound && b.incomingBorderColor ? 1 : 0,
                  borderColor: b.incomingBorderColor,
                  paddingHorizontal: b.paddingHorizontal,
                  paddingVertical: b.paddingVertical,
                },
              ]}
            >
              {bubbleInner}
            </View>
          )}
        </Pressable>

        {showTail && isOutbound ? (
          <View style={styles.tailRight} pointerEvents="none">
            <Svg width="8" height="12" viewBox="0 0 8 12">
              <Path d="M0 0 L8 0 Q2 4 0 12 Z" fill={b.outgoingBg} />
            </Svg>
          </View>
        ) : null}
      </View>

      {isFailed && !hideFailureLine ? (
        <View style={styles.failedRow}>
          <Pressable
            cssInterop={false}
            onPress={() => onRetry?.(message)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Message not delivered. Tap to retry"
            style={styles.failedTouch}
          >
            <Text
              style={[styles.failedText, { color: theme.systemBanner.dangerColor }]}
              maxFontSizeMultiplier={1.3}
            >
              Not delivered · Tap to retry
            </Text>
          </Pressable>

          {onShowFailureDetails ? (
            <>
              <Text
                style={[styles.failedDot, { color: theme.systemBanner.dangerColor }]}
                maxFontSizeMultiplier={1.3}
              >
                ·
              </Text>
              <Pressable
                cssInterop={false}
                onPress={() => onShowFailureDetails(message)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="View delivery failure details"
                style={styles.failedTouch}
              >
                <Text
                  style={[
                    styles.failedDetailsLink,
                    { color: theme.systemBanner.dangerColor },
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  Details
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  outboundAlign: {
    alignItems: 'flex-end',
  },
  inboundAlign: {
    alignItems: 'flex-start',
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    maxWidth: '100%',
  },
  bubblePressable: {
    flexShrink: 1,
  },
  bubbleBox: {
    gap: 4,
    overflow: 'hidden',
  },
  tailLeft: {
    marginRight: -2,
    marginTop: 0,
  },
  tailRight: {
    marginLeft: -2,
    marginTop: 0,
  },
  senderLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  mediaImage: {
    width: 220,
    height: 160,
    borderRadius: 10,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    marginTop: 2,
  },
  timestampText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
  },
  failedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  failedTouch: {
    minHeight: 28,
    justifyContent: 'center',
  },
  failedText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  failedDot: {
    fontSize: 12,
    fontWeight: '700',
  },
  failedDetailsLink: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  internalNoteWrapper: {
    width: '100%',
    alignItems: 'flex-end',
  },
  internalNoteBubble: {
    maxWidth: '80%',
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingHorizontal: 13,
    paddingVertical: 9,
    gap: 4,
  },
  internalNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  internalNoteTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  internalNoteTime: {
    alignSelf: 'flex-end',
    marginTop: 2,
  },
});
