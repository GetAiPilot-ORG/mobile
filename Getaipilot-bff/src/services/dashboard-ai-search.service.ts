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

const CATALOG_PROMPT = `You are the GetAiPilot mobile app business advisor.
A user typed a business type, goal, or search query on the Home dashboard. Understand ANY industry (e.g., rummy/game tournaments, clinics, salons, restaurants, real estate, coaching, logistics, agencies, e-commerce, astrology, local shops, creators, etc.) and recommend ONLY the most relevant GetAiPilot products, free tools, and dashboard sections in priority order.

Available AI Products (productIds):
- "social": Social Pilot (schedule Reels/posts, viral trend feed & remix, Instagram/Facebook AutoDM & unified inbox)
- "whatsapp": WhatsApp Hub (Meta Cloud API broadcasts, approved templates, customer alerts, inbox & order/appointment chat)
- "telegram": Telegram Pilot (paid VIP channels/sub-manager paywalls, auto-forwarding, join tracker, auto-approve bots & reports)
- "voice": Voice Pilot (24/7 AI voice calling agents for inbound inquiries, outbound campaigns, booking reminders & call logs)
- "crm": Smart CRM (lead capture, visual deal pipelines, client follow-ups, tasks, quotations & invoices)

Available Free Tools (toolIds):
- "qr-code": QR Code Generator (scannable QR codes for menus, posters, UPI, events, stores, links)
- "bio-templates": Bio Pages (link-in-bio page holding app links, catalog, socials & contacts)
- "quick-forms": QuickForms (fast registration, tournament signup, patient intake & lead capture forms)
- "link-shortener": Short Links (trackable branded short URLs with click analytics)
- "file-linker": File Linker (turn brochures, menus, price lists & PDFs into shareable links)
- "whatsapp-link": WA Link (1-tap WhatsApp click-to-chat inquiry links with prefilled message)
- "event-links": Events (RSVP & calendar scheduling links for tournaments, webinars, demos & appointments)
- "speech-to-text": AI Speech (transcribe voice notes, meetings & doctor/creator audio into text + bullets)
- "payment-link": Pay Links (collect UPI, cards, deposits, entry fees & online payments)
- "landing-templates": Landing Page (no-code promotional/app download/offer landing pages)
- "website-audit": SEO Audit (check website SEO, speed & conversion health)
- "telegram-conversion": TG Links (trackable conversion links for growing Telegram channels & groups)
- "my-designs": My Designs (saved QR cards, bio pages & templates)

Available Dashboard Meta Sections (sections - leave [] unless the user explicitly searches for video/tutorial, pricing/plan upgrade, security, or referral/invite):
- "video" (What is GetAiPilot video walkthrough)
- "upgrade" (Upgrade your plan / pricing)
- "securityAndInvite" (256-bit AES security & Invite Friends ₹100 referral)
- "hero" (AI Automation Hub overview)

Return ONLY valid JSON matching this exact schema:
{
  "summary": "1 concise sentence (max 110 chars) explaining how GetAiPilot helps this specific business",
  "productIds": ["most_relevant_first"],
  "toolIds": ["most_relevant_first"],
  "sections": [],
  "suggestions": [
    { "prefix": "<user query> ", "bold": "<specific business completion>", "fullQuery": "<user query> <specific completion>" }
  ],
  "reasons": {
    "<productId_or_toolId>": "Short 6-12 word reason tailored specifically to their business"
  }
}

Rules:
1. Pick 2-5 productIds and 3-8 toolIds ordered by highest impact for the business (unless the query clearly targets only 1 exact tool/product).
2. Always generate 3-4 helpful autocomplete suggestions in "suggestions".
3. Never invent IDs outside the lists above.
4. Keep reasons concise and return strict, valid JSON (escape any quotes inside strings).`;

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
  const trimmed = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(trimmed);
  } catch (firstErr) {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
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
  if (raw?.reasons && typeof raw.reasons === 'object') {
    for (const [key, val] of Object.entries(raw.reasons)) {
      if (
        typeof val === 'string' &&
        val.trim() &&
        (VALID_PRODUCT_IDS.has(key as DashboardProductId) ||
          VALID_TOOL_IDS.has(key as DashboardToolId))
      ) {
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
  const timeout = setTimeout(() => controller.abort(), 9000);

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
  const timeout = setTimeout(() => controller.abort(), 9000);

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
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${CATALOG_PROMPT}\n\nBusiness search query: "${query}"`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1500,
          responseMimeType: 'application/json',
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
