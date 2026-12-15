import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { ArrowRight01Icon, ArrowUpRight01Icon } from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { getColors, HOME_RADIUS, HOME_SHADOWS, HOME_SPACING } from '@/theme';

interface GrowthGuideCardProps {
  isDark: boolean;
  onOpen: (route: string) => void;
}

interface CatalogItem {
  id: string;
  kind: 'product' | 'tool';
  name: string;
  route: string;
  reason: string;
  keywords: string[];
  image?: any;
  icon?: keyof typeof Ionicons.glyphMap;
  tintLight: string;
  tintDark: string;
  bgLight: string;
  bgDark: string;
}

const CATALOG: CatalogItem[] = [
  // AI Products
  {
    id: 'whatsapp',
    kind: 'product',
    name: 'WhatsApp Hub',
    route: '/products/whatsapp',
    reason: 'Send bulk broadcasts, approved templates & reply faster to customers.',
    keywords: [
      'whatsapp', 'reply', 'faster', 'customer', 'support', 'chat', 'message',
      'messages', 'broadcast', 'offer', 'promo', 'shop', 'store', 'ecommerce',
      'order', 'orders', 'bakery', 'cafe', 'restaurant', 'salon', 'clinic', 'retail',
    ],
    image: require('../../../assets/images/products/whatsapp.webp'),
    tintLight: '#059669',
    tintDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'crm',
    kind: 'product',
    name: 'Smart CRM',
    route: '/products/crm',
    reason: 'Track leads, sales pipelines, follow-up tasks, quotations & invoices.',
    keywords: [
      'sales', 'crm', 'manage', 'pipeline', 'deal', 'deals', 'lead', 'leads',
      'client', 'clients', 'follow', 'followup', 'invoice', 'invoices',
      'quotation', 'billing', 'payment', 'b2b', 'agency', 'real estate', 'saas',
      'consulting', 'team',
    ],
    image: require('../../../assets/images/products/crm.webp'),
    tintLight: '#D97706',
    tintDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: 'rgba(245, 158, 11, 0.16)',
  },
  {
    id: 'telegram',
    kind: 'product',
    name: 'Telegram Pilot',
    route: '/products/telegram',
    reason: 'Grow channels, auto-forward posts, track joins & manage VIP paywalls.',
    keywords: [
      'telegram', 'community', 'channel', 'channels', 'group', 'groups',
      'forward', 'vip', 'paid', 'subscription', 'crypto', 'trading', 'stock',
      'stocks', 'sebi', 'signal', 'signals', 'report', 'bot', 'course', 'edu',
    ],
    image: require('../../../assets/images/products/telegram.webp'),
    tintLight: '#0284C7',
    tintDark: '#38BDF8',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(2, 132, 199, 0.16)',
  },
  {
    id: 'voice',
    kind: 'product',
    name: 'Voice Pilot',
    route: '/products/voice',
    reason: 'Answer inbound calls 24/7 & run outbound AI calling campaigns.',
    keywords: [
      'call', 'calls', 'calling', 'phone', 'voice', 'missed', 'appointment',
      'appointments', 'booking', 'bookings', 'clinic', 'hospital', 'dental',
      'real estate', 'outbound', 'receptionist', '24/7', 'support', 'inquiry',
    ],
    image: require('../../../assets/images/products/voice.webp'),
    tintLight: '#7C3AED',
    tintDark: '#C084FC',
    bgLight: '#F5F3FF',
    bgDark: 'rgba(124, 58, 237, 0.16)',
  },
  {
    id: 'social',
    kind: 'product',
    name: 'Social Pilot',
    route: '/products/social',
    reason: 'Schedule posts, remix viral trends & automate Instagram AutoDM.',
    keywords: [
      'social', 'instagram', 'youtube', 'facebook', 'post', 'posts', 'reel',
      'reels', 'content', 'creator', 'influencer', 'dm', 'autodm', 'trend',
      'trends', 'reach', 'marketing', 'brand', 'grow', 'audience', 'leads',
      'clothing', 'fashion', 'fitness', 'gym', 'coaching',
    ],
    image: require('../../../assets/images/products/social.webp'),
    tintLight: '#DB2777',
    tintDark: '#F472B6',
    bgLight: '#FDF2F8',
    bgDark: 'rgba(219, 39, 119, 0.16)',
  },

  // Free Growth Tools
  {
    id: 'quick-forms',
    kind: 'tool',
    name: 'QuickForms',
    route: '/tools/quick-forms',
    reason: 'Capture inquiries & consultations with shareable intake forms.',
    keywords: [
      'lead', 'leads', 'form', 'forms', 'inquiry', 'inquiries', 'intake',
      'signup', 'register', 'survey', 'booking', 'consultation', 'collect',
      'capture', 'client', 'sales', 'real estate', 'coaching', 'agency',
    ],
    icon: 'document-text-outline',
    tintLight: '#4F46E5',
    tintDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(79, 70, 229, 0.16)',
  },
  {
    id: 'bio-templates',
    kind: 'tool',
    name: 'Bio Pages',
    route: '/tools/bio-templates',
    reason: 'Launch a mobile bio page linking your offers, socials & contact.',
    keywords: [
      'bio', 'creator', 'influencer', 'instagram', 'profile', 'portfolio',
      'agency', 'showcase', 'personal', 'brand', 'website', 'freelancer',
      'coaching', 'leads', 'grow',
    ],
    icon: 'phone-portrait-outline',
    tintLight: '#10B981',
    tintDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'qr-code',
    kind: 'tool',
    name: 'QR Code',
    route: '/tools/qr-code',
    reason: 'Create custom branded QR codes for shops, menus, flyers & events.',
    keywords: [
      'qr', 'scan', 'shop', 'store', 'restaurant', 'cafe', 'bakery', 'menu',
      'offline', 'print', 'flyer', 'card', 'wifi', 'visit', 'salon', 'gym',
      'event', 'retail',
    ],
    icon: 'qr-code-outline',
    tintLight: '#3B82F6',
    tintDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(59, 130, 246, 0.16)',
  },
  {
    id: 'whatsapp-link',
    kind: 'tool',
    name: 'WA Link',
    route: '/tools/whatsapp-link',
    reason: 'Generate a prefilled WhatsApp chat link so buyers message faster.',
    keywords: [
      'whatsapp', 'reply', 'faster', 'chat', 'direct', 'inquiry', 'order',
      'shop', 'store', 'ecommerce', 'support', 'leads', 'sales',
    ],
    icon: 'logo-whatsapp',
    tintLight: '#E11D48',
    tintDark: '#FB7185',
    bgLight: '#FFF1F2',
    bgDark: 'rgba(225, 29, 72, 0.16)',
  },
  {
    id: 'link-shortener',
    kind: 'tool',
    name: 'Short Links',
    route: '/tools/link-shortener',
    reason: 'Shorten campaign URLs & track every click across Telegram or social.',
    keywords: [
      'link', 'links', 'short', 'url', 'track', 'analytics', 'click', 'clicks',
      'campaign', 'share', 'telegram', 'community', 'social', 'marketing',
    ],
    icon: 'link-outline',
    tintLight: '#EF4444',
    tintDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: 'rgba(239, 68, 68, 0.16)',
  },
  {
    id: 'landing-templates',
    kind: 'tool',
    name: 'Landing Funnels',
    route: '/tools/landing-templates',
    reason: 'Publish ready-made lead capture & waitlist pages in minutes.',
    keywords: [
      'landing', 'funnel', 'waitlist', 'launch', 'product', 'sales', 'campaign',
      'ads', 'convert', 'leads', 'saas', 'ecommerce', 'course',
    ],
    icon: 'rocket-outline',
    tintLight: '#D97706',
    tintDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: 'rgba(217, 119, 6, 0.16)',
  },
  {
    id: 'event-links',
    kind: 'tool',
    name: 'Events',
    route: '/tools/event-links',
    reason: 'Create event & webinar pages with RSVP tracking and QR check-in.',
    keywords: [
      'event', 'events', 'webinar', 'workshop', 'seminar', 'rsvp', 'meeting',
      'ticket', 'calendar', 'masterclass', 'community', 'telegram',
    ],
    icon: 'calendar-outline',
    tintLight: '#059669',
    tintDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'file-linker',
    kind: 'tool',
    name: 'File Linker',
    route: '/tools/file-linker',
    reason: 'Share brochures, catalogs, price lists & PDFs with instant links.',
    keywords: [
      'file', 'pdf', 'brochure', 'catalog', 'catalogue', 'ebook', 'download',
      'menu', 'price list', 'document', 'report', 'telegram', 'sales',
    ],
    icon: 'folder-open-outline',
    tintLight: '#7C3AED',
    tintDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: 'rgba(124, 58, 237, 0.16)',
  },
  {
    id: 'speech-to-text',
    kind: 'tool',
    name: 'AI Speech',
    route: '/tools/speech-to-text',
    reason: 'Turn voice notes, calls & meetings into clean text transcripts.',
    keywords: [
      'speech', 'audio', 'voice note', 'transcribe', 'transcript', 'meeting',
      'notes', 'record', 'podcast', 'call',
    ],
    icon: 'mic-outline',
    tintLight: '#6366F1',
    tintDark: '#A5B4FC',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(99, 102, 241, 0.16)',
  },
];

const QUICK_GOALS = [
  'I need more leads',
  'I want to reply faster',
  'Help me manage sales',
  'Grow my Telegram community',
];

function getRecommendations(rawQuery: string): {
  products: CatalogItem[];
  tools: CatalogItem[];
} {
  const normalized = rawQuery.toLowerCase().trim();
  const tokens = normalized.split(/[^a-z0-9]+/).filter((t) => t.length > 1);

  const scored = CATALOG.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      if (normalized.includes(kw)) {
        score += kw.includes(' ') ? 4 : 3;
      } else if (tokens.some((tok) => kw.startsWith(tok) || tok.startsWith(kw))) {
        score += 1;
      }
    }
    if (normalized.includes(item.name.toLowerCase())) {
      score += 5;
    }
    return { item, score };
  });

  const matchedProducts = scored
    .filter((s) => s.item.kind === 'product' && s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((s) => s.item);

  const matchedTools = scored
    .filter((s) => s.item.kind === 'tool' && s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((s) => s.item);

  // Fallback starter bundle when user enters a custom business type without keyword hits
  const products =
    matchedProducts.length > 0
      ? matchedProducts
      : [
          CATALOG.find((c) => c.id === 'whatsapp')!,
          CATALOG.find((c) => c.id === 'crm')!,
        ];

  const tools =
    matchedTools.length > 0
      ? matchedTools
      : [
          CATALOG.find((c) => c.id === 'quick-forms')!,
          CATALOG.find((c) => c.id === 'qr-code')!,
        ];

  return { products, tools };
}

export const GrowthGuideCard: React.FC<GrowthGuideCardProps> = ({
  isDark,
  onOpen,
}) => {
  const colors = getColors(isDark);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState('');
  const [submittedGoal, setSubmittedGoal] = useState<string | null>(null);
  const [showEmptyHint, setShowEmptyHint] = useState(false);

  const activeGoal = (query.trim().length >= 2 ? query : submittedGoal) || '';
  const recommendations = useMemo(
    () => (activeGoal ? getRecommendations(activeGoal) : null),
    [activeGoal]
  );

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleSubmit = () => {
    triggerHaptic();
    const cleaned = query.trim();
    if (!cleaned) {
      setShowEmptyHint(true);
      inputRef.current?.focus();
      return;
    }
    setShowEmptyHint(false);
    setSubmittedGoal(cleaned);
  };

  const handleSelectChip = (goal: string) => {
    triggerHaptic();
    setShowEmptyHint(false);
    setQuery(goal);
    setSubmittedGoal(goal);
  };

  const handleClear = () => {
    triggerHaptic();
    setQuery('');
    setSubmittedGoal(null);
    setShowEmptyHint(false);
  };

  return (
    <View style={styles.outerWrap}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.card : '#EEF0FF',
            borderColor: isDark
              ? colors.cardBorder
              : 'rgba(108, 85, 197, 0.14)',
          },
          !isDark && HOME_SHADOWS.sm,
        ]}
      >
        {/* Eyebrow */}
        <View style={styles.eyebrowRow}>
          <Ionicons
            name="sparkles"
            size={14}
            color={isDark ? colors.accent : '#5B4FCF'}
          />
          <Text
            style={[
              styles.eyebrowText,
              { color: isDark ? colors.accent : '#5B4FCF' },
            ]}
          >
            GETAIPILOT GUIDE
          </Text>
        </View>

        {/* Headline & Subtitle */}
        <Text style={[styles.headline, { color: colors.textPrimary }]}>
          How can we help you grow today?
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Describe your business or goal to get matching products & free tools.
        </Text>

        {/* Search / Business Description Input at Top */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.card,
              borderColor: showEmptyHint
                ? colors.destructive
                : isDark
                  ? colors.border
                  : 'rgba(108, 85, 197, 0.16)',
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={17}
            color={colors.textTertiary}
            style={styles.searchIcon}
          />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (showEmptyHint && text.trim()) setShowEmptyHint(false);
              if (!text.trim()) setSubmittedGoal(null);
            }}
            onSubmitEditing={handleSubmit}
            returnKeyType="search"
            placeholder="Describe your business goal..."
            placeholderTextColor={colors.inputPlaceholder}
            style={[styles.input, { color: colors.textPrimary }]}
          />
          {query.length > 0 && (
            <Pressable
              cssInterop={false}
              onPress={handleClear}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearBtn}
            >
              <Ionicons
                name="close-circle"
                size={17}
                color={colors.textTertiary}
              />
            </Pressable>
          )}
          <Pressable
            cssInterop={false}
            onPress={handleSubmit}
            accessibilityRole="button"
            accessibilityLabel="Suggest products and tools"
            style={({ pressed }) => [
              styles.submitBtn,
              {
                backgroundColor: isDark ? '#7C3AED' : '#5850EC',
                opacity: pressed ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              },
            ]}
          >
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={18}
              color="#FFFFFF"
              strokeWidth={2.4}
            />
          </Pressable>
        </View>

        {showEmptyHint ? (
          <Text style={[styles.hintText, { color: colors.destructive }]}>
            Please describe your business or pick a quick goal below.
          </Text>
        ) : null}

        {/* Quick Goal Suggestion Chips */}
        <View style={styles.chipsWrap}>
          {QUICK_GOALS.map((goal) => {
            const isSelected =
              activeGoal.toLowerCase() === goal.toLowerCase();
            return (
              <Pressable
                key={goal}
                cssInterop={false}
                onPress={() => handleSelectChip(goal)}
                accessibilityRole="button"
                accessibilityLabel={goal}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? 'rgba(124, 58, 237, 0.24)'
                        : '#FFFFFF'
                      : isDark
                        ? colors.surfaceSecondary
                        : 'rgba(255, 255, 255, 0.94)',
                    borderColor: isSelected
                      ? isDark
                        ? colors.accent
                        : '#5850EC'
                      : isDark
                        ? colors.border
                        : 'rgba(15, 23, 42, 0.08)',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected
                        ? isDark
                          ? '#FFFFFF'
                          : '#4338CA'
                        : colors.textPrimary,
                    },
                  ]}
                >
                  {goal}
                </Text>
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  size={13}
                  color={
                    isSelected
                      ? isDark
                        ? '#FFFFFF'
                        : '#4338CA'
                      : colors.textSecondary
                  }
                  strokeWidth={2}
                />
              </Pressable>
            );
          })}
        </View>

        {/* Suggested AI Products & Free Tools Results */}
        {recommendations ? (
          <View
            style={[
              styles.resultsBox,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.resultsHeader}>
              <Text
                style={[styles.resultsTitle, { color: colors.textPrimary }]}
              >
                Recommended for you
              </Text>
              <Pressable
                cssInterop={false}
                onPress={handleClear}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Reset recommendations"
              >
                <Text style={[styles.resetText, { color: colors.link }]}>
                  Reset
                </Text>
              </Pressable>
            </View>

            <Text
              style={[styles.groupLabel, { color: colors.textSecondary }]}
            >
              AI PRODUCTS
            </Text>
            <View style={styles.listGap}>
              {recommendations.products.map((prod) => (
                <Pressable
                  key={prod.id}
                  cssInterop={false}
                  onPress={() => {
                    triggerHaptic();
                    onOpen(prod.route);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${prod.name}`}
                  style={({ pressed }) => [
                    styles.recRow,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.recIconWrap,
                      {
                        backgroundColor: isDark ? prod.bgDark : prod.bgLight,
                      },
                    ]}
                  >
                    <Image
                      source={prod.image}
                      style={styles.recProductImg}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.recContent}>
                    <Text
                      style={[styles.recName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {prod.name}
                    </Text>
                    <Text
                      style={[
                        styles.recReason,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={2}
                    >
                      {prod.reason}
                    </Text>
                  </View>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={15}
                    color={isDark ? prod.tintDark : prod.tintLight}
                    strokeWidth={2.2}
                  />
                </Pressable>
              ))}
            </View>

            <Text
              style={[
                styles.groupLabel,
                { color: colors.textSecondary, marginTop: 10 },
              ]}
            >
              FREE GROWTH TOOLS
            </Text>
            <View style={styles.listGap}>
              {recommendations.tools.map((tool) => {
                const tint = isDark ? tool.tintDark : tool.tintLight;
                const halo = isDark ? tool.bgDark : tool.bgLight;
                return (
                  <Pressable
                    key={tool.id}
                    cssInterop={false}
                    onPress={() => {
                      triggerHaptic();
                      onOpen(tool.route);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${tool.name}`}
                    style={({ pressed }) => [
                      styles.recRow,
                      {
                        backgroundColor: colors.surfaceSecondary,
                        borderColor: colors.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[styles.recIconWrap, { backgroundColor: halo }]}
                    >
                      <Ionicons
                        name={tool.icon || 'sparkles-outline'}
                        size={18}
                        color={tint}
                      />
                    </View>
                    <View style={styles.recContent}>
                      <Text
                        style={[styles.recName, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {tool.name}
                      </Text>
                      <Text
                        style={[
                          styles.recReason,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={2}
                      >
                        {tool.reason}
                      </Text>
                    </View>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={15}
                      color={tint}
                      strokeWidth={2.2}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.md,
  },
  card: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 18,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  headline: {
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
    marginBottom: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 12,
    gap: 6,
  },
  searchIcon: {
    marginRight: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
    minHeight: 36,
  },
  clearBtn: {
    padding: 2,
  },
  submitBtn: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: -6,
    marginBottom: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: -0.15,
  },
  resultsBox: {
    marginTop: 14,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    padding: 12,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  resultsTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  resetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  listGap: {
    gap: 7,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
  },
  recIconWrap: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 4,
  },
  recProductImg: {
    width: '100%',
    height: '100%',
  },
  recContent: {
    flex: 1,
    minWidth: 0,
  },
  recName: {
    fontSize: 13,
    fontWeight: '700',
  },
  recReason: {
    fontSize: 11.5,
    lineHeight: 15,
    marginTop: 1,
  },
});
