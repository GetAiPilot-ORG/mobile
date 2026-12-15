export interface CompletionSuggestion {
  prefix: string;
  bold: string;
  fullQuery: string;
}

interface SuggestionTemplate {
  triggers: string[];
  suffixes: string[];
}

const BUSINESS_COMPLETIONS: SuggestionTemplate[] = [
  {
    triggers: ['clinic', 'dental', 'dentist', 'doctor', 'hospital', 'health', 'medical'],
    suffixes: [
      'appointments & AI reminder calls',
      'WhatsApp patient updates',
      'patient intake forms & QR',
      'voice notes to text',
    ],
  },
  {
    triggers: ['restaurant', 'cafe', 'bakery', 'food', 'hotel', 'kitchen'],
    suffixes: [
      'QR menu & WhatsApp orders',
      'AI voice table reservations',
      'Instagram Reels auto-scheduler',
      'brochure & PDF menu link',
    ],
  },
  {
    triggers: ['real estate', 'property', 'realtor', 'broker', 'apartment'],
    suffixes: [
      'CRM lead pipeline & follow-ups',
      'AI inquiry voice calling',
      'property brochure PDF link',
      'buyer inquiry quick forms',
    ],
  },
  {
    triggers: ['salon', 'spa', 'beauty', 'gym', 'fitness', 'yoga'],
    suffixes: [
      'WhatsApp booking & offers',
      'Instagram DM auto-replies',
      'membership payment link',
      'appointment reminder calls',
    ],
  },
  {
    triggers: ['shop', 'store', 'retail', 'ecommerce', 'boutique', 'clothing'],
    suffixes: [
      'WhatsApp broadcast offers',
      'counter QR & catalog link',
      'instant UPI payment link',
      'Instagram reel & DM sales',
    ],
  },
  {
    triggers: ['coach', 'coaching', 'course', 'tutor', 'education', 'teacher'],
    suffixes: [
      'paid VIP Telegram community',
      'student registration form',
      'webinar & demo RSVP links',
      'course fee payment link',
    ],
  },
  {
    triggers: ['agency', 'freelance', 'consultant', 'marketing', 'b2b'],
    suffixes: [
      'client CRM & invoices',
      'AI website SEO audit',
      'multi-brand social scheduler',
      'service landing page builder',
    ],
  },
  {
    triggers: ['telegram', 'crypto', 'trading', 'stock', 'signals', 'channel'],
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
    prefix: 'real estate ',
    bold: 'CRM leads & AI voice calls',
    fullQuery: 'real estate leads crm',
  },
  {
    prefix: 'online store ',
    bold: 'WhatsApp offers & payment links',
    fullQuery: 'store whatsapp payment',
  },
];

const SYNONYM_EXPANSIONS: Record<string, string[]> = {
  doctor: ['clinic', 'appointment', 'voice', 'whatsapp', 'form', 'speech'],
  clinic: ['appointment', 'reminder', 'whatsapp', 'voice', 'form', 'qr', 'speech'],
  dental: ['clinic', 'appointment', 'voice', 'whatsapp', 'form'],
  hospital: ['clinic', 'appointment', 'voice', 'whatsapp', 'form'],
  restaurant: ['menu', 'qr', 'whatsapp', 'instagram', 'reservation', 'file', 'voice'],
  cafe: ['menu', 'qr', 'whatsapp', 'instagram', 'file'],
  bakery: ['menu', 'qr', 'whatsapp', 'instagram', 'payment', 'file'],
  hotel: ['booking', 'voice', 'whatsapp', 'qr', 'event'],
  salon: ['booking', 'whatsapp', 'instagram', 'payment', 'voice', 'event'],
  spa: ['booking', 'whatsapp', 'instagram', 'payment', 'voice'],
  gym: ['membership', 'whatsapp', 'lead', 'instagram', 'payment', 'crm'],
  fitness: ['membership', 'whatsapp', 'lead', 'instagram', 'payment'],
  shop: ['store', 'whatsapp', 'qr', 'payment', 'catalog', 'instagram', 'short'],
  store: ['shop', 'whatsapp', 'qr', 'payment', 'catalog', 'instagram', 'landing'],
  boutique: ['shop', 'whatsapp', 'instagram', 'qr', 'payment', 'bio'],
  ecommerce: ['whatsapp', 'instagram', 'payment', 'audit', 'landing', 'short', 'crm'],
  retail: ['shop', 'whatsapp', 'qr', 'payment', 'crm'],
  property: ['real estate', 'crm', 'lead', 'voice', 'form', 'file'],
  realtor: ['real estate', 'crm', 'lead', 'voice', 'form', 'file'],
  broker: ['real estate', 'crm', 'lead', 'voice', 'telegram'],
  coaching: ['course', 'telegram', 'form', 'payment', 'event', 'landing', 'crm'],
  course: ['coaching', 'telegram', 'payment', 'landing', 'form', 'event'],
  tutor: ['coaching', 'telegram', 'form', 'event', 'payment'],
  education: ['course', 'telegram', 'form', 'event', 'payment'],
  agency: ['crm', 'social', 'audit', 'invoice', 'landing', 'short', 'bio'],
  freelancer: ['crm', 'invoice', 'payment', 'bio', 'form', 'landing'],
  consultant: ['crm', 'invoice', 'payment', 'event', 'bio'],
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
  youtube: ['social', 'video', 'speech', 'bio'],
  instagram: ['social', 'bio', 'whatsapp', 'short'],
};

/**
 * Scores a dashboard item (tool, product, or section) against a user's business query.
 */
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

  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const effectiveTokens = tokens.length > 0 ? tokens : [q];

  const expandedTokens = new Set<string>(effectiveTokens);
  for (const token of effectiveTokens) {
    const extras = SYNONYM_EXPANSIONS[token];
    if (extras) {
      extras.forEach((e) => expandedTokens.add(e));
    }
    // Also check partial key matches in SYNONYM_EXPANSIONS (e.g. "restaur" -> "restaurant")
    if (token.length >= 4) {
      for (const [key, vals] of Object.entries(SYNONYM_EXPANSIONS)) {
        if (key.startsWith(token)) {
          vals.forEach((e) => expandedTokens.add(e));
        }
      }
    }
  }

  let score = 0;
  const titleLower = fields.title.toLowerCase();
  const subLower = (fields.subtitle ?? '').toLowerCase();
  const chipsLower = (fields.chips ?? []).map((c) => c.toLowerCase());

  if (titleLower.includes(q)) score += 35;
  if (subLower.includes(q)) score += 20;

  for (const kw of fields.keywords) {
    if (kw === q) {
      score += 32;
    } else if (kw.includes(q) || (q.length >= 3 && q.includes(kw))) {
      score += 18;
    }
  }

  for (const token of expandedTokens) {
    const isDirect = effectiveTokens.includes(token);
    const weight = isDirect ? 1 : 0.65;

    if (titleLower.includes(token)) score += 14 * weight;
    if (subLower.includes(token)) score += 8 * weight;
    for (const chip of chipsLower) {
      if (chip.includes(token)) score += 10 * weight;
    }
    for (const kw of fields.keywords) {
      if (kw === token) {
        score += 16 * weight;
      } else if (kw.startsWith(token) || kw.includes(token)) {
        score += 9 * weight;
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
      bold: 'WhatsApp auto-replies & offers',
      fullQuery: `${trimmed} whatsapp offers`,
    },
    {
      prefix: `${trimmed} `,
      bold: 'AI voice bookings & follow-ups',
      fullQuery: `${trimmed} voice calls booking`,
    },
    {
      prefix: `${trimmed} `,
      bold: 'lead capture form & CRM',
      fullQuery: `${trimmed} lead form crm`,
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
