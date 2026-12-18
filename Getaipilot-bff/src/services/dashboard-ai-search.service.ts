import { env } from '../config/env.js';

export type DashboardProductId = 'social' | 'whatsapp' | 'telegram' | 'voice' | 'crm';

export type DashboardToolId =
  | 'qr-code'
  | 'bio-templates'
  | 'quick-forms'
  | 'link-shortener'
  | 'file-linker'
  | 'whatsapp-link'
  | 'event-links'
  | 'speech-to-text'
  | 'payment-link'
  | 'landing-templates'
  | 'website-audit'
  | 'telegram-conversion'
  | 'my-designs';

export type DashboardSectionId = 'hero' | 'video' | 'upgrade' | 'securityAndInvite';

export interface AiCompletionSuggestion {
  prefix: string;
  bold: string;
  fullQuery: string;
}

export class DashboardAiSearchError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'DashboardAiSearchError';
    this.statusCode = statusCode;
  }
}

export interface AiDashboardSearchResponse {
  source: 'openai' | 'gemini' | 'cache';
  query: string;
  summary?: string;
  productIds: DashboardProductId[];
  toolIds: DashboardToolId[];
  sections: DashboardSectionId[];
  suggestions: AiCompletionSuggestion[];
  reasons: Record<string, string>;
}

const VALID_PRODUCT_IDS = new Set<DashboardProductId>([
  'social',
  'whatsapp',
  'telegram',
  'voice',
  'crm',
]);

const VALID_TOOL_IDS = new Set<DashboardToolId>([
  'qr-code',
  'bio-templates',
  'quick-forms',
  'link-shortener',
  'file-linker',
  'whatsapp-link',
  'event-links',
  'speech-to-text',
  'payment-link',
  'landing-templates',
  'website-audit',
  'telegram-conversion',
  'my-designs',
]);

const VALID_SECTION_IDS = new Set<DashboardSectionId>([
  'hero',
  'video',
  'upgrade',
  'securityAndInvite',
]);

const CATALOG_PROMPT = `You are the GetAiPilot business advisor. Given any business or goal query, recommend ONLY the most relevant GetAiPilot products, free tools, and dashboard sections in priority order.

Products (productIds):
- "social": schedule posts/Reels, viral Trend Feed & remix, Instagram/FB AutoDM, social inbox
- "whatsapp": Cloud API broadcasts, approved templates, alerts, live multi-number inbox
- "telegram": auto-forward channels/groups, join tracker & auto-approve, SubManager paid VIP paywalls, AI/PDF bots
- "voice": 24/7 AI voice calling agents (inbound/outbound), booking/payment reminders, call logs
- "crm": leads, visual deal pipeline, follow-up tasks, team org, quotes & invoices

Free Tools (toolIds):
- "qr-code": QR codes for menus, counters, UPI, posters, events
- "bio-templates": link-in-bio page for links, catalogs & contacts
- "quick-forms": fast signup, registration, intake & lead capture forms
- "link-shortener": short branded URLs with click tracking
- "file-linker": shareable links for menus, brochures & PDF catalogs
- "whatsapp-link": 1-tap WhatsApp chat links with prefilled message
- "event-links": RSVP & calendar booking links for events, classes & demos
- "speech-to-text": transcribe audio/meetings to text + bullet notes
- "payment-link": UPI/card links for fees, bookings & invoices
- "landing-templates": no-code offer, launch & download landing pages
- "website-audit": website SEO, speed & conversion audit
- "telegram-conversion": trackable conversion links for Telegram growth
- "my-designs": saved QR cards, bio pages & templates

Meta Sections (sections — leave [] unless user explicitly searches video/demo, plans/pricing, security/referral, or overview):
- "video", "upgrade", "securityAndInvite", "hero"

Rules:
1. Pick 2-5 productIds and 3-8 toolIds ordered by impact (tight list if naming 1 exact tool/product).
2. Always return 3-4 helpful autocomplete suggestions ({ prefix, bold, fullQuery }) starting with user's query + space.
3. Add a tailored 6-12 word reason in "reasons" for every selected productId.
4. Summary max 110 chars. Never invent IDs outside the lists above.`;

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    productIds: {
      type: 'ARRAY',
      items: {
        type: 'STRING',
        enum: ['social', 'whatsapp', 'telegram', 'voice', 'crm'],
      },
    },
    toolIds: {
      type: 'ARRAY',
      items: {
        type: 'STRING',
        enum: [
          'qr-code',
          'bio-templates',
          'quick-forms',
          'link-shortener',
          'file-linker',
          'whatsapp-link',
          'event-links',
          'speech-to-text',
          'payment-link',
          'landing-templates',
          'website-audit',
          'telegram-conversion',
          'my-designs',
        ],
      },
    },
    sections: {
      type: 'ARRAY',
      items: {
        type: 'STRING',
        enum: ['hero', 'video', 'upgrade', 'securityAndInvite'],
      },
    },
    suggestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          prefix: { type: 'STRING' },
          bold: { type: 'STRING' },
          fullQuery: { type: 'STRING' },
        },
        required: ['prefix', 'bold', 'fullQuery'],
      },
    },
    reasons: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          reason: { type: 'STRING' },
        },
        required: ['id', 'reason'],
      },
    },
  },
  required: ['summary', 'productIds', 'toolIds', 'sections', 'suggestions', 'reasons'],
};

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_SIZE = 200;
const searchCache = new Map<string, { expiresAt: number; value: AiDashboardSearchResponse }>();

function getCachedResult(normalizedQuery: string): AiDashboardSearchResponse | null {
  const entry = searchCache.get(normalizedQuery);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(normalizedQuery);
    return null;
  }
  return { ...entry.value, source: 'cache' };
}

function setCachedResult(normalizedQuery: string, value: AiDashboardSearchResponse) {
  if (searchCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }
  searchCache.set(normalizedQuery, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value,
  });
}

function extractJsonObject(rawText: string): any {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (str: string) => {
    try {
      return JSON.parse(str);
    } catch {
      // Repair trailing commas before } or ]
      const repaired = str.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(repaired);
    }
  };

  try {
    return tryParse(cleaned);
  } catch (firstErr) {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return tryParse(match[0]);
    }
    throw firstErr;
  }
}

function sanitizeAiPayload(
  raw: any,
  query: string,
  source: 'openai' | 'gemini'
): AiDashboardSearchResponse {
  const rawProducts: unknown[] = Array.isArray(raw?.productIds) ? raw.productIds : [];
  const productIds: DashboardProductId[] = Array.from(
    new Set(
      rawProducts.filter((id): id is DashboardProductId =>
        VALID_PRODUCT_IDS.has(id as DashboardProductId)
      )
    )
  );

  const rawTools: unknown[] = Array.isArray(raw?.toolIds) ? raw.toolIds : [];
  const toolIds: DashboardToolId[] = Array.from(
    new Set(
      rawTools.filter((id): id is DashboardToolId =>
        VALID_TOOL_IDS.has(id as DashboardToolId)
      )
    )
  );

  const rawSections: unknown[] = Array.isArray(raw?.sections) ? raw.sections : [];
  const sections: DashboardSectionId[] = Array.from(
    new Set(
      rawSections.filter((id): id is DashboardSectionId =>
        VALID_SECTION_IDS.has(id as DashboardSectionId)
      )
    )
  );

  const suggestions: AiCompletionSuggestion[] = Array.isArray(raw?.suggestions)
    ? raw.suggestions
        .slice(0, 4)
        .map((s: any) => ({
          prefix: typeof s?.prefix === 'string' ? s.prefix : `${query} `,
          bold: typeof s?.bold === 'string' ? s.bold : '',
          fullQuery:
            typeof s?.fullQuery === 'string' && s.fullQuery.trim()
              ? s.fullQuery.trim()
              : `${query} ${typeof s?.bold === 'string' ? s.bold : ''}`.trim(),
        }))
        .filter((s: AiCompletionSuggestion) => s.bold.trim().length > 0)
    : [];

  const reasons: Record<string, string> = {};
  const isValidId = (key: string) =>
    VALID_PRODUCT_IDS.has(key as DashboardProductId) ||
    VALID_TOOL_IDS.has(key as DashboardToolId);

  if (Array.isArray(raw?.reasons)) {
    for (const entry of raw.reasons) {
      const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
      const reason = typeof entry?.reason === 'string' ? entry.reason.trim() : '';
      if (id && reason && isValidId(id)) {
        reasons[id] = reason.slice(0, 120);
      }
    }
  } else if (raw?.reasons && typeof raw.reasons === 'object') {
    for (const [key, val] of Object.entries(raw.reasons)) {
      if (typeof val === 'string' && val.trim() && isValidId(key)) {
        reasons[key] = val.trim().slice(0, 120);
      }
    }
  }

  return {
    source,
    query,
    summary:
      typeof raw?.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim().slice(0, 140)
        : undefined,
    productIds,
    toolIds,
    sections,
    suggestions,
    reasons,
  };
}

async function queryOpenAi(query: string, apiKey: string): Promise<AiDashboardSearchResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const baseUrl = env.OPENAI_BASE_URL.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: CATALOG_PROMPT },
          { role: 'user', content: `Business search query: "${query}"` },
        ],
      }),
    });

    if (!res.ok) {
      let detail = `OpenAI HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        if (errJson?.error?.message) {
          detail = `OpenAI (${res.status}): ${errJson.error.message}`;
        }
      } catch {
        // ignore JSON parse error on upstream error body
      }
      throw new DashboardAiSearchError(502, detail);
    }

    const data = (await res.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new DashboardAiSearchError(502, 'Empty OpenAI response');
    }

    return sanitizeAiPayload(extractJsonObject(content), query, 'openai');
  } catch (err: any) {
    if (err instanceof DashboardAiSearchError) throw err;
    if (err?.name === 'AbortError') {
      throw new DashboardAiSearchError(504, 'OpenAI request timed out');
    }
    throw new DashboardAiSearchError(502, err?.message || 'OpenAI request failed');
  } finally {
    clearTimeout(timeout);
  }
}

async function queryGemini(query: string, apiKey: string): Promise<AiDashboardSearchResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const model = env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: CATALOG_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Business search query: "${query}"`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: 'minimal',
          },
        },
      }),
    });

    if (!res.ok) {
      let detail = `Gemini HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as any;
        if (errJson?.error?.message) {
          detail = `Gemini (${res.status}): ${errJson.error.message}`;
        }
      } catch {
        // ignore JSON parse error on upstream error body
      }
      throw new DashboardAiSearchError(502, detail);
    }

    const data = (await res.json()) as any;
    const candidate = data?.candidates?.[0];
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new DashboardAiSearchError(502, 'Gemini output was truncated before finishing JSON');
    }

    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    const textPart = parts.find((p: any) => !p?.thought && typeof p?.text === 'string');
    const text =
      textPart?.text ??
      parts
        .filter((p: any) => typeof p?.text === 'string')
        .map((p: any) => p.text)
        .join('');
    if (typeof text !== 'string' || !text.trim()) {
      throw new DashboardAiSearchError(502, 'Empty Gemini response');
    }

    return sanitizeAiPayload(extractJsonObject(text), query, 'gemini');
  } catch (err: any) {
    if (err instanceof DashboardAiSearchError) throw err;
    if (err?.name === 'AbortError') {
      throw new DashboardAiSearchError(504, 'Gemini request timed out');
    }
    throw new DashboardAiSearchError(502, err?.message || 'Gemini request failed');
  } finally {
    clearTimeout(timeout);
  }
}

export class DashboardAiSearchService {
  static async searchBusinessTools(rawQuery: string): Promise<AiDashboardSearchResponse> {
    const query = rawQuery.trim();
    const normalized = query.toLowerCase();

    const cached = getCachedResult(normalized);
    if (cached) {
      return cached;
    }

    const geminiKey = env.GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
    const openaiKey = env.OPENAI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();

    if (geminiKey) {
      const result = await queryGemini(query, geminiKey);
      setCachedResult(normalized, result);
      return result;
    }

    if (openaiKey) {
      const result = await queryOpenAi(query, openaiKey);
      setCachedResult(normalized, result);
      return result;
    }

    throw new DashboardAiSearchError(
      503,
      'OPENAI_API_KEY (or GEMINI_API_KEY) is not configured on the backend server'
    );
  }
}
