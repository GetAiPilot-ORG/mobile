import { randomUUID } from 'crypto';
import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { DeviceLoginInput, HubAdapter } from '../adapters/hub.adapter.js';
import { env } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { PermissionService } from '../services/permission.service.js';
import { SessionSecurityService } from '../services/session-security.service.js';
import { TenantService } from '../services/tenant.service.js';
import { UpstreamSessionService } from '../services/upstream-session.service.js';
import { WebSocketService } from '../services/websocket.service.js';
import { WebviewAuthCodeService } from '../services/webview-auth-code.service.js';
import { createRateLimiter } from '../utils/security.js';
import { JWTPayload, UserRole } from '../types/index.js';

const authRateLimit = createRateLimiter(20, 60_000);

function sanitizeWebAppOrigin(candidate?: string): string | null {
  const raw = (candidate || env.WEB_APP_URL).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(raw);
    const allowed = env.ALLOWED_WEB_ORIGINS.split(',')
      .map((o) => o.trim().toLowerCase())
      .filter(Boolean);
    const isLocal =
      env.NODE_ENV !== 'production' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (isLocal || (parsed.protocol === 'https:' && allowed.includes(parsed.origin.toLowerCase()))) {
      return parsed.origin;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeRedirectPath(candidate?: string): string {
  if (!candidate || typeof candidate !== 'string') return '/free-tools/dashboard';
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/free-tools/dashboard';
  }
  return trimmed;
}

export async function authRoutes(fastify: FastifyInstance) {
  // POST /mobile/v1/auth/login - Production Hub Identity Authentication
  fastify.post('/login', { preHandler: [authRateLimit] }, async (request, reply) => {
    const loginSchema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
      device: z
        .object({
          installationId: z.string().min(8).max(160),
          platform: z.enum(['ios', 'android', 'web']),
          deviceName: z.string().min(1).max(160),
          deviceType: z.enum(['phone', 'tablet', 'desktop', 'tv', 'unknown']).optional(),
          osVersion: z.string().max(80).optional(),
          appVersion: z.string().max(80).optional(),
        })
        .optional(),
    });

    const parseResult = loginSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'BadRequest',
        message: 'Valid email and password are required',
      });
    }

    const { email, password } = parseResult.data;

    let authUser: any;
    let authSession: any = null;
    try {
      const authResult = await HubAdapter.authenticateUser(email, password);
      authUser = authResult?.user;
      authSession = authResult?.session;
    } catch {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Invalid email or password',
      });
    }

    if (!authUser?.id) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Authentication failed: User identity not found',
      });
    }

    const sessionId = `sess_${randomUUID()}`;

    if (authSession?.access_token && authSession?.refresh_token) {
      UpstreamSessionService.saveSession(sessionId, authUser.id, authSession);
    }

    const profile = await HubAdapter.getUserProfile(authUser.id, authUser.email || email);
    const role: UserRole = profile.role;
    const permissions = PermissionService.getPermissionsForRole(role, profile.subscriptionTier);
    const tenantMapping = await TenantService.resolveTenantMapping(
      authUser.id,
      profile.organizationId,
      profile.telegramUserId
    );

    const tokenPayload: JWTPayload = {
      user_id: authUser.id,
      email: authUser.email || email,
      organization_id: tenantMapping.hub_org_id,
      role,
      permissions,
      subscription_tier: profile.subscriptionTier,
      session_id: sessionId,
      device_session: Boolean(parseResult.data.device),
      token_type: 'access',
    };

    const refreshJti = SessionSecurityService.issueRefreshJti(sessionId);

    const accessToken = fastify.jwt.sign(tokenPayload, { expiresIn: '1h' });
    const refreshToken = fastify.jwt.sign(
      {
        user_id: authUser.id,
        email: authUser.email || email,
        session_id: sessionId,
        device_session: Boolean(parseResult.data.device),
        token_type: 'refresh',
        jti: refreshJti,
      },
      { expiresIn: '30d' }
    );

    if (parseResult.data.device) {
      try {
        await HubAdapter.registerDeviceSession(
          authUser.id,
          sessionId,
          parseResult.data.device as DeviceLoginInput
        );
      } catch (error: any) {
        request.log.error(error, 'Unable to record device login');
        return reply.status(500).send({
          statusCode: 500,
          error: 'DeviceSessionTrackingFailed',
          message: 'Could not record this device login. Please try again.',
        });
      }
    }

    return reply.send({
      accessToken,
      refreshToken,
      user: {
        id: authUser.id,
        email: authUser.email || email,
        name: profile.fullName,
        role,
        isAdmin: profile.isAdmin,
        organizationId: tenantMapping.hub_org_id,
        subscriptionTier: profile.subscriptionTier,
        permissions,
      },
      tenantMapping,
    });
  });

  // POST /mobile/v1/auth/refresh - Silent Token Refresh Exchange with Rotation & Replay Protection
  fastify.post('/refresh', async (request, reply) => {
    const refreshSchema = z.object({
      refreshToken: z.string().min(1),
    });

    const parseResult = refreshSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'BadRequest',
        message: 'refreshToken is required',
      });
    }

    const { refreshToken } = parseResult.data;

    try {
      const decoded = fastify.jwt.verify<{
        user_id: string;
        email?: string;
        session_id?: string;
        device_session?: boolean;
        token_type?: string;
        jti?: string;
      }>(refreshToken);

      if (decoded.token_type !== 'refresh') {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid token type for refresh',
        });
      }

      const sessionId = decoded.session_id || `sess_${randomUUID()}`;

      if (SessionSecurityService.isSessionRevoked(sessionId)) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'SessionRevoked',
          message: 'This session has been revoked. Please sign in again.',
        });
      }

      if (decoded.device_session) {
        const isActive = await HubAdapter.isDeviceSessionActive(decoded.user_id, sessionId);
        if (!isActive) {
          SessionSecurityService.revokeSession(sessionId);
          return reply.status(401).send({
            statusCode: 401,
            error: 'SessionRevoked',
            message: 'This device has been signed out. Please sign in again.',
          });
        }
      }

      const nextRefreshJti = SessionSecurityService.rotateRefreshJti(sessionId, decoded.jti);
      if (!nextRefreshJti) {
        WebSocketService.disconnectSession(sessionId, 'Session revoked');
        return reply.status(401).send({
          statusCode: 401,
          error: 'SessionRevoked',
          message: 'Refresh token has already been used or revoked. Please sign in again.',
        });
      }

      const profile = await HubAdapter.getUserProfile(decoded.user_id, decoded.email);
      const role: UserRole = profile.role;
      const permissions = PermissionService.getPermissionsForRole(role, profile.subscriptionTier);
      const tenantMapping = await TenantService.resolveTenantMapping(
        decoded.user_id,
        profile.organizationId,
        profile.telegramUserId
      );

      const tokenPayload: JWTPayload = {
        user_id: decoded.user_id,
        email: profile.email,
        organization_id: tenantMapping.hub_org_id,
        role,
        permissions,
        subscription_tier: profile.subscriptionTier,
        session_id: sessionId,
        device_session: Boolean(decoded.device_session),
        token_type: 'access',
      };

      const accessToken = fastify.jwt.sign(tokenPayload, { expiresIn: '1h' });
      const rotatedRefreshToken = fastify.jwt.sign(
        {
          user_id: decoded.user_id,
          email: profile.email,
          session_id: sessionId,
          device_session: Boolean(decoded.device_session),
          token_type: 'refresh',
          jti: nextRefreshJti,
        },
        { expiresIn: '30d' }
      );

      return reply.send({
        accessToken,
        refreshToken: rotatedRefreshToken,
        user: {
          id: decoded.user_id,
          email: profile.email,
          name: profile.fullName,
          role,
          organizationId: tenantMapping.hub_org_id,
          permissions,
        },
        tenantMapping,
      });
    } catch {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Invalid or expired refresh token',
      });
    }
  });

  // GET /mobile/v1/auth/me - Profile and Organization Context Validation
  fastify.get('/me', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const profile = await HubAdapter.getUserProfile(user.user_id, user.email);
    const tenantMapping = await TenantService.resolveTenantMapping(
      user.user_id,
      user.organization_id,
      profile.telegramUserId
    );

    return reply.send({
      id: user.user_id,
      email: user.email,
      name: profile.fullName,
      role: user.role,
      isAdmin: profile.isAdmin,
      organizationId: user.organization_id,
      subscriptionTier: profile.subscriptionTier,
      permissions: user.permissions,
      tenantMapping,
    });
  });

  // GET /mobile/v1/auth/device-sessions
  fastify.get('/device-sessions', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const devices = await HubAdapter.getActiveDeviceSessions(user.user_id, user.session_id);
    return reply.send({ activeDeviceCount: devices.length, devices });
  });

  // POST /mobile/v1/auth/device-sessions/heartbeat
  fastify.post('/device-sessions/heartbeat', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body as any) || {};
    const sessionId = body.sessionId || user.session_id;

    if (!sessionId) {
      return reply.send({ success: true, touched: false });
    }

    try {
      const touched = await HubAdapter.touchDeviceSession(user.user_id, sessionId);
      return reply.send({ success: true, touched });
    } catch (err: any) {
      request.log.warn({ err: err.message }, '[HEARTBEAT] Error touching device session');
      return reply.send({ success: true, touched: false });
    }
  });

  // GET /mobile/v1/auth/device-sessions/heartbeat
  fastify.get('/device-sessions/heartbeat', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    if (!user.session_id) {
      return reply.send({ success: true, touched: false });
    }

    try {
      const touched = await HubAdapter.touchDeviceSession(user.user_id, user.session_id);
      return reply.send({ success: true, touched });
    } catch (err: any) {
      request.log.warn({ err: err.message }, '[HEARTBEAT] Error touching device session');
      return reply.send({ success: true, touched: false });
    }
  });

  // DELETE /mobile/v1/auth/device-sessions/:sessionId
  fastify.delete('/device-sessions/:sessionId', { preHandler: [authenticateToken] }, async (request, reply) => {
    const params = z.object({ sessionId: z.string().min(1).max(100) }).safeParse(request.params);
    if (!params.success) {
      return reply.status(400).send({ statusCode: 400, error: 'BadRequest', message: 'Invalid session ID' });
    }

    const user = request.user as JWTPayload;
    if (params.data.sessionId === user.session_id) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'CurrentDevice',
        message: 'Use the normal sign out action for this device.',
      });
    }

    const signedOut = await HubAdapter.signOutDeviceSession(user.user_id, params.data.sessionId);
    if (!signedOut) {
      return reply.status(404).send({ statusCode: 404, error: 'NotFound', message: 'Active device session not found' });
    }

    SessionSecurityService.revokeSession(params.data.sessionId);
    WebSocketService.disconnectSession(params.data.sessionId, 'Session revoked');
    UpstreamSessionService.clearSession(params.data.sessionId);
    return reply.send({ success: true });
  });

  // POST /mobile/v1/auth/magic-link - Sends OTP email via Supabase without exposing secrets in response
  fastify.post('/magic-link', { preHandler: [authRateLimit, authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const schema = z.object({
      redirectTo: z.string().optional(),
    });

    const parsed = schema.safeParse(request.body || {});
    if (!parsed.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'BadRequest',
        message: 'Invalid magic link request',
      });
    }

    const targetRedirect = parsed.data.redirectTo === 'getaipilot://auth/callback'
      ? parsed.data.redirectTo
      : 'getaipilot://auth/callback';

    try {
      const { error } = await HubAdapter.generateMagicLink(user.email, targetRedirect);
      if (error) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'MagicLinkError',
          message: 'Unable to send magic link',
        });
      }

      return reply.send({
        success: true,
        message: 'Magic link dispatched',
      });
    } catch (err: any) {
      request.log.error(err, '[MAGIC_LINK_ERROR]');
      return reply.status(500).send({
        statusCode: 500,
        error: 'InternalServerError',
        message: 'Failed to generate magic link',
      });
    }
  });

  // POST /mobile/v1/auth/sso-url - Short-lived opaque auth_code handoff (no tokens in URLs)
  fastify.post('/sso-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { redirectPath?: string; webAppUrl?: string };
    const redirectPath = sanitizeRedirectPath(body.redirectPath);
    const safeOrigin = sanitizeWebAppOrigin(body.webAppUrl);
    if (!safeOrigin) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'InvalidOrigin',
        message: 'Untrusted web application origin',
      });
    }

    const authCode = WebviewAuthCodeService.create(
      {
        userId: user.user_id,
        email: user.email,
        organizationId: user.organization_id,
        tool: 'web-app',
      },
      env.WEBVIEW_AUTH_CODE_TTL_SECONDS
    );

    const targetUrl = new URL(redirectPath, safeOrigin);
    targetUrl.searchParams.set('auth_code', authCode);

    return reply.header('Cache-Control', 'no-store').send({
      success: true,
      ssoUrl: targetUrl.toString(),
      expiresInSeconds: env.WEBVIEW_AUTH_CODE_TTL_SECONDS,
    });
  });

  fastify.get('/sso-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = (request.query || {}) as { redirectPath?: string; webAppUrl?: string };
    const redirectPath = sanitizeRedirectPath(query.redirectPath);
    const safeOrigin = sanitizeWebAppOrigin(query.webAppUrl);
    if (!safeOrigin) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'InvalidOrigin',
        message: 'Untrusted web application origin',
      });
    }

    const authCode = WebviewAuthCodeService.create(
      {
        userId: user.user_id,
        email: user.email,
        organizationId: user.organization_id,
        tool: 'web-app',
      },
      env.WEBVIEW_AUTH_CODE_TTL_SECONDS
    );

    const targetUrl = new URL(redirectPath, safeOrigin);
    targetUrl.searchParams.set('auth_code', authCode);

    return reply.header('Cache-Control', 'no-store').send({
      success: true,
      ssoUrl: targetUrl.toString(),
      expiresInSeconds: env.WEBVIEW_AUTH_CODE_TTL_SECONDS,
    });
  });

  // GET /mobile/v1/auth/mobile-redirect - Web Bridge that automatically opens the mobile app
  fastify.get('/mobile-redirect', async (_request, reply) => {
    return reply.type('text/html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GetAiPilot - Redirecting to App...</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #0B0F19;
      color: #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      text-align: center;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      padding: 36px 28px;
      max-width: 400px;
      width: 100%;
      box-shadow: 0 20px 40px rgba(0,0,0,0.5);
    }
    .spinner {
      width: 48px;
      height: 48px;
      border: 4px solid rgba(59, 130, 246, 0.2);
      border-top-color: #3B82F6;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 24px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    h1 { font-size: 22px; margin: 0 0 8px; font-weight: 700; }
    p { color: #94A3B8; font-size: 14px; line-height: 1.5; margin: 0 0 24px; }
    .btn {
      display: inline-block;
      width: 100%;
      padding: 14px 20px;
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      color: #FFFFFF;
      font-weight: 600;
      text-decoration: none;
      border-radius: 14px;
      box-sizing: border-box;
    }
  </style>
  <script>
    function triggerAppHandoff() {
      var hash = window.location.hash || '';
      var search = window.location.search || '';
      var deepLink = 'getaipilot://auth/callback' + (search ? search : '') + (hash ? hash : '');
      var btn = document.getElementById('open-app-btn');
      if (btn) btn.href = deepLink;
      window.location.href = deepLink;
    }
    window.onload = triggerAppHandoff;
  </script>
</head>
<body>
  <div class="card">
    <div class="spinner"></div>
    <h1>Authentication Verified!</h1>
    <p>Opening your GetAiPilot mobile application. If it doesn't open automatically, tap below:</p>
    <a id="open-app-btn" class="btn" href="getaipilot://auth/callback">Open in GetAiPilot App</a>
  </div>
</body>
</html>`);
  });

  // POST /mobile/v1/auth/logout
  fastify.post('/logout', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload | undefined;
    if (user) {
      SessionSecurityService.revokeSession(user.session_id);
      WebSocketService.disconnectSession(user.session_id, 'Session terminated');
      try {
        await HubAdapter.signOutDeviceSession(user.user_id, user.session_id);
      } finally {
        UpstreamSessionService.clearSession(user.session_id, user.user_id);
      }
    }
    return reply.send({ success: true, message: 'Session terminated successfully' });
  });
}
