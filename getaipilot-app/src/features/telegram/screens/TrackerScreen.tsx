import { getColors, useTheme } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { ProductHeading, ProductMetrics } from "@/components/ProductUI";
import { TelegramToolKey } from '../types';

type TrackerSection = 'joins' | 'connect' | 'links';

interface TrackerScreenProps {
  botsList: any[];
  chats?: any[];
  trackerDash: any;
  trackerLinks: any[];
  onOpenModal: (key: TelegramToolKey | 'tracker_connect' | 'tracker_links') => void;
}

export const TrackerScreen: React.FC<TrackerScreenProps> = ({ botsList, chats = [], trackerDash, trackerLinks, onOpenModal }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [trackerSection, setTrackerSection] = useState<TrackerSection>('joins');
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
  const [selectedLinkChannel, setSelectedLinkChannel] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'All' | 'Active' | 'Bot Start' | 'Leave' | 'Pending'>('All');
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(25);

  const card = { backgroundColor: colors.card, borderColor: colors.cardBorder };
  const txt = { color: colors.text };
  const border = { borderColor: colors.cardBorder };

  const filteredUsers = useMemo(() => {
    const list = trackerDash?.newUsers || [];
    const q = userSearch.trim().toLowerCase();
    if (!q && userFilter === 'All' && !selectedChannel) return list;

    return list.filter((u: any) => {
      const nameStr = (u.name || u.first_name || '').toLowerCase();
      const chanStr = (u.channel_name || '').toLowerCase();
      const matchesSearch =
        !q ||
        nameStr.includes(q) ||
        chanStr.includes(q) ||
        String(u.telegram_user_id || '').includes(q);
      const matchesFilter = userFilter === 'All' || u.status === userFilter;
      const matchesChannel =
        !selectedChannel ||
        chanStr === selectedChannel.toLowerCase();
      return matchesSearch && matchesFilter && matchesChannel;
    });
  }, [trackerDash?.newUsers, userSearch, userFilter, selectedChannel]);

  const displayedUsers = useMemo(() => {
    return filteredUsers.slice(0, visibleLimit);
  }, [filteredUsers, visibleLimit]);

  const linkChannelOptions = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    (trackerDash?.channels || []).forEach((c: any) => {
      const n = (c.channel_name || '').trim();
      if (n && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        names.push(n);
      }
    });
    (trackerLinks || []).forEach((l: any) => {
      const n = (l.channel_mapping?.channel_name || l.channel_name || '').trim();
      if (n && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        names.push(n);
      }
    });
    return names;
  }, [trackerDash?.channels, trackerLinks]);

  const filteredLinks = useMemo(() => {
    const list = trackerLinks || [];
    if (!selectedLinkChannel) return list;
    return list.filter((l: any) => {
      const cname = (l.channel_mapping?.channel_name || l.channel_name || '').trim().toLowerCase();
      return cname === selectedLinkChannel.toLowerCase();
    });
  }, [trackerLinks, selectedLinkChannel]);

  const handleCopyLink = async (url: string, id: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await Clipboard.setStringAsync(url);
    setCopiedLinkId(id);
    setTimeout(() => setCopiedLinkId(null), 2500);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'Active': return { bg: 'rgba(16,185,129,0.12)', text: '#10B981', border: 'rgba(16,185,129,0.25)' };
      case 'Bot Start': return { bg: 'rgba(108, 85, 197,0.12)', text: '#6C55C5', border: 'rgba(108, 85, 197,0.25)' };
      case 'Leave': return { bg: 'rgba(239,68,68,0.12)', text: '#EF4444', border: 'rgba(239,68,68,0.25)' };
      default: return { bg: 'rgba(245,158,11,0.12)', text: '#F59E0B', border: 'rgba(245,158,11,0.25)' };
    }
  };

  const kpis = trackerDash?.kpis || { totalJoins: 0, todaysJoins: 0, thisMonthJoins: 0, botStarts: 0, pendingJoins: 0, conversionRate: 0 };

  const TRACKER_CATEGORIES: { key: TrackerSection; label: string; icon: keyof typeof Ionicons.glyphMap; count?: number | null }[] = [
    { key: 'joins', label: 'Channel Join', icon: 'analytics-outline', count: (trackerDash?.channels || []).length },
    { key: 'connect', label: 'Connect Bots', icon: 'hardware-chip-outline', count: botsList.length },
    { key: 'links', label: 'Join Links', icon: 'link-outline', count: (trackerLinks || []).length },
  ];

  const kpiItems = [
    { label: 'TOTAL JOINS', value: kpis.totalJoins, color: '#6C55C5', icon: 'people', bg: 'rgba(108, 85, 197,0.12)', tab: 'joins', sub: 'Channel members' },
    { label: "TODAY'S JOINS", value: `+${kpis.todaysJoins}`, color: '#10B981', icon: 'calendar', bg: 'rgba(16,185,129,0.12)', tab: 'joins', sub: 'New joins today' },
    { label: 'THIS MONTH', value: `+${kpis.thisMonthJoins}`, color: '#06B6D4', icon: 'calendar-outline', bg: 'rgba(6,182,212,0.12)', tab: 'joins', sub: 'New this month' },
    { label: 'BOT STARTS', value: kpis.botStarts, color: '#8B5CF6', icon: 'sparkles', bg: 'rgba(139,92,246,0.12)', tab: 'connect', sub: 'Bot interactions' },
    { label: 'PENDING JOINS', value: kpis.pendingJoins, color: '#F59E0B', icon: 'time', bg: 'rgba(245,158,11,0.12)', tab: 'joins', sub: 'Started not joined' },
    { label: 'CONVERSION', value: `${kpis.conversionRate}%`, color: '#EC4899', icon: 'trending-up', bg: 'rgba(236,72,153,0.12)', tab: 'links', sub: 'Starts to joins' },
  ];

  const itemsPerRow = isTablet ? 3 : 2;
  const kpiRows: (typeof kpiItems)[] = [];
  for (let i = 0; i < kpiItems.length; i += itemsPerRow) {
    kpiRows.push(kpiItems.slice(i, i + itemsPerRow));
  }

  return (
    <>
      {/* HERO: Command Center (Responsive Header with Telegram Graphic) */}
      <ProductHeading
        title="Join tracker"
        action="Create link"
        onAction={() => onOpenModal('tracker_links')}
      />

      {/* Metrics */}
      <ProductMetrics
        items={[
          {
            label: "Total joins",
            value: kpis.totalJoins,
            onPress: () => setTrackerSection("joins"),
          },
          {
            label: "Today's joins",
            value: `+${kpis.todaysJoins}`,
            onPress: () => setTrackerSection("joins"),
          },
          {
            label: "Conversion",
            value: `${kpis.conversionRate}%`,
            onPress: () => setTrackerSection("links"),
          },
        ]}
      />

      {/* Category Filter Pill Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
      >
        {TRACKER_CATEGORIES.map((cat) => {
          const isSelected = trackerSection === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => {
                if (Platform.OS !== "web")
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTrackerSection(cat.key);
              }}
              style={{
                borderRadius: 5,
                paddingHorizontal: 14,
                paddingVertical: 9,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                borderWidth: 0.1,
                borderColor: isSelected ? colors.primary : colors.cardBorder,
                backgroundColor: isSelected ? colors.primary : colors.card,
              }}
            >
              <Ionicons
                name={cat.icon}
                size={14}
                color={isSelected ? colors.buttonPrimaryForeground : colors.textSecondary}
              />
              <Text
                style={{
                  color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary,
                  fontSize: 12.5,
                  fontWeight: isSelected ? "700" : "500",
                }}
              >
                {cat.label}
                {cat.count !== undefined && cat.count !== null
                  ? ` (${cat.count})`
                  : ""}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* SECTION 1: ANALYTICS & EVENTS */}
      {trackerSection === 'joins' && (
        <View style={{ gap: 14 }}>
          {/* Channel & Links Breakdown */}
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Channels & Links</Text>
                <Text style={styles.sectionSub} numberOfLines={1}>
                  {(trackerDash?.channels || []).length} connected{trackerDash?.period?.startDate ? ` · ${trackerDash.period.startDate} – ${trackerDash.period.endDate}` : ''}
                </Text>
              </View>
              {selectedChannel ? (
                <Pressable
                  onPress={() => setSelectedChannel(null)}
                  style={[styles.periodBadge, { backgroundColor: isDark ? 'rgba(185, 168, 255, 0.16)' : '#EDE9FE' }]}
                >
                  <Text style={[styles.periodBadgeText, { color: isDark ? '#B9A8FF' : '#6C55C5' }]}>Clear filter</Text>
                </Pressable>
              ) : null}
            </View>

            <View>
              {(trackerDash?.channels || []).length === 0 ? (
                <View style={[styles.sectionCard, card, styles.emptyCardInner]}>
                  <Ionicons name="bar-chart-outline" size={26} color={isDark ? '#B9A8FF' : '#6C55C5'} style={{ marginBottom: 6 }} />
                  <Text style={[styles.emptyCardTitle, txt]}>No Channel Activity Data</Text>
                  <Text style={styles.emptyCardSub}>
                    Connect your Telegram bot and add it to channels to start tracking member flows.
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={trackerDash?.channels || []}
                  keyExtractor={(chan: any) => String(chan.channel_id)}
                  scrollEnabled={false}
                  ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                  renderItem={({ item: chan }: { item: any }) => {
                    const isChanSelected = selectedChannel === chan.channel_name;
                    const accentInk = isDark ? '#B9A8FF' : '#6C55C5';
                    return (
                    <Pressable
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedChannel(isChanSelected ? null : chan.channel_name);
                      }}
                      style={[
                        styles.chanCard,
                        {
                          backgroundColor: colors.card,
                          borderWidth: isChanSelected ? 1.5 : 1,
                          borderColor: isChanSelected ? accentInk : colors.cardBorder,
                          borderRadius: 5,
                          padding: 14,
                          marginBottom: 0,

                        },
                      ]}
                    >
                      <View style={[styles.chanCardHeader, { marginBottom: 10 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 5, backgroundColor: isDark ? colors.surfaceSecondary : colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name="megaphone-outline" size={16} color={accentInk} />
                          </View>
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={[styles.chanName, txt, { fontSize: 15, fontWeight: '600' }]} numberOfLines={1}>{chan.channel_name}</Text>
                            <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 1 }} numberOfLines={1}>
                              {chan.all_active} active · {(chan.links || []).length} {(chan.links || []).length === 1 ? 'link' : 'links'}
                            </Text>
                          </View>
                        </View>
                        <View style={[styles.periodPill, { backgroundColor: isDark ? colors.surfaceSecondary : colors.accentSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 5 }]}>
                          <Text style={[styles.periodPillText, { color: accentInk }]}>
                            {isChanSelected ? 'Filtered' : `+${chan.period_joins} (7d)`}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.chanStats, { backgroundColor: colors.surfaceSecondary, borderRadius: 5, paddingVertical: 10, paddingHorizontal: 4, marginBottom: (chan.links && chan.links.length > 0) ? 10 : 0 }]}>
                        {[
                          { label: 'Joined', val: chan.joined, color: txt },
                          { label: '7d New', val: `+${chan.period_joins}`, color: { color: '#10B981' } },
                          { label: 'Left', val: chan.left, color: { color: '#EF4444' } },
                          { label: 'Active', val: chan.all_active, color: { color: accentInk } },
                        ].map((s, idx) => (
                          <View
                            key={idx}
                            style={[
                              styles.chanStatItem,
                              { flex: 1 },
                              idx > 0 && { borderLeftWidth: 1, borderLeftColor: isDark ? 'rgba(255,255,255,0.07)' : colors.border },
                            ]}
                          >
                            <Text style={[styles.chanStatVal, s.color as any, { fontSize: 15, fontWeight: '700' }]}>{s.val}</Text>
                            <Text style={[styles.chanStatLbl, { fontSize: 10, marginTop: 2, color: colors.textSecondary }]}>{s.label}</Text>
                          </View>
                        ))}
                      </View>
                      {chan.links && chan.links.length > 0 && (
                        <View style={styles.linksWrap}>
                          {(chan.links || []).map((link: any) => (
                            <View
                              key={String(link.id)}
                              style={[
                                styles.linkPill,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(108, 85, 197, 0.14)'
                                    : colors.accentSoft,
                                },
                              ]}
                            >
                              <Ionicons name="link-outline" size={12} color="#6C55C5" />
                              <Text style={[styles.linkPillTitle, txt]} numberOfLines={1}>
                                {link.title}
                              </Text>
                              <View style={styles.linkPillBadge}>
                                <Text style={styles.linkPillBadgeText}>+{link.joins} joins</Text>
                              </View>
                            </View>
                          ))}
                        </View>
                      )}
                    </Pressable>
                    );
                  }}
                />
              )}
            </View>
          </View>

          {/* New Users Event Stream */}
          <View style={[styles.sectionCard, card]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
                <Ionicons name="people-outline" size={15} color="#10B981" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>New Users Stream</Text>
                <Text style={styles.sectionSub} numberOfLines={1}>{filteredUsers.length} total events captured</Text>
              </View>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchBar, { backgroundColor: colors.backgroundSecondary }]}>
              <Ionicons name="search" size={16} color="#94A3B8" />
              <TextInput
                style={[styles.searchInput, txt]}
                placeholder="Search by name, ID or channel..."
                placeholderTextColor="#94A3B8"
                value={userSearch}
                onChangeText={setUserSearch}
              />
              {userSearch.length > 0 && (
                <Pressable onPress={() => setUserSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </Pressable>
              )}
            </View>

            {/* Channel Filter Pills */}
            {(trackerDash?.channels || []).length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    style={[
                      styles.filterPill,
                      !selectedChannel
                        ? styles.filterPillActive
                        : { backgroundColor: colors.backgroundSecondary, borderColor: 'transparent' },
                    ]}
                    onPress={() => setSelectedChannel(null)}
                  >
                    <Text style={[styles.filterPillText, !selectedChannel ? styles.filterPillTextActive : txt]}>
                      All Channels
                    </Text>
                  </Pressable>
                  {(trackerDash?.channels || []).map((c: any) => {
                    const active = selectedChannel === c.channel_name;
                    return (
                      <Pressable
                        key={String(c.channel_id)}
                        style={[
                          styles.filterPill,
                          active
                            ? styles.filterPillActive
                            : { backgroundColor: colors.backgroundSecondary, borderColor: 'transparent' },
                        ]}
                        onPress={() => setSelectedChannel(active ? null : c.channel_name)}
                      >
                        <Text style={[styles.filterPillText, active ? styles.filterPillTextActive : txt]}>
                          {c.channel_name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}

            {/* Filter Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['All', 'Active', 'Bot Start', 'Leave', 'Pending'] as const).map((st) => (
                  <Pressable
                    key={st}
                    style={[
                      styles.filterPill,
                      userFilter === st
                        ? styles.filterPillActive
                        : { backgroundColor: colors.backgroundSecondary, borderColor: 'transparent' },
                    ]}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setUserFilter(st);
                    }}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        userFilter === st ? styles.filterPillTextActive : txt,
                      ]}
                    >
                      {st}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Virtualized User Event List */}
            <FlatList
              data={displayedUsers}
              keyExtractor={(user: any, index: number) => String(user.id || user.telegram_user_id || `u_${index}`)}
              scrollEnabled={false}
              initialNumToRender={15}
              maxToRenderPerBatch={20}
              ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
              renderItem={({ item: user }: { item: any }) => {
                const sc = statusColor(user.status);
                const userNameStr = user.name || user.first_name || 'User';
                return (
                  <View style={[styles.userRow, { backgroundColor: colors.backgroundSecondary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <View style={styles.userAvatar}>
                        <Text style={styles.userAvatarText}>{userNameStr.charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.userName, txt]} numberOfLines={1}>{userNameStr}</Text>
                        <Text style={styles.userSub} numberOfLines={1}>
                          ID: {user.telegram_user_id || 'N/A'} • {user.channel_name || 'Channel'}
                        </Text>
                        <Text style={styles.userTime}>{user.time_ago || 'Recent'}</Text>
                      </View>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                      <Text style={[styles.statusPillText, { color: sc.text }]}>{user.status}</Text>
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyCardInner}>
                  <Ionicons name="search-outline" size={24} color="#94A3B8" style={{ marginBottom: 4 }} />
                  <Text style={[styles.emptyCardTitle, txt]}>No Events Found</Text>
                  <Text style={styles.emptyCardSub}>Try adjusting your filter or search keywords.</Text>
                </View>
              }
              ListFooterComponent={
                filteredUsers.length > visibleLimit ? (
                  <Pressable
                    style={styles.loadMoreBtn}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setVisibleLimit((prev) => prev + 25);
                    }}
                  >
                    <Text style={styles.loadMoreBtnText}>
                      Show More ({filteredUsers.length - visibleLimit} remaining)
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#6C55C5" />
                  </Pressable>
                ) : undefined
              }
            />
          </View>
        </View>
      )}

      {/* SECTION 2: CONNECTED BOTS */}
      {trackerSection === 'connect' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(108, 85, 197,0.12)' }]}>
              <Ionicons name="hardware-chip-outline" size={15} color="#6C55C5" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Connected Bots</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>{botsList.length} bots mapped to channels</Text>
            </View>
            <Pressable
              style={styles.addMiniBtn}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onOpenModal('tracker_connect');
              }}
            >
              <Ionicons name="add" size={13} color="#FFFFFF" />
              <Text style={styles.addMiniBtnText}>Connect Bot</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 8 }}>
            {botsList.length === 0 ? (
              <View style={styles.emptyCardInner}>
                <Ionicons name="hardware-chip-outline" size={32} color="#6C55C5" style={{ marginBottom: 8 }} />
                <Text style={[styles.emptyCardTitle, txt]}>No Bots Connected</Text>
                <Text style={styles.emptyCardSub}>
                  Connect your Telegram bot to track joins and generate deep tracking links.
                </Text>
                <Pressable
                  style={[styles.primaryBtn, { marginTop: 12 }]}
                  onPress={() => onOpenModal('tracker_connect')}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Connect First Bot</Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={botsList}
                keyExtractor={(bot: any) => String(bot.id || bot.bot_username)}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                renderItem={({ item: bot }: { item: any }) => (
                  <View style={[styles.botCard, { backgroundColor: colors.backgroundSecondary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={styles.botAvatar}>
                        <Text style={styles.botAvatarText}>{(bot.bot_name || 'B').charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.botTitle, txt]} numberOfLines={1}>{bot.bot_name}</Text>
                          <View style={styles.activePill}>
                            <Text style={styles.activePillText}>{bot.status || 'ACTIVE'}</Text>
                          </View>
                        </View>
                        <Text style={styles.botUsername}>@{bot.bot_username}</Text>
                      </View>
                      <Pressable
                        style={styles.createLinkBtn}
                        onPress={() => {
                          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          onOpenModal('tracker_links');
                        }}
                      >
                        <Text style={styles.createLinkBtnText}>Create Link</Text>
                      </Pressable>
                    </View>
                    <View style={[styles.mappedRow, border, { flexWrap: 'wrap' }]}>
                      <Text style={styles.mappedLabel}>MAPPED CHANNELS:</Text>
                      {(() => {
                        const botMappings = (chats || []).filter(
                          (m: any) =>
                            (m.bot_id && bot.id && String(m.bot_id) === String(bot.id)) ||
                            (m.bot_username && bot.bot_username && m.bot_username === bot.bot_username)
                        );
                        if (botMappings.length > 0) {
                          return botMappings.map((m: any) => (
                            <View key={String(m.id || m.channel_id)} style={styles.channelTag}>
                              <Ionicons name="radio-button-on" size={10} color="#059669" />
                              <Text style={styles.channelTagText} numberOfLines={1}>
                                {m.channel_name || `Channel ${m.channel_id}`}
                              </Text>
                            </View>
                          ));
                        }
                        if (bot.channel_name) {
                          return (
                            <View style={styles.channelTag}>
                              <Ionicons name="radio-button-on" size={10} color="#059669" />
                              <Text style={styles.channelTagText} numberOfLines={1}>{bot.channel_name}</Text>
                            </View>
                          );
                        }
                        return <Text style={{ fontSize: 11, color: '#94A3B8' }}>No channels mapped</Text>;
                      })()}
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </View>
      )}

      {/* SECTION 3: JOIN LINKS */}
      {trackerSection === 'links' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(6,182,212,0.12)' }]}>
              <Ionicons name="globe-outline" size={15} color="#06B6D4" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Tracking Links</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>{filteredLinks.length} deep join links</Text>
            </View>
            <Pressable
              style={styles.addMiniBtn}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onOpenModal('tracker_links');
              }}
            >
              <Ionicons name="add" size={13} color="#FFFFFF" />
              <Text style={styles.addMiniBtnText}>Create Link</Text>
            </Pressable>
          </View>

          {/* Channel Filter Pills for Links */}
          {linkChannelOptions.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8, marginBottom: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  style={[
                    styles.filterPill,
                    !selectedLinkChannel
                      ? styles.filterPillActive
                      : { backgroundColor: colors.backgroundSecondary, borderColor: 'transparent' },
                  ]}
                  onPress={() => setSelectedLinkChannel(null)}
                >
                  <Text style={[styles.filterPillText, !selectedLinkChannel ? styles.filterPillTextActive : txt]}>
                    All Channels
                  </Text>
                </Pressable>
                {linkChannelOptions.map((cname) => {
                  const active = selectedLinkChannel === cname;
                  return (
                    <Pressable
                      key={cname}
                      style={[
                        styles.filterPill,
                        active
                          ? styles.filterPillActive
                          : { backgroundColor: colors.backgroundSecondary, borderColor: 'transparent' },
                      ]}
                      onPress={() => setSelectedLinkChannel(active ? null : cname)}
                    >
                      <Text style={[styles.filterPillText, active ? styles.filterPillTextActive : txt]}>
                        {cname}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}

          <View style={{ marginTop: 8 }}>
            {filteredLinks.length === 0 ? (
              <View style={styles.emptyCardInner}>
                <Ionicons name="link-outline" size={32} color="#6C55C5" style={{ marginBottom: 8 }} />
                <Text style={[styles.emptyCardTitle, txt]}>No Tracking Links</Text>
                <Text style={styles.emptyCardSub}>
                  {selectedLinkChannel
                    ? `No links found for ${selectedLinkChannel}.`
                    : 'Create customized invite links for marketing campaigns and monitor conversion rates.'}
                </Text>
                <Pressable
                  style={[styles.primaryBtn, { marginTop: 12 }]}
                  onPress={() => onOpenModal('tracker_links')}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Create First Link</Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={filteredLinks}
                keyExtractor={(link: any, idx: number) => String(link.id || idx)}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                renderItem={({ item: link, index: idx }: { item: any; index: number }) => {
                  const linkTitle = link.name || link.title || 'Tracking Link';
                  const botUsername = link.bot?.bot_username || link.bot_username || '';
                  const channelName = link.channel_mapping?.channel_name || link.channel_name || (link.bot?.bot_name ? `${link.bot.bot_name}` : '');
                  const users = link.users || [];
                  const starts = users.length > 0 ? users.length : (link.bot_starts ?? 0);
                  const joined = users.length > 0 ? users.filter((u: any) => (u.joined_channel || u.status === 'Active') && !u.left_channel).length : (link.joined ?? 0);
                  const convRate = starts > 0 ? Math.round((joined / starts) * 100) : (link.conversion_rate ?? 0);
                  const copyUrl = link.deep_link_url || (botUsername ? `https://t.me/${botUsername}?start=${link.slug}` : `https://t.me?start=${link.slug}`);
                  const linkId = link.id || String(idx);

                  return (
                    <View style={[styles.botCard, { backgroundColor: colors.backgroundSecondary }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={[styles.botTitle, txt]} numberOfLines={1}>{linkTitle}</Text>
                          <Text style={styles.botUsername} numberOfLines={1}>
                            {channelName ? `${channelName} ` : ''}{botUsername ? `@${botUsername}` : ''}
                          </Text>
                          {link.is_auto_fetched ? (
                            <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
                              <View style={{ backgroundColor: 'rgba(108, 85, 197,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                                <Text style={{ fontSize: 9, color: '#6C55C5', fontWeight: '700' }}>Auto-Fetched from Telegram</Text>
                              </View>
                            </View>
                          ) : undefined}
                        </View>
                        <Pressable
                          style={[
                            styles.createLinkBtn,
                            copiedLinkId === linkId && { backgroundColor: 'rgba(16,185,129,0.15)' },
                          ]}
                          onPress={() => handleCopyLink(copyUrl, linkId)}
                        >
                          <Ionicons
                            name={copiedLinkId === linkId ? 'checkmark-circle' : 'copy-outline'}
                            size={13}
                            color={copiedLinkId === linkId ? '#10B981' : '#6C55C5'}
                          />
                          <Text
                            style={[
                              styles.createLinkBtnText,
                              copiedLinkId === linkId && { color: '#10B981' },
                            ]}
                          >
                            {copiedLinkId === linkId ? 'Copied' : 'Copy Link'}
                          </Text>
                        </Pressable>
                      </View>
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: 10,
                          marginTop: 10,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#E9E6F2',
                        }}
                      >
                        <View style={styles.statPillSmall}>
                          <Text style={styles.statPillLabel}>Starts</Text>
                          <Text style={[styles.statPillVal, { color: '#6C55C5' }]}>{starts}</Text>
                        </View>
                        <View style={styles.statPillSmall}>
                          <Text style={styles.statPillLabel}>Joins</Text>
                          <Text style={[styles.statPillVal, { color: '#10B981' }]}>{joined}</Text>
                        </View>
                        <View style={styles.statPillSmall}>
                          <Text style={styles.statPillLabel}>Rate</Text>
                          <Text style={[styles.statPillVal, { color: '#EC4899' }]}>{convRate}%</Text>
                        </View>
                      </View>
                    </View>
                  );
                }}
              />
            )}
          </View>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    padding: 14,
    borderRadius: 5,
    borderWidth: 0.1,
    marginBottom: 12,

  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionTitle: { fontSize: 18, fontWeight: '500', lineHeight: 24 },
  sectionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#6C55C5',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 5,
    flexShrink: 0,
  },
  addMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  periodBadge: { backgroundColor: 'rgba(108, 85, 197,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  periodBadgeText: { fontSize: 10, fontWeight: '700', color: '#6C55C5' },
  chanCard: { borderRadius: 5, padding: 12, marginBottom: 8, borderWidth: 0.1 },
  chanCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, borderRadius: 5, borderWidth: 0},
  chanName: { fontSize: 13, fontWeight: '700', flex: 1 },
  periodPill: { backgroundColor: 'rgba(108, 85, 197,0.1)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  periodPillText: { fontSize: 10, fontWeight: '700', color: '#6C55C5' },
  chanStats: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  chanStatItem: { alignItems: 'center' },
  chanStatLbl: { fontSize: 9, fontWeight: '800', color: '#777383', letterSpacing: 0.3 },
  chanStatVal: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  linksWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  linkPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(108, 85, 197,0.08)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  linkPillTitle: { fontSize: 11, fontWeight: '600', maxWidth: 120 },
  linkPillBadge: { backgroundColor: '#6C55C5', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5 },
  linkPillBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '700' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 5, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 0, marginBottom: 10, minHeight: 48 },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '500' },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 5, borderWidth: 0.1 },
  filterPillActive: { backgroundColor: '#6C55C5', borderColor: '#6C55C5' },
  filterPillText: { fontSize: 12, fontWeight: '600' },
  filterPillTextActive: { color: '#FFFFFF', fontWeight: '700' },
  userRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 5, marginBottom: 6 },
  userAvatar: { width: 36, height: 36, borderRadius: 5, backgroundColor: '#6C55C5', alignItems: 'center', justifyContent: 'center' },
  userAvatarText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  userName: { fontSize: 13, fontWeight: '700' },
  userSub: { fontSize: 13, color: '#716B7C', marginTop: 1 },
  userTime: { fontSize: 10, color: '#777383', marginTop: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, borderWidth: 0.1 },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  botCard: { padding: 14, borderRadius: 5, borderWidth: 0},
  botAvatar: { width: 36, height: 36, borderRadius: 5, backgroundColor: '#6C55C5', alignItems: 'center', justifyContent: 'center' },
  botAvatarText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  botTitle: { fontSize: 13, fontWeight: '700' },
  botUsername: { fontSize: 11, color: '#64748B', marginTop: 2 },
  activePill: { backgroundColor: 'rgba(16,185,129,0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  activePillText: { fontSize: 9, fontWeight: '800', color: '#10B981' },
  createLinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(108, 85, 197,0.1)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 5, flexShrink: 0 },
  createLinkBtnText: { color: '#6C55C5', fontSize: 11, fontWeight: '700' },
  mappedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingTop: 8, borderTopWidth: 1 },
  mappedLabel: { fontSize: 9, fontWeight: '800', color: '#777383', letterSpacing: 0.5 },
  channelTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(5,150,105,0.1)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  channelTagText: { fontSize: 11, fontWeight: '600', color: '#059669' },
  statPillSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.03)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  statPillLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  statPillVal: {
    fontSize: 11,
    fontWeight: '800',
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 5,
    marginTop: 8,
    backgroundColor: 'rgba(108, 85, 197,0.08)',
  },
  loadMoreBtnText: {
    color: '#6C55C5',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#6C55C5', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 5, minHeight: 44},
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emptyCardInner: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
  emptyCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyCardSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 280,
  },
});
