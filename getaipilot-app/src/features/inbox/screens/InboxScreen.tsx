import React, { useCallback, useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  SectionList,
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
import { useTheme, getColors, getPlatformCardShadow, HOME_RADIUS } from '@/theme';
import { useAuthStore } from '@/core/store/authStore';
import { useNetwork } from '@/contexts/NetworkContext';
import { useChatbotScroll } from '@/components/chatbot';

import { inboxApi } from '../api/inboxApi';
import { useInboxWebSocket } from '../hooks/useInboxWebSocket';
import { ContactItem, NormalizedConversation, InboxChannel } from '../types';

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

  // Multi-Select Mode
  const [isSelectionMode, setIsSelectionMode] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Scroll to top pill state
  const [showScrollTopPill, setShowScrollTopPill] = useState<boolean>(false);
  const [controlsHeight, setControlsHeight] = useState<number>(155);
  const sectionListRef = useRef<SectionList>(null);

  // Realtime Global Inbox WebSocket Subscription
  const { isConnected: isWsConnected } = useInboxWebSocket();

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
    refetchInterval: isWsConnected ? 30000 : 10000,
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

      // 3. Status Filter (hide archived/resolved chats from active views unless RESOLVED filter is selected)
      if (filters.status === 'RESOLVED') {
        if (conv.status !== 'resolved') return false;
      } else {
        if (conv.status === 'resolved') return false;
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
        }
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
  const handleMarkAsRead = useCallback((item: NormalizedConversation) => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) => (c.id === item.id ? { ...c, unread_count: 0 } : c));
      }
    );
    inboxApi.markAsRead(item.id);
  }, [queryClient]);

  const handleAssignToMe = useCallback((item: NormalizedConversation) => {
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
  }, [queryClient, user?.id, user?.name]);

  const handleArchiveConversation = useCallback((item: NormalizedConversation) => {
    queryClient.setQueriesData<NormalizedConversation[]>(
      { queryKey: ['conversations'] },
      (old) => {
        if (!old) return old;
        return old.map((c) =>
          c.id === item.id ? { ...c, status: 'resolved' as const } : c
        );
      }
    );
    inboxApi.archiveConversation(item.id).catch(() => { });
  }, [queryClient]);

  const handleOpenConversation = useCallback((item: NormalizedConversation) => {
    router.push({
      pathname: '/inbox/[id]',
      params: { id: item.id, channel: item.channel },
    } as any);

    if (item.unread_count > 0) {
      requestAnimationFrame(() => {
        queryClient.setQueriesData<NormalizedConversation[]>(
          { queryKey: ['conversations'] },
          (old) => {
            if (!old) return old;
            return old.map((c) => (c.id === item.id ? { ...c, unread_count: 0 } : c));
          }
        );
        inboxApi.markAsRead(item.id);
      });
    }
  }, [queryClient, router]);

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
      router.push({
        pathname: '/inbox/[id]',
        params: { id: newConv.id, channel },
      } as any);
      refetch();
    } catch {
      router.push({
        pathname: '/inbox/[id]',
        params: { id: `conv_${contact.id}`, channel },
      } as any);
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
      const responder = list.getScrollResponder?.();
      if (responder?.scrollTo) {
        responder.scrollTo({ y: 0, animated: true });
      } else if (sections.length > 0 && (sections[0]?.data?.length ?? 0) > 0) {
        list.scrollToLocation({
          sectionIndex: 0,
          itemIndex: 0,
          viewPosition: 0,
          animated: true,
        });
      }
    } catch { }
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

          {/* Platform Channel Filter Chips */}
          <ChannelChips
            selectedChannel={selectedChannel}
            onSelectChannel={(channel) => {
              setSelectedChannel(channel);
              if (channel !== 'telegram') {
                setSelectedTelegramBot('all');
              }
            }}
            channelCounts={channelCounts}
            telegramBots={telegramBots}
            selectedTelegramBot={selectedTelegramBot}
            onSelectTelegramBot={setSelectedTelegramBot}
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
        </View>

        {/* Move to Top Button on Scroll */}
        {showScrollTopPill && (
          <Pressable
            cssInterop={false}
            onPress={handleScrollToTop}
            accessibilityRole="button"
            accessibilityLabel="Move to top"
            hitSlop={8}
            style={({ pressed }) => [
              styles.scrollTopCircleBtn,
              {
                top: controlsHeight + 10,
                backgroundColor: colors.buttonPrimary,
                borderWidth: 0,
                opacity: pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <ArrowUp size={18} color={colors.buttonPrimaryForeground} strokeWidth={2.5} />
          </Pressable>
        )}

        {/* Conversation List with Sticky Timeline Headers */}
        {isLoading && !conversations ? (
          <InboxSkeleton />
        ) : isError && !conversations ? (
          <View style={styles.emptyOuterWrap}>
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.card,
                  borderWidth: 0,
                },
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: colors.inbox.chipActiveBg },
                ]}
              >
                <RefreshCw size={24} color={colors.inbox.chipActiveText} strokeWidth={1.9} />
              </View>
              <Text
                style={[styles.emptySubtitle, { color: colors.textPrimary }]}
                maxFontSizeMultiplier={1.3}
              >
                Unable to load conversations. Please try again.
              </Text>
              <Pressable
                onPress={() => refetch()}
                style={({ pressed }) => [
                  styles.emptyCtaBtn,
                  { backgroundColor: colors.buttonPrimary, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text
                  style={[styles.emptyCtaText, { color: colors.buttonPrimaryForeground }]}
                  maxFontSizeMultiplier={1.3}
                >
                  Retry
                </Text>
              </Pressable>
            </View>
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
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            scrollEventThrottle={64}
            stickySectionHeadersEnabled={true}
            renderSectionHeader={({ section: { title } }) => (
              <SectionHeader title={title} />
            )}
            renderItem={({ item, index, section }) => (
              <ConversationRow
                conversation={item}
                onPress={handleOpenConversation}
                onAssignToMe={handleAssignToMe}
                onArchive={handleArchiveConversation}
                onMarkRead={handleMarkAsRead}
                onStartSelection={handleStartSelection}
                searchQuery={searchQuery}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIds.has(item.id)}
                onToggleSelect={handleToggleSelect}
                showUnassignedLabel={filters.status === 'UNASSIGNED'}
                showDivider={index < section.data.length - 1}
                isCompact={isCompactPhone}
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
              <View style={[styles.emptyOuterWrap, isCompactPhone && { paddingHorizontal: 12 }]}>
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: colors.card,
                      borderWidth: 0,
                    },
                    getPlatformCardShadow(isDark, 'sm'),
                  ]}
                >
                  <View
                    style={[
                      styles.emptyIconCircle,
                      { backgroundColor: colors.inbox.chipActiveBg },
                    ]}
                  >
                    <EmptyStateIcon
                      size={24}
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
                    style={({ pressed }) => [
                      styles.emptyCtaBtn,
                      {
                        backgroundColor: colors.buttonPrimary,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                    onPress={emptyConfig.onCta}
                    accessibilityRole="button"
                    accessibilityLabel={emptyConfig.ctaLabel}
                  >
                    <HugeiconsIcon
                      icon={Add01Icon}
                      size={16}
                      color={colors.buttonPrimaryForeground}
                      strokeWidth={2.2}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.emptyCtaText,
                        { color: colors.buttonPrimaryForeground },
                      ]}
                      maxFontSizeMultiplier={1.3}
                    >
                      {emptyConfig.ctaLabel}
                    </Text>
                  </Pressable>
                </View>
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
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  responsiveShell: {
    flex: 1,
    width: '100%',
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
  },
  emptyOuterWrap: {
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  emptyCard: {
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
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
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  scrollTopPill: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  scrollTopPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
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
