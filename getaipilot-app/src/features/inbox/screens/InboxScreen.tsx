import React, { useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  SectionList,
  Modal,
  RefreshControl,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { Add01Icon } from '@/constants/icons';
import {
  ArrowUp,
  Inbox as InboxIcon,
  RefreshCw,
  Search,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react-native';

import { AppScreen } from '@/components/AppScreen';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { useAuthStore } from '@/core/store/authStore';
import { useNetwork } from '@/contexts/NetworkContext';
import { useChatbotScroll } from '@/components/chatbot';

import { inboxApi } from '../api/inboxApi';
import { useInboxWebSocket } from '../hooks/useInboxWebSocket';
import { ContactItem, NormalizedConversation, InboxChannel } from '../types';
import { ConversationScreen } from './ConversationScreen';

import {
  InboxHeader,
  InboxSearchBar,
  ActiveFilterChips,
  FilterState,
  ChannelChips,
  ChannelFilterId,
  ConversationRow,
  SectionHeader,
  FilterBottomSheet,
  NewChatBottomSheet,
  InboxSkeleton,
} from '../components';

export const InboxScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { isOnline } = useNetwork();
  const user = useAuthStore((s) => s.user);
  const isCompactPhone = windowWidth < 360;

  // Floating tab bar height (64) + floating bottom offset + 20px clearance
  const listBottomPadding = Math.max(insets.bottom + 24, 38) + 64 + 20;

  // Chatbot auto-hide scroll listener
  const { onScroll: onChatbotScroll } = useChatbotScroll();

  // Filters State
  const [selectedChannel, setSelectedChannel] = useState<ChannelFilterId>('all');
  const [selectedTelegramBot, setSelectedTelegramBot] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filters, setFilters] = useState<FilterState>({
    status: 'ALL',
    dateRange: 'ALL',
    assigneeId: 'ALL',
    assigneeName: undefined,
  });

  // Modals & Active Conversation
  const [showFilterSheet, setShowFilterSheet] = useState<boolean>(false);
  const [showNewChatSheet, setShowNewChatSheet] = useState<boolean>(false);
  const [activeConversation, setActiveConversation] =
    useState<NormalizedConversation | null>(null);

  // Multi-Select Mode
  const [isSelectionMode, setIsSelectionMode] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Scroll to top pill state
  const [showScrollTopPill, setShowScrollTopPill] = useState<boolean>(false);
  const [controlsHeight, setControlsHeight] = useState<number>(155);
  const sectionListRef = useRef<SectionList>(null);

  // Realtime Global Inbox WebSocket Subscription
  useInboxWebSocket();

  // ── Queries ────────────────────────────────────────────────────────────────
  const {
    data: conversations,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['conversations', user?.id || 'guest', searchQuery],
    queryFn: () => inboxApi.getConversations('all', 'all', searchQuery),
    staleTime: 45000,
  });

  const { data: contacts, isLoading: isLoadingContacts } = useQuery({
    queryKey: ['inbox_contacts', user?.id || 'guest'],
    queryFn: () => inboxApi.getContacts(),
    staleTime: 30000,
  });

  const { data: teamMembers } = useQuery({
    queryKey: ['inbox_team_members', user?.organizationId],
    queryFn: () => inboxApi.getTeamMembers(),
    staleTime: 60000,
  });

  const { data: templates } = useQuery({
    queryKey: ['inbox_templates', user?.organizationId],
    queryFn: () => inboxApi.getTemplates(),
    staleTime: 60000,
  });

  const convList = useMemo(() => conversations || [], [conversations]);

  // Channel counts
  const channelCounts = useMemo(() => {
    const counts = { all: convList.length, whatsapp: 0, telegram: 0, instagram: 0, facebook: 0 };
    convList.forEach((c) => {
      if (c.channel === 'whatsapp') counts.whatsapp++;
      else if (c.channel === 'telegram') counts.telegram++;
      else if (c.channel === 'instagram') counts.instagram++;
      else if (c.channel === 'facebook') counts.facebook++;
    });
    return counts;
  }, [convList]);

  // Telegram chatbots distinct list
  const telegramBots = useMemo(() => {
    const botsMap = new Map<string, { id: string; name: string; count: number }>();
    convList.forEach((c) => {
      if (c.channel === 'telegram' && c.bot_name) {
        const key = c.bot_id || c.bot_name;
        if (!botsMap.has(key)) {
          botsMap.set(key, { id: key, name: c.bot_name, count: 0 });
        }
        botsMap.get(key)!.count++;
      }
    });
    return Array.from(botsMap.values());
  }, [convList]);

  // Filter conversations based on Channel, Telegram bot, and Advanced Filters
  const filteredConversations = useMemo(() => {
    return convList.filter((conv) => {
      // 1. Channel Filter
      if (selectedChannel !== 'all' && conv.channel !== selectedChannel) {
        return false;
      }

      // 2. Telegram Bot Sub-filter
      if (selectedChannel === 'telegram' && selectedTelegramBot !== 'all') {
        const matchBot =
          conv.bot_id === selectedTelegramBot || conv.bot_name === selectedTelegramBot;
        if (!matchBot) return false;
      }

      // 3. Status Filter
      if (filters.status === 'UNASSIGNED') {
        if (conv.assigned_to || conv.assigned_agent_name) return false;
      } else if (filters.status === 'MINE') {
        const myName = user?.name || user?.email?.split('@')[0] || '';
        const myId = user?.id || '';
        const isAssignedToMe =
          (conv.assigned_to && (conv.assigned_to === myName || conv.assigned_to === myId)) ||
          (conv.assigned_agent_name && conv.assigned_agent_name === myName);
        if (!isAssignedToMe) return false;
      } else if (filters.status === 'BOT_ACTIVE') {
        if (conv.bot_enabled === false || conv.bot_paused) return false;
      } else if (filters.status === 'UNREAD') {
        if ((conv.unread_count || 0) <= 0) return false;
      } else if (filters.status === 'RESOLVED') {
        if (conv.status !== 'resolved') return false;
      }

      // 4. Date Range Filter
      if (filters.dateRange !== 'ALL' && conv.last_message.created_at) {
        const msgDate = new Date(conv.last_message.created_at);
        const now = new Date();
        const diffMs = now.getTime() - msgDate.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);

        if (filters.dateRange === 'TODAY' && diffHours > 24) return false;
        if (filters.dateRange === 'WEEK' && diffHours > 24 * 7) return false;
        if (filters.dateRange === 'MONTH' && diffHours > 24 * 30) return false;
      }

      // 5. Specific Assignee Filter
      if (filters.assigneeId !== 'ALL') {
        if (
          conv.assigned_agent_id !== filters.assigneeId &&
          conv.assigned_to !== filters.assigneeId
        ) {
          return false;
        }
      }

      return true;
    });
  }, [convList, selectedChannel, selectedTelegramBot, filters, user]);

  // Section Grouping: PINNED, TODAY, YESTERDAY, THIS WEEK, EARLIER
  const sections = useMemo(() => {
    const pinned: NormalizedConversation[] = [];
    const today: NormalizedConversation[] = [];
    const yesterday: NormalizedConversation[] = [];
    const thisWeek: NormalizedConversation[] = [];
    const earlier: NormalizedConversation[] = [];

    const now = new Date();
    const isSameDay = (d1: Date, d2: Date) =>
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear();

    const yestDate = new Date(now);
    yestDate.setDate(now.getDate() - 1);

    const startOfWeek = new Date(now);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(now.getDate() - 6);

    filteredConversations.forEach((conv) => {
      if (conv.metadata?.pinned) {
        pinned.push(conv);
        return;
      }

      const date = new Date(conv.last_message.created_at);
      if (isNaN(date.getTime()) || isSameDay(date, now)) {
        today.push(conv);
      } else if (isSameDay(date, yestDate)) {
        yesterday.push(conv);
      } else if (date >= startOfWeek) {
        thisWeek.push(conv);
      } else {
        earlier.push(conv);
      }
    });

    const result: Array<{ title: string; data: NormalizedConversation[] }> = [];
    if (pinned.length > 0) result.push({ title: 'Pinned', data: pinned });
    if (today.length > 0) result.push({ title: 'Today', data: today });
    if (yesterday.length > 0) result.push({ title: 'Yesterday', data: yesterday });
    if (thisWeek.length > 0) result.push({ title: 'This week', data: thisWeek });
    if (earlier.length > 0) result.push({ title: 'Earlier', data: earlier });

    return result;
  }, [filteredConversations]);

  const unreadTotal = useMemo(
    () => convList.reduce((sum, c) => sum + (c.unread_count || 0), 0),
    [convList]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.status !== 'ALL') count++;
    if (filters.dateRange !== 'ALL') count++;
    if (filters.assigneeId !== 'ALL') count++;
    return count;
  }, [filters]);

  // ── Conversation Handlers ──────────────────────────────────────────────────
  const handleMarkAsRead = (item: NormalizedConversation) => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) => (c.id === item.id ? { ...c, unread_count: 0 } : c));
      }
    );
    inboxApi.markAsRead(item.id);
  };

  const handleAssignToMe = (item: NormalizedConversation) => {
    inboxApi.assignAgent(item.id, user?.id || null, user?.name || null);
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) =>
          c.id === item.id
            ? { ...c, assigned_to: user?.id, assigned_agent_name: user?.name }
            : c
        );
      }
    );
  };

  const handleArchiveConversation = (item: NormalizedConversation) => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) =>
          c.id === item.id ? { ...c, status: 'resolved' as const } : c
        );
      }
    );
  };

  const handleOpenConversation = (item: NormalizedConversation) => {
    // 1. Optimistically clear unread_count in cache
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) => (c.id === item.id ? { ...c, unread_count: 0 } : c));
      }
    );

    setActiveConversation({ ...item, unread_count: 0 });

    if (item.unread_count > 0) {
      inboxApi.markAsRead(item.id);
    }
  };

  const handleStartChatWithContact = async (
    contact: ContactItem,
    channel: InboxChannel,
    _initialMessage?: string
  ) => {
    setShowNewChatSheet(false);
    try {
      const res = await inboxApi.startConversation(contact.id);
      const newConv: NormalizedConversation = {
        id: res.id,
        organization_id: user?.organizationId || '',
        contact: {
          name: contact.name || contact.custom_name || contact.phone,
          handle_or_phone: contact.phone || contact.wa_id || '',
        },
        channel,
        last_message: {
          content: 'Conversation started',
          created_at: new Date().toISOString(),
          direction: 'inbound',
        },
        unread_count: 0,
        status: 'active',
        bot_enabled: true,
      };
      setActiveConversation(newConv);
      refetch();
    } catch {
      const fallbackConv: NormalizedConversation = {
        id: `conv_${contact.id}`,
        organization_id: user?.organizationId || '',
        contact: {
          name: contact.name || contact.custom_name || contact.phone,
          handle_or_phone: contact.phone || contact.wa_id || '',
        },
        channel,
        last_message: {
          content: 'Conversation started',
          created_at: new Date().toISOString(),
          direction: 'inbound',
        },
        unread_count: 0,
        status: 'active',
        bot_enabled: true,
      };
      setActiveConversation(fallbackConv);
    }
  };

  // ── Multi-Select Batch Actions ─────────────────────────────────────────────
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (next.size === 0) setIsSelectionMode(false);
      return next;
    });
  };

  const handleStartSelection = (id: string) => {
    setIsSelectionMode(true);
    setSelectedIds(new Set([id]));
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleBatchMarkRead = () => {
    selectedIds.forEach((id) => inboxApi.markAsRead(id));
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) => (selectedIds.has(c.id) ? { ...c, unread_count: 0 } : c));
      }
    );
    handleCancelSelection();
  };

  const handleBatchAssign = () => {
    selectedIds.forEach((id) =>
      inboxApi.assignAgent(id, user?.id || null, user?.name || null)
    );
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) =>
          selectedIds.has(c.id)
            ? { ...c, assigned_to: user?.id, assigned_agent_name: user?.name }
            : c
        );
      }
    );
    handleCancelSelection();
  };

  const handleBatchResolve = () => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) =>
          selectedIds.has(c.id) ? { ...c, status: 'resolved' as const } : c
        );
      }
    );
    handleCancelSelection();
  };

  const handleBatchDelete = () => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.filter((c) => !selectedIds.has(c.id));
      }
    );
    handleCancelSelection();
  };

  const handleScrollToTop = () => {
    const list = sectionListRef.current;
    if (!list) return;
    try {
      if (sections.length > 0 && (sections[0]?.data?.length ?? 0) > 0) {
        list.scrollToLocation({
          sectionIndex: 0,
          itemIndex: 0,
          viewPosition: 0,
          animated: true,
        });
      } else {
        list.getScrollResponder()?.scrollTo({ y: 0, animated: true });
      }
    } catch {
      list.getScrollResponder()?.scrollTo({ y: 0, animated: true });
    }
    setShowScrollTopPill(false);
  };

  const getEmptyStateConfig = () => {
    if (searchQuery.trim().length > 0) {
      return {
        icon: Search,
        message: `No conversations match "${searchQuery.trim()}".`,
        ctaLabel: 'Start a chat',
        onCta: () => setShowNewChatSheet(true),
      };
    }
    if (activeFilterCount > 0) {
      return {
        icon: SlidersHorizontal,
        message: 'No conversations match your active filters.',
        ctaLabel: 'Start a chat',
        onCta: () => setShowNewChatSheet(true),
      };
    }
    if (selectedChannel !== 'all') {
      const channelLabelMap: Record<string, string> = {
        whatsapp: 'WhatsApp',
        telegram: 'Telegram',
        instagram: 'InstaPilot',
        facebook: 'Facebook',
      };
      const chLabel = channelLabelMap[selectedChannel] || selectedChannel;
      return {
        icon: InboxIcon,
        message: `No ${chLabel} conversations yet.`,
        ctaLabel: 'Connect a channel',
        onCta: () => router.push('/(tabs)/communication' as any),
      };
    }
    return {
      icon: InboxIcon,
      message: 'Messages from WhatsApp, Telegram, and Instagram appear here.',
      ctaLabel: 'Connect a channel',
      onCta: () => router.push('/(tabs)/communication' as any),
    };
  };

  const emptyConfig = getEmptyStateConfig();
  const EmptyStateIcon = emptyConfig.icon;

  return (
    <AppScreen safeArea={true} backgroundColor={colors.inbox.pageBg}>
      <View style={styles.responsiveShell}>
        <View
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 0 && Math.abs(h - controlsHeight) > 2) {
              setControlsHeight(h);
            }
          }}
        >
          {/* Offline Notice Banner */}
          {!isOnline && (
            <View style={styles.offlineBanner}>
              <WifiOff size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 6 }} />
              <Text style={styles.offlineText} numberOfLines={2}>
                Offline mode. Reconnecting to live inbox...
              </Text>
            </View>
          )}

          {/* Upgraded Header with Title, Unread Count & Multi-Select Bar */}
          <InboxHeader
            unreadTotal={unreadTotal}
            onNewChat={() => setShowNewChatSheet(true)}
            isSelectionMode={isSelectionMode}
            selectedCount={selectedIds.size}
            onCancelSelection={handleCancelSelection}
            onBatchMarkRead={handleBatchMarkRead}
            onBatchAssign={handleBatchAssign}
            onBatchResolve={handleBatchResolve}
            onBatchDelete={handleBatchDelete}
          />

          {/* Upgraded Search Bar with Clear Button & Filter Button */}
          <InboxSearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            onOpenFilterSheet={() => setShowFilterSheet(true)}
            activeFilterCount={activeFilterCount}
          />

          {/* Removable Active Filter Chips */}
          <ActiveFilterChips
            filters={filters}
            onRemoveStatus={() => setFilters((f) => ({ ...f, status: 'ALL' }))}
            onRemoveDateRange={() => setFilters((f) => ({ ...f, dateRange: 'ALL' }))}
            onRemoveAssignee={() =>
              setFilters((f) => ({ ...f, assigneeId: 'ALL', assigneeName: undefined }))
            }
            onClearAll={() =>
              setFilters({
                status: 'ALL',
                dateRange: 'ALL',
                assigneeId: 'ALL',
                assigneeName: undefined,
              })
            }
          />

      {/* "New messages" Pill on Scroll */}
      {showScrollTopPill && (
        <Pressable
          onPress={handleScrollToTop}
          style={[
            styles.scrollTopPill,
            {
              backgroundColor: colors.accent,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          <ArrowUp size={13} color="#FFFFFF" strokeWidth={2.5} style={{ marginRight: 4 }} />
          <Text style={styles.scrollTopPillText}>New messages</Text>
        </Pressable>
      )}

      {/* Conversation List with Sticky Timeline Headers */}
      {isLoading && !conversations ? (
        <InboxSkeleton />
      ) : isError && !conversations ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <RefreshCw size={28} color={colors.inbox.purplePrimary} strokeWidth={1.8} />
          </View>
          <Text
            style={[styles.emptySubtitle, { color: colors.textPrimary }]}
            maxFontSizeMultiplier={1.3}
          >
            Unable to load conversations. Please try again.
          </Text>
          <Pressable
            style={[
              styles.scrollTopCircleBtn,
              {
                top: controlsHeight + 10,
                backgroundColor: colors.buttonPrimary,
                borderWidth: isDark ? 0 : 1,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <ArrowUp size={18} color={colors.buttonPrimaryForeground} strokeWidth={2.5} />
          </TouchableOpacity>
        )}

        {/* Conversation List with Sticky Timeline Headers */}
        {isLoading && !conversations ? (
          <InboxSkeleton />
        ) : isError && !conversations ? (
          <View style={[styles.emptyContainer, isCompactPhone && { paddingHorizontal: 20 }]}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: colors.inbox.chipActiveBg },
              ]}
            >
              <RefreshCw size={24} color={colors.inbox.chipActiveText} strokeWidth={2} />
            </View>
            <Text
              style={[styles.emptySubtitle, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.3}
            >
              Unable to load conversations. Please try again.
            </Text>
          </Pressable>
        </View>
      ) : (
        <SectionList
          ref={sectionListRef}
          style={{ flex: 1, backgroundColor: colors.inbox.pageBg }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: listBottomPadding }}
          onScroll={(e) => {
            onChatbotScroll(e);
            const offsetY = e.nativeEvent.contentOffset.y;
            if (offsetY > 300 && !showScrollTopPill) {
              // Can show pill if new items arrived
            } else if (offsetY <= 100 && showScrollTopPill) {
              setShowScrollTopPill(false);
            }
          }}
          scrollEventThrottle={16}
          stickySectionHeadersEnabled={true}
          renderSectionHeader={({ section: { title } }) => (
            <SectionHeader title={title} />
          )}
          renderItem={({ item, index, section }) => (
            <ConversationRow
              conversation={item}
              onPress={() => handleOpenConversation(item)}
              onAssignToMe={handleAssignToMe}
              onArchive={handleArchiveConversation}
              onMarkRead={handleMarkAsRead}
              onStartSelection={handleStartSelection}
              searchQuery={searchQuery}
              isSelectionMode={isSelectionMode}
              isSelected={selectedIds.has(item.id)}
              onToggleSelect={() => handleToggleSelect(item.id)}
              showUnassignedLabel={filters.status === 'UNASSIGNED'}
              showDivider={index < section.data.length - 1}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.inbox.purplePrimary}
              colors={[colors.inbox.purplePrimary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconWrap}>
                <EmptyStateIcon
                  size={28}
                  color={colors.inbox.purplePrimary}
                  strokeWidth={1.8}
                />
              </View>
              <Text
                style={[styles.emptyCtaText, { color: colors.inbox.purplePrimaryText }]}
                maxFontSizeMultiplier={1.3}
              >
                Retry
              </Text>
            </Pressable>
          </View>
        ) : (
          <SectionList
            ref={sectionListRef}
            style={{ flex: 1, backgroundColor: colors.inbox.pageBg }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            sections={sections}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: listBottomPadding }}
            onScroll={(e) => {
              onChatbotScroll(e);
              const offsetY = e.nativeEvent.contentOffset.y;
              if (offsetY > 280 && !showScrollTopPill) {
                setShowScrollTopPill(true);
              } else if (offsetY <= 100 && showScrollTopPill) {
                setShowScrollTopPill(false);
              }
            }}
            onScrollToIndexFailed={() => {
              sectionListRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true });
            }}
            removeClippedSubviews={Platform.OS === 'android'}
            initialNumToRender={14}
            maxToRenderPerBatch={12}
            windowSize={9}
            scrollEventThrottle={16}
            stickySectionHeadersEnabled={true}
            renderSectionHeader={({ section: { title } }) => (
              <SectionHeader title={title} />
            )}
            renderItem={({ item, index, section }) => (
              <ConversationRow
                conversation={item}
                onPress={() => handleOpenConversation(item)}
                onAssignToMe={handleAssignToMe}
                onArchive={handleArchiveConversation}
                onMarkRead={handleMarkAsRead}
                onStartSelection={handleStartSelection}
                searchQuery={searchQuery}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIds.has(item.id)}
                onToggleSelect={() => handleToggleSelect(item.id)}
                showUnassignedLabel={filters.status === 'UNASSIGNED'}
                showDivider={index < section.data.length - 1}
              />
            )}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => {
                  refetch();
                }}
                tintColor={colors.inbox.purplePrimary}
                colors={[colors.inbox.purplePrimary]}
              />
            }
            ListEmptyComponent={
              <View style={[styles.emptyContainer, isCompactPhone && { paddingHorizontal: 20 }]}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: colors.inbox.chipActiveBg },
                  ]}
                >
                  <EmptyStateIcon
                    size={26}
                    color={colors.inbox.chipActiveText}
                    strokeWidth={1.9}
                  />
                </View>
                <Text
                  style={[styles.emptySubtitle, { color: colors.textSecondary }]}
                  maxFontSizeMultiplier={1.3}
                >
                  {emptyConfig.message}
                </Text>

                <Pressable
                  style={[
                    styles.emptyCtaBtn,
                    { backgroundColor: colors.inbox.purplePrimary },
                  ]}
                  onPress={emptyConfig.onCta}
                  accessibilityRole="button"
                  accessibilityLabel={emptyConfig.ctaLabel}
                >
                  <HugeiconsIcon
                    icon={Add01Icon}
                    size={16}
                    color={colors.inbox.purplePrimaryText}
                    strokeWidth={2.2}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.emptyCtaText,
                      { color: colors.inbox.purplePrimaryText },
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {emptyConfig.ctaLabel}
                  </Text>
                </Pressable>
              </View>
            }
          />
        )}
      </View>

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        visible={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        currentFilters={filters}
        onApplyFilters={setFilters}
        teamMembers={teamMembers}
      />

      {/* New Chat Bottom Sheet */}
      <NewChatBottomSheet
        visible={showNewChatSheet}
        onClose={() => setShowNewChatSheet(false)}
        contacts={contacts || []}
        isLoadingContacts={isLoadingContacts}
        onStartChat={handleStartChatWithContact}
        templates={templates || []}
      />

      {/* Fullscreen WhatsApp / Live Conversation Modal */}
      <Modal
        visible={!!activeConversation}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setActiveConversation(null)}
      >
        {activeConversation && (
          <ConversationScreen
            conversation={activeConversation}
            onBack={() => setActiveConversation(null)}
          />
        )}
      </Modal>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  responsiveShell: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  offlineBanner: {
    backgroundColor: '#EF4444',
    paddingVertical: 6,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollTopCircleBtn: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 99,
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 4,
  },
  emptyContainer: {
    paddingHorizontal: 32,
    paddingVertical: 56,
    alignItems: 'center',
  },
  emptyIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.card,
  },
  emptyCtaText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

export default InboxScreen;
