import { env } from '../config/env.js';
import { JWTPayload } from '../types/index.js';

export interface RealtimeAuthDeps {
  verifyJwt: (token: string) => JWTPayload & { exp?: number; type?: string; token_type?: string };
  isSessionRevoked: (sessionId?: string) => boolean;
  isDeviceSessionActive: (userId: string, sessionId?: string) => Promise<boolean>;
  verifySupabaseAccessToken: (token: string) => Promise<{ id: string; email: string } | null>;
  getUserProfile: (userId: string, email?: string) => Promise<{ organizationId: string }>;
}

export interface RealtimeAuthSuccess {
  ok: true;
  userId: string;
  organizationId: string;
  sessionId?: string;
  tokenExpiresAtMs?: number;
  deviceSession: boolean;
}

export interface RealtimeAuthFailure {
  ok: false;
  code: number;
  reason: string;
}

export type RealtimeAuthResult = RealtimeAuthSuccess | RealtimeAuthFailure;

export function redactUrlToken(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  return rawUrl.replace(/([?&]token=)[^&]+/gi, '$1[REDACTED]');
}

export function extractRealtimeToken(request: {
  query?: Record<string, any>;
  headers?: Record<string, any>;
}): string | null {
  const authHeader = request.headers?.authorization || request.headers?.Authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const protoHeader =
    request.headers?.['sec-websocket-protocol'] || request.headers?.['Sec-WebSocket-Protocol'];
  if (typeof protoHeader === 'string') {
    for (const part of protoHeader.split(',')) {
      const trimmed = part.trim();
      if (trimmed.startsWith('bearer.')) {
        const sub = trimmed.slice('bearer.'.length).trim();
        if (sub) return sub;
      }
    }
  }

  const queryToken = request.query?.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }

  return null;
}

function decodeJwtPayloadUnsafe(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const decoded = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isBffIssuedJwt(token: string): boolean {
  const claims = decodeJwtPayloadUnsafe(token);
  if (!claims || typeof claims !== 'object') return false;
  return claims.iss === env.JWT_ISSUER || claims.aud === env.JWT_AUDIENCE;
}

function getJwtExpMs(token: string, decodedExp?: number): number | undefined {
  if (typeof decodedExp === 'number' && Number.isFinite(decodedExp)) {
    return decodedExp * 1000;
  }
  const claims = decodeJwtPayloadUnsafe(token);
  if (claims && typeof claims.exp === 'number' && Number.isFinite(claims.exp)) {
    return claims.exp * 1000;
  }
  return undefined;
}

/**
 * Authenticates WebSocket upgrade requests without allowing validation bypass
 * across BFF JWT vs Supabase access token paths.
 */
export async function authenticateRealtimeToken(
  token: string | null | undefined,
  deps: RealtimeAuthDeps
): Promise<RealtimeAuthResult> {
  if (!token || !token.trim()) {
    return { ok: false, code: 1008, reason: 'Token required' };
  }

  const trimmed = token.trim();
  let bffDecoded: (JWTPayload & { exp?: number; type?: string; token_type?: string }) | null = null;

  try {
    bffDecoded = deps.verifyJwt(trimmed);
  } catch {
    // Never fall back to Supabase verification if the token claims BFF issuer/audience.
    if (isBffIssuedJwt(trimmed)) {
      return { ok: false, code: 1008, reason: 'Invalid or expired token' };
    }
  }

  if (bffDecoded) {
    if (
      bffDecoded.type === 'webview_session' ||
      bffDecoded.token_type === 'webview_session' ||
      (bffDecoded.token_type && bffDecoded.token_type !== 'access')
    ) {
      return { ok: false, code: 1008, reason: 'Invalid token type' };
    }

    if (!bffDecoded.user_id) {
      return { ok: false, code: 1008, reason: 'Invalid token' };
    }

    if (deps.isSessionRevoked(bffDecoded.session_id)) {
      return { ok: false, code: 1008, reason: 'Session revoked' };
    }

    if (bffDecoded.device_session) {
      try {
        const active = await deps.isDeviceSessionActive(bffDecoded.user_id, bffDecoded.session_id);
        if (!active) {
          return { ok: false, code: 1008, reason: 'Session revoked' };
        }
      } catch {
        // Fail closed: do not fall back to alternative auth if device validation fails.
        return { ok: false, code: 1011, reason: 'Session validation unavailable' };
      }
    }

    let profile: { organizationId: string };
    try {
      profile = await deps.getUserProfile(bffDecoded.user_id, bffDecoded.email);
    } catch {
      return { ok: false, code: 1011, reason: 'Organization lookup unavailable' };
    }

    const authorizedOrgId = profile?.organizationId;
    if (!authorizedOrgId) {
      return { ok: false, code: 1008, reason: 'Invalid organization' };
    }

    if (bffDecoded.organization_id && bffDecoded.organization_id !== authorizedOrgId) {
      return { ok: false, code: 1008, reason: 'Organization access revoked' };
    }

    return {
      ok: true,
      userId: bffDecoded.user_id,
      organizationId: authorizedOrgId,
      sessionId: bffDecoded.session_id,
      tokenExpiresAtMs: getJwtExpMs(trimmed, bffDecoded.exp),
      deviceSession: Boolean(bffDecoded.device_session),
    };
  }

  // Verified Hub Supabase access token path
  try {
    const verifiedUser = await deps.verifySupabaseAccessToken(trimmed);
    if (!verifiedUser?.id) {
      return { ok: false, code: 1008, reason: 'Invalid token' };
    }

    const profile = await deps.getUserProfile(verifiedUser.id, verifiedUser.email || undefined);
    if (!profile?.organizationId) {
      return { ok: false, code: 1008, reason: 'Invalid organization' };
    }

    return {
      ok: true,
      userId: verifiedUser.id,
      organizationId: profile.organizationId,
      sessionId: `sb_${verifiedUser.id}`,
      tokenExpiresAtMs: getJwtExpMs(trimmed),
      deviceSession: false,
    };
  } catch {
    return { ok: false, code: 1008, reason: 'Invalid token' };
  }
}
