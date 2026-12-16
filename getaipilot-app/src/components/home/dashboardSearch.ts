import { apiClient } from '@/core/api/client';

export interface CompletionSuggestion {
  prefix: string;
  bold: string;
  fullQuery: string;
}

export interface AiDashboardSearchResult {
  source: 'openai' | 'gemini' | 'cache' | 'unconfigured';
  query: string;
  summary?: string;
  productIds: string[];
  toolIds: string[];
  sections: ('hero' | 'video' | 'upgrade' | 'securityAndInvite')[];
  suggestions: CompletionSuggestion[];
  reasons: Record<string, string>;
}

interface SuggestionTemplate {
  triggers: string[];
  suffixes: string[];
}

const BUSINESS_COMPLETIONS: SuggestionTemplate[] = [
  {
    triggers: [
      'rummy', 'ludo', 'poker', 'teenpatti', 'fantasy', 'game', 'gaming',
      'tournament', 'esports', 'contest', 'match', 'league', 'arcade',
    ],
    suffixes: [
      'VIP Telegram channel & match updates',
      'tournament registration & entry pay link',
      'player WhatsApp alerts & support',
      'game download page & Reels AutoDM',
    ],
  },
  {
    triggers: ['clinic', 'dental', 'dentist', 'doctor', 'hospital', 'health', 'medical', 'pharmacy', 'lab', 'ayurveda', 'vet', 'pet'],
    suffixes: [
      'appointments & AI reminder calls',
      'WhatsApp patient updates',
      'patient intake forms & QR',
      'voice notes to text',
    ],
  },
  {
    triggers: ['restaurant', 'cafe', 'bakery', 'food', 'hotel', 'kitchen', 'tiffin', 'catering', 'sweet'],
    suffixes: [
      'QR menu & WhatsApp orders',
      'AI voice table reservations',
      'Instagram Reels auto-scheduler',
      'brochure & PDF menu link',
    ],
  },
  {
    triggers: ['real estate', 'property', 'realtor', 'broker', 'apartment', 'interior', 'architect', 'construction'],
    suffixes: [
      'CRM lead pipeline & follow-ups',
      'AI inquiry voice calling',
      'property brochure PDF link',
      'buyer inquiry quick forms',
    ],
  },
  {
    triggers: ['salon', 'spa', 'beauty', 'bridal', 'makeup', 'gym', 'fitness', 'yoga', 'tattoo'],
    suffixes: [
      'WhatsApp booking & offers',
      'Instagram DM auto-replies',
      'membership payment link',
      'appointment reminder calls',
    ],
  },
  {
    triggers: ['shop', 'store', 'retail', 'ecommerce', 'boutique', 'clothing', 'jewellery', 'jewelry', 'grocery', 'electronics'],
    suffixes: [
      'WhatsApp broadcast offers',
      'counter QR & catalog link',
      'instant UPI payment link',
      'Instagram reel & DM sales',
    ],
  },
  {
    triggers: ['coach', 'coaching', 'course', 'tutor', 'tuition', 'education', 'teacher', 'academy', 'school'],
    suffixes: [
      'paid VIP Telegram community',
      'student registration form',
      'webinar & demo RSVP links',
      'course fee payment link',
    ],
  },
  {
    triggers: ['agency', 'freelance', 'consultant', 'marketing', 'b2b', 'ca', 'tax', 'legal', 'photography', 'wedding', 'travel'],
    suffixes: [
      'client CRM & invoices',
      'AI website SEO audit',
      'multi-brand social scheduler',
      'service landing page builder',
    ],
  },
  {
    triggers: ['telegram', 'crypto', 'trading', 'stock', 'stocks', 'signals', 'channel', 'finance', 'insurance'],
    suffixes: [
      'paid VIP paywall channel',
      'auto-forward & member tracker',
      'conversion tracking links',
      'broadcast subscriber alerts',
    ],
  },
];

export const DEFAULT_BUSINESS_PROMPTS: CompletionSuggestion[] = [
  {
    prefix: 'rummy ',
    bold: 'tournament & VIP Telegram club',
    fullQuery: 'rummy game tournament',
  },
  {
    prefix: 'clinic ',
    bold: 'appointments & patient reminders',
    fullQuery: 'clinic appointments',
  },
  {
    prefix: 'restaurant ',
    bold: 'QR menu & WhatsApp orders',
    fullQuery: 'restaurant menu orders',
  },
  {
    prefix: 'online store ',
    bold: 'WhatsApp offers & payment links',
    fullQuery: 'store whatsapp payment',
  },
];

const SYNONYM_EXPANSIONS: Record<string, string[]> = {
  // Gaming, Rummy & Tournaments
  rummy: ['telegram', 'community', 'vip', 'paid', 'whatsapp', 'payment', 'form', 'landing', 'social', 'short', 'qr', 'tournament'],
  ludo: ['telegram', 'community', 'vip', 'whatsapp', 'payment', 'form', 'landing', 'social', 'tournament'],
  poker: ['telegram', 'community', 'vip', 'whatsapp', 'payment', 'form', 'landing', 'tournament'],
  teenpatti: ['telegram', 'community', 'whatsapp', 'payment', 'landing', 'tournament'],
  fantasy: ['telegram', 'community', 'vip', 'whatsapp', 'payment', 'social', 'short', 'tournament'],
  game: ['telegram', 'whatsapp', 'social', 'payment', 'form', 'landing', 'bio', 'short', 'qr', 'community'],
  gaming: ['telegram', 'whatsapp', 'social', 'payment', 'form', 'landing', 'bio', 'short', 'community', 'youtube'],
  tournament: ['telegram', 'event', 'form', 'payment', 'whatsapp', 'landing', 'short', 'qr', 'social', 'community'],
  esports: ['telegram', 'event', 'form', 'payment', 'social', 'landing', 'bio', 'community', 'youtube'],
  contest: ['telegram', 'event', 'form', 'payment', 'social', 'whatsapp', 'short'],
  prize: ['telegram', 'payment', 'whatsapp', 'event', 'form'],
  league: ['telegram', 'event', 'form', 'payment', 'social', 'community'],
  player: ['telegram', 'whatsapp', 'crm', 'form', 'payment'],

  // Healthcare & Wellness
  doctor: ['clinic', 'appointment', 'voice', 'whatsapp', 'form', 'speech'],
  clinic: ['appointment', 'reminder', 'whatsapp', 'voice', 'form', 'qr', 'speech'],
  dental: ['clinic', 'appointment', 'voice', 'whatsapp', 'form'],
  hospital: ['clinic', 'appointment', 'voice', 'whatsapp', 'form'],
  pharmacy: ['whatsapp', 'qr', 'payment', 'broadcast', 'crm'],
  medical: ['clinic', 'whatsapp', 'voice', 'form', 'qr'],
  ayurveda: ['clinic', 'whatsapp', 'voice', 'landing', 'payment', 'social'],
  vet: ['clinic', 'appointment', 'whatsapp', 'voice', 'form'],
  pet: ['whatsapp', 'social', 'appointment', 'qr', 'bio', 'payment'],

  // Food, Hospitality & Local Outlets
  restaurant: ['menu', 'qr', 'whatsapp', 'instagram', 'reservation', 'file', 'voice'],
  cafe: ['menu', 'qr', 'whatsapp', 'instagram', 'file'],
  bakery: ['menu', 'qr', 'whatsapp', 'instagram', 'payment', 'file'],
  tiffin: ['whatsapp', 'menu', 'qr', 'payment', 'broadcast', 'form'],
  catering: ['whatsapp', 'crm', 'quote', 'menu', 'form', 'payment'],
  kitchen: ['whatsapp', 'menu', 'qr', 'instagram', 'payment'],
  hotel: ['booking', 'voice', 'whatsapp', 'qr', 'event', 'crm'],

  // Beauty, Fitness & Lifestyle
  salon: ['booking', 'whatsapp', 'instagram', 'payment', 'voice', 'event'],
  spa: ['booking', 'whatsapp', 'instagram', 'payment', 'voice'],
  bridal: ['instagram', 'whatsapp', 'portfolio', 'bio', 'booking', 'crm'],
  makeup: ['instagram', 'whatsapp', 'bio', 'booking', 'crm'],
  gym: ['membership', 'whatsapp', 'lead', 'instagram', 'payment', 'crm'],
  fitness: ['membership', 'whatsapp', 'lead', 'instagram', 'payment'],
  yoga: ['event', 'whatsapp', 'telegram', 'payment', 'bio', 'social'],

  // Retail & Ecommerce
  shop: ['store', 'whatsapp', 'qr', 'payment', 'catalog', 'instagram', 'short'],
  store: ['shop', 'whatsapp', 'qr', 'payment', 'catalog', 'instagram', 'landing'],
  boutique: ['shop', 'whatsapp', 'instagram', 'qr', 'payment', 'bio'],
  ecommerce: ['whatsapp', 'instagram', 'payment', 'audit', 'landing', 'short', 'crm'],
  retail: ['shop', 'whatsapp', 'qr', 'payment', 'crm'],
  jewellery: ['whatsapp', 'instagram', 'catalog', 'bio', 'crm', 'qr'],
  jewelry: ['whatsapp', 'instagram', 'catalog', 'bio', 'crm', 'qr'],
  grocery: ['whatsapp', 'qr', 'broadcast', 'payment', 'catalog'],

  // Real Estate & Home Services
  property: ['real estate', 'crm', 'lead', 'voice', 'form', 'file'],
  realtor: ['real estate', 'crm', 'lead', 'voice', 'form', 'file'],
  broker: ['real estate', 'crm', 'lead', 'voice', 'telegram'],
  interior: ['crm', 'whatsapp', 'bio', 'file', 'instagram', 'quote'],
  architect: ['crm', 'file', 'bio', 'whatsapp', 'quote'],
  laundry: ['whatsapp', 'qr', 'payment', 'pickup', 'broadcast'],
  repair: ['whatsapp', 'voice', 'crm', 'qr', 'form'],
  courier: ['whatsapp', 'voice', 'crm', 'short', 'form'],
  logistics: ['whatsapp', 'voice', 'crm', 'form'],

  // Education & Coaching
  coaching: ['course', 'telegram', 'form', 'payment', 'event', 'landing', 'crm'],
  course: ['coaching', 'telegram', 'payment', 'landing', 'form', 'event'],
  tuition: ['coaching', 'telegram', 'whatsapp', 'form', 'payment', 'event'],
  tutor: ['coaching', 'telegram', 'form', 'event', 'payment'],
  education: ['course', 'telegram', 'form', 'event', 'payment'],
  academy: ['course', 'telegram', 'crm', 'form', 'payment', 'event'],

  // Agencies, Creators, Events & Finance
  agency: ['crm', 'social', 'audit', 'invoice', 'landing', 'short', 'bio'],
  freelancer: ['crm', 'invoice', 'payment', 'bio', 'form', 'landing'],
  consultant: ['crm', 'invoice', 'payment', 'event', 'bio'],
  photography: ['bio', 'instagram', 'whatsapp', 'crm', 'payment', 'file'],
  wedding: ['crm', 'whatsapp', 'instagram', 'event', 'bio', 'file'],
  travel: ['whatsapp', 'crm', 'voice', 'instagram', 'file', 'payment'],
  astrology: ['voice', 'whatsapp', 'telegram', 'payment', 'bio', 'social'],
  creator: ['social', 'bio', 'telegram', 'landing', 'event', 'speech'],
  influencer: ['social', 'bio', 'landing', 'short'],
  marketing: ['social', 'whatsapp', 'landing', 'short', 'audit'],
  sales: ['crm', 'lead', 'voice', 'whatsapp', 'payment'],
  leads: ['crm', 'form', 'voice', 'whatsapp', 'landing'],
  lead: ['crm', 'form', 'voice', 'whatsapp', 'landing'],
  appointments: ['voice', 'whatsapp', 'event', 'form'],
  appointment: ['voice', 'whatsapp', 'event', 'form'],
  booking: ['voice', 'whatsapp', 'event', 'form', 'payment'],
  crypto: ['telegram', 'conversion', 'social'],
  trading: ['telegram', 'conversion', 'crm'],
  stock: ['telegram', 'conversion'],
  insurance: ['crm', 'voice', 'whatsapp', 'form', 'file'],
  youtube: ['social', 'video', 'speech', 'bio'],
  instagram: ['social', 'bio', 'whatsapp', 'short'],
};

const NON_BUSINESS_STOPWORDS = new Set([
  'for', 'the', 'and', 'with', 'app', 'type', 'business', 'my', 'our', 'tool', 'tools', 'need', 'want',
]);

function normalizeToken(token: string): string {
  const cleaned = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleaned.length > 4 && cleaned.endsWith('s') && !cleaned.endsWith('ss')) {
    return cleaned.slice(0, -1);
  }
  return cleaned;
}

function isNearMatch(a: string, b: string): boolean {
  if (a.length < 5 || b.length < 5) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export function isMetaSectionQuery(rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return false;
  const metaOnly = [
    'video', 'youtube', 'tutorial', 'walkthrough', 'security', 'aes',
    'encryption', 'refer', 'referral', 'invite', 'upgrade', 'pricing', 'billing',
  ];
  return metaOnly.some((m) => q === m || q.includes(m));
}

export function scoreDashboardItem(
  fields: {
    title: string;
    subtitle?: string;
    chips?: string[];
    keywords: string[];
  },
  rawQuery: string
): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const rawTokens = q
    .split(/[\s,./_-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !NON_BUSINESS_STOPWORDS.has(t));

  const effectiveTokens = Array.from(
    new Set(
      (rawTokens.length > 0 ? rawTokens : [q]).flatMap((t) => {
        const stem = normalizeToken(t);
        return stem !== t ? [t, stem] : [t];
      })
    )
  );

  const expandedTokens = new Set<string>(effectiveTokens);
  for (const token of effectiveTokens) {
    const extras = SYNONYM_EXPANSIONS[token];
    if (extras) {
      extras.forEach((e) => expandedTokens.add(e));
    }
    if (token.length >= 4) {
      for (const [key, vals] of Object.entries(SYNONYM_EXPANSIONS)) {
        if (key.startsWith(token) || isNearMatch(token, key)) {
          expandedTokens.add(key);
          vals.forEach((e) => expandedTokens.add(e));
        }
      }
    }
  }

  let score = 0;
  const titleLower = fields.title.toLowerCase();
  const subLower = (fields.subtitle ?? '').toLowerCase();
  const chipsLower = (fields.chips ?? []).map((c) => c.toLowerCase());

  if (titleLower.includes(q)) score += 38;
  if (subLower.includes(q)) score += 22;

  for (const kw of fields.keywords) {
    if (kw === q) {
      score += 34;
    } else if (kw.includes(q) || (q.length >= 3 && q.includes(kw))) {
      score += 20;
    }
  }

  for (const token of expandedTokens) {
    const isDirect = effectiveTokens.includes(token);
    const weight = isDirect ? 1 : 0.65;

    if (titleLower.includes(token)) score += 16 * weight;
    if (subLower.includes(token)) score += 9 * weight;
    for (const chip of chipsLower) {
      if (chip.includes(token)) score += 11 * weight;
    }
    for (const kw of fields.keywords) {
      if (kw === token) {
        score += 18 * weight;
      } else if (
        kw.startsWith(token) ||
        (token.length >= 3 && kw.includes(token)) ||
        (isDirect && isNearMatch(token, kw))
      ) {
        score += 10 * weight;
      }
    }
  }

  return score;
}

export function getQueryCompletions(rawQuery: string): CompletionSuggestion[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return DEFAULT_BUSINESS_PROMPTS;
  }

  const lower = trimmed.toLowerCase();
  const matchedTemplate = BUSINESS_COMPLETIONS.find((tpl) =>
    tpl.triggers.some((t) => lower.includes(t) || t.startsWith(lower))
  );

  if (matchedTemplate) {
    return matchedTemplate.suffixes.map((suffix) => ({
      prefix: `${trimmed} `,
      bold: suffix,
      fullQuery: `${trimmed} ${suffix}`,
    }));
  }

  return [
    {
      prefix: `${trimmed} `,
      bold: 'WhatsApp updates & community alerts',
      fullQuery: `${trimmed} whatsapp community`,
    },
    {
      prefix: `${trimmed} `,
      bold: 'Telegram channel, forms & pay links',
      fullQuery: `${trimmed} telegram payment form`,
    },
    {
      prefix: `${trimmed} `,
      bold: 'AI voice bookings & CRM leads',
      fullQuery: `${trimmed} voice crm leads`,
    },
    {
      prefix: `${trimmed} `,
      bold: 'QR code, bio link & social posts',
      fullQuery: `${trimmed} qr social bio`,
    },
  ];
}

export const DASHBOARD_SECTION_KEYWORDS = {
  hero: ['hero', 'hub', 'overview', 'automation', 'get started', 'home'],
  video: ['video', 'youtube', 'watch', 'demo', 'tutorial', 'walkthrough', 'explain', 'what is', 'guide'],
  upgrade: ['plan', 'plans', 'pricing', 'upgrade', 'pro', 'subscription', 'limits', 'billing', 'price', 'cost'],
  securityAndInvite: ['security', 'aes', 'encryption', 'device', 'devices', 'privacy', 'invite', 'refer', 'referral', 'friend', 'friends', 'earn', 'reward', '100'],
};

const CLIENT_AI_CACHE_TTL_MS = 10 * 60 * 1000;
const clientAiCache = new Map<string, { expiresAt: number; data: AiDashboardSearchResult }>();

/**
 * Calls the BFF AI search endpoint (/mobile/v1/dashboard/ai-search).
 * Returns null cleanly when unconfigured, offline, unauthenticated, or aborted
 * so the dashboard falls back seamlessly to local instant matching.
 */
export async function fetchAiDashboardSearch(
  rawQuery: string,
  signal?: AbortSignal
): Promise<AiDashboardSearchResult | null> {
  const query = rawQuery.trim();
  if (query.length < 2) return null;

  const key = query.toLowerCase();
  const cached = clientAiCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  try {
    const res = await apiClient.post<AiDashboardSearchResult>(
      '/mobile/v1/dashboard/ai-search',
      { query },
      { signal }
    );

    if (
      !res ||
      res.source === 'unconfigured' ||
      (res.productIds.length === 0 &&
        res.toolIds.length === 0 &&
        res.sections.length === 0)
    ) {
      return null;
    }

    if (clientAiCache.size >= 100) {
      const oldest = clientAiCache.keys().next().value;
      if (oldest) clientAiCache.delete(oldest);
    }
    clientAiCache.set(key, {
      expiresAt: Date.now() + CLIENT_AI_CACHE_TTL_MS,
      data: res,
    });
    return res;
  } catch {
    return null;
  }
}
