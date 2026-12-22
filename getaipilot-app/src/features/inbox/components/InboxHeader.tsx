import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform, TouchableOpacity, useWindowDimensions } from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  BubbleChatAddIcon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Delete02Icon,
  UserAdd01Icon,
} from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, getPlatformCardShadow, HOME_RADIUS } from '@/theme';

interface InboxHeaderProps {
  unreadTotal: number;
  onNewChat: () => void;
  isSelectionMode: boolean;
  selectedCount: number;
  onCancelSelection: () => void;
  onBatchMarkRead: () => void;
  onBatchAssign: () => void;
  onBatchResolve: () => void;
  onBatchDelete: () => void;
}

export const InboxHeader: React.FC<InboxHeaderProps> = ({
  unreadTotal,
  onNewChat,
  isSelectionMode,
  selectedCount,
  onCancelSelection,
  onBatchMarkRead,
  onBatchAssign,
  onBatchResolve,
  onBatchDelete,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const horizontalPad = 12;

  if (isSelectionMode) {
    return (
      <View
          style={[
            styles.selectionBar,
            {
              paddingHorizontal: horizontalPad,
              backgroundColor: colors.card,
              borderBottomWidth: isDark ? 0 : StyleSheet.hairlineWidth,
              borderBottomColor: colors.divider,
            },
            getPlatformCardShadow(isDark, 'sm'),
          ]}
      >
        <View style={styles.selectionLeft}>
          <Pressable
            onPress={onCancelSelection}
            hitSlop={8}
            style={styles.cancelBtn}
            accessibilityRole="button"
            accessibilityLabel="Cancel selection mode"
          >
            <HugeiconsIcon
              icon={Cancel01Icon}
              size={18}
              color={colors.textPrimary}
              strokeWidth={2}
            />
          </Pressable>
          <Text
            style={[styles.selectionCount, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {selectedCount} selected
          </Text>
        </View>

        <View style={styles.selectionActions}>
          <Pressable
            onPress={onBatchMarkRead}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Mark selected conversations as read"
          >
            <HugeiconsIcon
              icon={CheckmarkCircle01Icon}
              size={17}
              color={colors.accent}
              strokeWidth={2}
            />
          </Pressable>

          <Pressable
            onPress={onBatchAssign}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Assign selected conversations"
          >
            <HugeiconsIcon
              icon={UserAdd01Icon}
              size={17}
              color={colors.textPrimary}
              strokeWidth={2}
            />
          </Pressable>

          <Pressable
            onPress={onBatchDelete}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Delete selected conversations"
          >
            <HugeiconsIcon
              icon={Delete02Icon}
              size={17}
              color="#EF4444"
              strokeWidth={2}
            />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: horizontalPad }]}>
      <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: colors.textPrimary }, isCompact && { fontSize: 22 }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            Inbox
          </Text>
          {unreadTotal > 0 && (
            <View
              style={[
                styles.totalUnreadBadge,
                {
                  backgroundColor: colors.inbox.chipActiveBg,
                },
              ]}
            >
              <Text
                style={[styles.totalUnreadText, { color: colors.inbox.chipActiveText }]}
                maxFontSizeMultiplier={1.3}
              >
                {unreadTotal > 99 ? '99+' : unreadTotal}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          cssInterop={false}
          style={[
            styles.newChatBtn,
            isCompact && { minHeight: 40, paddingHorizontal: 12 },
            {
              backgroundColor: colors.buttonPrimary,
            },
            getPlatformCardShadow(isDark, 'sm'),
          ]}
          onPress={() => {
            if (Platform.OS !== 'web') {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch { }
            }
            onNewChat();
          }}
          accessibilityRole="button"
          accessibilityLabel="Start a new chat"
        >
          <HugeiconsIcon
            icon={BubbleChatAddIcon}
            size={16}
            color={colors.buttonPrimaryForeground}
            strokeWidth={2.2}
          />
          <Text
            style={[
              styles.newChatText,
              { color: colors.buttonPrimaryForeground },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            New chat
          </Text>
        </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  titleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    flexShrink: 1,
  },
  totalUnreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  totalUnreadText: {
    fontSize: 12,
    fontWeight: '700',
  },
  newChatBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 0,
  },
  newChatText: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  selectionLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionCount: {
    fontSize: 15,
    fontWeight: '700',
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: HOME_RADIUS.button,
  },
});


