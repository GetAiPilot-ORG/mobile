import { apiClient } from '@/core/api/client';

export interface CompletionSuggestion {
  prefix: string;
  bold: string;
  fullQuery: string;
}

export interface AiDashboardSearchResult {
  source: 'openai' | 'gemini' | 'cache';
  query: string;
  summary?: string;
  productIds: string[];
  toolIds: string[];
  sections: ('hero' | 'video' | 'upgrade' | 'securityAndInvite')[];
  suggestions: CompletionSuggestion[];
  reasons: Record<string, string>;
}

const CLIENT_AI_CACHE_TTL_MS = 10 * 60 * 1000;
const clientAiCache = new Map<
  string,
  { expiresAt: number; data: AiDashboardSearchResult }
>();

/**
 * Calls the BFF AI search endpoint (/mobile/v1/dashboard/ai-search).
 * Throws an Error on server, auth, or network failure (no automatic local fallback).
 */
export async function fetchAiDashboardSearch(
  rawQuery: string,
  signal?: AbortSignal
): Promise<AiDashboardSearchResult> {
  const query = rawQuery.trim();
  if (query.length < 2) {
    throw new Error('Please enter at least 2 characters to search with AI.');
  }

  const key = query.toLowerCase();
  const cached = clientAiCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const res = await apiClient.post<AiDashboardSearchResult>(
    '/mobile/v1/dashboard/ai-search',
    { query },
    { signal }
  );

  if (!res || !Array.isArray(res.productIds) || !Array.isArray(res.toolIds)) {
    throw new Error('Invalid AI search response from server.');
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
}
