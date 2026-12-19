import React, { memo, useRef } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ReanimatedSwipeable, {
  SwipeableMethods,
  SwipeDirection,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Archive, Check, UserCheck } from 'lucide-react-native';
import * as Haptics from '@/utils/haptics';

import { NormalizedConversation } from '../types';
import { DeterministicAvatar } from './DeterministicAvatar';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import {
  formatSmartTime,
  renderHighlightedText,
  resolveContactProfile,
} from '../utils/inboxHelpers';

interface ConversationRowProps {
  conversation: NormalizedConversation;
  onPress: (conversation: NormalizedConversation) => void;
  onAssignToMe?: (conversation: NormalizedConversation) => void;
  onArchive?: (conversation: NormalizedConversation) => void;
  onMarkRead?: (conversation: NormalizedConversation) => void;
  onStartSelection?: (id: string) => void;
  searchQuery?: string;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  showUnassignedLabel?: boolean;
  showDivider?: boolean;
  isCompact?: boolean;
}

const CHANNEL_NAMES: Record<string, string> = {
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  instagram: 'Instagram',
  facebook: 'Facebook',
};

/**
 * Dense unified inbox conversation row with inset divider, swipe actions,
 * long-press fallback menu, background-tint press state, and WCAG AA contrast.
 */
export const ConversationRow: React.FC<ConversationRowProps> = memo(({
  conversation,
  onPress,
  onAssignToMe,
  onArchive,
  onMarkRead,
  onStartSelection,
  searchQuery = '',
  isSelectionMode = false,
  isSelected = false,
  onToggleSelect,
  showUnassignedLabel = false,
  showDivider = true,
  isCompact = false,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const swipeableRef = useRef<SwipeableMethods>(null);

  const profileInfo = resolveContactProfile(conversation.contact, conversation.channel);
  const contactName = profileInfo.displayName;
  const isDefaultProfile = profileInfo.isDefaultTitle;
  const lastMsg = conversation.last_message;
  const unreadCount = conversation.unread_count || 0;
  const isUnread = unreadCount > 0;
  const isAiHandled =
    conversation.bot_enabled !== false && !conversation.bot_paused;

  const timeFormatted = formatSmartTime(lastMsg.created_at);
  const lastMessageText = lastMsg.content || 'No messages yet';
  const channelLabel = CHANNEL_NAMES[conversation.channel] || conversation.channel;
  const isUnassigned = !conversation.assigned_to && !conversation.assigned_agent_name;
  const assignmentSummary = conversation.assigned_agent_name
    ? `Assigned to ${conversation.assigned_agent_name}`
    : 'Unassigned';

  const triggerHaptic = (style: 'light' | 'medium' = 'light') => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(
          style === 'medium'
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Light
        );
      } catch {}
    }
  };

  const handlePress = () => {
    triggerHaptic('light');
    if (isSelectionMode && onToggleSelect) {
      onToggleSelect(conversation.id);
    } else {
      onPress(conversation);
    }
  };

  const handleLongPress = () => {
    triggerHaptic('medium');
    if (isSelectionMode && onToggleSelect) {
      onToggleSelect(conversation.id);
      return;
    }

    const actions: Array<{
      text: string;
      style?: 'default' | 'cancel' | 'destructive';
      onPress?: () => void;
    }> = [];

    if (onAssignToMe) {
      actions.push({
        text: 'Assign to me',
        onPress: () => onAssignToMe(conversation),
      });
    }
    if (isUnread && onMarkRead) {
      actions.push({
        text: 'Mark as read',
        onPress: () => onMarkRead(conversation),
      });
    }
    if (onArchive) {
      actions.push({
        text: 'Archive / Resolve',
        onPress: () => onArchive(conversation),
      });
    }
    if (onStartSelection) {
      actions.push({
        text: 'Select multiple',
        onPress: () => onStartSelection(conversation.id),
      });
    }
    actions.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert(
      contactName,
      `${channelLabel} • ${assignmentSummary}`,
      actions,
      { cancelable: true }
    );
  };

  const renderLeftActions = () => (
    <View
      style={[
        styles.swipeActionLeft,
        { backgroundColor: colors.inbox.swipeAssignBg },
      ]}
    >
      <UserCheck size={18} color={colors.inbox.swipeActionText} strokeWidth={2.2} />
      <Text
        style={[styles.swipeActionText, { color: colors.inbox.swipeActionText }]}
        maxFontSizeMultiplier={1.3}
      >
        Assign to me
      </Text>
    </View>
  );

  const renderRightActions = () => (
    <View
      style={[
        styles.swipeActionRight,
        { backgroundColor: colors.inbox.swipeArchiveBg },
      ]}
    >
      <Text
        style={[styles.swipeActionText, { color: colors.inbox.swipeActionText }]}
        maxFontSizeMultiplier={1.3}
      >
        Archive
      </Text>
      <Archive size={18} color={colors.inbox.swipeActionText} strokeWidth={2.2} />
    </View>
  );

  const handleSwipeableOpen = (direction: SwipeDirection) => {
    triggerHaptic('medium');
    swipeableRef.current?.close();
    if (direction === SwipeDirection.LEFT && onAssignToMe) {
      onAssignToMe(conversation);
    } else if (direction === SwipeDirection.RIGHT && onArchive) {
      onArchive(conversation);
    }
  };

  const rowContent = (
    <View style={{ backgroundColor: colors.inbox.rowBg }}>
      <Pressable
        cssInterop={false}
        onPress={handlePress}
        onLongPress={handleLongPress}
        accessibilityRole="button"
        accessibilityLabel={`${contactName}, ${channelLabel}, ${unreadCount} unread, ${lastMessageText}, ${timeFormatted}`}
        style={({ pressed }) => [
          styles.row,
          isCompact && { paddingHorizontal: 12, paddingVertical: 10 },
          {
            backgroundColor: isSelected
              ? colors.inbox.rowSelectedBg
              : pressed
                ? colors.inbox.rowPressedBg
                : colors.inbox.rowBg,
          },
        ]}
      >
        {isSelectionMode && (
          <View style={styles.selectionColumn}>
            <View
              style={[
                styles.checkboxCircle,
                { borderColor: colors.borderStrong },
                isSelected && {
                  backgroundColor: colors.inbox.purplePrimary,
                  borderColor: colors.inbox.purplePrimary,
                },
              ]}
            >
              {isSelected && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
            </View>
          </View>
        )}

        <View style={styles.avatarColumn}>
          <DeterministicAvatar
            name={contactName}
            phoneOrHandle={conversation.contact?.handle_or_phone}
            avatarUrl={profileInfo.avatarUrl}
            channel={conversation.channel}
            isDefaultProfile={isDefaultProfile}
            size={44}
            ringColor={isSelected ? colors.inbox.rowSelectedBg : colors.inbox.rowBg}
          />
        </View>

        <View style={styles.centerColumn}>
          <View style={styles.nameRow}>
            <View style={styles.nameWrap}>
              {searchQuery ? (
                renderHighlightedText(
                  contactName,
                  searchQuery,
                  [
                    styles.contactName,
                    {
                      color: isUnread
                        ? colors.inbox.unreadName
                        : colors.inbox.readName,
                      fontWeight: isUnread ? '700' : '600',
                    },
                  ],
                  { color: colors.inbox.purplePrimary, fontWeight: '700' }
                )
              ) : (
                <Text
                  style={[
                    styles.contactName,
                    {
                      color: isUnread
                        ? colors.inbox.unreadName
                        : colors.inbox.readName,
                      fontWeight: isUnread ? '700' : '600',
                    },
                  ]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={1.3}
                >
                  {contactName}
                </Text>
              )}
            </View>

            {showUnassignedLabel && isUnassigned && (
              <Text
                style={[styles.unassignedText, { color: colors.inbox.unassignedText }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                • Unassigned
              </Text>
            )}
          </View>

          <Text
            style={[
              styles.previewText,
              {
                color: isUnread
                  ? colors.inbox.unreadPreview
                  : colors.inbox.readPreview,
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.3}
          >
            {lastMessageText}
          </Text>
        </View>

        <View style={styles.rightColumn}>
          <View style={styles.topRightRow}>
            {isAiHandled && (
              <View
                style={[
                  styles.aiTag,
                  { backgroundColor: colors.inbox.aiTagBg },
                ]}
              >
                <Text
                  style={[styles.aiTagText, { color: colors.inbox.aiTagText }]}
                  maxFontSizeMultiplier={1.3}
                >
                  AI
                </Text>
              </View>
            )}
            <Text
              style={[styles.timestampText, { color: colors.inbox.timestamp }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {timeFormatted}
            </Text>
          </View>

          <View style={styles.bottomRightRow}>
            {isUnread && (
              <View
                style={[
                  styles.unreadBadge,
                  { backgroundColor: colors.inbox.unreadBadgeBg },
                ]}
              >
                <Text
                  style={[styles.unreadBadgeText, { color: colors.inbox.unreadBadgeText }]}
                  maxFontSizeMultiplier={1.3}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>

      {showDivider && (
        <View
          style={[
            styles.insetDivider,
            {
              marginLeft: isSelectionMode
                ? isCompact
                  ? 98
                  : 106
                : isCompact
                  ? 64
                  : 72,
              backgroundColor: colors.inbox.divider,
            },
          ]}
        />
      )}
    </View>
  );

  if (isSelectionMode || Platform.OS === 'web') {
    return rowContent;
  }

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      friction={2}
      leftThreshold={56}
      rightThreshold={56}
      dragOffsetFromLeft={24}
      dragOffsetFromRight={-24}
      renderLeftActions={onAssignToMe ? renderLeftActions : undefined}
      renderRightActions={onArchive ? renderRightActions : undefined}
      onSwipeableOpen={handleSwipeableOpen}
      overshootLeft={false}
      overshootRight={false}
    >
      {rowContent}
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 68,
  },
  selectionColumn: {
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  checkboxCircle: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarColumn: {
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  centerColumn: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    marginRight: 10,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    gap: 6,
  },
  nameWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  contactName: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  unassignedText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 0,
  },
  previewText: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 19,
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingVertical: 1,
    minWidth: 48,
    flexShrink: 0,
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  aiTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  aiTagText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 15,
  },
  timestampText: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  bottomRightRow: {
    minHeight: 20,
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: HOME_RADIUS.button,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  insetDivider: {
    height: 1,
    marginLeft: 72,
  },
  swipeActionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    gap: 8,
  },
  swipeActionRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    gap: 8,
  },
  swipeActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
