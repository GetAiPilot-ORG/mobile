import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from '@/utils/haptics';
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { supabase } from '@/lib/supabase';
import { authStorage } from '@/core/storage/authStorage';
import { telegramApi } from '../api/telegramApi';
import { telegramSupabase } from '../api/telegramSupabase';
import { ProductButton, ProductHeading, ProductMetrics } from "@/components/ProductUI";
import { ReactionAutopilotRule, ReactionOrder, TelegramToolKey } from '../types';

interface Props {
  chats?: any[];
  onOpenModal: (key: TelegramToolKey) => void;
}

type ReactionTab = 'autopilot' | 'boost' | 'orders';

const AVAILABLE_EMOJIS = [
  '👍', '❤️', '🔥', '👏', '🎉', '🤩', '🙏', '👌',
  '🕊️', '😍', '🐳', '⚡', '💯', '🎯', '🚀', '💎',
  '🥰', '🤝', '🏆', '💪'
];

const QUANTITY_PRESETS = [50, 100, 250, 500, 1000];

const CAMPAIGN_TYPES = [
  { id: 'reactions', label: 'Custom Reactions (₹14/1k)', rate: 14, icon: 'heart-outline' },
  { id: 'views', label: 'Auto Views (₹4.8/1k)', rate: 4.8, icon: 'eye-outline' },
  { id: 'members_30d', label: 'Channel Members 30d Refill (₹80/1k)', rate: 80, icon: 'people-outline' },
  { id: 'members_90d', label: 'Channel Members 90d Refill (₹150/1k)', rate: 150, icon: 'shield-checkmark-outline' },
  { id: 'members_365d', label: 'Channel Members 365d Refill (₹250/1k)', rate: 250, icon: 'ribbon-outline' },
];

export const ReactionsScreen: React.FC<Props> = ({ chats, onOpenModal }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const queryClient = useQueryClient();
  const router = useRouter();

  // Active Sub-Tab
  const [activeTab, setActiveTab] = useState<ReactionTab>('autopilot');

  // Boost Form State
  const [campaignType, setCampaignType] = useState('reactions');
  const [postLink, setPostLink] = useState('');
  const [selectedEmojis, setSelectedEmojis] = useState<string[]>(['👍', '❤️', '🔥']);
  const [quantity, setQuantity] = useState<number>(50);

  // Orders Filter State
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'Canceled'>('All');

  // Add Rule Modal State
  const [isAddRuleOpen, setIsAddRuleOpen] = useState(false);
  const [newChannel, setNewChannel] = useState('');
  const [newMinQty, setNewMinQty] = useState('10');
  const [newMaxQty, setNewMaxQty] = useState('20');
  const [newRuleEmojis, setNewRuleEmojis] = useState<string[]>(['👍', '❤️', '🔥']);
  const [newPostsLimit, setNewPostsLimit] = useState('');

  // Top Up Modal State
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);

  // Queries
  const { data: dashboard, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['telegram_reactions_dashboard'],
    queryFn: telegramApi.getReactionsDashboard,
    enabled: true,
  });

  const { data: summaryData } = useQuery({
    queryKey: ['telegram_all_data'],
    queryFn: telegramSupabase.getSummary,
  });

  // Mutations
  const { mutateAsync: toggleRule } = useMutation({
    mutationFn: telegramApi.toggleAutopilotRule,
    onMutate: async ({ ruleId, isActive }) => {
      await queryClient.cancelQueries({ queryKey: ['telegram_reactions_dashboard'] });
      const prevDash = queryClient.getQueryData(['telegram_reactions_dashboard']);
      queryClient.setQueryData(['telegram_reactions_dashboard'], (old: any) => {
        if (!old) return old;
        const updateRules = (list: any[]) =>
          Array.isArray(list)
            ? list.map((r) => (r.id === ruleId ? { ...r, is_active: isActive, isActive } : r))
            : list;
        return {
          ...old,
          autopilotRules: updateRules(old.autopilotRules),
          rules: updateRules(old.rules),
        };
      });
      return { prevDash };
    },
    onSuccess: () => {
      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['telegram_reactions_dashboard'] });
    },
    onError: (err: any, _vars, context: any) => {
      if (context?.prevDash) {
        queryClient.setQueryData(['telegram_reactions_dashboard'], context.prevDash);
      }
      Alert.alert('Error', err.message || 'Failed to update channel rule');
    },
  });

  const { mutateAsync: createRule, isPending: isCreatingRule } = useMutation({
    mutationFn: telegramApi.createAutopilotRule,
    onSuccess: () => {
      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      setIsAddRuleOpen(false);
      setNewChannel('');
      setNewPostsLimit('');
      queryClient.invalidateQueries({ queryKey: ['telegram_reactions_dashboard'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message || 'Failed to create autopilot rule');
    },
  });

  const { mutateAsync: deleteRule } = useMutation({
    mutationFn: telegramApi.deleteAutopilotRule,
    onSuccess: () => {
      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['telegram_reactions_dashboard'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message || 'Failed to delete rule');
    },
  });

  const { mutateAsync: placeOrder, isPending: isPlacingOrder } = useMutation({
    mutationFn: async (payload: {
      link: string;
      quantity: number;
      reactions: string[];
      campaignType?: string;
    }) => {
      // Ensure Supabase client has active session JWT
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session?.access_token) {
        const { accessToken, refreshToken } = await authStorage.getSession();
        if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        }
      }

      const { data, error } = await supabase.functions.invoke('telegram-reactions', {
        body: {
          action: 'create',
          campaignType: payload.campaignType || 'reactions',
          link: payload.link,
          quantity: payload.quantity,
          reactions: payload.reactions,
        },
      });

      if (error) throw new Error(error.message || 'Failed to place boost order');
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data: any) => {
      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      const orderMsg = data?.orderId
        ? `Order #${data.orderId} placed! Charged: ₹${data.cost_charged ?? orderCost}`
        : 'Your reaction boost order has been submitted successfully.';
      Alert.alert('Order Placed', orderMsg);
      setPostLink('');
      queryClient.invalidateQueries({ queryKey: ['telegram_reactions_dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['telegram_all_data'] });
      setActiveTab('orders');
    },
    onError: (err: any) => {
      Alert.alert('Order Failed', err.message || 'Could not place boost order.');
    },
  });

  const botUsername = dashboard?.botUsername || '@gaptgboostbot';
  const walletBalance = dashboard?.wallet?.balance ?? 0;
  const rawAutopilotRules: ReactionAutopilotRule[] = dashboard?.autopilotRules || [];
  const autopilotRules: ReactionAutopilotRule[] = React.useMemo(() => {
    const seen = new Set<string>();
    return rawAutopilotRules.filter((r) => {
      const key = String(r.channel_username || (r as any).channelUsername || r.id)
        .trim()
        .toLowerCase()
        .replace(/^@/, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [rawAutopilotRules]);
  const autopilotCount = autopilotRules.length;
  const orders: ReactionOrder[] = dashboard?.orders || (summaryData?.loadedReactionOrders as any[]) || [];
  const ordersCount = orders.length;

  const currentCampaign = CAMPAIGN_TYPES.find((c) => c.id === campaignType) || CAMPAIGN_TYPES[0];
  const orderCost = Number(((quantity / 1000) * currentCampaign.rate).toFixed(2));
  const balanceAfter = Number((walletBalance - orderCost).toFixed(2));

  const toggleEmojiSelection = (emoji: string) => {
    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
    if (selectedEmojis.includes(emoji)) {
      if (selectedEmojis.length === 1) return;
      setSelectedEmojis(selectedEmojis.filter((e) => e !== emoji));
    } else {
      setSelectedEmojis([...selectedEmojis, emoji]);
    }
  };

  const toggleRuleEmoji = (emoji: string) => {
    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
    if (newRuleEmojis.includes(emoji)) {
      if (newRuleEmojis.length === 1) return;
      setNewRuleEmojis(newRuleEmojis.filter((e) => e !== emoji));
    } else {
      setNewRuleEmojis([...newRuleEmojis, emoji]);
    }
  };

  const handleOpenBot = () => {
    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});
    const cleanUsername = botUsername.replace('@', '');
    Linking.openURL(`https://t.me/${cleanUsername}`);
  };

  const handleCreateRuleSubmit = async () => {
    const trimmed = newChannel.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter your channel username (e.g. @my_channel)');
      return;
    }
    const normalized = trimmed.toLowerCase().replace(/^@/, '');
    const alreadyExists = autopilotRules.some((r) => {
      const existing = String(r.channel_username || (r as any).channelUsername || '')
        .trim()
        .toLowerCase()
        .replace(/^@/, '');
      return existing === normalized;
    });
    if (alreadyExists) {
      Alert.alert('Duplicate Channel', `@${normalized} is already added to Auto Reactions.`);
      return;
    }
    const minQ = parseInt(newMinQty, 10) || 10;
    const maxQ = parseInt(newMaxQty, 10) || 20;
    const limit = newPostsLimit.trim() ? parseInt(newPostsLimit, 10) : null;

    await createRule({
      channelUsername: trimmed,
      minQuantity: minQ,
      maxQuantity: maxQ,
      reactions: newRuleEmojis,
      postsLimit: limit,
    });
  };

  const handleDeleteRuleConfirm = (ruleId: string, channelName: string) => {
    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)).catch(() => {});
    Alert.alert(
      'Delete Rule',
      `Are you sure you want to stop autopilot reactions for ${channelName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteRule(ruleId) },
      ]
    );
  };

  const handlePlaceOrderSubmit = async () => {
    if (!postLink.trim()) {
      Alert.alert('Required', 'Please enter a valid Telegram message or post link.');
      return;
    }
    if (quantity < 10) {
      Alert.alert('Invalid Quantity', 'Minimum quantity is 10 items.');
      return;
    }
    if (balanceAfter < 0) {
      Alert.alert('Insufficient Balance', `Your order cost is ₹${orderCost}, but your wallet balance is ₹${walletBalance}. Please top up your wallet.`);
      return;
    }

    await placeOrder({
      link: postLink.trim(),
      quantity,
      reactions: selectedEmojis,
      campaignType: currentCampaign.id,
    });
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'All') return true;
    return o.status === statusFilter;
  });

  const card = { backgroundColor: colors.card };
  const txt = { color: colors.text };
  const border = { borderColor: colors.border };

  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const numColumns = isWide ? 4 : 2;
  const cardWidthPercent = numColumns === 4 ? '23.5%' : '48.5%';

  const reactionKpis = [
    {
      title: 'WALLET BALANCE',
      value: `₹${walletBalance.toFixed(2)}`,
      icon: 'wallet-outline' as const,
      color: '#6C55C5',
      subtext: 'Available credit',
      hasTopUp: true,
    },
    {
      title: 'ACTIVE AUTOPILOT',
      value: `${autopilotCount} Channels`,
      icon: 'flash-outline' as const,
      color: '#EC4899',
      subtext: 'Auto-reacting posts',
      hasTopUp: false,
    },
    {
      title: 'TOTAL ORDERS',
      value: `${ordersCount} Orders`,
      icon: 'cube-outline' as const,
      color: '#8B5CF6',
      subtext: 'Campaign history',
      hasTopUp: false,
    },
    {
      title: 'ACTIVE SERVICE',
      value: `${currentCampaign.label.split(' ')[0]}`,
      icon: 'sparkles-outline' as const,
      color: '#10B981',
      subtext: `₹${currentCampaign.rate}/1k rate`,
      hasTopUp: false,
    },
  ];

  return (
    <View className="py-2.5 w-full flex-col gap-3.5">
      {/* 1. Cyber Animated Hero Banner with Total Balance & Top Up side-by-side */}
      <ProductHeading title="Your reactions">
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 2,
            gap: 12,
          }}
        >
          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: '500', color: colors.textSecondary }}>
              Total balance
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text
                style={{
                  fontSize: 28,
                  lineHeight: 34,
                  fontWeight: '700',
                  color: colors.text,
                  letterSpacing: -0.5,
                }}
              >
                ₹{walletBalance.toFixed(2)}
              </Text>
              <Pressable
                onPress={() => {
                  if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
                  refetch();
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Refresh balance"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: HOME_RADIUS.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                  opacity: isRefetching ? 0.5 : 1,
                }}
              >
                <Ionicons name="refresh" size={14} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <ProductButton
            label="Top Up"
            onPress={() => {
              if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
              setIsTopUpOpen(true);
            }}
          />
        </View>
      </ProductHeading>

      {/* 2. KPI Metrics */}
      <ProductMetrics
        items={[
          { label: 'Autopilot', value: `${autopilotCount} Channels` },
          { label: 'Total orders', value: String(ordersCount) },
        ]}
      />

      {/* 3. Category Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
      >
        {[
          { key: 'autopilot' as const, label: 'Auto Pilot', icon: 'flash-outline' as const, count: autopilotCount },
          { key: 'boost' as const, label: 'Boost Post', icon: 'color-wand-outline' as const },
          { key: 'orders' as const, label: 'Orders', icon: 'cube-outline' as const, count: ordersCount },
        ].map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
                setActiveTab(tab.key);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: HOME_RADIUS.sm,
                backgroundColor: isSelected ? colors.buttonPrimary : colors.card,
                borderWidth: 1,
                borderColor: isSelected ? colors.buttonPrimary : colors.cardBorder,
              }}
            >
              <Ionicons
                name={tab.icon}
                size={14}
                color={isSelected ? colors.buttonPrimaryForeground : colors.textSecondary}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: isSelected ? colors.buttonPrimaryForeground : colors.text,
                }}
              >
                {tab.label}
              </Text>
              {tab.count !== undefined && tab.count !== null && (
                <View
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: HOME_RADIUS.pill,
                    backgroundColor: isSelected
                      ? (isDark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.22)')
                      : colors.backgroundSecondary,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary,
                    }}
                  >
                    {tab.count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 4. Bot Admin Setup Banner */}
      <View
        className="w-full p-4 flex-row items-center gap-3"
        style={{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: HOME_RADIUS.large }}
      >
        <Pressable className="flex-row items-center gap-3 flex-1" onPress={handleOpenBot}>
          <View
            className="w-9 h-9 items-center justify-center"
            style={{ backgroundColor: `${colors.primary}15`, borderRadius: HOME_RADIUS.card }}
          >
            <Ionicons name="paper-plane" size={17} color={colors.primary} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-xs font-bold" style={{ color: colors.text }}>
              Bot Administrator Setup
            </Text>
            <Text className="text-[11px] leading-4 mt-0.5" style={{ color: colors.textSecondary }}>
              Add <Text style={{ color: colors.primary, fontWeight: '700' }}>{botUsername}</Text> as an Admin to your channel, then tap "+ Add Channel" below.
            </Text>
          </View>
          <Ionicons name="open-outline" size={15} color={colors.primary} />
        </Pressable>
      </View>

      {/* TAB 1: AUTOPILOT CHANNELS */}
      {activeTab === 'autopilot' && (
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: HOME_RADIUS.large }]}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, txt]}>Connected Channels ({autopilotCount})</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>Automatic emoji booster delivers to every new post.</Text>
            </View>
            <Pressable
              style={[styles.addChannelBtn, { backgroundColor: colors.buttonPrimary, borderRadius: HOME_RADIUS.button, paddingHorizontal: 12, paddingVertical: 6 }]}
              onPress={() => {
                if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
                setIsAddRuleOpen(true);
              }}
            >
              <Ionicons name="add" size={14} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.addChannelBtnText, { color: colors.buttonPrimaryForeground }]}>Add Channel</Text>
            </Pressable>
          </View>

          {isLoading ? (
            <View style={{ gap: 10 }}>
              {[0, 1].map((idx) => (
                <View
                  key={idx}
                  style={{
                    height: 74,
                    borderRadius: HOME_RADIUS.large,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                  }}
                />
              ))}
            </View>
          ) : (
          <FlatList
            data={autopilotRules}
            keyExtractor={(rule) => String(rule.id)}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            renderItem={({ item: rule }) => {
              const chName = rule.channel_username || (rule as any).channelUsername || 'Channel';
              const isActive = Boolean(rule.is_active ?? (rule as any).isActive ?? false);
              const minQ = rule.min_quantity ?? (rule as any).minQuantity ?? 10;
              const maxQ = rule.max_quantity ?? (rule as any).maxQuantity ?? 20;
              const limit = rule.posts_limit ?? (rule as any).postsLimit;

              return (
                <View style={[styles.ruleCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderWidth: 1, borderRadius: HOME_RADIUS.large }]}>
                  <View style={styles.ruleTop}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.ruleChannel, txt]}>{chName}</Text>
                        <View style={[styles.statusTag, isActive ? styles.statusTagActive : styles.statusTagPaused]}>
                          <Text style={[styles.statusTagText, isActive ? styles.statusTextActive : styles.statusTextPaused]}>
                            {isActive ? 'Active' : 'Paused'}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.ruleMeta, { color: colors.textSecondary }]}>
                        {minQ}-{maxQ} reactions • {limit ? `${limit} posts limit` : 'Unlimited posts'}
                      </Text>
                    </View>
                    <Switch
                      value={isActive}
                      onValueChange={(val) => {
                        toggleRule({ ruleId: rule.id, isActive: val });
                      }}
                      trackColor={{ false: isDark ? '#3F3F46' : '#E2E8F0', true: colors.primary }}
                      thumbColor="#FFFFFF"
                    />
                    <Pressable
                      style={{ marginLeft: 8, padding: 4 }}
                      onPress={() => handleDeleteRuleConfirm(rule.id, chName)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </Pressable>
                  </View>
                  <View style={[styles.ruleEmojisRow, { borderTopColor: colors.cardBorder }]}>
                    <Text style={[styles.ruleEmojiLabel, { color: colors.textSecondary }]}>Active emojis:</Text>
                    <Text style={styles.ruleEmojis}>{(rule.reactions || []).join('  ')}</Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={[styles.emptyBox, { borderColor: colors.cardBorder }]}>
                <Ionicons name="radio-outline" size={36} color={colors.primary} style={{ marginBottom: 8 }} />
                <Text style={[styles.emptyTitle, txt]}>No Autopilot Channels</Text>
                <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                  Add {botUsername} to your Telegram channel and register it to start automatic reactions.
                </Text>
                <Pressable
                  style={[styles.registerBtn, { backgroundColor: colors.buttonPrimary, borderRadius: HOME_RADIUS.button }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
                    setIsAddRuleOpen(true);
                  }}
                >
                  <Ionicons name="add" size={16} color={colors.buttonPrimaryForeground} />
                  <Text style={[styles.registerBtnText, { color: colors.buttonPrimaryForeground }]}>Register Channel</Text>
                </Pressable>
              </View>
            }
          />
          )}

          {/* Footer Notice */}
          <View style={[styles.noticeFooter, { borderTopColor: colors.cardBorder }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.noticeText, { color: colors.textSecondary }]}>Only public Telegram channels are supported for automated reactions.</Text>
          </View>
        </View>
      )}

      {/* TAB 2: BOOST POST FORM */}
      {activeTab === 'boost' && (
        <View style={[styles.sectionCard, card]}>
          <Text style={[styles.sectionTitle, txt]}>Instant Post Booster</Text>
          <Text style={styles.sectionSub}>Boost reactions, views, or members instantly for any Telegram post.</Text>

          {/* Campaign Selector */}
          <Text style={styles.inputLabel}>CAMPAIGN TYPE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {CAMPAIGN_TYPES.map((c) => {
                const isSelected = campaignType === c.id;
                return (
                  <Pressable
                    key={c.id}
                    style={[
                      styles.campaignChip,
                      {
                        backgroundColor: isSelected ? colors.buttonPrimary : colors.backgroundSecondary,
                        borderColor: isSelected ? colors.buttonPrimary : colors.cardBorder,
                      },
                    ]}
                    onPress={() => setCampaignType(c.id)}
                  >
                    <Ionicons
                      name={c.icon as any}
                      size={14}
                      color={isSelected ? colors.buttonPrimaryForeground : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.campaignChipText,
                        {
                          color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary,
                          fontWeight: isSelected ? '700' : '600',
                        },
                      ]}
                    >
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Post URL Input */}
          <Text style={styles.inputLabel}>TELEGRAM POST LINK *</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
            value={postLink}
            onChangeText={setPostLink}
            placeholder="https://t.me/channel_name/123"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
          />

          {/* Quantity Selector */}
          <Text style={[styles.inputLabel, { marginTop: 12 }]}>QUANTITY</Text>
          <View style={styles.presetRow}>
            {QUANTITY_PRESETS.map((q) => {
              const isSelected = quantity === q;
              return (
                <Pressable
                  key={q}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected ? colors.buttonPrimary : colors.backgroundSecondary,
                      borderColor: isSelected ? colors.buttonPrimary : colors.cardBorder,
                    },
                  ]}
                  onPress={() => setQuantity(q)}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      { color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary },
                    ]}
                  >
                    {q}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Emojis Grid (for reactions) */}
          {campaignType === 'reactions' && (
            <>
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>SELECT REACTION EMOJIS</Text>
              <View style={styles.emojiGrid}>
                {AVAILABLE_EMOJIS.map((e) => {
                  const active = selectedEmojis.includes(e);
                  return (
                    <Pressable
                      key={e}
                      style={[styles.emojiItem, active && styles.emojiItemActive]}
                      onPress={() => toggleEmojiSelection(e)}
                    >
                      <Text style={{ fontSize: 20 }}>{e}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {/* Price Summary */}
          <View style={styles.priceSummaryBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontSize: 12, color: '#94A3B8' }}>Total Cost:</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#6C55C5' }}>₹{orderCost.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11, color: '#64748B' }}>Balance After Order:</Text>
              <Text style={{ fontSize: 11, color: balanceAfter < 0 ? '#EF4444' : '#10B981', fontWeight: '700' }}>
                ₹{balanceAfter.toFixed(2)}
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.buttonPrimary }]}
            onPress={handlePlaceOrderSubmit}
            disabled={isPlacingOrder}
          >
            {isPlacingOrder ? (
              <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
            ) : (
              <>
                <Ionicons name="rocket-outline" size={16} color={colors.buttonPrimaryForeground} />
                <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>
                  Place Boost Order (₹{orderCost})
                </Text>
              </>
            )}
          </Pressable>
        </View>
      )}

      {/* TAB 3: ORDERS ARCHIVE */}
      {activeTab === 'orders' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionTitle, txt]}>Boost Orders Archive</Text>
              <Text style={styles.sectionSub}>Live status of all submitted reaction & SMM orders.</Text>
            </View>
          </View>

          {/* Filter Pills */}
          <View style={{ flexDirection: 'row', gap: 6, marginVertical: 10 }}>
            {(['All', 'Completed', 'Canceled'] as const).map((st) => {
              const isSelected = statusFilter === st;
              return (
                <Pressable
                  key={st}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: isSelected ? colors.buttonPrimary : colors.backgroundSecondary,
                      borderColor: isSelected ? colors.buttonPrimary : colors.cardBorder,
                    },
                  ]}
                  onPress={() => setStatusFilter(st)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      {
                        color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary,
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                  >
                    {st}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <FlatList
            data={filteredOrders}
            keyExtractor={(ord, idx) => ord.id || String(idx)}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: ord }: { item: any }) => (
              <View style={[styles.orderItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.orderLeft}>
                  <Text style={[styles.orderLink, txt]} numberOfLines={1}>{ord.link || ord.target_post_url || 'Telegram Order'}</Text>
                  <Text style={styles.orderMeta}>
                    Qty: {ord.quantity} • {ord.campaign_type || 'Reactions'} • ₹{ord.cost || ord.price || '0'}
                  </Text>
                </View>
                <View style={[styles.statusTag, ord.status === 'Completed' ? styles.statusTagActive : styles.statusTagPaused]}>
                  <Text style={[styles.statusTagText, ord.status === 'Completed' ? styles.statusTextActive : styles.statusTextPaused]}>
                    {ord.status || 'Completed'}
                  </Text>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Ionicons name="cube-outline" size={32} color="#6C55C5" style={{ marginBottom: 6 }} />
                <Text style={[styles.emptyTitle, txt]}>No Orders Found</Text>
                <Text style={styles.emptyDesc}>Submit a boost order or register an autopilot channel to start.</Text>
              </View>
            }
          />
        </View>
      )}

      {/* MODAL: ADD AUTOPILOT CHANNEL */}
      <Modal visible={isAddRuleOpen} transparent animationType="fade" onRequestClose={() => setIsAddRuleOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, card]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, txt]}>Register Autopilot Channel</Text>
              <Pressable onPress={() => setIsAddRuleOpen(false)}>
                <Ionicons name="close" size={20} color="#94A3B8" />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>CHANNEL USERNAME OR ID *</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
              value={newChannel}
              onChangeText={setNewChannel}
              placeholder="@my_trading_channel"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>MIN REACTION</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
                  value={newMinQty}
                  onChangeText={setNewMinQty}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>MAX REACTION</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
                  value={newMaxQty}
                  onChangeText={setNewMaxQty}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <Text style={[styles.inputLabel, { marginTop: 10 }]}>AUTOPILOT EMOJIS</Text>
            <View style={styles.emojiGrid}>
              {AVAILABLE_EMOJIS.slice(0, 10).map((e) => {
                const active = newRuleEmojis.includes(e);
                return (
                  <Pressable
                    key={e}
                    style={[styles.emojiItem, active && styles.emojiItemActive]}
                    onPress={() => toggleRuleEmoji(e)}
                  >
                    <Text style={{ fontSize: 18 }}>{e}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Pressable style={[styles.modalCancelBtn, border]} onPress={() => setIsAddRuleOpen(false)}>
                <Text style={[styles.modalCancelBtnText, txt]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSubmitBtn, { backgroundColor: colors.buttonPrimary }]}
                onPress={handleCreateRuleSubmit}
                disabled={isCreatingRule}
              >
                {isCreatingRule ? (
                  <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                ) : (
                  <Text style={[styles.modalSubmitBtnText, { color: colors.buttonPrimaryForeground }]}>
                    Register Channel
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL: TOP UP WALLET */}
      <Modal visible={isTopUpOpen} transparent animationType="fade" onRequestClose={() => setIsTopUpOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, card]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, txt]}>Top Up Wallet</Text>
              <Pressable onPress={() => setIsTopUpOpen(false)}>
                <Ionicons name="close" size={20} color="#94A3B8" />
              </Pressable>
            </View>
            <Text style={{ fontSize: 13, color: '#94A3B8', marginBottom: 16, lineHeight: 18 }}>
              Add funds to your SMM wallet to enable automatic reactions and high-volume post boosting.
            </Text>
            <Pressable
              style={[styles.modalSubmitBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={() => {
                setIsTopUpOpen(false);
                router.push('/account/plans?category=telegram');
              }}
            >
              <Ionicons name="card-outline" size={16} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.modalSubmitBtnText, { color: colors.buttonPrimaryForeground }]}>
                View Telegram Plans & Top Up
              </Text>
            </Pressable>
            <Pressable
              style={{ marginTop: 10, alignItems: 'center', paddingVertical: 8 }}
              onPress={() => {
                setIsTopUpOpen(false);
                Linking.openURL('https://getaipilot.in/pricing');
              }}
            >
              <Text style={{ fontSize: 13, color: '#6C55C5', fontWeight: '600' }}>Or Open Web Billing Portal</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  cardDark: { backgroundColor: '#121212', borderColor: '#27272A' },
  cardLight: { backgroundColor: '#FFFFFF', borderColor: '#E9E6F2' },
  textDark: { color: '#F5F3FB' },
  textLight: { color: '#1C1A25' },
  borderDark: { borderColor: '#27272A' },
  borderLight: { borderColor: '#E9E6F2' },
  heroHeader: { padding: 0, borderRadius: HOME_RADIUS.large, borderWidth: 0, marginBottom: 24, backgroundColor: 'transparent' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  heroTitle: { fontSize: 28, fontWeight: '500', lineHeight: 36 , letterSpacing: -0.5 },
  heroSub: { fontSize: 13, color: '#716B7C', marginTop: 2 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(16,185,129,0.12)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: HOME_RADIUS.card },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveText: { fontSize: 10, color: '#10B981', fontWeight: '700' },
  balanceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: HOME_RADIUS.large, marginBottom: 12 , borderWidth: 1 },
  balanceCardDark: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: '#27272A' },
  balanceCardLight: { backgroundColor: '#F5F3FB', borderWidth: 1, borderColor: '#E9E6F2' },
  balanceLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  walletIconCircle: { width: 32, height: 32, borderRadius: HOME_RADIUS.sm, backgroundColor: 'rgba(108, 85, 197,0.12)', alignItems: 'center', justifyContent: 'center' },
  balanceLabel: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  balanceAmount: { fontSize: 16, fontWeight: '800' },
  balanceRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  refreshIconBtn: { width: 30, height: 30, borderRadius: HOME_RADIUS.button, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  topUpBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6C55C5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: HOME_RADIUS.button },
  topUpBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  navBar: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: HOME_RADIUS.button, padding: 3, gap: 4 },
  navTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: HOME_RADIUS.button },
  navTabActive: { backgroundColor: '#27272A' },
  navTabText: { fontSize: 11, fontWeight: '600', color: '#777383' },
  navTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  badgePill: { backgroundColor: '#6C55C5', paddingHorizontal: 5, paddingVertical: 1, borderRadius: HOME_RADIUS.sm },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  bannerCard: { backgroundColor: 'rgba(108, 85, 197,0.08)', borderRadius: HOME_RADIUS.large, borderWidth: 1, borderColor: 'rgba(108, 85, 197,0.25)', padding: 12, marginBottom: 12 },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botIconBox: { width: 34, height: 34, borderRadius: HOME_RADIUS.sm, backgroundColor: 'rgba(108, 85, 197,0.15)', alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 12, fontWeight: '700', color: '#F5F3FB' },
  bannerDesc: { fontSize: 11, color: '#777383', marginTop: 2, lineHeight: 15 },
  linkText: { color: '#38BDF8', fontWeight: '700' },
  sectionCard: { padding: 14, borderRadius: HOME_RADIUS.large, borderWidth: 1, marginBottom: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '500', lineHeight: 24 },
  sectionSub: { fontSize: 13, color: '#716B7C', marginTop: 1 },
  addChannelBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6C55C5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: HOME_RADIUS.button },
  addChannelBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  emptyBox: { alignItems: 'center', justifyContent: 'center', padding: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: '#27272A', borderRadius: HOME_RADIUS.card, marginVertical: 8 },
  emptyTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  emptyDesc: { fontSize: 11, color: '#64748B', textAlign: 'center', lineHeight: 16, marginBottom: 12, maxWidth: 280 },
  registerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#6C55C5', paddingHorizontal: 14, paddingVertical: 8, borderRadius: HOME_RADIUS.button },
  registerBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  ruleCard: { padding: 12, borderRadius: HOME_RADIUS.large, borderWidth: 1, marginBottom: 8 },
  itemDark: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: '#27272A' },
  itemLight: { backgroundColor: '#F5F3FB', borderColor: '#E9E6F2' },
  ruleTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ruleChannel: { fontSize: 13, fontWeight: '700' },
  statusTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: HOME_RADIUS.sm },
  statusTagActive: { backgroundColor: 'rgba(16,185,129,0.12)' },
  statusTagPaused: { backgroundColor: 'rgba(239,68,68,0.12)' },
  statusTagText: { fontSize: 10, fontWeight: '700' },
  statusTextActive: { color: '#10B981' },
  statusTextPaused: { color: '#EF4444' },
  ruleMeta: { fontSize: 11, color: '#64748B', marginTop: 3 },
  ruleEmojisRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  ruleEmojiLabel: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  ruleEmojis: { fontSize: 16 },
  noticeFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(148,163,184,0.15)' },
  noticeText: { fontSize: 10, color: '#64748B', flex: 1 },
  inputLabel: { fontSize: 10.5, fontWeight: '700', color: '#777383', letterSpacing: 0.3, marginBottom: 6 },
  input: { height: 42, borderRadius: HOME_RADIUS.card, borderWidth: 1, paddingHorizontal: 12, fontSize: 13, minHeight: 44 },
  inputDark: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: '#27272A', color: '#F5F3FB' },
  inputLight: { backgroundColor: '#F5F3FB', borderColor: '#E9E6F2', color: '#1C1A25' },
  campaignChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: HOME_RADIUS.button, borderWidth: 1, borderColor: '#27272A', backgroundColor: 'rgba(255,255,255,0.04)' },
  campaignChipActive: { backgroundColor: '#6C55C5', borderColor: '#6C55C5' },
  campaignChipText: { fontSize: 11, color: '#777383', fontWeight: '600' },
  campaignChipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  presetChip: { flex: 1, paddingVertical: 8, borderRadius: HOME_RADIUS.button, borderWidth: 1, borderColor: '#27272A', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)' },
  presetChipActive: { backgroundColor: '#6C55C5', borderColor: '#6C55C5' },
  presetChipText: { fontSize: 12, fontWeight: '700', color: '#777383' },
  presetChipTextActive: { color: '#FFFFFF' },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  emojiItem: { width: 38, height: 38, borderRadius: HOME_RADIUS.sm, backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#27272A' },
  emojiItemActive: { backgroundColor: 'rgba(108, 85, 197,0.2)', borderColor: '#6C55C5' },
  priceSummaryBox: { backgroundColor: 'rgba(108, 85, 197,0.08)', borderRadius: HOME_RADIUS.button, padding: 12, marginVertical: 12, borderWidth: 1, borderColor: 'rgba(108, 85, 197,0.2)' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#6C55C5', borderRadius: HOME_RADIUS.button, paddingVertical: 12 , minHeight: 44 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  filterPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: HOME_RADIUS.large, borderWidth: 1, borderColor: '#27272A', backgroundColor: 'rgba(255,255,255,0.04)' },
  filterPillActive: { backgroundColor: '#6C55C5', borderColor: '#6C55C5' },
  filterPillText: { fontSize: 11, color: '#777383', fontWeight: '600' },
  filterPillTextActive: { color: '#FFFFFF', fontWeight: '700' },
  orderItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: HOME_RADIUS.button, borderWidth: 1, marginBottom: 8 },
  orderLeft: { flex: 1, paddingRight: 8 },
  orderLink: { fontSize: 12, fontWeight: '700' },
  orderMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 18 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalCancelBtn: { flex: 1, paddingVertical: 10, borderRadius: HOME_RADIUS.button, borderWidth: 1, alignItems: 'center' },
  modalCancelBtnText: { fontSize: 12, fontWeight: '700' },
  modalSubmitBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#6C55C5', paddingVertical: 10, borderRadius: HOME_RADIUS.sm },
  modalSubmitBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
