import { ProductButton, ProductMetrics } from "@/components/ProductUI";
import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '@/utils/haptics';
import React, { useMemo, useRef, useState } from 'react';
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
import { TelegramToolKey } from '../types';

type TrackerSection = 'joins' | 'connect' | 'links';
type UserStreamFilter = 'All' | 'Active' | 'Bot Start' | 'Leave' | 'Pending';

const STREAM_FILTER_OPTIONS: {
  key: UserStreamFilter;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'All', label: 'All Events', icon: 'layers-outline' },
  { key: 'Active', label: 'Active', icon: 'checkmark-circle-outline' },
  { key: 'Bot Start', label: 'Bot Start', icon: 'flash-outline' },
  { key: 'Leave', label: 'Leave', icon: 'exit-outline' },
  { key: 'Pending', label: 'Pending', icon: 'time-outline' },
];

interface TrackerScreenProps {
  botsList: any[];
  chats?: any[];
  trackerDash: any;
  trackerLinks: any[];
  onOpenModal: (key: TelegramToolKey | 'tracker_connect' | 'tracker_links') => void;
}

export const TrackerScreen: React.FC<TrackerScreenProps> = ({
  botsList,
  chats = [],
  trackerDash,
  trackerLinks,
  onOpenModal,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();

  const [trackerSection, setTrackerSection] = useState<TrackerSection>('joins');
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
  const [selectedLinkChannel, setSelectedLinkChannel] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<UserStreamFilter>('All');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(25);
  const channelsListRef = useRef<FlatList>(null);

  const cardStyle = {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
  };
  const txtStyle = { color: colors.text };
  const subTxtStyle = { color: colors.textSecondary };

  // Main channel categories: "All Channels" + every connected channel (e.g. Testing, Test md, ...)
  const channelCategoryNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    const addName = (raw?: string) => {
      const trimmed = (raw || '').trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        names.push(trimmed);
      }
    };

    (trackerDash?.channels || []).forEach((c: any) => addName(c.channel_name));
    (trackerDash?.newUsers || []).forEach((u: any) => addName(u.channel_name));
    return names;
  }, [trackerDash?.channels, trackerDash?.newUsers]);

  // Keep all connected channels visible in the horizontal scroll (highlighting the selected one)
  const visibleChannels = useMemo(() => {
    return trackerDash?.channels || [];
  }, [trackerDash?.channels]);

  const handleSelectChannel = (channelName: string | null) => {
    setSelectedChannel(channelName);
    setVisibleLimit(25);
    if (channelName && channelsListRef.current) {
      const idx = visibleChannels.findIndex(
        (c: any) =>
          (c.channel_name || '').trim().toLowerCase() === channelName.trim().toLowerCase()
      );
      if (idx >= 0) {
        try {
          channelsListRef.current.scrollToIndex({
            index: idx,
            animated: true,
            viewPosition: 0.2,
          });
        } catch {}
      }
    }
  };

  // Base list of users filtered by main channel category + search (used for dropdown status counts)
  const channelMatchedUsers = useMemo(() => {
    const list = trackerDash?.newUsers || [];
    const q = userSearch.trim().toLowerCase();
    return list.filter((u: any) => {
      const nameStr = (u.name || u.first_name || '').toLowerCase();
      const chanStr = (u.channel_name || '').trim().toLowerCase();
      const matchesSearch =
        !q ||
        nameStr.includes(q) ||
        chanStr.includes(q) ||
        String(u.telegram_user_id || '').includes(q);
      const matchesChannel =
        !selectedChannel || chanStr === selectedChannel.toLowerCase();
      return matchesSearch && matchesChannel;
    });
  }, [trackerDash?.newUsers, userSearch, selectedChannel]);

  const statusCounts = useMemo(() => {
    const counts: Record<UserStreamFilter, number> = {
      All: channelMatchedUsers.length,
      Active: 0,
      'Bot Start': 0,
      Leave: 0,
      Pending: 0,
    };
    channelMatchedUsers.forEach((u: any) => {
      if (u.status === 'Active') counts.Active += 1;
      else if (u.status === 'Bot Start') counts['Bot Start'] += 1;
      else if (u.status === 'Leave') counts.Leave += 1;
      else if (u.status === 'Pending') counts.Pending += 1;
    });
    return counts;
  }, [channelMatchedUsers]);

  const filteredUsers = useMemo(() => {
    if (userFilter === 'All') return channelMatchedUsers;
    return channelMatchedUsers.filter((u: any) => u.status === userFilter);
  }, [channelMatchedUsers, userFilter]);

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
      case 'Active':
        return { bg: 'rgba(16,185,129,0.12)', text: '#10B981', border: 'rgba(16,185,129,0.25)' };
      case 'Bot Start':
        return { bg: 'rgba(108, 85, 197,0.12)', text: '#6C55C5', border: 'rgba(108, 85, 197,0.25)' };
      case 'Leave':
        return { bg: 'rgba(239,68,68,0.12)', text: '#EF4444', border: 'rgba(239,68,68,0.25)' };
      default:
        return { bg: 'rgba(245,158,11,0.12)', text: '#F59E0B', border: 'rgba(245,158,11,0.25)' };
    }
  };

  const kpis = trackerDash?.kpis || {
    totalJoins: 0,
    todaysJoins: 0,
    thisMonthJoins: 0,
    botStarts: 0,
    pendingJoins: 0,
    conversionRate: 0,
  };

  const TRACKER_TABS: {
    key: TrackerSection;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    count?: number | null;
  }[] = [
    {
      key: 'joins',
      label: 'Channel Join',
      icon: 'analytics-outline',
      count: (trackerDash?.channels || []).length,
    },
    { key: 'connect', label: 'Connect Bots', icon: 'hardware-chip-outline', count: botsList.length },
    { key: 'links', label: 'Join Links', icon: 'link-outline', count: (trackerLinks || []).length },
  ];

  const channelCardWidth = Math.min(width - 56, 304);

  const selectedFilterMeta =
    STREAM_FILTER_OPTIONS.find((opt) => opt.key === userFilter) || STREAM_FILTER_OPTIONS[0];

  const triggerLightHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  return (
    <>
      {/* HERO HEADER ROW */}
      <View style={styles.heroRow}>
        <Text
          style={[styles.heroTitle, txtStyle]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          Join tracker
        </Text>
        <ProductButton
          label="Create link"
          icon="add"
          onPress={() => onOpenModal('tracker_links')}
        />
      </View>

      {/* KPI SUMMARY STRIP */}
      <ProductMetrics
        items={[
          {
            label: "Total joins",
            value: kpis.totalJoins,
            onPress: () => setTrackerSection('joins'),
          },
          {
            label: "Today's joins",
            value: `+${kpis.todaysJoins}`,
            onPress: () => setTrackerSection('joins'),
          },
          {
            label: "Conversion",
            value: `${kpis.conversionRate}%`,
            onPress: () => setTrackerSection('links'),
          },
        ]}
      />

      {/* TOP SECTION SWITCHER */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
      >
        {TRACKER_TABS.map((cat) => {
          const isSelected = trackerSection === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => {
                triggerLightHaptic();
                setTrackerSection(cat.key);
              }}
              style={{
                borderRadius: HOME_RADIUS.sm,
                paddingHorizontal: 14,
                paddingVertical: 9,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderWidth: 1,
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
                  fontWeight: isSelected ? '700' : '500',
                }}
              >
                {cat.label}
                {cat.count !== undefined && cat.count !== null ? ` (${cat.count})` : ''}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* SECTION 1: CHANNEL JOIN */}
      {trackerSection === 'joins' && (
        <View style={{ gap: 16 }}>
          {/* MAIN CATEGORY FILTER: All Channels, Testing, Test md, etc. */}
          {channelCategoryNames.length > 0 && (
            <View style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.microHeading, subTxtStyle]}>CONNECTED CHANNELS</Text>
                {selectedChannel && (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      handleSelectChannel(null);
                    }}
                    hitSlop={6}
                  >
                    <Text style={[styles.clearText, { color: colors.text }]}>Show all</Text>
                  </Pressable>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    handleSelectChannel(null);
                  }}
                  style={[
                    styles.mainCategoryPill,
                    {
                      backgroundColor: !selectedChannel ? colors.buttonPrimary : colors.card,
                      borderColor: !selectedChannel ? colors.buttonPrimary : colors.cardBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="apps-outline"
                    size={13}
                    color={!selectedChannel ? colors.buttonPrimaryForeground : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.mainCategoryText,
                      { color: !selectedChannel ? colors.buttonPrimaryForeground : colors.text },
                    ]}
                  >
                    All Channels
                  </Text>
                </Pressable>

                {channelCategoryNames.map((cname) => {
                  const isActive =
                    selectedChannel?.toLowerCase() === cname.toLowerCase();
                  return (
                    <Pressable
                      key={cname}
                      onPress={() => {
                        triggerLightHaptic();
                        handleSelectChannel(isActive ? null : cname);
                      }}
                      style={[
                        styles.mainCategoryPill,
                        {
                          backgroundColor: isActive ? colors.buttonPrimary : colors.card,
                          borderColor: isActive ? colors.buttonPrimary : colors.cardBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name="megaphone-outline"
                        size={13}
                        color={isActive ? colors.buttonPrimaryForeground : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.mainCategoryText,
                          { color: isActive ? colors.buttonPrimaryForeground : colors.text },
                        ]}
                      >
                        {cname}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* JOINED CHANNELS: Horizontal Scroll */}
          <View style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.sectionTitle, txtStyle]} numberOfLines={1}>
                  Joined Channels
                </Text>
                <Text style={[styles.sectionSub, subTxtStyle]} numberOfLines={1}>
                  {visibleChannels.length} {visibleChannels.length === 1 ? 'channel' : 'channels'}
                  {trackerDash?.period?.startDate
                    ? ` · ${trackerDash.period.startDate} – ${trackerDash.period.endDate}`
                    : ''}
                  {visibleChannels.length > 1 ? ' · Swipe to view all' : ''}
                </Text>
              </View>
            </View>

            {visibleChannels.length === 0 ? (
              <View style={[styles.sectionCard, cardStyle, styles.emptyCardInner]}>
                <Ionicons
                  name="bar-chart-outline"
                  size={26}
                  color={colors.textSecondary}
                  style={{ marginBottom: 6 }}
                />
                <Text style={[styles.emptyCardTitle, txtStyle]}>No Channel Activity Data</Text>
                <Text style={[styles.emptyCardSub, subTxtStyle]}>
                  Connect your Telegram bot and add it to channels to start tracking member flows.
                </Text>
              </View>
            ) : (
              <FlatList
                ref={channelsListRef}
                horizontal
                data={visibleChannels}
                keyExtractor={(chan: any) => String(chan.channel_id || chan.channel_name)}
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                onScrollToIndexFailed={() => {}}
                contentContainerStyle={{ gap: 10, paddingRight: 4 }}
                renderItem={({ item: chan }: { item: any }) => {
                  const isChanSelected =
                    selectedChannel?.toLowerCase() === (chan.channel_name || '').toLowerCase();
                  return (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        handleSelectChannel(isChanSelected ? null : chan.channel_name);
                      }}
                      style={[
                        styles.chanCard,
                        {
                          width: channelCardWidth,
                          backgroundColor: isChanSelected
                            ? isDark
                              ? '#18181C'
                              : '#F4F4F5'
                            : colors.card,
                          borderColor: isChanSelected ? colors.primary : colors.cardBorder,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <View style={styles.chanCardHeader}>
                        <View style={styles.chanTitleGroup}>
                          <View
                            style={[
                              styles.chanIconBox,
                              {
                                backgroundColor: isChanSelected
                                  ? colors.buttonPrimary
                                  : colors.surfaceSecondary,
                                borderColor: colors.cardBorder,
                              },
                            ]}
                          >
                            <Ionicons
                              name="megaphone-outline"
                              size={16}
                              color={isChanSelected ? colors.buttonPrimaryForeground : colors.text}
                            />
                          </View>
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={[styles.chanName, txtStyle]} numberOfLines={1}>
                              {chan.channel_name}
                            </Text>
                            <Text style={[styles.chanMetaSub, subTxtStyle]} numberOfLines={1}>
                              {chan.all_active} active · {(chan.links || []).length}{' '}
                              {(chan.links || []).length === 1 ? 'link' : 'links'}
                            </Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.periodPill,
                            {
                              backgroundColor: isChanSelected
                                ? colors.buttonPrimary
                                : colors.surfaceSecondary,
                              borderColor: colors.cardBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.periodPillText,
                              {
                                color: isChanSelected
                                  ? colors.buttonPrimaryForeground
                                  : colors.text,
                              },
                            ]}
                          >
                            {isChanSelected ? 'Selected' : `+${chan.period_joins} (7d)`}
                          </Text>
                        </View>
                      </View>

                      {/* 4-column metric bar */}
                      <View
                        style={[
                          styles.chanStats,
                          {
                            backgroundColor: colors.surfaceSecondary,
                            borderColor: colors.cardBorder,
                          },
                        ]}
                      >
                        {[
                          { label: 'Joined', val: chan.joined, color: txtStyle },
                          { label: '7d New', val: `+${chan.period_joins}`, color: { color: '#10B981' } },
                          { label: 'Left', val: chan.left, color: { color: '#EF4444' } },
                          { label: 'Active', val: chan.all_active, color: txtStyle },
                        ].map((s, idx) => (
                          <View
                            key={idx}
                            style={[
                              styles.chanStatItem,
                              idx > 0 && {
                                borderLeftWidth: 0.1,
                                borderLeftColor: colors.cardBorder,
                              },
                            ]}
                          >
                            <Text style={[styles.chanStatVal, s.color]}>{s.val}</Text>
                            <Text style={[styles.chanStatLbl, subTxtStyle]}>{s.label}</Text>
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
                                  backgroundColor: colors.surfaceSecondary,
                                  borderColor: colors.cardBorder,
                                },
                              ]}
                            >
                              <Ionicons name="link-outline" size={12} color={colors.textSecondary} />
                              <Text style={[styles.linkPillTitle, txtStyle]} numberOfLines={1}>
                                {link.title}
                              </Text>
                              <View
                                style={[
                                  styles.linkPillBadge,
                                  { backgroundColor: colors.buttonPrimary },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.linkPillBadgeText,
                                    { color: colors.buttonPrimaryForeground },
                                  ]}
                                >
                                  +{link.joins}
                                </Text>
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

          {/* NEW USERS STREAM WITH DROPDOWN FILTER */}
          <View style={{ marginBottom: 12, marginTop: 4 }}>
            <View style={styles.streamHeaderRow}>
              <View style={styles.streamHeaderLeft}>
                <View
                  style={[
                    styles.sectionIconCircle,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.cardBorder,
                    },
                  ]}
                >
                  <Ionicons name="people-outline" size={16} color={colors.text} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.sectionTitle, txtStyle]} numberOfLines={1}>
                    New Users Stream
                  </Text>
                  <Text style={[styles.sectionSub, subTxtStyle]} numberOfLines={1}>
                    {filteredUsers.length} {filteredUsers.length === 1 ? 'event' : 'events'}
                    {selectedChannel ? ` in ${selectedChannel}` : ''}
                  </Text>
                </View>
              </View>

              {/* Status Filter Dropdown Trigger */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Filter user events, currently ${selectedFilterMeta.label}`}
                onPress={() => {
                  triggerLightHaptic();
                  setIsFilterDropdownOpen((prev) => !prev);
                }}
                style={[
                  styles.dropdownTrigger,
                  {
                    backgroundColor: colors.card,
                    borderColor: isFilterDropdownOpen ? colors.primary : colors.cardBorder,
                  },
                ]}
              >
                <Ionicons name={selectedFilterMeta.icon} size={13} color={colors.text} />
                <Text style={[styles.dropdownTriggerText, txtStyle]} numberOfLines={1}>
                  {selectedFilterMeta.label}
                </Text>
                <Ionicons
                  name={isFilterDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            {/* Dropdown Menu Panel */}
            {isFilterDropdownOpen && (
              <View
                style={[
                  styles.dropdownMenu,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.cardBorder,
                  },
                ]}
              >
                {STREAM_FILTER_OPTIONS.map((opt, idx) => {
                  const isActive = userFilter === opt.key;
                  const count = statusCounts[opt.key] ?? 0;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        triggerLightHaptic();
                        setUserFilter(opt.key);
                        setVisibleLimit(25);
                        setIsFilterDropdownOpen(false);
                      }}
                      style={[
                        styles.dropdownOptionRow,
                        idx > 0 && {
                          borderTopWidth: 0.1,
                          borderTopColor: colors.cardBorder,
                        },
                        isActive && {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.06)'
                            : 'rgba(0, 0, 0, 0.04)',
                        },
                      ]}
                    >
                      <View style={styles.dropdownOptionLeft}>
                        <Ionicons
                          name={opt.icon}
                          size={15}
                          color={isActive ? colors.text : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.dropdownOptionLabel,
                            {
                              color: isActive ? colors.text : colors.textSecondary,
                              fontWeight: isActive ? '700' : '500',
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </View>
                      <View style={styles.dropdownOptionRight}>
                        <View
                          style={[
                            styles.dropdownCountBadge,
                            {
                              backgroundColor: colors.card,
                              borderColor: colors.cardBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.dropdownCountText, subTxtStyle]}>{count}</Text>
                        </View>
                        {isActive && (
                          <Ionicons name="checkmark" size={15} color={colors.text} />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Search Bar */}
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <Ionicons name="search" size={16} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, txtStyle]}
                placeholder="Search by name, ID or channel..."
                placeholderTextColor={colors.textSecondary}
                value={userSearch}
                onChangeText={(text) => {
                  setUserSearch(text);
                  setVisibleLimit(25);
                }}
              />
              {userSearch.length > 0 && (
                <Pressable onPress={() => setUserSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

            {/* User Event List */}
            <FlatList
              data={displayedUsers}
              keyExtractor={(user: any, index: number) =>
                String(user.id || user.telegram_user_id || `u_${index}`)
              }
              scrollEnabled={false}
              initialNumToRender={15}
              maxToRenderPerBatch={20}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item: user }: { item: any }) => {
                const sc = statusColor(user.status);
                const userNameStr = user.name || user.first_name || 'User';
                return (
                  <View
                    style={[
                      styles.userRow,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                  >
                    <View style={styles.userRowLeft}>
                      <View
                        style={[
                          styles.userAvatar,
                          {
                            backgroundColor: colors.buttonPrimary,
                            borderColor: colors.cardBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.userAvatarText,
                            { color: colors.buttonPrimaryForeground },
                          ]}
                        >
                          {userNameStr.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.userName, txtStyle]} numberOfLines={1}>
                          {userNameStr}
                        </Text>
                        <Text style={[styles.userSub, subTxtStyle]} numberOfLines={1}>
                          ID: {user.telegram_user_id || 'N/A'} · {user.channel_name || 'Channel'}
                        </Text>
                        <Text style={[styles.userTime, subTxtStyle]}>
                          {user.time_ago || 'Recent'}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: sc.bg, borderColor: sc.border },
                      ]}
                    >
                      <Text style={[styles.statusPillText, { color: sc.text }]}>
                        {user.status}
                      </Text>
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyCardInner}>
                  <Ionicons
                    name="search-outline"
                    size={24}
                    color={colors.textSecondary}
                    style={{ marginBottom: 4 }}
                  />
                  <Text style={[styles.emptyCardTitle, txtStyle]}>No Events Found</Text>
                  <Text style={[styles.emptyCardSub, subTxtStyle]}>
                    Try selecting All Channels or changing your filter or search keywords.
                  </Text>
                </View>
              }
              ListFooterComponent={
                filteredUsers.length > visibleLimit ? (
                  <Pressable
                    style={[
                      styles.loadMoreBtn,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                    onPress={() => {
                      triggerLightHaptic();
                      setVisibleLimit((prev) => prev + 25);
                    }}
                  >
                    <Text style={[styles.loadMoreBtnText, txtStyle]}>
                      Show More ({filteredUsers.length - visibleLimit} remaining)
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.text} />
                  </Pressable>
                ) : undefined
              }
            />
          </View>
        </View>
      )}

      {/* SECTION 2: CONNECTED BOTS */}
      {trackerSection === 'connect' && (
        <View style={[styles.sectionCard, cardStyle]}>
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIconCircle,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <Ionicons name="hardware-chip-outline" size={15} color={colors.text} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txtStyle]} numberOfLines={1}>
                Connected Bots
              </Text>
              <Text style={[styles.sectionSub, subTxtStyle]} numberOfLines={1}>
                {botsList.length} bots mapped to channels
              </Text>
            </View>
            <Pressable
              style={[styles.addMiniBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={() => {
                triggerLightHaptic();
                onOpenModal('tracker_connect');
              }}
            >
              <Ionicons name="add" size={13} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.addMiniBtnText, { color: colors.buttonPrimaryForeground }]}>
                Connect Bot
              </Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 10 }}>
            {botsList.length === 0 ? (
              <View style={styles.emptyCardInner}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={32}
                  color={colors.textSecondary}
                  style={{ marginBottom: 8 }}
                />
                <Text style={[styles.emptyCardTitle, txtStyle]}>No Bots Connected</Text>
                <Text style={[styles.emptyCardSub, subTxtStyle]}>
                  Connect your Telegram bot to track joins and generate deep tracking links.
                </Text>
                <Pressable
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: colors.buttonPrimary, marginTop: 12 },
                  ]}
                  onPress={() => onOpenModal('tracker_connect')}
                >
                  <Ionicons name="add" size={16} color={colors.buttonPrimaryForeground} />
                  <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>
                    Connect First Bot
                  </Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={botsList}
                keyExtractor={(bot: any) => String(bot.id || bot.bot_username)}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                renderItem={({ item: bot }: { item: any }) => (
                  <View
                    style={[
                      styles.botCard,
                      {
                        backgroundColor: colors.surfaceSecondary,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View
                        style={[
                          styles.botAvatar,
                          { backgroundColor: colors.buttonPrimary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.botAvatarText,
                            { color: colors.buttonPrimaryForeground },
                          ]}
                        >
                          {(bot.bot_name || 'B').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.botTitle, txtStyle]} numberOfLines={1}>
                            {bot.bot_name}
                          </Text>
                          <View style={styles.activePill}>
                            <Text style={styles.activePillText}>{bot.status || 'ACTIVE'}</Text>
                          </View>
                        </View>
                        <Text style={[styles.botUsername, subTxtStyle]}>
                          @{bot.bot_username}
                        </Text>
                      </View>
                      <Pressable
                        style={[
                          styles.createLinkBtn,
                          {
                            backgroundColor: colors.card,
                            borderColor: colors.cardBorder,
                          },
                        ]}
                        onPress={() => {
                          triggerLightHaptic();
                          onOpenModal('tracker_links');
                        }}
                      >
                        <Text style={[styles.createLinkBtnText, txtStyle]}>Create Link</Text>
                      </Pressable>
                    </View>
                    <View
                      style={[
                        styles.mappedRow,
                        { borderTopColor: colors.cardBorder, flexWrap: 'wrap' },
                      ]}
                    >
                      <Text style={[styles.mappedLabel, subTxtStyle]}>MAPPED CHANNELS:</Text>
                      {(() => {
                        const botMappings = (chats || []).filter(
                          (m: any) =>
                            (m.bot_id && bot.id && String(m.bot_id) === String(bot.id)) ||
                            (m.bot_username &&
                              bot.bot_username &&
                              m.bot_username === bot.bot_username)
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
                              <Text style={styles.channelTagText} numberOfLines={1}>
                                {bot.channel_name}
                              </Text>
                            </View>
                          );
                        }
                        return (
                          <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                            No channels mapped
                          </Text>
                        );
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
        <View style={[styles.sectionCard, cardStyle]}>
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIconCircle,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <Ionicons name="globe-outline" size={15} color={colors.text} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txtStyle]} numberOfLines={1}>
                Tracking Links
              </Text>
              <Text style={[styles.sectionSub, subTxtStyle]} numberOfLines={1}>
                {filteredLinks.length} deep join links
              </Text>
            </View>
            <Pressable
              style={[styles.addMiniBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={() => {
                triggerLightHaptic();
                onOpenModal('tracker_links');
              }}
            >
              <Ionicons name="add" size={13} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.addMiniBtnText, { color: colors.buttonPrimaryForeground }]}>
                Create Link
              </Text>
            </Pressable>
          </View>

          {/* Channel Filter Pills for Links */}
          {linkChannelOptions.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 10, marginBottom: 4 }}
            >
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  style={[
                    styles.filterPill,
                    !selectedLinkChannel
                      ? {
                          backgroundColor: colors.buttonPrimary,
                          borderColor: colors.buttonPrimary,
                        }
                      : {
                          backgroundColor: colors.surfaceSecondary,
                          borderColor: colors.cardBorder,
                        },
                  ]}
                  onPress={() => setSelectedLinkChannel(null)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      {
                        color: !selectedLinkChannel
                          ? colors.buttonPrimaryForeground
                          : colors.text,
                      },
                    ]}
                  >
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
                          ? {
                              backgroundColor: colors.buttonPrimary,
                              borderColor: colors.buttonPrimary,
                            }
                          : {
                              backgroundColor: colors.surfaceSecondary,
                              borderColor: colors.cardBorder,
                            },
                      ]}
                      onPress={() => setSelectedLinkChannel(active ? null : cname)}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          {
                            color: active ? colors.buttonPrimaryForeground : colors.text,
                          },
                        ]}
                      >
                        {cname}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}

          <View style={{ marginTop: 10 }}>
            {filteredLinks.length === 0 ? (
              <View style={styles.emptyCardInner}>
                <Ionicons
                  name="link-outline"
                  size={32}
                  color={colors.textSecondary}
                  style={{ marginBottom: 8 }}
                />
                <Text style={[styles.emptyCardTitle, txtStyle]}>No Tracking Links</Text>
                <Text style={[styles.emptyCardSub, subTxtStyle]}>
                  {selectedLinkChannel
                    ? `No links found for ${selectedLinkChannel}.`
                    : 'Create customized invite links for marketing campaigns and monitor conversion rates.'}
                </Text>
                <Pressable
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: colors.buttonPrimary, marginTop: 12 },
                  ]}
                  onPress={() => onOpenModal('tracker_links')}
                >
                  <Ionicons name="add" size={16} color={colors.buttonPrimaryForeground} />
                  <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>
                    Create First Link
                  </Text>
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
                  const channelName =
                    link.channel_mapping?.channel_name ||
                    link.channel_name ||
                    (link.bot?.bot_name ? `${link.bot.bot_name}` : '');
                  const users = link.users || [];
                  const starts = users.length > 0 ? users.length : (link.bot_starts ?? 0);
                  const joined =
                    users.length > 0
                      ? users.filter(
                          (u: any) =>
                            (u.joined_channel || u.status === 'Active') && !u.left_channel
                        ).length
                      : (link.joined ?? 0);
                  const convRate =
                    starts > 0
                      ? Math.round((joined / starts) * 100)
                      : (link.conversion_rate ?? 0);
                  const copyUrl =
                    link.deep_link_url ||
                    (botUsername
                      ? `https://t.me/${botUsername}?start=${link.slug}`
                      : `https://t.me?start=${link.slug}`);
                  const linkId = link.id || String(idx);

                  return (
                    <View
                      style={[
                        styles.botCard,
                        {
                          backgroundColor: colors.surfaceSecondary,
                          borderColor: colors.cardBorder,
                        },
                      ]}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={[styles.botTitle, txtStyle]} numberOfLines={1}>
                            {linkTitle}
                          </Text>
                          <Text style={[styles.botUsername, subTxtStyle]} numberOfLines={1}>
                            {channelName ? `${channelName} ` : ''}
                            {botUsername ? `@${botUsername}` : ''}
                          </Text>
                          {link.is_auto_fetched ? (
                            <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
                              <View
                                style={{
                                  backgroundColor: colors.card,
                                  borderWidth: 1,
                                  borderColor: colors.cardBorder,
                                  paddingHorizontal: 6,
                                  paddingVertical: 2,
                                  borderRadius: HOME_RADIUS.sm,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 9,
                                    color: colors.textSecondary,
                                    fontWeight: '700',
                                  }}
                                >
                                  Auto-Fetched from Telegram
                                </Text>
                              </View>
                            </View>
                          ) : undefined}
                        </View>
                        <Pressable
                          style={[
                            styles.createLinkBtn,
                            {
                              backgroundColor:
                                copiedLinkId === linkId
                                  ? 'rgba(16,185,129,0.15)'
                                  : colors.card,
                              borderColor: colors.cardBorder,
                            },
                          ]}
                          onPress={() => handleCopyLink(copyUrl, linkId)}
                        >
                          <Ionicons
                            name={copiedLinkId === linkId ? 'checkmark-circle' : 'copy-outline'}
                            size={13}
                            color={copiedLinkId === linkId ? '#10B981' : colors.text}
                          />
                          <Text
                            style={[
                              styles.createLinkBtnText,
                              { color: copiedLinkId === linkId ? '#10B981' : colors.text },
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
                          borderTopWidth: 0.1,
                          borderTopColor: colors.cardBorder,
                        }}
                      >
                        <View
                          style={[
                            styles.statPillSmall,
                            { backgroundColor: colors.card, borderColor: colors.cardBorder },
                          ]}
                        >
                          <Text style={[styles.statPillLabel, subTxtStyle]}>Starts</Text>
                          <Text style={[styles.statPillVal, txtStyle]}>{starts}</Text>
                        </View>
                        <View
                          style={[
                            styles.statPillSmall,
                            { backgroundColor: colors.card, borderColor: colors.cardBorder },
                          ]}
                        >
                          <Text style={[styles.statPillLabel, subTxtStyle]}>Joins</Text>
                          <Text style={[styles.statPillVal, { color: '#10B981' }]}>{joined}</Text>
                        </View>
                        <View
                          style={[
                            styles.statPillSmall,
                            { backgroundColor: colors.card, borderColor: colors.cardBorder },
                          ]}
                        >
                          <Text style={[styles.statPillLabel, subTxtStyle]}>Rate</Text>
                          <Text style={[styles.statPillVal, txtStyle]}>{convRate}%</Text>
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
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  heroTitle: {
    flex: 1,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.75,
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  microHeading: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  clearText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  mainCategoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  mainCategoryText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sectionCard: {
    padding: 14,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  streamHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  streamHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  sectionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  sectionSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    flexShrink: 0,
  },
  dropdownTriggerText: {
    fontSize: 12,
    fontWeight: '600',
    maxWidth: 96,
  },
  dropdownMenu: {
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  dropdownOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownOptionLabel: {
    fontSize: 13,
  },
  dropdownOptionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
  },
  dropdownCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    flexShrink: 0,
  },
  addMiniBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  chanCard: {
    borderRadius: HOME_RADIUS.button,
    padding: 14,
  },
  chanCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  chanTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  chanIconBox: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chanName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  chanMetaSub: {
    fontSize: 11,
    marginTop: 1,
  },
  periodPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  periodPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  chanStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  chanStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  chanStatLbl: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  chanStatVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  linksWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  linkPillTitle: {
    fontSize: 11,
    fontWeight: '600',
    maxWidth: 120,
  },
  linkPillBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
  },
  linkPillBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    marginBottom: 12,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    gap: 10,
  },
  userRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  userName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  userSub: {
    fontSize: 12,
    marginTop: 1,
  },
  userTime: {
    fontSize: 10.5,
    marginTop: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  botCard: {
    padding: 14,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  botAvatar: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botAvatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  botTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  botUsername: {
    fontSize: 11.5,
    marginTop: 2,
  },
  activePill: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
  },
  activePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#10B981',
  },
  createLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.sm,
    flexShrink: 0,
  },
  createLinkBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  mappedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 0.1,
  },
  mappedLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  channelTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(5,150,105,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  channelTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
  },
  statPillSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  statPillLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  statPillVal: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    marginTop: 10,
  },
  loadMoreBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.button,
    minHeight: 44,
  },
  primaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyCardInner: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: HOME_RADIUS.sm,
  },
  emptyCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyCardSub: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 280,
  },
});
