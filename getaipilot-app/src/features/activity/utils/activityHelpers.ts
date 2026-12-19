export type ActivityStatusVariant = 'Success' | 'In progress' | 'Neutral' | 'Error';

export interface RawActivityItem {
  id: string;
  platform: 'whatsapp' | 'telegram' | 'voice' | 'crm' | 'social' | 'system';
  title: string;
  sub: string;
  createdAt: string;
  timeAgo: string;
  statusType: 'success' | 'info' | 'warning' | 'error';
  statusText?: string;
  logo: any;
  color: string;
  route: string;
}

export interface NormalizedActivityEntry {
  kind: 'single';
  id: string;
  item: RawActivityItem;
  displayTitle: string;
  displaySub: string;
  displayTime: string;
  statusVariant: ActivityStatusVariant | null;
  statusLabel: string | null;
  accentKey: 'telegram' | 'whatsapp' | 'voice' | 'links' | 'forms' | 'crm' | 'social' | 'system';
}

export interface GroupedActivityEntry {
  kind: 'group';
  id: string;
  groupTitle: string;
  groupSub: string;
  displayTime: string;
  latestCreatedAt: string;
  logo: any;
  accentKey: 'telegram' | 'whatsapp' | 'voice' | 'links' | 'forms' | 'crm' | 'social' | 'system';
  initialsList: string[];
  items: NormalizedActivityEntry[];
}

export type ActivityListEntry = NormalizedActivityEntry | GroupedActivityEntry;

/**
 * Formats relative timestamps consistently: "2:14 PM", "Yesterday", "Dec 2".
 */
export function formatActivityTime(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return 'Yesterday';

  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' });
}

/**
 * Decodes URL-encoded text safely without throwing on malformed % sequences.
 */
export function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

/**
 * Formats Indian/international phone numbers for readability (+91 93434 18163).
 */
export function formatReadablePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (/^\+91\d{10}$/.test(digits)) {
    return `+91 ${digits.slice(3, 8)} ${digits.slice(8)}`;
  }
  if (/^91\d{10}$/.test(digits)) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (/^\+\d{10,13}$/.test(digits)) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 8)} ${digits.slice(8)}`;
  }
  return raw;
}

/**
 * Replaces raw URLs with friendly titles or domain-only labels, and formats phones.
 */
export function sanitizeActivityText(input: string): string {
  if (!input) return '';
  let text = safeDecode(input.trim());

  // Friendly WhatsApp wa.me links
  text = text.replace(/https?:\/\/(?:api\.whatsapp\.com\/send\?[^\s]*|wa\.me\/(\d+)(?:\?text=([^\s]+))?)/gi, (_m, phone, msg) => {
    if (msg) {
      return `WhatsApp link: ${safeDecode(msg).slice(0, 36)}`;
    }
    if (phone) {
      return `WhatsApp link: ${formatReadablePhone(phone)}`;
    }
    return 'WhatsApp link';
  });

  // Replace remaining raw URLs with domain only
  text = text.replace(/https?:\/\/([^/\s]+)(?:\/[^\s]*)?/gi, (_m, domain) => domain.replace(/^www\./, ''));

  // Format standalone phone numbers
  text = text.replace(/(?:\+?\d{10,13})/g, (match) => formatReadablePhone(match));

  return text;
}

/**
 * Removes repetitive boilerplate subtitles and keeps only informative subtext.
 */
export function cleanSubtitle(rawSub: string, title: string): string {
  const sanitized = sanitizeActivityText(rawSub);
  if (!sanitized) return '';

  const withoutBoilerplate = sanitized
    .replace(/\s*•\s*Channel access verified/gi, '')
    .replace(/^Channel access verified$/gi, '')
    .replace(/^Form synced & active for new responses$/gi, '')
    .replace(/^Tracking & invite listener running$/gi, '')
    .replace(/^Activity record updated$/gi, '')
    .replace(/^System notification$/gi, '')
    .trim();

  if (!withoutBoilerplate || withoutBoilerplate.toLowerCase() === title.toLowerCase()) {
    return '';
  }
  return withoutBoilerplate;
}

/**
 * Maps raw status text/type to the 4 canonical states, omitting redundant pills.
 */
export function mapActivityStatus(
  statusText: string | undefined,
  statusType: RawActivityItem['statusType'],
  title: string
): { variant: ActivityStatusVariant | null; label: string | null } {
  const raw = (statusText || '').trim();
  if (!raw) return { variant: null, label: null };

  const lower = raw.toLowerCase();
  const titleLower = title.toLowerCase();

  // Omit pills that merely repeat the title
  if (
    (lower === 'joined' && titleLower.includes('joined')) ||
    (lower === 'paid' && titleLower.includes('payment')) ||
    (lower === 'alert' && titleLower.includes('alert')) ||
    (lower === 'online' && titleLower.includes('bot active'))
  ) {
    return { variant: null, label: null };
  }

  if (
    statusType === 'error' ||
    ['failed', 'error', 'disconnected', 'not connected'].includes(lower)
  ) {
    return { variant: 'Error', label: raw };
  }

  if (
    statusType === 'warning' ||
    ['initiated', 'pending', 'processing', 'queued', 'ringing', 'in-progress'].includes(lower)
  ) {
    return { variant: 'In progress', label: raw };
  }

  if (lower === '0 clicks' || lower === 'idle' || lower === 'draft') {
    return { variant: 'Neutral', label: raw };
  }

  if (
    statusType === 'success' ||
    ['joined', 'active', 'completed', 'delivered', 'online', 'live', 'paid', 'sent', 'verified', 'logged'].includes(lower)
  ) {
    return { variant: 'Success', label: raw };
  }

  return { variant: 'Neutral', label: raw };
}

function resolveAccentKey(
  item: RawActivityItem
): NormalizedActivityEntry['accentKey'] {
  if (item.id.startsWith('link_') || item.id.startsWith('landing_')) return 'links';
  if (item.id.startsWith('form_')) return 'forms';
  if (item.platform === 'telegram') return 'telegram';
  if (item.platform === 'whatsapp') return 'whatsapp';
  if (item.platform === 'voice') return 'voice';
  if (item.platform === 'crm') return 'crm';
  if (item.platform === 'social') return 'social';
  return 'system';
}

function extractInitials(title: string): string {
  const cleaned = title
    .replace(/\s+joined via.*$/i, '')
    .replace(/^New Lead:\s*/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return '•';
}

function getCollapsibleSourceKey(item: RawActivityItem): { key: string; kind: 'join' | 'click' | 'form' } | null {
  if (item.platform === 'telegram' && /joined via/i.test(item.title)) {
    const match = item.title.match(/joined via\s+(.+)$/i);
    const source = match ? match[1].trim() : 'Bot Link';
    return { key: `join:${source.toLowerCase()}`, kind: 'join' };
  }
  if (item.id.startsWith('link_')) {
    return { key: `click:${item.title.toLowerCase()}`, kind: 'click' };
  }
  if (item.id.startsWith('form_')) {
    return { key: `form:${item.title.toLowerCase()}`, kind: 'form' };
  }
  return null;
}

/**
 * Collapses repeated joins, link clicks, and form submissions from the same source
 * within a 1-hour window, then groups entries into Today / Yesterday / This week / Earlier.
 */
export function buildActivitySections(
  items: RawActivityItem[]
): Array<{ title: string; data: ActivityListEntry[] }> {
  const normalized: NormalizedActivityEntry[] = items.map((item) => {
    const displayTitle = sanitizeActivityText(item.title);
    const displaySub = cleanSubtitle(item.sub, displayTitle);
    const { variant, label } = mapActivityStatus(item.statusText, item.statusType, displayTitle);

    return {
      kind: 'single',
      id: item.id,
      item,
      displayTitle,
      displaySub,
      displayTime: formatActivityTime(item.createdAt),
      statusVariant: variant,
      statusLabel: label,
      accentKey: resolveAccentKey(item),
    };
  });

  // Collapse repeated events within 1-hour window
  const entries: ActivityListEntry[] = [];
  const consumed = new Set<string>();
  const ONE_HOUR_MS = 60 * 60 * 1000;

  for (let i = 0; i < normalized.length; i++) {
    const current = normalized[i];
    if (consumed.has(current.id)) continue;

    const source = getCollapsibleSourceKey(current.item);
    if (!source) {
      consumed.add(current.id);
      entries.push(current);
      continue;
    }

    const baseTime = new Date(current.item.createdAt).getTime();
    const cluster: NormalizedActivityEntry[] = [current];

    for (let j = i + 1; j < normalized.length; j++) {
      const candidate = normalized[j];
      if (consumed.has(candidate.id)) continue;
      const candSource = getCollapsibleSourceKey(candidate.item);
      if (!candSource || candSource.key !== source.key) continue;

      const candTime = new Date(candidate.item.createdAt).getTime();
      if (!Number.isNaN(baseTime) && !Number.isNaN(candTime) && Math.abs(baseTime - candTime) <= ONE_HOUR_MS) {
        cluster.push(candidate);
      }
    }

    cluster.forEach((c) => consumed.add(c.id));

    if (cluster.length === 1) {
      entries.push(current);
    } else {
      const sourceLabel =
        source.kind === 'join'
          ? (current.item.title.match(/joined via\s+(.+)$/i)?.[1] || 'Bot Link')
          : current.displayTitle;
      const groupTitle =
        source.kind === 'join'
          ? `${cluster.length} people joined via ${sourceLabel}`
          : source.kind === 'click'
          ? `${cluster.length} link events • ${sourceLabel}`
          : `${cluster.length} submissions • ${sourceLabel}`;

      entries.push({
        kind: 'group',
        id: `group_${current.id}`,
        groupTitle,
        groupSub: `Tap to view all ${cluster.length} updates`,
        displayTime: current.displayTime,
        latestCreatedAt: current.item.createdAt,
        logo: current.item.logo,
        accentKey: current.accentKey,
        initialsList: cluster.slice(0, 3).map((c) => extractInitials(c.displayTitle)),
        items: cluster,
      });
    }
  }

  // Group into Today / Yesterday / This week / Earlier
  const today: ActivityListEntry[] = [];
  const yesterday: ActivityListEntry[] = [];
  const thisWeek: ActivityListEntry[] = [];
  const earlier: ActivityListEntry[] = [];

  const now = new Date();
  const isSameDay = (d1: Date, d2: Date) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  const yestDate = new Date(now);
  yestDate.setDate(now.getDate() - 1);

  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(now.getDate() - 6);

  entries.forEach((entry) => {
    const rawDate =
      entry.kind === 'group' ? entry.latestCreatedAt : entry.item.createdAt;
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime()) || isSameDay(date, now)) {
      today.push(entry);
    } else if (isSameDay(date, yestDate)) {
      yesterday.push(entry);
    } else if (date >= weekStart) {
      thisWeek.push(entry);
    } else {
      earlier.push(entry);
    }
  });

  const sections: Array<{ title: string; data: ActivityListEntry[] }> = [];
  if (today.length > 0) sections.push({ title: 'Today', data: today });
  if (yesterday.length > 0) sections.push({ title: 'Yesterday', data: yesterday });
  if (thisWeek.length > 0) sections.push({ title: 'This week', data: thisWeek });
  if (earlier.length > 0) sections.push({ title: 'Earlier', data: earlier });

  return sections;
}
