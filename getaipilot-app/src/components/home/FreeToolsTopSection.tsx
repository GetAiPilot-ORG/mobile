import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getColors } from '@/theme';
import { HOME_RADIUS, HOME_SPACING } from '@/theme/homeTokens';
import { isMetaSectionQuery, scoreDashboardItem } from './dashboardSearch';

export interface FreeToolShortcut {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  colorLight: string;
  colorDark: string;
  bgLight: string;
  bgDark: string;
  showByDefault?: boolean;
  keywords: string[];
}

export const FREE_TOOL_SHORTCUTS: FreeToolShortcut[] = [
  {
    id: 'qr-code',
    title: 'QR Code',
    icon: 'qr-code-outline',
    route: '/tools/qr-code',
    colorLight: '#3B82F6',
    colorDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(59, 130, 246, 0.16)',
    showByDefault: true,
    keywords: [
      'qr', 'qr code', 'scan', 'menu', 'restaurant', 'cafe', 'bakery', 'shop',
      'store', 'retail', 'counter', 'table', 'flyer', 'poster', 'card',
      'clinic', 'salon', 'gym', 'event', 'wifi', 'print', 'offline', 'visit',
    ],
  },
  {
    id: 'bio-templates',
    title: 'Bio Pages',
    icon: 'phone-portrait-outline',
    route: '/tools/bio-templates',
    colorLight: '#10B981',
    colorDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.16)',
    showByDefault: true,
    keywords: [
      'bio', 'link in bio', 'linktree', 'profile', 'creator', 'influencer',
      'instagram', 'youtube', 'salon', 'bakery', 'freelancer', 'consultant',
      'agency', 'portfolio', 'shop', 'links', 'website', 'business',
    ],
  },
  {
    id: 'quick-forms',
    title: 'QuickForms',
    icon: 'document-text-outline',
    route: '/tools/quick-forms',
    colorLight: '#4F46E5',
    colorDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(79, 70, 229, 0.16)',
    showByDefault: true,
    keywords: [
      'form', 'forms', 'lead', 'leads', 'inquiry', 'inquiries', 'signup',
      'register', 'registration', 'survey', 'feedback', 'booking',
      'appointment', 'clinic', 'coaching', 'course', 'students', 'real estate',
      'agency', 'intake', 'capture', 'contact', 'patient',
    ],
  },
  {
    id: 'link-shortener',
    title: 'Short Links',
    icon: 'link-outline',
    route: '/tools/link-shortener',
    colorLight: '#EF4444',
    colorDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: 'rgba(239, 68, 68, 0.16)',
    showByDefault: true,
    keywords: [
      'short', 'shortener', 'url', 'link', 'links', 'track', 'clicks',
      'analytics', 'sms', 'campaign', 'marketing', 'utm', 'share', 'bio',
    ],
  },
  {
    id: 'file-linker',
    title: 'File Linker',
    icon: 'folder-open-outline',
    route: '/tools/file-linker',
    colorLight: '#7C3AED',
    colorDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: 'rgba(124, 58, 237, 0.16)',
    showByDefault: true,
    keywords: [
      'file', 'pdf', 'brochure', 'catalog', 'catalogue', 'menu', 'price list',
      'pricelist', 'deck', 'portfolio', 'document', 'share', 'real estate',
      'restaurant', 'cafe', 'clinic', 'download',
    ],
  },
  {
    id: 'whatsapp-link',
    title: 'WA Link',
    icon: 'logo-whatsapp',
    route: '/tools/whatsapp-link',
    colorLight: '#E11D48',
    colorDark: '#FB7185',
    bgLight: '#FFF1F2',
    bgDark: 'rgba(225, 29, 72, 0.16)',
    showByDefault: true,
    keywords: [
      'whatsapp', 'wa', 'link', 'chat', 'inquiry', 'inquiries', 'order', 'shop',
      'store', 'boutique', 'bakery', 'salon', 'clinic', 'contact', 'dm',
      'quick', 'customer', 'support', 'bio', 'instagram', 'business',
    ],
  },
  {
    id: 'event-links',
    title: 'Events',
    icon: 'calendar-outline',
    route: '/tools/event-links',
    colorLight: '#D97706',
    colorDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: 'rgba(217, 119, 6, 0.16)',
    showByDefault: true,
    keywords: [
      'event', 'events', 'webinar', 'workshop', 'meetup', 'demo', 'calendar',
      'rsvp', 'schedule', 'session', 'coaching', 'class', 'seminar', 'booking',
      'appointment', 'salon', 'clinic', 'hotel',
    ],
  },
  {
    id: 'speech-to-text',
    title: 'AI Speech',
    icon: 'mic-outline',
    route: '/tools/speech-to-text',
    colorLight: '#6366F1',
    colorDark: '#A5B4FC',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(99, 102, 241, 0.16)',
    showByDefault: true,
    keywords: [
      'speech', 'transcribe', 'transcript', 'audio', 'voice', 'notes',
      'meeting', 'recording', 'dictation', 'creator', 'youtube', 'podcast',
      'doctor', 'clinic', 'agency', 'ai',
    ],
  },
  // Additional Free Tools surfaced when filtering by search
  {
    id: 'payment-link',
    title: 'Pay Links',
    icon: 'card-outline',
    route: '/tools/payment-link',
    colorLight: '#059669',
    colorDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(5, 150, 105, 0.16)',
    showByDefault: false,
    keywords: [
      'payment', 'pay', 'upi', 'collect', 'money', 'checkout', 'fee', 'fees',
      'invoice', 'shop', 'store', 'freelancer', 'consultant', 'coaching',
      'course', 'salon', 'clinic', 'booking', 'deposit', 'sell', 'sales',
    ],
  },
  {
    id: 'landing-templates',
    title: 'Landing Page',
    icon: 'browsers-outline',
    route: '/tools/landing-templates',
    colorLight: '#DB2777',
    colorDark: '#F472B6',
    bgLight: '#FDF2F8',
    bgDark: 'rgba(219, 39, 119, 0.16)',
    showByDefault: false,
    keywords: [
      'landing', 'landing page', 'website', 'web', 'page', 'site', 'offer',
      'launch', 'product', 'course', 'coaching', 'webinar', 'agency',
      'real estate', 'saas', 'startup', 'promotion', 'ads', 'template',
    ],
  },
  {
    id: 'website-audit',
    title: 'SEO Audit',
    icon: 'pulse-outline',
    route: '/tools/website-audit',
    colorLight: '#4F46E5',
    colorDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(79, 70, 229, 0.16)',
    showByDefault: false,
    keywords: [
      'audit', 'seo', 'website', 'web', 'speed', 'performance', 'google',
      'traffic', 'ranking', 'agency', 'ecommerce', 'shop', 'optimize', 'check',
    ],
  },
  {
    id: 'telegram-conversion',
    title: 'TG Links',
    icon: 'paper-plane-outline',
    route: '/tools/telegram-conversion',
    colorLight: '#0284C7',
    colorDark: '#38BDF8',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(2, 132, 199, 0.16)',
    showByDefault: false,
    keywords: [
      'telegram', 'tg', 'convert', 'conversion', 'deep link', 'channel',
      'group', 'subscribers', 'community', 'ads', 'tracking', 'crypto', 'trading',
    ],
  },
  {
    id: 'my-designs',
    title: 'My Designs',
    icon: 'color-palette-outline',
    route: '/tools/my-designs',
    colorLight: '#EC4899',
    colorDark: '#F472B6',
    bgLight: '#FDF2F8',
    bgDark: 'rgba(236, 72, 153, 0.16)',
    showByDefault: false,
    keywords: [
      'design', 'designs', 'saved', 'templates', 'poster', 'card', 'brand',
      'assets', 'creative',
    ],
  },
];

export function filterFreeToolsByQuery(
  searchQuery?: string,
  aiToolIds?: string[]
): FreeToolShortcut[] {
  const q = searchQuery?.trim() ?? '';
  if (!q) {
    return FREE_TOOL_SHORTCUTS.filter((tool) => tool.showByDefault);
  }

  if (aiToolIds && aiToolIds.length > 0) {
    const order = new Map(aiToolIds.map((id, idx) => [id, idx]));
    const aiMatched = FREE_TOOL_SHORTCUTS.filter((t) => order.has(t.id)).sort(
      (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999)
    );
    if (aiMatched.length > 0) {
      return aiMatched;
    }
  }

  const matched = FREE_TOOL_SHORTCUTS.map((tool) => ({
    tool,
    score: scoreDashboardItem(
      {
        title: tool.title,
        keywords: tool.keywords,
      },
      q
    ),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);

  if (matched.length > 0) {
    return matched;
  }

  // Universal starter stack for any custom business description not targeting meta cards
  if (q.length >= 2 && !isMetaSectionQuery(q)) {
    const starterIds = new Set([
      'whatsapp-link',
      'quick-forms',
      'qr-code',
      'payment-link',
      'bio-templates',
      'landing-templates',
    ]);
    return FREE_TOOL_SHORTCUTS.filter((tool) => starterIds.has(tool.id));
  }

  return [];
}

interface FreeToolsTopSectionProps {
  isDark: boolean;
  onOpen: (route: string) => void;
  searchQuery?: string;
  aiToolIds?: string[];
}

export const FreeToolsTopSection: React.FC<FreeToolsTopSectionProps> = ({
  isDark,
  onOpen,
  searchQuery,
  aiToolIds,
}) => {
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const isFiltering = Boolean(searchQuery?.trim());

  const visibleTools = useMemo(
    () => filterFreeToolsByQuery(searchQuery, aiToolIds),
    [searchQuery, aiToolIds]
  );

  if (isFiltering && visibleTools.length === 0) {
    return null;
  }

  const handlePress = (route: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    }
    onOpen(route);
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {isFiltering
            ? `Matching Free Tools (${visibleTools.length})`
            : 'Your Recommended Starting Path'}
        </Text>
      </View>

      {/* 4-Column Pastel Circle Icon Grid */}
      <View style={styles.gridContainer}>
        {visibleTools.map((tool) => {
          const tint = isDark ? tool.colorDark : tool.colorLight;
          const haloBg = isDark ? tool.bgDark : tool.bgLight;

          return (
            <Pressable
              key={tool.id}
              cssInterop={false}
              onPress={() => handlePress(tool.route)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${tool.title}`}
              style={({ pressed }) => [
                styles.gridItem,
                {
                  transform: [{ scale: pressed && !reducedMotion ? 0.94 : 1 }],
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={[styles.circleHalo, { backgroundColor: haloBg }]}>
                <Ionicons name={tool.icon} size={23} color={tint} />
              </View>
              <Text
                style={[styles.toolTitle, { color: tint }]}
                numberOfLines={1}
              >
                {tool.title}
              </Text>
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
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.sm,
  },
  headerTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HOME_SPACING.sm,
    rowGap: 16,
    paddingVertical: 4,
  },
  gridItem: {
    width: '25%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  circleHalo: {
    width: 54,
    height: 54,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    marginTop: 7,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: -0.15,
    textAlign: 'center',
  },
});
