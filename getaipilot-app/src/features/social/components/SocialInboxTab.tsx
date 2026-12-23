import { Ionicons } from '@expo/vector-icons';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Facebook01Icon,
  InstagramIcon,
} from '@/constants/icons';
import { Inbox as InboxIcon } from 'lucide-react-native';
import { apiClient } from '../../../core/api/client';
import {
  ConversationRow,
  InboxSearchBar,
  InboxSkeleton,
  SectionHeader,
} from '../../inbox/components';
import { useInboxWebSocket } from '../../inbox/hooks/useInboxWebSocket';
import { NormalizedConversation } from '../../inbox/types';
import { SocialInboxConversationItem } from '../types';
import { resolveInboxAuthorIdentity } from '../utils/inboxHelpers';
import { useTheme, getColors, getPlatformCardShadow, HOME_RADIUS } from '@/theme';

export interface SocialInboxTabProps {
  defaultPlatform?: 'all' | 'instagram' | 'facebook';
  hidePlatformFilter?: boolean;
  hideHeader?: boolean;
  onUnreadCountChange?: (count: number) => void;
}

export const SocialInboxTab: React.FC<SocialInboxTabProps> = ({
  defaultPlatform = 'all',
  hidePlatformFilter = false,
  hideHeader = false,
  onUnreadCountChange,
}) => {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  // Filter & Search states
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'instagram' | 'facebook'>(defaultPlatform);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNREAD' | 'REPLIED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  // Live updates for incoming Instagram/Facebook DMs & comments
  const { isConnected: isWsConnected } = useInboxWebSocket();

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
    refetchInterval: isWsConnected ? 30000 : 10000,
  });

  // 2. Mark Conversation as Read Mutation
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

  // Navigate to full SocialConversationScreen (matches Unified Inbox /inbox/[id])
  const handleOpenConversation = (conv: SocialInboxConversationItem) => {
    Haptics.selectionAsync();
    if (conv.unread && conv.databaseId) {
      markReadMutation.mutate(conv.databaseId);
    }
    const identity = resolveInboxAuthorIdentity(conv);
    const convId = String(conv.databaseId || conv.id);
    router.push({
      pathname: '/products/social/inbox/[id]',
      params: {
        id: convId,
        platform: conv.platform || 'instagram',
        accountId: conv.accountId || '',
        accountName: conv.accountName || '',
        commentId: conv.commentId || '',
        replyRecipientId: conv.replyRecipientId || '',
        postId: conv.postId || '',
        authorName: identity.authorName,
        authorHandle: identity.authorHandle,
        avatarUrl: identity.avatarUrl || '',
      },
    } as any);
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
  const igCount = conversations.filter((c) =>
    (c.platform || '').toLowerCase().includes('instagram')
  ).length;
  const fbCount = conversations.filter((c) =>
    (c.platform || '').toLowerCase().includes('facebook')
  ).length;

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  // Group filtered conversations into Unified Inbox date sections (Today, Yesterday, This week, Earlier)
  const normalizedSections = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const weekAgo = startOfToday - 6 * 86400000;

    const groups: Record<string, Array<{ raw: SocialInboxConversationItem; normalized: NormalizedConversation }>> = {
      Today: [],
      Yesterday: [],
      'This week': [],
      Earlier: [],
    };

    for (const conv of filteredConversations) {
      const identity = resolveInboxAuthorIdentity(conv);

      const normalized: NormalizedConversation = {
        id: String(conv.databaseId || conv.id),
        organization_id: '',
        contact: {
          name: identity.authorName,
          handle_or_phone: identity.authorHandle,
          avatar_url: identity.avatarUrl || undefined,
        },
        channel: identity.isFacebook ? 'facebook' : 'instagram',
        last_message: {
          content: conv.text || 'Direct message thread',
          created_at: conv.createdAt || new Date().toISOString(),
          direction: conv.replied ? 'outbound' : 'inbound',
        },
        unread_count: conv.unread ? 1 : 0,
        bot_enabled: false,
        status: conv.replied ? 'resolved' : 'active',
      };

      const t = new Date(normalized.last_message.created_at).getTime();
      if (isNaN(t) || t < weekAgo) {
        groups.Earlier.push({ raw: conv, normalized });
      } else if (t >= startOfToday) {
        groups.Today.push({ raw: conv, normalized });
      } else if (t >= startOfYesterday) {
        groups.Yesterday.push({ raw: conv, normalized });
      } else {
        groups['This week'].push({ raw: conv, normalized });
      }
    }

    const order = ['Today', 'Yesterday', 'This week', 'Earlier'];
    return order
      .filter((title) => groups[title].length > 0)
      .map((title) => ({ title, items: groups[title] }));
  }, [filteredConversations]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.inbox.pageBg },
        hideHeader && { paddingTop: 4 },
      ]}
    >
      {/* 1. Unified Inbox Header (hidden when parent screen renders AppTopBar) */}
      {!hideHeader && (
        <View style={styles.headerContainer}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              Inbox
            </Text>
            {unreadCount > 0 && (
              <View
                style={[
                  styles.totalUnreadBadge,
                  { backgroundColor: colors.inbox.chipActiveBg },
                ]}
              >
                <Text
                  style={[
                    styles.totalUnreadText,
                    { color: colors.inbox.chipActiveText },
                  ]}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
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
            accessibilityLabel="Refresh social inbox"
            style={({ pressed }) => [
              styles.refreshPillBtn,
              {
                backgroundColor: colors.card,
                opacity: pressed ? 0.78 : 1,
              },
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <Ionicons
              name={convsRefetching ? 'sync' : 'refresh'}
              size={15}
              color={colors.textPrimary}
            />
            <Text style={[styles.refreshPillText, { color: colors.textPrimary }]}>
              Sync
            </Text>
          </Pressable>
        </View>
      )}

      {/* 2. Unified Inbox Search Bar + Filter Button */}
      <InboxSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        onClear={() => setSearchQuery('')}
        onOpenFilterSheet={() => setShowFilterSheet(true)}
        activeFilterCount={statusFilter !== 'ALL' ? 1 : 0}
      />

      {/* 3. Channel Chips (matching Unified Inbox ChannelChips) */}
      {!hidePlatformFilter && (
        <View style={styles.chipsScrollWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.chipsScrollContent,
              { paddingLeft: 12, paddingRight: 36, gap: isCompact ? 6 : 8 },
            ]}
          >
            {[
              {
                id: 'all' as const,
                label: 'All',
                count: totalCount,
                icon: null,
                activeColor: isDark ? '#C4B5FD' : '#7C5CFF',
                activeBg: isDark
                  ? 'rgba(124, 92, 255, 0.22)'
                  : 'rgba(109, 74, 255, 0.12)',
              },
              {
                id: 'instagram' as const,
                label: 'InstaPilot',
                count: igCount,
                icon: InstagramIcon,
                activeColor: isDark ? '#F472B6' : '#DB2777',
                activeBg: isDark
                  ? 'rgba(244, 114, 182, 0.20)'
                  : 'rgba(219, 39, 119, 0.12)',
              },
              {
                id: 'facebook' as const,
                label: 'Facebook',
                count: fbCount,
                icon: Facebook01Icon,
                activeColor: isDark ? '#60A5FA' : '#2563EB',
                activeBg: isDark
                  ? 'rgba(96, 165, 250, 0.20)'
                  : 'rgba(37, 99, 235, 0.12)',
              },
            ].map((ch) => {
              const isSelected = selectedPlatform === ch.id;
              return (
                <Pressable
                  key={ch.id}
                  cssInterop={false}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedPlatform(ch.id);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: isSelected
                        ? ch.activeBg
                        : pressed
                          ? colors.inbox.rowPressedBg
                          : colors.card,
                      borderWidth: 0,
                    },
                    !isSelected && getPlatformCardShadow(isDark, 'sm'),
                  ]}
                >
                  {ch.icon ? (
                    <HugeiconsIcon
                      icon={ch.icon}
                      size={15}
                      color={
                        isSelected ? ch.activeColor : colors.inbox.chipInactiveText
                      }
                      strokeWidth={2}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.chipLabel,
                      {
                        color: isSelected
                          ? ch.activeColor
                          : colors.inbox.chipInactiveText,
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                  >
                    {ch.label}
                  </Text>
                  <View
                    style={[
                      styles.countBadge,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(255,255,255,0.75)'
                          : colors.inbox.chipInactiveCountBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.countText,
                        {
                          color: isSelected
                            ? ch.activeColor
                            : colors.inbox.chipInactiveCountText,
                        },
                      ]}
                    >
                      {ch.count}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <LinearGradient
            colors={['transparent', colors.inbox.fadeBg]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.chipsRightFade}
            pointerEvents="none"
          />
        </View>
      )}

      {/* Active Filter Pill (matches ActiveFilterChips when status filter is applied) */}
      {statusFilter !== 'ALL' && (
        <View style={styles.activeFilterRow}>
          <Pressable
            cssInterop={false}
            onPress={() => {
              Haptics.selectionAsync();
              setStatusFilter('ALL');
            }}
            accessibilityRole="button"
            accessibilityLabel="Clear status filter"
            style={[
              styles.activeFilterPill,
              {
                backgroundColor: colors.accentSoft,
                borderWidth: 0,
              },
            ]}
          >
            <Text
              style={[
                styles.activeFilterPillText,
                { color: colors.accent },
              ]}
            >
              {statusFilter === 'UNREAD' ? 'Unread' : 'Replied'}
            </Text>
            <HugeiconsIcon
              icon={Cancel01Icon}
              size={13}
              color={colors.accent}
              strokeWidth={2}
            />
          </Pressable>
        </View>
      )}

      {/* 4. Date-Grouped Conversations List (exact Unified Inbox SectionHeader + ConversationRow) */}
      {convsLoading && conversations.length === 0 ? (
        <InboxSkeleton />
      ) : normalizedSections.length === 0 ? (
        <View style={styles.emptyOuterWrap}>
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card },
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: colors.inbox.chipActiveBg },
              ]}
            >
              <InboxIcon
                size={24}
                color={colors.inbox.chipActiveText}
                strokeWidth={1.9}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No conversations found
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              {searchQuery
                ? `No conversations match "${searchQuery}".`
                : 'Messages from Instagram and Facebook appear here.'}
            </Text>
            {(Boolean(searchQuery) || statusFilter !== 'ALL' || selectedPlatform !== 'all') && (
              <Pressable
                onPress={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setSelectedPlatform('all');
                }}
                style={({ pressed }) => [
                  styles.clearSearchBtn,
                  {
                    backgroundColor: colors.buttonPrimary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.clearSearchBtnText,
                    { color: colors.buttonPrimaryForeground },
                  ]}
                >
                  Reset filters
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.conversationsList}>
          {normalizedSections.map((sec) => (
            <View key={sec.title}>
              <SectionHeader title={sec.title} />
              {sec.items.map((item, idx) => (
                <ConversationRow
                  key={item.normalized.id}
                  conversation={item.normalized}
                  onPress={() => handleOpenConversation(item.raw)}
                  onMarkRead={() => {
                    if (item.raw.databaseId && item.raw.unread) {
                      markReadMutation.mutate(item.raw.databaseId);
                    }
                  }}
                  searchQuery={searchQuery}
                  showDivider={idx < sec.items.length - 1}
                  isCompact={isCompact}
                />
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Status Filter Bottom Sheet (matches Unified Inbox FilterBottomSheet) */}
      <Modal
        visible={showFilterSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterSheet(false)}
      >
        <View style={styles.filterBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFilterSheet(false)}
          />
          <View
            style={[
              styles.filterSheetContainer,
              {
                backgroundColor: colors.card,
                paddingBottom: Math.max(insets.bottom + 14, 24),
                paddingHorizontal: isCompact ? 14 : 18,
                borderTopWidth: isDark ? 0 : 1,
                borderTopColor: 'rgba(0, 0, 0, 0.08)',
              },
            ]}
          >
            <View style={styles.filterSheetHeader}>
              <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
                <Text
                  style={[styles.filterSheetTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  Filter Conversations
                </Text>
                <Text
                  style={[styles.filterSheetSubtitle, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  Refine Social Inbox by status
                </Text>
              </View>
              <Pressable
                onPress={() => setShowFilterSheet(false)}
                hitSlop={8}
                style={styles.filterSheetCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Close filter sheet"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={2}
                />
              </Pressable>
            </View>

            <Text style={[styles.filterSectionHeading, { color: colors.textSecondary }]}>
              STATUS
            </Text>
            <View style={styles.filterStatusGroup}>
              {[
                {
                  id: 'ALL' as const,
                  label: 'All Conversations',
                  desc: `Show all ${totalCount} Instagram & Facebook threads`,
                },
                {
                  id: 'UNREAD' as const,
                  label: 'Unread Only',
                  desc: `${unreadCount} awaiting your response`,
                },
                {
                  id: 'REPLIED' as const,
                  label: 'Replied',
                  desc: `${repliedCount} conversations with replies`,
                },
              ].map((opt) => {
                const isSelected = statusFilter === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setStatusFilter(opt.id);
                      setShowFilterSheet(false);
                    }}
                    style={[
                      styles.filterStatusRow,
                      {
                        backgroundColor: isSelected
                          ? colors.accentSoft
                          : isDark
                            ? 'rgba(255, 255, 255, 0.04)'
                            : 'rgba(0, 0, 0, 0.02)',
                        borderColor: isSelected ? colors.accent : colors.cardBorder,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.filterStatusLabel,
                          {
                            color: isSelected ? colors.accent : colors.textPrimary,
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text
                        style={[
                          styles.filterStatusDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {opt.desc}
                      </Text>
                    </View>
                    {isSelected && (
                      <HugeiconsIcon
                        icon={CheckmarkCircle01Icon}
                        size={18}
                        color={colors.accent}
                        strokeWidth={2.4}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  refreshPillBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: HOME_RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 0,
  },
  refreshPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  searchRowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  searchInputContainer: {
    flex: 1,
    minWidth: 0,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.card,
    paddingLeft: 12,
    paddingRight: 8,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontSize: 14,
    fontWeight: '500',
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
  },
  clearBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtn: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeFilterDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  chipsScrollWrapper: {
    position: 'relative',
    marginBottom: 8,
  },
  chipsScrollContent: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  chipsRightFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 28,
  },
  activeFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 6,
    gap: 8,
  },
  activeFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  activeFilterPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  filterBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  filterSheetContainer: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    borderTopLeftRadius: HOME_RADIUS.large,
    borderTopRightRadius: HOME_RADIUS.large,
    paddingTop: 18,
  },
  filterSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  filterSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  filterSheetSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  filterSheetCloseBtn: {
    padding: 4,
  },
  filterSectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  filterStatusGroup: {
    gap: 8,
  },
  filterStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
  },
  filterStatusLabel: {
    fontSize: 14,
    marginBottom: 2,
  },
  filterStatusDesc: {
    fontSize: 12,
  },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: HOME_RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipLabel: {
    fontSize: 13,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: HOME_RADIUS.button,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 11.5,
    fontWeight: '700',
    includeFontPadding: false,
  },
  sectionHeader: {
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 12,
  },
  sectionHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  emptyOuterWrap: {
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 10,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
  },
  clearSearchBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: HOME_RADIUS.card,
  },
  clearSearchBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  conversationsList: {
    width: '100%',
    marginBottom: 110,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    minHeight: 64,
    marginBottom: 6,
  },
  avatarColumn: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  centerColumn: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    marginRight: 8,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  contactName: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    flexShrink: 1,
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
  repliedTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  repliedTagText: {
    fontSize: 11,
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
});