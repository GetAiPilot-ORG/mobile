import React, { useMemo } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { ArrowRight01Icon } from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { getColors, HOME_RADIUS, HOME_SPACING, getPlatformCardShadow } from '@/theme';
import { isMetaSectionQuery, scoreDashboardItem } from './dashboardSearch';

export type BentoProductKey = 'whatsapp' | 'telegram' | 'voice' | 'crm' | 'social';

interface ProductBentoGridProps {
  isDark: boolean;
  onOpen: (route: string) => void;
  title?: string;
  onViewAll?: () => void;
  searchQuery?: string;
  aiProductIds?: string[];
  aiReasons?: Record<string, string>;
  activeSubscriptions?: {
    whatsapp?: boolean;
    telegram?: boolean;
    voice?: boolean;
    crm?: boolean;
    social?: boolean;
  };
  statuses?: Partial<Record<BentoProductKey, string>>;
}

interface BentoProductItem {
  key: BentoProductKey;
  name: string;
  goalBadge: string;
  goalHeadline: string;
  tagline: string;
  chips: string[];
  keywords: string[];
  image: any;
  route: string;
  tintLight: string;
  tintDark: string;
  softLight: string;
  softDark: string;
  borderLight: string;
  borderDark: string;
}

const GOAL_ORDERED_PRODUCTS: BentoProductItem[] = [
  {
    key: 'social',
    name: 'Social Pilot',
    goalBadge: '01 · ATTRACT LEADS',
    goalHeadline: 'Grow audience & turn comments into DMs',
    tagline: 'Schedule posts, remix viral trends & automate replies.',
    chips: ['Scheduler', 'Trend Feed', 'AutoDM'],
    keywords: [
      'social', 'instagram', 'insta', 'facebook', 'fb', 'youtube', 'yt',
      'reddit', 'trend', 'trends', 'viral', 'remix', 'post', 'posts',
      'schedule', 'scheduler', 'reel', 'reels', 'dm', 'autodm', 'comment',
      'creator', 'influencer', 'brand', 'marketing', 'content', 'fashion',
      'bakery', 'cafe', 'restaurant', 'salon', 'fitness', 'gym', 'agency',
    ],
    image: require('../../../assets/images/products/social.webp'),
    route: '/products/social',
    tintLight: '#BE185D',
    tintDark: '#F472B6',
    softLight: '#FDF2F8',
    softDark: 'rgba(219, 39, 119, 0.14)',
    borderLight: 'rgba(219, 39, 119, 0.22)',
    borderDark: 'rgba(244, 114, 182, 0.28)',
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp Hub',
    goalBadge: '02 · REPLY & BROADCAST',
    goalHeadline: 'Message customers & broadcast at scale',
    tagline: 'Send approved Meta templates & manage chats in one inbox.',
    chips: ['Broadcasts', 'Templates', 'Inbox'],
    keywords: [
      'whatsapp', 'wa', 'chat', 'broadcast', 'message', 'messages', 'reply',
      'support', 'customer', 'shop', 'store', 'retail', 'ecommerce', 'clinic',
      'appointment', 'booking', 'salon', 'restaurant', 'cafe', 'order', 'updates',
      'alerts', 'meta', 'cloud', 'template', 'campaign', 'offers', 'discount',
      'patient', 'patients', 'client', 'clients', 'boutique', 'bakery', 'pharmacy',
    ],
    image: require('../../../assets/images/products/whatsapp.webp'),
    route: '/products/whatsapp',
    tintLight: '#047857',
    tintDark: '#34D399',
    softLight: '#ECFDF5',
    softDark: 'rgba(16, 185, 129, 0.14)',
    borderLight: 'rgba(16, 185, 129, 0.22)',
    borderDark: 'rgba(52, 211, 153, 0.28)',
  },
  {
    key: 'telegram',
    name: 'Telegram Pilot',
    goalBadge: '02 · COMMUNITY & BOTS',
    goalHeadline: 'Automate channels & paid VIP groups',
    tagline: 'Auto-forward posts, track joins & manage subscriptions.',
    chips: ['Forwarder', 'Join Tracker', 'SubManager'],
    keywords: [
      'telegram', 'tg', 'channel', 'group', 'community', 'vip', 'paid',
      'subscription', 'paywall', 'forward', 'forwarding', 'auto approve',
      'join', 'tracker', 'crypto', 'trading', 'stock', 'stocks', 'sebi',
      'signals', 'course', 'coaching', 'education', 'students', 'creator',
      'report', 'bot', 'news', 'updates', 'membership',
    ],
    image: require('../../../assets/images/products/telegram.webp'),
    route: '/products/telegram',
    tintLight: '#0369A1',
    tintDark: '#38BDF8',
    softLight: '#EFF6FF',
    softDark: 'rgba(2, 132, 199, 0.14)',
    borderLight: 'rgba(2, 132, 199, 0.22)',
    borderDark: 'rgba(56, 189, 248, 0.28)',
  },
  {
    key: 'voice',
    name: 'Voice Pilot',
    goalBadge: '02 · 24/7 AI CALLING',
    goalHeadline: 'Never miss a customer call or inquiry',
    tagline: 'Deploy AI voice agents for inbound support & outbound calls.',
    chips: ['AI Agents', 'Campaigns', 'Call Logs'],
    keywords: [
      'voice', 'call', 'calls', 'calling', 'phone', 'ai agent', 'receptionist',
      'clinic', 'dental', 'dentist', 'hospital', 'doctor', 'appointment',
      'booking', 'reminder', 'real estate', 'property', 'salon', 'spa', 'gym',
      'fitness', 'inquiry', 'inquiries', 'inbound', 'outbound', 'follow up',
      'followup', 'missed call', 'table', 'hotel', 'car', 'service', 'coaching',
    ],
    image: require('../../../assets/images/products/voice.webp'),
    route: '/products/voice',
    tintLight: '#6D28D9',
    tintDark: '#C084FC',
    softLight: '#F5F3FF',
    softDark: 'rgba(124, 58, 237, 0.14)',
    borderLight: 'rgba(124, 58, 237, 0.22)',
    borderDark: 'rgba(192, 132, 252, 0.28)',
  },
  {
    key: 'crm',
    name: 'Smart CRM',
    goalBadge: '03 · CLOSE & GET PAID',
    goalHeadline: 'Track leads, deals & send invoices',
    tagline: 'Move opportunities through your pipeline to payment.',
    chips: ['Pipelines', 'Follow-ups', 'Invoices'],
    keywords: [
      'crm', 'lead', 'leads', 'sales', 'deal', 'deals', 'pipeline', 'invoice',
      'invoices', 'billing', 'quote', 'quotation', 'quotations', 'payment',
      'client', 'clients', 'customer', 'customers', 'b2b', 'agency',
      'freelancer', 'consultant', 'real estate', 'property', 'coaching',
      'course', 'follow up', 'followup', 'task', 'team', 'revenue', 'track',
    ],
    image: require('../../../assets/images/products/crm.webp'),
    route: '/products/crm',
    tintLight: '#B45309',
    tintDark: '#FBBF24',
    softLight: '#FFFBEB',
    softDark: 'rgba(245, 158, 11, 0.14)',
    borderLight: 'rgba(245, 158, 11, 0.22)',
    borderDark: 'rgba(251, 191, 36, 0.28)',
  },
];

export function filterProductsByQuery(
  searchQuery?: string,
  aiProductIds?: string[]
): BentoProductItem[] {
  const q = searchQuery?.trim() ?? '';
  if (!q) return GOAL_ORDERED_PRODUCTS;

  if (aiProductIds && aiProductIds.length > 0) {
    const order = new Map(aiProductIds.map((id, idx) => [id, idx]));
    const aiMatched = GOAL_ORDERED_PRODUCTS.filter((p) => order.has(p.key)).sort(
      (a, b) => (order.get(a.key) ?? 999) - (order.get(b.key) ?? 999)
    );
    if (aiMatched.length > 0) {
      return aiMatched;
    }
  }

  const matched = GOAL_ORDERED_PRODUCTS.map((item) => ({
    item,
    score: scoreDashboardItem(
      {
        title: `${item.name} ${item.goalHeadline}`,
        subtitle: item.tagline,
        chips: item.chips,
        keywords: item.keywords,
      },
      q
    ),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  if (matched.length > 0) {
    return matched;
  }

  if (q.length >= 2 && !isMetaSectionQuery(q)) {
    const coreOrder: Record<BentoProductKey, number> = {
      whatsapp: 1,
      telegram: 2,
      social: 3,
      crm: 4,
      voice: 5,
    };
    return [...GOAL_ORDERED_PRODUCTS]
      .filter((p) => p.key !== 'voice')
      .sort((a, b) => coreOrder[a.key] - coreOrder[b.key]);
  }

  return [];
}

export const ProductBentoGrid: React.FC<ProductBentoGridProps> = ({
  isDark,
  onOpen,
  title,
  onViewAll,
  searchQuery,
  aiProductIds,
  aiReasons,
  activeSubscriptions,
  statuses,
}) => {
  const colors = getColors(isDark);
  const isFiltering = Boolean(searchQuery?.trim());

  const visibleProducts = useMemo(
    () => filterProductsByQuery(searchQuery, aiProductIds),
    [searchQuery, aiProductIds]
  );

  if (isFiltering && visibleProducts.length === 0) {
    return null;
  }

  const handleOpen = (route: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onOpen(route);
  };

  const getBadgeMeta = (key: BentoProductKey) => {
    const status = statuses?.[key];
    const isEnabled = Boolean(activeSubscriptions?.[key]);
    if (status === 'maintenance') {
      return {
        label: 'Maintenance',
        bg: colors.warningSoft,
        color: colors.warning,
        dot: colors.warning,
      };
    }
    if (isEnabled) {
      return {
        label: 'Active',
        bg: colors.successSoft,
        color: colors.success,
        dot: colors.success,
      };
    }
    return {
      label: 'Explore',
      bg: colors.surfaceSecondary,
      color: colors.textSecondary,
      dot: null,
    };
  };

  return (
    <View style={styles.container}>
      {title ? (
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {isFiltering
              ? `Matching Business Products (${visibleProducts.length})`
              : title}
          </Text>
          {onViewAll ? (
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                    () => {}
                  );
                }
                onViewAll();
              }}
              accessibilityRole="button"
              accessibilityLabel={`View all ${title.toLowerCase()}`}
              hitSlop={6}
              style={({ pressed }) => [
                styles.viewAllBtn,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[styles.viewAllText, { color: colors.link }]}>
                View all
              </Text>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={14}
                color={colors.link}
                strokeWidth={2.2}
              />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.cardStack}>
        {visibleProducts.map((item) => {
          const tint = isDark ? item.tintDark : item.tintLight;
          const softBg = isDark ? item.softDark : item.softLight;
          const badge = getBadgeMeta(item.key);

          return (
            <Pressable
              key={item.key}
              cssInterop={false}
              onPress={() => handleOpen(item.route)}
              accessibilityRole="button"
              accessibilityLabel={`${item.goalHeadline}. Open ${item.name}`}
              style={({ pressed }) => [
                styles.fullCard,
                {
                  backgroundColor: isDark ? colors.card : '#FFFFFF',
                  opacity: pressed ? 0.86 : 1,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                },
                getPlatformCardShadow(isDark, 'sm'),
              ]}
            >
              {/* Subtle top-right pastel wash */}
              <View
                pointerEvents="none"
                style={[styles.pastelWash, { backgroundColor: softBg }]}
              />

              {/* Top Row: Goal Tag + Status Badge */}
              <View style={styles.topRow}>
                <View style={[styles.goalPill, { backgroundColor: softBg }]}>
                  <Text style={[styles.goalBadgeText, { color: tint }]}>
                    {item.goalBadge}
                  </Text>
                </View>

                <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
                  {badge.dot ? (
                    <View
                      style={[styles.statusDot, { backgroundColor: badge.dot }]}
                    />
                  ) : null}
                  <Text style={[styles.statusText, { color: badge.color }]}>
                    {badge.label}
                  </Text>
                </View>
              </View>

              {/* Main Goal-Based Content Row */}
              <View style={styles.cardBody}>
                <View style={[styles.iconBox, { backgroundColor: softBg }]}>
                  <Image
                    source={item.image}
                    style={styles.iconImage}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.contentCol}>
                  <Text
                    style={[styles.goalHeadline, { color: colors.textPrimary }]}
                    numberOfLines={2}
                  >
                    {item.goalHeadline}
                  </Text>
                  <Text
                    style={[styles.productMeta, { color: tint }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={[styles.tagline, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {(isFiltering && aiReasons?.[item.key]) || item.tagline}
                  </Text>

                  <View style={styles.chipsRow}>
                    {item.chips.map((chip) => (
                      <View
                        key={chip}
                        style={[
                          styles.chip,
                          { backgroundColor: colors.surfaceSecondary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {chip}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={[styles.arrowCircle, { backgroundColor: softBg }]}>
                  <Ionicons name="arrow-forward" size={16} color={tint} />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: HOME_SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: HOME_SPACING.sm,
  },
  headerTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    minHeight: 36,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: HOME_SPACING.xxs,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardStack: {
    gap: HOME_SPACING.sm,
  },
  fullCard: {
    width: '100%',
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    padding: HOME_SPACING.md,
    overflow: 'hidden',
    position: 'relative',
  },
  pastelWash: {
    position: 'absolute',
    right: -28,
    top: -28,
    width: 120,
    height: 120,
    borderRadius: HOME_RADIUS.pill,
    opacity: 0.65,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
    zIndex: 2,
  },
  goalPill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.sm,
  },
  goalBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HOME_SPACING.sm,
    zIndex: 2,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: HOME_RADIUS.card,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  iconImage: {
    width: '100%',
    height: '100%',
  },
  contentCol: {
    flex: 1,
    minWidth: 0,
  },
  goalHeadline: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  productMeta: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  tagline: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 3,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
