import { FastifyReply, FastifyRequest } from 'fastify';
import { HubAdapter } from '../adapters/hub.adapter.js';
import { PermissionService } from '../services/permission.service.js';
import { SessionSecurityService } from '../services/session-security.service.js';
import { UpstreamSessionService } from '../services/upstream-session.service.js';
import { JWTPayload } from '../types/index.js';

export async function authenticateToken(request: FastifyRequest, reply: FastifyReply) {
  let token: JWTPayload & { type?: string; token_type?: string };
  try {
    await request.jwtVerify();
    token = request.user as JWTPayload & { type?: string; token_type?: string };
  } catch {
    // Fallback only for cryptographically verified Hub Supabase access tokens
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const rawToken = authHeader.slice(7).trim();
      if (rawToken) {
        try {
          const verifiedUser = await HubAdapter.verifySupabaseAccessToken(rawToken);
          if (verifiedUser?.id) {
            const profile = await HubAdapter.getUserProfile(
              verifiedUser.id,
              verifiedUser.email || undefined
            );
            const permissions = PermissionService.getPermissionsForRole(
              profile.role,
              profile.subscriptionTier
            );
            const userPayload: JWTPayload = {
              user_id: verifiedUser.id,
              email: profile.email || verifiedUser.email || '',
              organization_id: profile.organizationId,
              role: profile.role,
              permissions,
              subscription_tier: profile.subscriptionTier,
              session_id: `sb_${verifiedUser.id}`,
              token_type: 'access',
            };
            request.user = userPayload;
            let expiresAt: number | undefined;
            try {
              const payloadPart = rawToken.split('.')[1];
              if (payloadPart) {
                const decoded = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
                if (typeof decoded?.exp === 'number') expiresAt = decoded.exp;
              }
            } catch {}

            UpstreamSessionService.saveSession(
              userPayload.session_id || `sb_${verifiedUser.id}`,
              userPayload.user_id,
              {
                access_token: rawToken,
                refresh_token: '',
                expires_at: expiresAt,
                expires_in: expiresAt ? undefined : 3600,
              }
            );
            return;
          }
        } catch {
          // Fall through to 401
        }
      }
    }

    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired access token',
    });
  }

  if (token.type === 'webview_session' || token.token_type === 'webview_session') {
    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'A builder session cannot be used as a mobile API access token',
    });
  }

  if (token.token_type === 'refresh') {
    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'A refresh token cannot be used as an API access token',
    });
  }

  if (SessionSecurityService.isSessionRevoked(token.session_id)) {
    return reply.status(401).send({
      statusCode: 401,
      error: 'SessionRevoked',
      message: 'This session has been revoked. Please sign in again.',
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
