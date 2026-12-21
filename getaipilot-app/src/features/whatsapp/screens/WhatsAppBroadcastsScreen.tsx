import { AppTopBar } from '@/components/AppTopBar';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';
import * as Haptics from '@/utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WhatsAppBroadcastsSkeleton } from '../../../components/skeletonScreen';
import { BroadcastCard } from '../components';
import { useWhatsAppBroadcasts } from '../hooks/useWhatsAppBroadcasts';
import { WhatsAppBroadcast } from '../types';
import { WhatsAppBroadcastDetailScreen } from './WhatsAppBroadcastDetailScreen';

interface WhatsAppBroadcastsScreenProps {
  onBack?: () => void;
}

const WHATSAPP_ICON = require('../../../../assets/images/products/whatsapp.png');

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'queued', label: 'Queued' },
  { id: 'scheduled', label: 'Scheduled' },
] as const;

export const WhatsAppBroadcastsScreen: React.FC<
  WhatsAppBroadcastsScreenProps
> = ({ onBack }) => {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBroadcast, setSelectedBroadcast] =
    useState<WhatsAppBroadcast | null>(null);

  const { data, isLoading, refetch, isRefetching } = useWhatsAppBroadcasts({
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
  });

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleBack = () => {
    triggerHaptic();
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/products/whatsapp');
    }
  };

  const handleStatusSelect = (tab: string) => {
    triggerHaptic();
    setSelectedStatus(tab);
  };

  const rawBroadcasts = data?.broadcasts || [];

  const filteredBroadcasts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawBroadcasts;
    return rawBroadcasts.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.template_name.toLowerCase().includes(q) ||
        (b.audience_tag || '').toLowerCase().includes(q)
    );
  }, [rawBroadcasts, searchQuery]);

  const summaryStats = useMemo(() => {
    let totalSent = 0;
    let totalDelivered = 0;
    let totalRead = 0;
    for (const b of rawBroadcasts) {
      totalSent += b.sent_count || 0;
      totalDelivered += b.delivered_count || 0;
      totalRead += b.read_count || 0;
    }
    const readRate =
      totalSent > 0 ? `${Math.round((totalRead / totalSent) * 100)}%` : '0%';
    return {
      count: rawBroadcasts.length,
      delivered: totalDelivered,
      readRate,
    };
  }, [rawBroadcasts]);

  if (selectedBroadcast) {
    return (
      <WhatsAppBroadcastDetailScreen
        broadcast={selectedBroadcast}
        onBack={() => setSelectedBroadcast(null)}
      />
    );
  }

  const emeraldAccent = isDark ? '#25D366' : '#059669';
  const emeraldSoft = isDark ? 'rgba(37, 211, 102, 0.16)' : '#ECFDF5';
  const cardBorderStyle = isDark
    ? { borderWidth: 0 }
    : { borderWidth: 1, borderColor: colors.cardBorder };

  const heroGradient = isDark
    ? (['#0B2320', '#111A2F', '#11172A'] as const)
    : (['#ECFDF5', '#F3FBF8', '#FFFFFF'] as const);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* 1. Hero Banner Card */}
      <View
        style={[
          styles.heroCard,
          cardBorderStyle,
          !isDark && { borderColor: '#D1FAE5' },
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        <LinearGradient
          colors={heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Ambient Glow Orbs */}
        <View
          pointerEvents="none"
          style={[
            styles.heroGlowPrimary,
            {
              backgroundColor: isDark
                ? 'rgba(37, 211, 102, 0.16)'
                : 'rgba(16, 185, 129, 0.10)',
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.heroGlowSecondary,
            {
              backgroundColor: isDark
                ? 'rgba(139, 92, 246, 0.14)'
                : 'rgba(124, 58, 237, 0.06)',
            },
          ]}
        />

        {/* Watermarks */}
        <View pointerEvents="none" style={styles.watermarkTopRight}>
          <Ionicons name="megaphone-outline" size={34} color={emeraldAccent} />
        </View>
        <View pointerEvents="none" style={styles.watermarkBottomRight}>
          <Ionicons name="paper-plane-outline" size={26} color={emeraldAccent} />
        </View>

        <View style={styles.heroTopRow}>
          <View style={styles.heroBrandRow}>
            <View style={[styles.heroIconWrap, { backgroundColor: emeraldSoft }]}>
              <Image
                source={WHATSAPP_ICON}
                style={styles.heroProductImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.heroEyebrow, { color: emeraldAccent }]}>
              WHATSAPP BROADCASTS
            </Text>
          </View>

          <View style={[styles.countPill, { backgroundColor: emeraldSoft }]}>
            <Text style={[styles.countPillText, { color: emeraldAccent }]}>
              {summaryStats.count} campaign{summaryStats.count === 1 ? '' : 's'}
            </Text>
          </View>
        </View>

        <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
          Campaigns &{'\n'}broadcast analytics.
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Track audience reach, Meta delivery rates & template spend in real time.
        </Text>
      </View>

      {/* 2. At a glance 3-col stat tiles */}
      <View style={styles.statsRow}>
        {[
          {
            label: 'Campaigns',
            value: summaryStats.count.toLocaleString(),
            icon: 'megaphone-outline' as const,
            color: emeraldAccent,
            bgLight: '#ECFDF5',
            bgDark: 'rgba(16, 185, 129, 0.16)',
          },
          {
            label: 'Delivered',
            value: summaryStats.delivered.toLocaleString(),
            icon: 'checkmark-done-outline' as const,
            color: isDark ? '#38BDF8' : '#0284C7',
            bgLight: '#EFF6FF',
            bgDark: 'rgba(56, 189, 248, 0.16)',
          },
          {
            label: 'Read rate',
            value: summaryStats.readRate,
            icon: 'mail-open-outline' as const,
            color: isDark ? '#A78BFA' : '#7C3AED',
            bgLight: '#F5F3FF',
            bgDark: 'rgba(139, 92, 246, 0.18)',
          },
        ].map((item) => (
          <View
            key={item.label}
            style={[
              styles.statTile,
              { backgroundColor: colors.card },
              cardBorderStyle,
              getPlatformCardShadow(isDark, 'sm'),
            ]}
          >
            <View style={styles.statTopRow}>
              <Text
                style={[styles.statLabel, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <View
                style={[
                  styles.statIconBox,
                  { backgroundColor: isDark ? item.bgDark : item.bgLight },
                ]}
              >
                <Ionicons name={item.icon} size={13} color={item.color} />
              </View>
            </View>
            <Text
              style={[styles.statValue, { color: colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* 3. Search Bar */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.card },
          cardBorderStyle,
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        <Ionicons
          name="search-outline"
          size={17}
          color={colors.textSecondary}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search campaigns, templates or tags..."
          placeholderTextColor={colors.textTertiary}
          style={[styles.searchInput, { color: colors.textPrimary }]}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <Pressable
            cssInterop={false}
            onPress={() => setSearchQuery('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons
              name="close-circle"
              size={17}
              color={colors.textTertiary}
            />
          </Pressable>
        )}
      </View>

      {/* 4. Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterPillsRow}
      >
        {STATUS_TABS.map((tab) => {
          const isSelected = selectedStatus === tab.id;
          return (
            <Pressable
              key={tab.id}
              cssInterop={false}
              onPress={() => handleStatusSelect(tab.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.filterPill,
                {
                  backgroundColor: isSelected
                    ? colors.buttonPrimary
                    : colors.card,
                  borderWidth: isDark ? 0 : 1,
                  borderColor: isSelected
                    ? colors.buttonPrimary
                    : colors.cardBorder,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  {
                    color: isSelected
                      ? colors.buttonPrimaryForeground
                      : colors.textSecondary,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {selectedStatus === 'all'
            ? 'Recent broadcasts'
            : `${STATUS_TABS.find((t) => t.id === selectedStatus)?.label ?? ''} broadcasts`}
        </Text>
        <Text style={[styles.sectionCount, { color: colors.textSecondary }]}>
          {filteredBroadcasts.length} shown
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppTopBar title="Broadcasts" onBackPress={handleBack} />

      {isLoading && !data ? (
        <View style={styles.skeletonWrap}>
          <WhatsAppBroadcastsSkeleton />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredBroadcasts}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <BroadcastCard
              broadcast={item}
              onPress={(b) => {
                triggerHaptic();
                setSelectedBroadcast(b);
              }}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={emeraldAccent}
            />
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card },
                cardBorderStyle,
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: emeraldSoft },
                ]}
              >
                <Ionicons
                  name="megaphone-outline"
                  size={22}
                  color={emeraldAccent}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No broadcast campaigns found
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {searchQuery.trim() || selectedStatus !== 'all'
                  ? 'Try clearing your search or switching the status filter.'
                  : 'Your sent and scheduled WhatsApp campaigns will appear here.'}
              </Text>
              {(searchQuery.trim().length > 0 || selectedStatus !== 'all') && (
                <Pressable
                  cssInterop={false}
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedStatus('all');
                  }}
                  style={({ pressed }) => [
                    styles.emptyResetBtn,
                    {
                      backgroundColor: colors.buttonPrimary,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.emptyResetText,
                      { color: colors.buttonPrimaryForeground },
                    ]}
                  >
                    Reset filters
                  </Text>
                </Pressable>
              )}
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  skeletonWrap: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  headerContainer: {
    gap: HOME_SPACING.sm,
    marginBottom: 8,
  },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    padding: 18,
    borderRadius: HOME_RADIUS.card + 4,
  },
  heroGlowPrimary: {
    position: 'absolute',
    top: -46,
    right: -34,
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  heroGlowSecondary: {
    position: 'absolute',
    bottom: -54,
    right: 30,
    width: 112,
    height: 112,
    borderRadius: 56,
  },
  watermarkTopRight: {
    position: 'absolute',
    top: 14,
    right: 22,
    opacity: 0.08,
    transform: [{ rotate: '-12deg' }],
  },
  watermarkBottomRight: {
    position: 'absolute',
    bottom: 14,
    right: 20,
    opacity: 0.07,
    transform: [{ rotate: '12deg' }],
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProductImage: {
    width: 20,
    height: 20,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.45,
    fontWeight: '800',
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 7,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  statLabel: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '500',
  },
  statIconBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 11 : 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 2,
  },
  filterPillsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.pill,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyCard: {
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12.5,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyResetBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
  },
  emptyResetText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
