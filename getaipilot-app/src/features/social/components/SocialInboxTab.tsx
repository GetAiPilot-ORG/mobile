import {
  Ionicons
} from '@expo/vector-icons';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import * as Haptics from '@/utils/haptics';
import {
  useMemo,
  useRef,
  useState,
  useEffect,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../../core/api/client';
import {
  ChatHeader,
  ComposerOpenState,
  DateSeparator,
  MessageBubble,
} from '../../inbox/components';
import { ChatPlatform } from '../../inbox/theme/chatThemes';
import { ChatThemeProvider, ChatWallpaper } from '../../inbox/theme/ChatThemeContext';
import { NormalizedMessage } from '../../inbox/types';
import {
  SocialInboxConversationItem,
  SocialInboxMessageItem,
  SocialInboxReplyPayload,
} from '../types';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';


const QUICK_REPLIES = [
  'Thanks for reaching out! We are glad to help.',
  'Here is the link you requested: https://getaipilot.in',
  'Let us know if you need help with setup or onboarding.',
  'Could you please share your email or direct phone number?',
];

const resolveInboxAvatarUri = (conv: any): string | null => {
  if (!conv || typeof conv !== 'object') return null;
  const rawAvatarUri =
    conv.authorAvatar ||
    conv.author_avatar ||
    conv.profile_pic ||
    conv.profilePicture ||
    conv.profile_picture_url ||
    conv.avatar ||
    conv.participant?.profile_pic ||
    conv.sender?.profile_pic ||
    null;
  const rawHandle = String(conv.authorHandle || '').trim().replace(/^@/, '');
  const validHandle =
    rawHandle &&
    !rawHandle.toLowerCase().startsWith('instagram user') &&
    !rawHandle.toLowerCase().startsWith('facebook user') &&
    !/\s/.test(rawHandle)
      ? rawHandle
      : '';
  const isInstagram = String(conv.platform || '').toLowerCase().includes('instagram');
  if (typeof rawAvatarUri !== 'string' || !rawAvatarUri.trim()) {
    if (Platform.OS === 'web' && isInstagram && validHandle) {
      const bffBase = apiClient.getBaseUrl().replace(/\/$/, '');
      return `${bffBase}/mobile/v1/social/avatar-proxy?handle=${encodeURIComponent(validHandle)}`;
    }
    return null;
  }
  const bffBase = apiClient.getBaseUrl().replace(/\/$/, '');
  const isMetaCdn = /(?:cdninstagram\.com|fbcdn\.net|fbsbx\.com|instagram\.com)/i.test(rawAvatarUri);
  if (Platform.OS === 'web' && isMetaCdn) {
    const handleParam = isInstagram && validHandle ? `&handle=${encodeURIComponent(validHandle)}` : '';
    return `${bffBase}/mobile/v1/social/avatar-proxy?url=${encodeURIComponent(rawAvatarUri)}${handleParam}`;
  }
  if (rawAvatarUri.startsWith('/')) {
    return `${bffBase}${rawAvatarUri}`;
  }
  return rawAvatarUri;
};

const formatMessageTime = (dateStr?: string | null) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const diffHours = (now.getTime() - d.getTime()) / (1000 * 60 * 60);
    if (diffHours < 24 && d.getDate() === now.getDate()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

export interface SocialInboxTabProps {
  defaultPlatform?: 'all' | 'instagram' | 'facebook';
  hidePlatformFilter?: boolean;
}

export const SocialInboxTab: React.FC<SocialInboxTabProps> = ({
  defaultPlatform = 'all',
  hidePlatformFilter = false,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const messagesScrollRef = useRef<any>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Filter & Search states
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'instagram' | 'facebook'>(defaultPlatform);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNREAD' | 'REPLIED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected thread & reply state
  const [selectedConversation, setSelectedConversation] = useState<SocialInboxConversationItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendErrorBanner, setSendErrorBanner] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  // 1. Fetch Conversations from Upstream API
  const {
    data: conversations = [],
    isLoading: convsLoading,
    isRefetching: convsRefetching,
    refetch: refetchConversations,
  } = useQuery({
    queryKey: ['social', 'inbox', 'conversations'],
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; items: SocialInboxConversationItem[] }>(
        '/mobile/v1/social/inbox/conversations',
        { params: { limit: 50 } }
      );
      return Array.isArray(res?.items) ? res.items : [];
    },
  });

  // 2. Fetch Messages for selected conversation
  const {
    data: messages = [],
    isLoading: messagesLoading,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ['social', 'inbox', 'messages', selectedConversation?.databaseId],
    enabled: Boolean(selectedConversation?.databaseId),
    queryFn: async () => {
      if (!selectedConversation?.databaseId) return [];
      const res = await apiClient.get<{ success: boolean; messages: SocialInboxMessageItem[] }>(
        `/mobile/v1/social/inbox/conversations/${selectedConversation.databaseId}/messages`,
        { params: { limit: 50 } }
      );
      return Array.isArray(res?.messages) ? res.messages : [];
    },
  });

  // 3. Mark Conversation as Read Mutation
  const markReadMutation = useMutation({
    mutationFn: async (databaseId: string) => {
      return apiClient.post(`/mobile/v1/social/inbox/conversations/${databaseId}/read`, {});
    },
    onSuccess: (_, databaseId) => {
      queryClient.setQueryData(
        ['social', 'inbox', 'conversations'],
        (prev: SocialInboxConversationItem[] = []) =>
          prev.map((c) => (c.databaseId === databaseId ? { ...c, unread: false } : c))
      );
    },
  });

  // 4. Send Message / Reply Mutation
  const sendReplyMutation = useMutation({
    mutationFn: async (payload: SocialInboxReplyPayload) => {
      return apiClient.post<{
        success: boolean;
        error?: string;
        message?: string;
        replyId?: string;
      }>('/mobile/v1/social/inbox/reply', payload);
    },
    onSuccess: (res, variables) => {
      if (res?.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setReplyText('');
        setSendErrorBanner(null);

        // Optimistically append outbound message to current message list
        const newMsg: SocialInboxMessageItem = {
          id: res.replyId || `rep_${Date.now()}`,
          text: variables.text,
          createdAt: new Date().toISOString(),
          isSelf: true,
          status: 'sent',
        };

        queryClient.setQueryData(
          ['social', 'inbox', 'messages', variables.conversationDatabaseId],
          (prev: SocialInboxMessageItem[] = []) => [...prev, newMsg]
        );

        // Update replied & unread status in conversations list
        queryClient.setQueryData(
          ['social', 'inbox', 'conversations'],
          (prev: SocialInboxConversationItem[] = []) =>
            prev.map((c) =>
              c.databaseId === variables.conversationDatabaseId
                ? { ...c, replied: true, unread: false }
                : c
            )
        );

        // Scroll to bottom
        setTimeout(() => {
          messagesScrollRef.current?.scrollToEnd({ animated: true });
        }, 150);

        queryClient.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errMsg =
          res?.message ||
          res?.error ||
          'Message not sent: Outside 24-hour allowed window or messaging restrictions apply.';
        setSendErrorBanner(errMsg);
        Alert.alert('Delivery Notice', errMsg);
      }
    },
    onError: (err: any) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const errMsg = err?.message || 'Failed to send message. Please check your network connection.';
      setSendErrorBanner(errMsg);
      Alert.alert('Delivery Error', errMsg);
    },
  });

  // Handle open conversation
  const handleOpenConversation = (conv: SocialInboxConversationItem) => {
    Haptics.selectionAsync();
    setSelectedConversation(conv);
    setSendErrorBanner(null);
    if (conv.unread && conv.databaseId) {
      markReadMutation.mutate(conv.databaseId);
    }
  };

  // Handle Send click
  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedConversation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSendErrorBanner(null);

    const payload: SocialInboxReplyPayload = {
      platform: selectedConversation.platform || 'instagram',
      accountId: selectedConversation.accountId,
      commentId: selectedConversation.commentId || undefined,
      recipientId: selectedConversation.replyRecipientId || undefined,
      postId: selectedConversation.postId || null,
      text: replyText.trim(),
      conversationDatabaseId: selectedConversation.databaseId,
    };

    await sendReplyMutation.mutateAsync(payload);
  };

  // Filtered conversation list
  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      // Platform filter
      if (selectedPlatform !== 'all' && conv.platform !== selectedPlatform) {
        return false;
      }
      // Status filter
      if (statusFilter === 'UNREAD' && !conv.unread) {
        return false;
      }
      if (statusFilter === 'REPLIED' && !conv.replied) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const authorMatch = (conv.authorName || '').toLowerCase().includes(q);
        const handleMatch = (conv.authorHandle || '').toLowerCase().includes(q);
        const textMatch = (conv.text || '').toLowerCase().includes(q);
        const accountMatch = (conv.accountName || '').toLowerCase().includes(q);
        if (!authorMatch && !handleMatch && !textMatch && !accountMatch) {
          return false;
        }
      }
      return true;
    });
  }, [conversations, selectedPlatform, statusFilter, searchQuery]);

  // Metric counts
  const totalCount = conversations.length;
  const unreadCount = conversations.filter((c) => c.unread).length;
  const repliedCount = conversations.filter((c) => c.replied).length;

  return (
    <View style={styles.container}>
      {/* 1. Minimal Header + Refresh */}
      <View style={styles.headerTopRow}>
        <View style={styles.headerTitleRow}>
          <Text style={[styles.tabHeading, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            Social Inbox
          </Text>
          {unreadCount > 0 && (
            <View style={styles.unreadHeaderBadge}>
              <View style={styles.unreadHeaderDot} />
              <Text style={styles.unreadHeaderBadgeText}>{unreadCount} unread</Text>
            </View>
          )}
        </View>

        <Pressable
          cssInterop={false}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            refetchConversations();
          }}
          accessibilityRole="button"
          accessibilityLabel="Refresh inbox"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: isDark ? '#252230' : '#F5F3FB',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons
            name={convsRefetching ? 'sync' : 'refresh'}
            size={15}
            color={isDark ? '#E9E6F2' : '#6C55C5'}
          />
        </Pressable>
      </View>

      {/* 2. Compact Interactive Filter Stats (replaces duplicate stat boxes + status pills) */}
      <View style={styles.statsRow}>
        {[
          {
            key: 'ALL' as const,
            label: 'All',
            count: totalCount,
            accent: '#6C55C5',
            bgLight: '#F0EEF8',
            bgDark: 'rgba(108, 85, 197, 0.2)',
          },
          {
            key: 'UNREAD' as const,
            label: 'Unread',
            count: unreadCount,
            accent: '#F43F5E',
            bgLight: '#FFF1F2',
            bgDark: 'rgba(244, 63, 94, 0.16)',
          },
          {
            key: 'REPLIED' as const,
            label: 'Replied',
            count: repliedCount,
            accent: '#10B981',
            bgLight: '#ECFDF5',
            bgDark: 'rgba(16, 185, 129, 0.16)',
          },
        ].map((item) => {
          const active = statusFilter === item.key;
          return (
            <Pressable
              key={item.key}
              cssInterop={false}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setStatusFilter(item.key);
              }}
              style={({ pressed }) => [
                styles.statPill,
                {
                  backgroundColor: active
                    ? isDark
                      ? item.bgDark
                      : item.bgLight
                    : isDark
                      ? '#1C1A25'
                      : '#FFFFFF',
                  borderColor: active
                    ? item.accent
                    : isDark
                      ? '#252230'
                      : '#E9E6F2',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.statNum,
                  { color: active ? item.accent : isDark ? '#F5F3FB' : '#1C1A25' },
                ]}
              >
                {item.count}
              </Text>
              <Text
                style={[
                  styles.statLabel,
                  { color: active ? item.accent : isDark ? '#ACA6BB' : '#696575' },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 3. Capsule Search Bar */}
      <View
        style={[
          styles.searchInputBox,
          {
            backgroundColor: isDark ? '#1C1A25' : '#F5F3FB',
            borderColor: searchQuery ? '#6C55C5' : 'transparent',
          },
        ]}
      >
        <Ionicons name="search" size={15} color={isDark ? '#ACA6BB' : '#696575'} />
        <TextInput
          style={[styles.searchInput, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}
          placeholder="Search by username, handle or message..."
          placeholderTextColor={isDark ? '#696575' : '#ACA6BB'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {Boolean(searchQuery) && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={6}>
            <Ionicons name="close-circle" size={16} color={isDark ? '#ACA6BB' : '#696575'} />
          </Pressable>
        )}
      </View>

      {/* 4. Minimal Underline Platform Tabs */}
      {!hidePlatformFilter && (
        <View
          style={[
            styles.filterRowWrap,
            { borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : '#EFEDF6' },
          ]}
        >
          {[
            { id: 'all' as const, label: 'All Platforms', icon: 'chatbubbles-outline' as const, color: '#6C55C5' },
            { id: 'instagram' as const, label: 'Instagram', icon: 'logo-instagram' as const, color: '#EC4899' },
            { id: 'facebook' as const, label: 'Facebook', icon: 'logo-facebook' as const, color: '#1877F2' },
          ].map((tab) => {
            const active = selectedPlatform === tab.id;
            return (
              <Pressable
                key={tab.id}
                cssInterop={false}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedPlatform(tab.id);
                }}
                style={({ pressed }) => [
                  styles.platformUnderlineTab,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <View style={styles.platformTabInner}>
                  <Ionicons
                    name={tab.icon}
                    size={13}
                    color={active ? tab.color : isDark ? '#ACA6BB' : '#696575'}
                  />
                  <Text
                    style={[
                      styles.channelChipText,
                      {
                        color: active
                          ? isDark
                            ? '#FFFFFF'
                            : '#1C1A25'
                          : isDark
                            ? '#ACA6BB'
                            : '#696575',
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </View>
                {active && <View style={styles.platformUnderlineIndicator} />}
              </Pressable>
            );
          })}
        </View>
      )}

      {/* 4. Conversations List */}
      {convsLoading && conversations.length === 0 ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color="#6C55C5" />
          <Text style={[styles.loadingText, { color: isDark ? '#ACA6BB' : '#696575' }]}>
            Loading inbox conversations from social channels...
          </Text>
        </View>
      ) : filteredConversations.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: isDark ? '#1C1A25' : '#ffffff',
              borderColor: isDark ? '#252230' : '#E9E6F2',
            },
          ]}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={44} color={isDark ? '#696575' : '#E9E6F2'} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            No Conversations Found
          </Text>
          <Text style={[styles.emptyDesc, { color: isDark ? '#ACA6BB' : '#696575' }]}>
            {searchQuery
              ? `No messages matched "${searchQuery}".`
              : 'Direct messages and comments across connected accounts will appear here.'}
          </Text>
          {Boolean(searchQuery) && (
            <Pressable onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Text style={styles.clearSearchBtnText}>Clear Search</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.conversationsList,
            {
              backgroundColor: isDark ? '#1C1A25' : '#FFFFFF',
              borderColor: isDark ? '#252230' : '#E9E6F2',
            },
          ]}
        >
          {filteredConversations.map((conv, convIdx) => {
            const isInstagram = (conv.platform || '').toLowerCase().includes('instagram');
            const isGenericAuthor = !conv.authorName || conv.authorName.toLowerCase().startsWith('instagram user') || conv.authorName.toLowerCase().startsWith('facebook user');
            const hasValidHandle = conv.authorHandle && !conv.authorHandle.toLowerCase().startsWith('@instagram user') && !conv.authorHandle.toLowerCase().startsWith('@facebook user');

            let author = !isGenericAuthor ? conv.authorName! : (hasValidHandle ? conv.authorHandle!.replace(/^@/, '') : (isInstagram ? 'Instagram Contact' : 'Facebook Contact'));
            let handle = hasValidHandle ? conv.authorHandle! : `@${author.replace(/\s+/g, '_').toLowerCase()}`;
            const timeFormatted = formatMessageTime(conv.createdAt);
            const convKey = String(conv.id || conv.databaseId || author);
            const avatarUri = resolveInboxAvatarUri(conv);
            const showAvatarImg =
              typeof avatarUri === 'string' &&
              avatarUri.trim().length > 0 &&
              !failedAvatars[convKey];

            return (
              <Pressable
                cssInterop={false}
                key={conv.id || conv.databaseId}
                onPress={() => handleOpenConversation(conv)}
                style={({ pressed }) => [
                  styles.convCard,
                  {
                    borderTopWidth: convIdx > 0 ? 1 : 0,
                    borderTopColor: isDark ? '#252230' : '#F1EFF7',
                    backgroundColor: conv.unread
                      ? isDark
                        ? 'rgba(108, 85, 197, 0.06)'
                        : 'rgba(108, 85, 197, 0.025)'
                      : 'transparent',
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                {/* Avatar with understated platform icon */}
                <View style={styles.avatarContainer}>
                  <View
                    style={[
                      styles.avatarFallback,
                      {
                        backgroundColor: isDark ? '#252230' : '#F5F3FB',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarInitial,
                        { color: isDark ? '#E9E6F2' : '#6C55C5' },
                      ]}
                    >
                      {author.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  {showAvatarImg && (
                    <Image
                      source={{ uri: avatarUri }}
                      style={[styles.avatarImg, { position: 'absolute', top: 0, left: 0 }]}
                      onError={() => setFailedAvatars((prev) => ({ ...prev, [convKey]: true }))}
                    />
                  )}

                  <View
                    style={[
                      styles.platformBadgeWrap,
                      {
                        backgroundColor: isDark ? '#1C1A25' : '#FFFFFF',
                        borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
                      },
                    ]}
                  >
                    <Ionicons
                      name={isInstagram ? 'logo-instagram' : 'logo-facebook'}
                      size={10}
                      color={isInstagram ? '#EC4899' : '#1877F2'}
                    />
                  </View>
                </View>

                {/* Clean 3-line thread info */}
                <View style={styles.convDetailsCol}>
                  <View style={styles.convHeaderRow}>
                    <View style={styles.convNameGroup}>
                      <Text
                        style={[
                          styles.contactName,
                          { color: isDark ? '#F5F3FB' : '#1C1A25' },
                          conv.unread ? { fontWeight: '700' } : null,
                        ]}
                        numberOfLines={1}
                      >
                        {author}
                      </Text>
                      {conv.starred && (
                        <Ionicons name="star" size={11} color="#F59E0B" />
                      )}
                    </View>
                    <View style={styles.convTimeGroup}>
                      <Text
                        style={[
                          styles.convTimeText,
                          conv.unread && { color: '#6C55C5', fontWeight: '600' },
                        ]}
                      >
                        {timeFormatted}
                      </Text>
                      {conv.unread && <View style={styles.unreadDot} />}
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.previewText,
                      { color: isDark ? '#ACA6BB' : '#696575' },
                      conv.unread ? { color: isDark ? '#F5F3FB' : '#1C1A25', fontWeight: '500' } : null,
                    ]}
                    numberOfLines={1}
                  >
                    {conv.text || 'Direct message thread'}
                  </Text>

                  <View style={styles.convHandleRow}>
                    <Text
                      style={[
                        styles.convHandleText,
                        { color: isDark ? '#696575' : '#948EA5' },
                      ]}
                      numberOfLines={1}
                    >
                      {handle}
                      {conv.accountName ? ` · ${conv.accountName}` : ''}
                    </Text>
                    {!conv.unread && conv.replied && (
                      <View style={styles.repliedInline}>
                        <Ionicons name="checkmark-done" size={12} color="#10B981" />
                        <Text style={styles.repliedInlineText}>Replied</Text>
                      </View>
                    )}
                  </View>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={isDark ? '#696575' : '#ACA6BB'}
                  style={{ alignSelf: 'center' }}
                />
              </Pressable>
            );
          })}
        </View>
      )}
      {/* Conversation Thread / Direct Chat Modal (matches Unified Inbox Instagram/Messenger UI) */}
      <Modal
        visible={Boolean(selectedConversation)}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setSelectedConversation(null)}
      >
        {(() => {
          const isFb = (selectedConversation?.platform || '').toLowerCase() === 'facebook';
          const chatPlatform: ChatPlatform = isFb ? 'facebook' : 'instagram';
          const channelKey = isFb ? 'facebook' : 'instagram';

          const rawThread: SocialInboxMessageItem[] =
            messages.length > 0
              ? messages
              : selectedConversation?.text
              ? [
                  {
                    id: `initial_${selectedConversation.databaseId}`,
                    text: selectedConversation.text,
                    createdAt: selectedConversation.createdAt || new Date().toISOString(),
                    isSelf: false,
                    status: 'delivered',
                  },
                ]
              : [];

          const normalizedMsgs: NormalizedMessage[] = rawThread.map((msg, idx) => {
            const isOutbound = Boolean(msg.isSelf || msg.status === 'sent');
            return {
              id: msg.id || `social_msg_${idx}`,
              conversation_id: selectedConversation?.databaseId || '',
              channel: channelKey,
              direction: isOutbound ? 'outbound' : 'inbound',
              content: msg.text || (isOutbound ? 'Outbound reply' : 'Inbound message'),
              media: [],
              sender: {
                name: isOutbound ? 'You' : selectedConversation?.authorName || 'Contact',
                type: isOutbound ? 'agent' : 'contact',
              },
            ]}
          >
            <View style={styles.modalHeaderInfo}>
              {resolveInboxAvatarUri(selectedConversation) ? (
                <Image
                  source={{ uri: resolveInboxAvatarUri(selectedConversation)! }}
                  style={styles.modalAvatarImg}
                />
              ) : (
                <View
                  style={[
                    styles.avatarFallback,
                    {
                      width: 38,
                      height: 38,
                      borderRadius: HOME_RADIUS.pill,
                      backgroundColor:
                        (selectedConversation?.platform || '').toLowerCase() === 'instagram'
                          ? 'rgba(108, 85, 197, 0.16)'
                          : 'rgba(24, 119, 242, 0.16)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarInitial,
                      {
                        fontSize: 14,
                        color:
                          (selectedConversation?.platform || '').toLowerCase() === 'instagram'
                            ? '#6C55C5'
                            : '#1877f2',
                      },
                    ]}
                  >
                    {(selectedConversation?.authorName || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

          type ThreadRow =
            | { type: 'date'; id: string; dateStr: string }
            | {
                type: 'message';
                id: string;
                message: NormalizedMessage;
                isFirstInGroup: boolean;
                isLastInGroup: boolean;
              };

          const threadRows: ThreadRow[] = [];
          let lastDayKey = '';
          normalizedMsgs.forEach((msg, idx) => {
            const d = new Date(msg.created_at);
            const dayKey = !isNaN(d.getTime())
              ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
              : 'unknown';
            if (dayKey !== lastDayKey) {
              threadRows.push({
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
            const isFirstInGroup =
              !prev || !sameDayPrev || prev.direction !== msg.direction;
            const isLastInGroup =
              !next || !sameDayNext || next.direction !== msg.direction;

            threadRows.push({
              type: 'message',
              id: msg.id,
              message: msg,
              isFirstInGroup,
              isLastInGroup,
            });
          });

          return (
            <ChatThemeProvider platform={chatPlatform}>
              <View style={{ flex: 1 }}>
                <ChatWallpaper />
                <KeyboardAvoidingView
                  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                  style={{ flex: 1 }}
                >
                  <ChatHeader
                    name={selectedConversation?.authorName || 'Social Contact'}
                    phoneOrHandle={
                      selectedConversation?.authorHandle ||
                      (isFb ? '@facebook' : '@instagram')
                    }
                    safeTopInset={insets.top}
                    onBack={() => setSelectedConversation(null)}
                    onOpenOverflow={() => {}}
                  />

                  {Boolean(sendErrorBanner) && (
                    <View style={styles.errorBannerBox}>
                      <Ionicons name="alert-circle" size={16} color="#f43f5e" />
                      <Text style={styles.errorBannerText}>{sendErrorBanner}</Text>
                    </View>
                  )}

                  <FlatList
                    ref={messagesScrollRef}
                    data={threadRows}
                    keyExtractor={(item) => item.id}
                    style={{ flex: 1 }}
                    contentContainerStyle={{
                      paddingHorizontal: 14,
                      paddingTop: 12,
                      paddingBottom: Math.max(insets.bottom, 14) + 90,
                    }}
                    showsVerticalScrollIndicator={false}
                    keyboardDismissMode="on-drag"
                    keyboardShouldPersistTaps="handled"
                    onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
                    onScroll={(e) => {
                      if (!isFb) setScrollY(e.nativeEvent.contentOffset.y);
                    }}
                    scrollEventThrottle={32}
                    onContentSizeChange={() => {
                      try {
                        messagesScrollRef.current?.scrollToEnd({ animated: false });
                      } catch {}
                    }}
                    ListHeaderComponent={
                      !isFb ? (
                        <View style={{ alignItems: 'center', marginBottom: 12 }}>
                          <View
                            style={[
                              styles.threadMetaPill,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(255,255,255,0.06)'
                                  : 'rgba(0,0,0,0.04)',
                              },
                            ]}
                          >
                            <Ionicons name="logo-instagram" size={13} color="#E1306C" />
                            <Text style={styles.threadMetaText}>
                              Instagram Direct · {selectedConversation?.accountName || 'InstaPilot'}
                            </Text>
                          </View>
                        </View>
                      ) : undefined
                    }
                    ListEmptyComponent={
                      messagesLoading ? (
                        <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10 }}>
                          <ActivityIndicator size="small" color="#7C5CFF" />
                          <Text style={{ fontSize: 13, color: isDark ? '#ACA6BB' : '#696575' }}>
                            Loading message history...
                          </Text>
                        </View>
                      ) : (
                        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                          <Text style={{ fontSize: 13, color: isDark ? '#ACA6BB' : '#696575' }}>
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
                        />
                      );
                    }}
                  />

                  {/* Quick Suggestions Chips */}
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
                              backgroundColor: isDark ? '#1C1A25' : '#ffffff',
                              borderColor: isDark ? '#252230' : '#E9E6F2',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.quickReplyText,
                              { color: isDark ? '#F5F3FB' : '#696575' },
                            ]}
                          >
                            {reply}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>

                  <ComposerOpenState
                    channelLabel={isFb ? 'Messenger' : 'Instagram'}
                    value={replyText}
                    isInternalNote={false}
                    isSending={sendReplyMutation.isPending}
                    showTemplateAction={false}
                    safeBottomInset={isKeyboardVisible ? 0 : insets.bottom}
                    onChangeText={setReplyText}
                    onSend={handleSendReply}
                    onPressChannel={() => {}}
                    onToggleInternalNote={() => {}}
                  />
                </KeyboardAvoidingView>
              </View>
            </ChatThemeProvider>
          );
        })()}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tabHeading: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  unreadHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
  },
  unreadHeaderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F43F5E',
  },
  unreadHeaderBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F43F5E',
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  statNum: {
    fontSize: 15,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  filterRowWrap: {
    flexDirection: 'row',
    gap: 16,
    borderBottomWidth: 1,
  },
  platformUnderlineTab: {
    position: 'relative',
    paddingVertical: 6,
  },
  platformTabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  platformUnderlineIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#6C55C5',
  },
  channelChipText: {
    fontSize: 12.5,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
  },
  loadingCenter: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    gap: 10  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  clearSearchBtn: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(108, 85, 197, 0.1)',
  },
  clearSearchBtnText: {
    fontSize: 12,
    color: '#6C55C5',
    fontWeight: '700',
  },
  conversationsList: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 110,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  avatarContainer: {
    position: 'relative',
    width: 42,
    height: 42,
    flexShrink: 0,
  },
  avatarImg: {
    width: 42,
    height: 42,
    borderRadius: HOME_RADIUS.pill,
  },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontWeight: '700',
  },
  platformBadgeWrap: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  convDetailsCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  convHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  convNameGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  convTimeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  convTimeText: {
    fontSize: 11.5,
    color: '#948EA5',
  },
  convHandleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 1,
  },
  convHandleText: {
    fontSize: 11.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  repliedInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
  },
  repliedInlineText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
  },
  previewText: {
    fontSize: 13,
    lineHeight: 17,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#6C55C5',
  },
  unreadPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#f43f5e',
  },
  repliedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
  },
  repliedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  openPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
  },
  openPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#696575',
  },
  starredPill: {
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: 'rgba(234, 179, 8, 0.14)',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  modalHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalAvatarImg: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.pill,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 11,
    marginTop: 1,
  },
  modalHeaderBtn: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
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
  messagesContainer: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  threadMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.card,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    marginBottom: 8,
  },
  threadMetaText: {
    fontSize: 13,
    color: '#696575',
    fontWeight: '600',
  },
  sampleChatBubbleWrap: {
    marginVertical: 6,
  },
  bubbleWrap: {
    width: '100%',
    marginVertical: 2,
  },
  inboundWrap: {
    alignItems: 'flex-start',
  },
  outboundWrap: {
    alignItems: 'flex-end',
  },
  chatBubble: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: HOME_RADIUS.large,
  },
  inboundBubble: {
    borderTopLeftRadius: 4,
    borderWidth: 1,
  },
  outboundBubble: {
    backgroundColor: '#6C55C5',
    borderTopRightRadius: 4,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  bubbleTime: {
    fontSize: 10,
  },
  quickRepliesWrap: {
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  quickRepliesScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickReplyChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  replyInput: {
    flex: 1,
    borderRadius: HOME_RADIUS.large,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1,
    minHeight: 40,
    maxHeight: 96,
    fontSize: 14,
    textAlignVertical: 'center',
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
