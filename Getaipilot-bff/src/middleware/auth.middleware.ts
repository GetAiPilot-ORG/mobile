import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env.js';
import { HubAdapter } from '../adapters/hub.adapter.js';
import { PermissionService } from '../services/permission.service.js';
import { TenantService } from '../services/tenant.service.js';
import { JWTPayload } from '../types/index.js';

const hubAuthClient: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const socialAuthClient: SupabaseClient | null =
  env.SOCIAL_SUPABASE_URL && (env.SOCIAL_SUPABASE_ANON_KEY || env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY)
    ? createClient(
        env.SOCIAL_SUPABASE_URL,
        (env.SOCIAL_SUPABASE_ANON_KEY || env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY)!,
        { auth: { autoRefreshToken: false, persistSession: false } }
      )
    : null;

const verifiedTokenCache = new Map<string, { payload: JWTPayload & { social_token?: string }; expiresAt: number }>();

async function verifySupabaseBearerToken(rawToken: string): Promise<(JWTPayload & { social_token?: string }) | null> {
  const parts = rawToken.split('.');
  if (parts.length !== 3) return null;

  let unverifiedClaims: { iss?: string; exp?: number };
  try {
    unverifiedClaims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (typeof unverifiedClaims.exp === 'number' && unverifiedClaims.exp * 1000 <= Date.now()) {
    return null;
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const cached = verifiedTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const isSocialToken =
    typeof unverifiedClaims.iss === 'string' && unverifiedClaims.iss.includes('oqaysrnncwbtrujnxsdo');

  const client = isSocialToken && socialAuthClient ? socialAuthClient : hubAuthClient;
  const { data, error } = await client.auth.getUser(rawToken);
  if (error || !data?.user?.id) {
    return null;
  }

  const userId = data.user.id;
  const userEmail = data.user.email || `${userId}@getaipilot.com`;
  const profile = await HubAdapter.getUserProfile(userId, userEmail);
  const permissions = PermissionService.getPermissionsForRole(profile.role, profile.subscriptionTier);
  const tenantMapping = await TenantService.resolveTenantMapping(
    userId,
    profile.organizationId,
    profile.telegramUserId
  );

  const userPayload: JWTPayload & { social_token?: string } = {
    user_id: userId,
    email: profile.email || userEmail,
    organization_id: tenantMapping.hub_org_id,
    role: profile.role,
    permissions,
    subscription_tier: profile.subscriptionTier || 'Free',
    session_id: `sess_${userId}`,
    social_token: isSocialToken ? rawToken : undefined,
  };

  if (verifiedTokenCache.size > 500) {
    verifiedTokenCache.clear();
  }
  const tokenExpMs = typeof unverifiedClaims.exp === 'number' ? unverifiedClaims.exp * 1000 : Date.now() + 60_000;
  verifiedTokenCache.set(tokenHash, {
    payload: userPayload,
    expiresAt: Math.min(Date.now() + 60_000, tokenExpMs),
  });

  return userPayload;
}

export async function authenticateToken(request: FastifyRequest, reply: FastifyReply) {
  let token: JWTPayload & { type?: string };
  try {
    await request.jwtVerify();
    token = request.user as JWTPayload & { type?: string };
  } catch {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const rawToken = authHeader.slice(7).trim();
      const verifiedSupabaseUser = await verifySupabaseBearerToken(rawToken);
      if (verifiedSupabaseUser) {
        request.user = verifiedSupabaseUser;
        token = verifiedSupabaseUser;
        return;
      }
    }

    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired access token',
    });
  }

  if (token.type === 'webview_session') {
    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'A builder session cannot be used as a mobile API access token',
    });
  }

  // Device-backed tokens are checked against the server-side session record so
  // a remote "sign out device" takes effect immediately, not at JWT expiry.
  if (token.device_session) {
    try {
      const isActive = await HubAdapter.isDeviceSessionActive(token.user_id, token.session_id);
      if (!isActive) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'SessionRevoked',
          message: 'This device has been signed out. Please sign in again.',
        });
      }
    } catch (error) {
      request.log.error(error, 'Device session validation failed');
      return reply.status(503).send({
        statusCode: 503,
        error: 'SessionValidationUnavailable',
        message: 'Could not validate this device session. Please try again.',
      });
    }
  }
}

export function requirePermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user as JWTPayload;
    if (!user || !user.permissions) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Missing permissions context',
      });
    }

    const hasAccess = PermissionService.hasPermission(user.permissions, permission);
    if (!hasAccess) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: `Missing required permission: ${permission}`,
      });
    }
  };
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  const user = request.user as JWTPayload | undefined;
  if (!user?.user_id) {
    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Authentication required',
    });
  }

  try {
    const profile = await HubAdapter.getUserProfile(user.user_id, user.email);
    if (!profile.isAdmin) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Platform administrator access required',
      });
    }
  } catch {
    return reply.status(403).send({
      statusCode: 403,
      error: 'Forbidden',
      message: 'Unable to verify administrator access',
    });
  }
}
