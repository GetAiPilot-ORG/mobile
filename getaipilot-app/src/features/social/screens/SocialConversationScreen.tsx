import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '@/utils/haptics';
import { getColors, getPlatformCardShadow, HOME_RADIUS, useTheme } from '@/theme';
import { apiClient } from '../../../core/api/client';
import {
  ChatHeader,
  ComposerOpenState,
  DateSeparator,
  MessageBubble,
} from '../../inbox/components';
import { useInboxWebSocket } from '../../inbox/hooks/useInboxWebSocket';
import { ChatPlatform } from '../../inbox/theme/chatThemes';
import { ChatThemeProvider, ChatWallpaper } from '../../inbox/theme/ChatThemeContext';
import { NormalizedMessage } from '../../inbox/types';
import {
  SocialInboxConversationItem,
  SocialInboxMessageItem,
  SocialInboxReplyPayload,
} from '../types';
import { resolveInboxAuthorIdentity } from '../utils/inboxHelpers';
import {
  clearActiveConversationId,
  setActiveConversationId,
} from '../../../services/activeConversationTracker';

const QUICK_REPLIES = [
  'Thanks for reaching out! We are glad to help.',
  'Here is the link you requested: https://getaipilot.in',
  'Let us know if you need help with setup or onboarding.',
  'Could you please share your email or direct phone number?',
];

export interface SocialConversationScreenProps {
  conversationId: string;
  initialPlatform?: string;
  initialAccountId?: string;
  initialAccountName?: string;
  initialCommentId?: string;
  initialReplyRecipientId?: string;
  initialPostId?: string;
  initialAuthorName?: string;
  initialAuthorHandle?: string;
  initialAvatarUrl?: string;
}

/**
 * Full navigation conversation screen for Social Inbox (Instagram & Facebook),
 * styled identically to Unified Inbox's ConversationScreen.
 */
export const SocialConversationScreen: React.FC<SocialConversationScreenProps> = ({
  conversationId,
  initialPlatform,
  initialAccountId,
  initialAccountName,
  initialCommentId,
  initialReplyRecipientId,
  initialPostId,
  initialAuthorName,
  initialAuthorHandle,
  initialAvatarUrl,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  useEffect(() => {
    if (!conversationId) return;
    setActiveConversationId(conversationId);
    return () => {
      clearActiveConversationId(conversationId);
    };
  }, [conversationId]);

  const flatListRef = useRef<FlatList>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const isAutoScrollingRef = useRef<boolean>(false);
  const bottomScrollFrameRef = useRef<number | null>(null);
  const scrollMetricsRef = useRef<{ contentHeight: number; viewportHeight: number; offsetY: number }>({
    contentHeight: 0,
    viewportHeight: 0,
    offsetY: 0,
  });
  const prevMsgCountRef = useRef<number>(0);
  const [replyText, setReplyText] = useState('');
  const [sendErrorBanner, setSendErrorBanner] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(700);
  const [scrollUiState, setScrollUiState] = useState<{
    convId: string;
    showScrollToBottom: boolean;
    unreadWhileScrolled: number;
    scrollY: number;
  }>({
    convId: conversationId,
    showScrollToBottom: false,
    unreadWhileScrolled: 0,
    scrollY: 0,
  });

  const cancelScheduledBottomScroll = () => {
    if (bottomScrollFrameRef.current !== null) {
      cancelAnimationFrame(bottomScrollFrameRef.current);
      bottomScrollFrameRef.current = null;
    }
    isAutoScrollingRef.current = false;
  };

  const scheduleBottomScroll = (animated = false) => {
    if (!isNearBottomRef.current) return;
    if (bottomScrollFrameRef.current !== null) {
      cancelAnimationFrame(bottomScrollFrameRef.current);
    }
    isAutoScrollingRef.current = true;
    bottomScrollFrameRef.current = requestAnimationFrame(() => {
      bottomScrollFrameRef.current = null;
      const { contentHeight, viewportHeight: vh, offsetY } = scrollMetricsRef.current;
      if (!isNearBottomRef.current || !flatListRef.current || vh <= 0) {
        isAutoScrollingRef.current = false;
        return;
      }
      const offset = Math.max(0, contentHeight - vh);
      if (Math.abs(offset - offsetY) <= 1) {
        isAutoScrollingRef.current = false;
        return;
      }
      flatListRef.current.scrollToOffset({ offset, animated });
    });
  };

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/products/social' as any);
    }
    return true;
  }, [router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [handleBack]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
      if (isNearBottomRef.current) {
        setTimeout(() => {
          try {
            flatListRef.current?.scrollToEnd({ animated: true });
          } catch { }
        }, 120);
      }
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, gestureState) =>
          gestureState.moveX < 40 &&
          gestureState.dx > 12 &&
          Math.abs(gestureState.dy) < Math.abs(gestureState.dx),
        onPanResponderRelease: (_evt, gestureState) => {
          if (gestureState.dx > 60 || gestureState.vx > 0.4) {
            handleBack();
          }
        },
      }),
    [handleBack]
  );

  // Pull cached conversations or hydrate on deep navigation
  const { data: conversations = [] } = useQuery({
    queryKey: ['social', 'inbox', 'conversations'],
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; items: SocialInboxConversationItem[] }>(
        '/mobile/v1/social/inbox/conversations',
        { params: { limit: 50 } }
      );
      return Array.isArray(res?.items) ? res.items : [];
    },
  });

  const conversation = useMemo<SocialInboxConversationItem | null>(() => {
    const matched = conversations.find(
      (c) => String(c.databaseId) === String(conversationId) || String(c.id) === String(conversationId)
    );
    if (matched) return matched;

    if (!conversationId) return null;
    return {
      id: conversationId,
      databaseId: conversationId,
      externalConversationId: conversationId,
      platform: (initialPlatform === 'facebook' ? 'facebook' : 'instagram') as 'instagram' | 'facebook',
      accountId: initialAccountId || '',
      accountName: initialAccountName || '',
      commentId: initialCommentId || undefined,
      replyRecipientId: initialReplyRecipientId || undefined,
      postId: initialPostId || null,
      authorName: initialAuthorName,
      authorHandle: initialAuthorHandle,
      authorAvatar: initialAvatarUrl || undefined,
      text: '',
      createdAt: new Date().toISOString(),
      unread: false,
      replied: false,
      starred: false,
    };
  }, [
    conversations,
    conversationId,
    initialPlatform,
    initialAccountId,
    initialAccountName,
    initialCommentId,
    initialReplyRecipientId,
    initialPostId,
    initialAuthorName,
    initialAuthorHandle,
    initialAvatarUrl,
  ]);

  const activeDbId = conversation?.databaseId || conversationId;
  const showScrollToBottom =
    scrollUiState.convId === activeDbId ? scrollUiState.showScrollToBottom : false;
  const unreadWhileScrolled =
    scrollUiState.convId === activeDbId ? scrollUiState.unreadWhileScrolled : 0;
  const scrollY = scrollUiState.convId === activeDbId ? scrollUiState.scrollY : 0;

  useLayoutEffect(() => {
    cancelScheduledBottomScroll();
    scrollMetricsRef.current = { contentHeight: 0, viewportHeight: 0, offsetY: 0 };
    isNearBottomRef.current = true;
    prevMsgCountRef.current = 0;
    return cancelScheduledBottomScroll;
  }, [activeDbId]);

  // Live WebSocket refresh for incoming messages in this Social Inbox thread
  const { isConnected: isWsConnected } = useInboxWebSocket(activeDbId);

  const {
    data: messages = [],
    isLoading: messagesLoading,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ['social', 'inbox', 'messages', activeDbId],
    enabled: Boolean(activeDbId),
    queryFn: async () => {
      if (!activeDbId) return [];
      const res = await apiClient.get<{ success: boolean; messages: SocialInboxMessageItem[] }>(
        `/mobile/v1/social/inbox/conversations/${activeDbId}/messages`,
        { params: { limit: 50 } }
      );
      return Array.isArray(res?.messages) ? res.messages : [];
    },
    staleTime: 2000,
    refetchInterval: isWsConnected ? 30000 : 1500,
  });

  const sendReplyMutation = useMutation({
    mutationFn: async (payload: SocialInboxReplyPayload) => {
      return apiClient.post<{
        success: boolean;
        error?: string;
        message?: string;
        replyId?: string;
      }>('/mobile/v1/social/inbox/reply', payload);
    },
    onMutate: async (variables) => {
      const tempId = `optimistic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();
      setReplyText('');
      setSendErrorBanner(null);

      const optimisticMsg: SocialInboxMessageItem = {
        id: tempId,
        text: variables.text,
        createdAt: nowIso,
        isSelf: true,
        status: 'sending',
      };

      const targetConvId = variables.conversationDatabaseId || activeDbId;
      queryClient.setQueryData(
        ['social', 'inbox', 'messages', targetConvId],
        (prev: SocialInboxMessageItem[] = []) => [...prev, optimisticMsg]
      );

      queryClient.setQueryData(
        ['social', 'inbox', 'conversations'],
        (prev: SocialInboxConversationItem[] = []) =>
          prev.map((c) =>
            c.databaseId === targetConvId
              ? {
                ...c,
                replied: true,
                unread: false,
                text: variables.text,
                createdAt: nowIso,
              }
              : c
          )
      );

      isNearBottomRef.current = true;
      setScrollUiState((prev) => ({
        ...prev,
        convId: activeDbId,
        showScrollToBottom: false,
        unreadWhileScrolled: 0,
      }));
      scheduleBottomScroll(true);

      return { tempId, targetConvId };
    },
    onSuccess: (res, variables, context) => {
      const targetConvId = context?.targetConvId || variables.conversationDatabaseId || activeDbId;
      if (res?.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSendErrorBanner(null);

        const confirmedId = res.replyId || context?.tempId || `rep_${Date.now()}`;
        queryClient.setQueryData(
          ['social', 'inbox', 'messages', targetConvId],
          (prev: SocialInboxMessageItem[] = []) => {
            const withoutDupes = prev.filter(
              (m) => m.id !== context?.tempId && m.id !== confirmedId
            );
            return [
              ...withoutDupes,
              {
                id: confirmedId,
                text: variables.text,
                createdAt: new Date().toISOString(),
                isSelf: true,
                status: 'sent',
              },
            ];
          }
        );

        queryClient.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errMsg =
          res?.message ||
          res?.error ||
          'Message not sent: Outside 24-hour allowed window or messaging restrictions apply.';
        setSendErrorBanner(errMsg);

        queryClient.setQueryData(
          ['social', 'inbox', 'messages', targetConvId],
          (prev: SocialInboxMessageItem[] = []) =>
            prev.map((m) => (m.id === context?.tempId ? { ...m, status: 'failed' } : m))
        );
        Alert.alert('Delivery Notice', errMsg);
      }
    },
    onError: (err: any, _variables, context) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const errMsg = err?.message || 'Failed to send message. Please check your network connection.';
      setSendErrorBanner(errMsg);

      if (context?.targetConvId) {
        queryClient.setQueryData(
          ['social', 'inbox', 'messages', context.targetConvId],
          (prev: SocialInboxMessageItem[] = []) =>
            prev.map((m) => (m.id === context.tempId ? { ...m, status: 'failed' } : m))
        );
      }
      Alert.alert('Delivery Error', errMsg);
    },
  });

  const handleSendReply = () => {
    const trimmed = replyText.trim();
    if (!trimmed || !conversation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSendErrorBanner(null);

    const payload: SocialInboxReplyPayload = {
      platform: conversation.platform || 'instagram',
      accountId: conversation.accountId,
      commentId: conversation.commentId || undefined,
      recipientId: conversation.replyRecipientId || undefined,
      postId: conversation.postId || null,
      text: trimmed,
      conversationDatabaseId: conversation.databaseId,
    };

    sendReplyMutation.mutate(payload);
  };

  const handleRetrySocialMessage = (msg: NormalizedMessage) => {
    if (!conversation || !msg.content) return;
    queryClient.setQueryData(
      ['social', 'inbox', 'messages', activeDbId],
      (prev: SocialInboxMessageItem[] = []) => prev.filter((m) => m.id !== msg.id)
    );
    sendReplyMutation.mutate({
      platform: conversation.platform || 'instagram',
      accountId: conversation.accountId,
      commentId: conversation.commentId || undefined,
      recipientId: conversation.replyRecipientId || undefined,
      postId: conversation.postId || null,
      text: msg.content,
      conversationDatabaseId: conversation.databaseId,
    });
  };

  const identity = useMemo(
    () =>
      resolveInboxAuthorIdentity(
        conversation || {
          platform: initialPlatform,
          authorName: initialAuthorName,
          authorHandle: initialAuthorHandle,
          authorAvatar: initialAvatarUrl,
        }
      ),
    [conversation, initialPlatform, initialAuthorName, initialAuthorHandle, initialAvatarUrl]
  );

  const chatPlatform: ChatPlatform = identity.isFacebook ? 'facebook' : 'instagram';
  const channelKey: 'facebook' | 'instagram' = identity.isFacebook ? 'facebook' : 'instagram';

  const convText = conversation?.text;
  const convCreatedAt = conversation?.createdAt;

  const threadRows = useMemo(() => {
    const rawThread: SocialInboxMessageItem[] =
      messages.length > 0
        ? messages
        : convText
          ? [
            {
              id: `initial_${activeDbId}`,
              text: convText,
              createdAt: convCreatedAt || new Date().toISOString(),
              isSelf: false,
              status: 'delivered',
            },
          ]
          : [];

    const normalizedMsgs: NormalizedMessage[] = rawThread
      .map((msg, idx) => {
        const isOutbound = Boolean(msg.isSelf || msg.status === 'sent');
        return {
          id: String(msg.id || `msg_${idx}`),
          conversation_id: String(activeDbId),
          channel: channelKey,
          direction: isOutbound ? ('outbound' as const) : ('inbound' as const),
          content: msg.text || '',
          message_type: 'text' as const,
          media: [],
          sender: {
            name: isOutbound ? 'You' : identity.authorName,
            type: isOutbound ? ('agent' as const) : ('contact' as const),
          },
          is_internal_note: false,
          status: (msg.status === 'failed'
            ? 'failed'
            : msg.status === 'sending'
              ? 'pending'
              : isOutbound
                ? 'sent'
                : 'delivered') as NormalizedMessage['status'],
          created_at: msg.createdAt || new Date().toISOString(),
        };
      })
      .sort(
        (a, b) =>
          (new Date(a.created_at).getTime() || 0) -
          (new Date(b.created_at).getTime() || 0)
      );

    type ThreadRow =
      | { type: 'date'; id: string; dateStr: string }
      | {
        type: 'message';
        id: string;
        message: NormalizedMessage;
        isFirstInGroup: boolean;
        isLastInGroup: boolean;
      };

    const rows: ThreadRow[] = [];
    let lastDayKey = '';

    normalizedMsgs.forEach((msg, idx) => {
      const d = new Date(msg.created_at);
      const dayKey = !isNaN(d.getTime())
        ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
        : 'unknown';
      if (dayKey !== lastDayKey) {
        rows.push({
          type: 'date',
          id: `date_${dayKey}_${idx}`,
          dateStr: msg.created_at,
        });
        lastDayKey = dayKey;
      }

      const prev = idx > 0 ? normalizedMsgs[idx - 1] : null;
      const next = idx < normalizedMsgs.length - 1 ? normalizedMsgs[idx + 1] : null;
      const sameDayPrev =
        prev && new Date(prev.created_at).toDateString() === d.toDateString();
      const sameDayNext =
        next && new Date(next.created_at).toDateString() === d.toDateString();

      rows.push({
        type: 'message',
        id: msg.id,
        message: msg,
        isFirstInGroup: !prev || !sameDayPrev || prev.direction !== msg.direction,
        isLastInGroup: !next || !sameDayNext || next.direction !== msg.direction,
      });
    });

    return rows;
  }, [messages, convText, convCreatedAt, activeDbId, channelKey, identity.authorName]);

  useEffect(() => {
    const prevCount = prevMsgCountRef.current;
    if (prevCount > 0 && messages.length > prevCount && !isNearBottomRef.current) {
      const delta = messages.length - prevCount;
      setScrollUiState((prev) => ({
        convId: activeDbId,
        showScrollToBottom: prev.convId === activeDbId ? prev.showScrollToBottom : true,
        scrollY: prev.convId === activeDbId ? prev.scrollY : 0,
        unreadWhileScrolled:
          (prev.convId === activeDbId ? prev.unreadWhileScrolled : 0) + delta,
      }));
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, activeDbId]);

  const handleOpenOverflow = () => {
    Alert.alert('Conversation options', undefined, [
      { text: 'Contact Info', onPress: () => setShowContactModal(true) },
      { text: 'Refresh Messages', onPress: () => refetchMessages() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <ChatThemeProvider platform={chatPlatform}>
      <View
        style={[styles.root, { backgroundColor: colors.chat.pageBg }]}
        {...panResponder.panHandlers}
      >
        <KeyboardAvoidingView
          style={[styles.container, { position: 'relative' }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ChatWallpaper />

          <ChatHeader
            name={identity.authorName}
            phoneOrHandle={identity.authorHandle}
            avatarUrl={identity.avatarUrl}
            safeTopInset={insets.top}
            onBack={handleBack}
            onPressProfile={() => setShowContactModal(true)}
            onOpenOverflow={handleOpenOverflow}
          />

          {Boolean(sendErrorBanner) && (
            <View style={styles.errorBannerBox}>
              <Ionicons name="alert-circle" size={16} color="#f43f5e" />
              <Text style={styles.errorBannerText}>{sendErrorBanner}</Text>
            </View>
          )}

          <View style={{ flex: 1, position: 'relative' }}>
            <FlatList
              ref={flatListRef}
              data={threadRows}
              keyExtractor={(item) => item.id}
              style={{ flex: 1, backgroundColor: 'transparent' }}
              contentContainerStyle={{
                paddingHorizontal: 14,
                paddingTop: 12,
                paddingBottom: isKeyboardVisible ? 116 : Math.max(insets.bottom, 14) + 128,
              }}
              showsVerticalScrollIndicator={false}
              inverted={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              removeClippedSubviews={false}
              initialNumToRender={16}
              maxToRenderPerBatch={12}
              windowSize={11}
              onLayout={(e) => {
                const h = e.nativeEvent.layout.height;
                scrollMetricsRef.current.viewportHeight = h;
                if (h > 0) setViewportHeight(h);
                scheduleBottomScroll(false);
              }}
              onScrollBeginDrag={() => {
                cancelScheduledBottomScroll();
                isNearBottomRef.current = false;
              }}
              onScroll={(e) => {
                const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
                scrollMetricsRef.current = {
                  contentHeight: contentSize.height,
                  viewportHeight: layoutMeasurement.height,
                  offsetY: contentOffset.y,
                };
                const distanceFromBottom = Math.max(
                  0,
                  contentSize.height - contentOffset.y - layoutMeasurement.height
                );
                const nearBottom = distanceFromBottom <= 100;
                if (isAutoScrollingRef.current && !nearBottom) {
                  if (!identity.isFacebook) {
                    setScrollUiState((prev) => ({
                      convId: activeDbId,
                      showScrollToBottom: prev.convId === activeDbId ? prev.showScrollToBottom : false,
                      unreadWhileScrolled: prev.convId === activeDbId ? prev.unreadWhileScrolled : 0,
                      scrollY: contentOffset.y,
                    }));
                  }
                  return;
                }
                isAutoScrollingRef.current = false;
                isNearBottomRef.current = nearBottom;
                setScrollUiState((prev) => ({
                  convId: activeDbId,
                  showScrollToBottom: !nearBottom && threadRows.length > 0,
                  unreadWhileScrolled: nearBottom
                    ? 0
                    : prev.convId === activeDbId
                      ? prev.unreadWhileScrolled
                      : 0,
                  scrollY: !identity.isFacebook
                    ? contentOffset.y
                    : prev.convId === activeDbId
                      ? prev.scrollY
                      : 0,
                }));
              }}
              onScrollEndDrag={(e) => {
                const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
                const nearBottom =
                  contentSize.height - contentOffset.y - layoutMeasurement.height <= 100;
                isNearBottomRef.current = nearBottom;
                setScrollUiState((prev) => ({
                  convId: activeDbId,
                  showScrollToBottom: !nearBottom && threadRows.length > 0,
                  unreadWhileScrolled: nearBottom
                    ? 0
                    : prev.convId === activeDbId
                      ? prev.unreadWhileScrolled
                      : 0,
                  scrollY: prev.convId === activeDbId ? prev.scrollY : 0,
                }));
              }}
              scrollEventThrottle={32}
              onContentSizeChange={(_width, height) => {
                scrollMetricsRef.current.contentHeight = height;
                scheduleBottomScroll(false);
              }}
              ListHeaderComponent={
                !identity.isFacebook ? (
                  <View style={styles.instaPillWrap}>
                    <View
                      style={[
                        styles.instaPill,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.06)'
                            : 'rgba(0,0,0,0.04)',
                        },
                      ]}
                    >
                      <Ionicons name="logo-instagram" size={13} color="#E1306C" />
                      <Text
                        style={[
                          styles.instaPillText,
                          { color: isDark ? '#94A3B8' : '#64748B' },
                        ]}
                      >
                        Instagram Direct · {conversation?.accountName || 'InstaPilot'}
                      </Text>
                    </View>
                  </View>
                ) : undefined
              }
              ListEmptyComponent={
                messagesLoading ? (
                  <View style={styles.emptyWrap}>
                    <ActivityIndicator size="small" color="#7C5CFF" />
                    <Text
                      style={[
                        styles.emptyText,
                        { color: isDark ? '#ACA6BB' : '#696575' },
                      ]}
                    >
                      Loading message history...
                    </Text>
                  </View>
                ) : (
                  <View style={styles.emptyWrap}>
                    <Text
                      style={[
                        styles.emptyText,
                        { color: isDark ? '#ACA6BB' : '#696575' },
                      ]}
                    >
                      No messages in this conversation yet
                    </Text>
                  </View>
                )
              }
              renderItem={({ item }) => {
                if (item.type === 'date') {
                  return <DateSeparator dateInput={item.dateStr} />;
                }
                return (
                  <MessageBubble
                    message={item.message}
                    channel={channelKey}
                    isFirstInGroup={item.isFirstInGroup}
                    isLastInGroup={item.isLastInGroup}
                    scrollY={scrollY}
                    viewportHeight={viewportHeight}
                    onRetry={handleRetrySocialMessage}
                  />
                );
              }}
            />

            {showScrollToBottom && (
              <Pressable
                cssInterop={false}
                onPress={() => {
                  isNearBottomRef.current = true;
                  setScrollUiState((prev) => ({
                    ...prev,
                    convId: activeDbId,
                    showScrollToBottom: false,
                    unreadWhileScrolled: 0,
                  }));
                  scheduleBottomScroll(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  unreadWhileScrolled > 0
                    ? `Scroll to latest messages, ${unreadWhileScrolled} new`
                    : 'Scroll to latest messages'
                }
                style={({ pressed }) => [
                  styles.scrollBottomBtn,
                  {
                    bottom: (isKeyboardVisible ? 6 : Math.max(insets.bottom, 14)) + 124,
                    backgroundColor: colors.card,
                    borderWidth: isDark ? 0 : 1,
                    borderColor: colors.cardBorder,
                    opacity: pressed ? 0.8 : 1,
                  },
                  getPlatformCardShadow(isDark, 'sm'),
                ]}
              >
                {unreadWhileScrolled > 0 && (
                  <View style={styles.scrollUnreadBadge}>
                    <Text style={styles.scrollUnreadText}>
                      {unreadWhileScrolled > 99 ? '99+' : unreadWhileScrolled}
                    </Text>
                  </View>
                )}
                <Ionicons name="chevron-down" size={20} color={colors.textPrimary} />
              </Pressable>
            )}
          </View>

          {/* Floating Transparent-Backed Composer Overlay (matches ConversationScreen) */}
          <View pointerEvents="box-none" style={styles.floatingComposerOverlay}>
            <View style={styles.quickRepliesWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickRepliesScroll}
              >
                {QUICK_REPLIES.map((reply, i) => (
                  <Pressable
                    key={i}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setReplyText(reply);
                    }}
                    style={[
                      styles.quickReplyChip,
                      {
                        backgroundColor: colors.card,
                        borderWidth: 1,
                        borderColor: colors.cardBorder,
                      },
                      getPlatformCardShadow(isDark, 'sm'),
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickReplyText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {reply}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <ComposerOpenState
              channelLabel={identity.isFacebook ? 'Facebook' : 'Instagram'}
              value={replyText}
              isInternalNote={false}
              isSending={false}
              showTemplateAction={false}
              showInternalNoteAction={false}
              safeBottomInset={isKeyboardVisible ? 0 : insets.bottom}
              onChangeText={setReplyText}
              onSend={handleSendReply}
              onPressChannel={() => { }}
              onToggleInternalNote={() => { }}
            />
          </View>
        </KeyboardAvoidingView>

        {/* Contact Info Modal (triggered from ChatHeader profile tap) */}
        <Modal
          visible={showContactModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowContactModal(false)}
        >
          <View style={styles.contactModalBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setShowContactModal(false)}
            />
            <View
              style={[
                styles.contactCard,
                { backgroundColor: colors.card },
                getPlatformCardShadow(isDark, 'md'),
              ]}
            >
              <View style={styles.contactAvatarWrap}>
                {identity.avatarUrl ? (
                  <Image
                    source={{ uri: identity.avatarUrl }}
                    style={styles.contactAvatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.contactAvatarFallback,
                      { backgroundColor: colors.accentSoft },
                    ]}
                  >
                    <Text style={[styles.contactAvatarInitial, { color: colors.accent }]}>
                      {(identity.authorName.trim().charAt(0) || '?').toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={[styles.contactName, { color: colors.textPrimary }]} numberOfLines={1}>
                {identity.authorName}
              </Text>
              <Text style={[styles.contactHandle, { color: colors.textSecondary }]} numberOfLines={1}>
                {identity.isFacebook ? 'Messenger' : 'Instagram'} · {identity.authorHandle}
              </Text>
              {Boolean(conversation?.accountName) && (
                <Text style={[styles.contactAccount, { color: colors.textTertiary }]} numberOfLines={1}>
                  Connected Account: {conversation?.accountName}
                </Text>
              )}

              <Pressable
                onPress={() => setShowContactModal(false)}
                style={[styles.contactCloseBtn, { backgroundColor: colors.buttonPrimary }]}
              >
                <Text style={[styles.contactCloseText, { color: colors.buttonPrimaryForeground }]}>
                  Done
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </ChatThemeProvider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  errorBannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(244, 63, 94, 0.2)',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#f43f5e',
    fontWeight: '600',
    lineHeight: 16,
  },
  instaPillWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  instaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.card,
  },
  instaPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
  },
  scrollBottomBtn: {
    position: 'absolute',
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 8,
  },
  scrollUnreadBadge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#7C5CFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollUnreadText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  floatingComposerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  quickRepliesWrap: {
    paddingTop: 6,
    paddingBottom: 2,
    backgroundColor: 'transparent',
  },
  quickRepliesScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickReplyChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  contactModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  contactCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: HOME_RADIUS.large,
    padding: 22,
    alignItems: 'center',
  },
  contactAvatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
    marginBottom: 12,
  },
  contactAvatarImg: {
    width: '100%',
    height: '100%',
  },
  contactAvatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactAvatarInitial: {
    fontSize: 26,
    fontWeight: '800',
  },
  contactName: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  contactHandle: {
    fontSize: 13.5,
    marginBottom: 6,
  },
  contactAccount: {
    fontSize: 12,
    marginBottom: 16,
  },
  contactCloseBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.pill,
  },
  contactCloseText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
