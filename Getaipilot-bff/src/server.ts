import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import { env } from './config/env.js';
// Trigger reload for SOCIAL_SERVICE_URL update
import { authRoutes } from './routes/auth.routes.js';
import { billingRoutes } from './routes/billing.routes.js';
import { crmRoutes } from './routes/crm.routes.js';
import { dashboardRoutes } from './routes/dashboard.routes.js';
import { inboxRoutes } from './routes/inbox.routes.js';
import { redirectRoutes } from './routes/redirect.routes.js';
import { socialRoutes } from './routes/social.routes.js';
import { telegramRoutes } from './routes/telegram.routes.js';
import { voiceRoutes } from './routes/voice.routes.js';
import { paymentRoutes } from './routes/payment.routes.js';
import { teamRoutes } from './routes/team.routes.js';
import { toolsRoutes } from './routes/tools.routes.js';
import { webviewRoutes } from './routes/webview.routes.js';
import { whatsappRoutes } from './routes/whatsapp.routes.js';
import { HubAdapter } from './adapters/hub.adapter.js';
import {
  authenticateRealtimeToken,
  extractRealtimeToken,
  redactUrlToken,
} from './services/realtime-auth.service.js';
import { SessionSecurityService } from './services/session-security.service.js';
import { WebSocketService } from './services/websocket.service.js';
import { NotificationService } from './services/notification.service.js';
import { InboxRealtimeService } from './services/inbox-realtime.service.js';
import { JWTPayload } from './types/index.js';

const app = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    redact: ['req.headers.authorization', 'req.headers["sec-websocket-protocol"]'],
    serializers: {
      req(request) {
        return {
          method: request.method,
          url: redactUrlToken(request.url),
          hostname: request.hostname,
          remoteAddress: request.ip,
          remotePort: request.socket?.remotePort,
        };
      },
    },
  },
  bodyLimit: 50 * 1024 * 1024, // 50MB for media upload payloads
});

async function main() {
  // Supabase Project Ref Diagnostic
  const getProjectRef = (urlStr: string) => {
    try {
      return new URL(urlStr).hostname.split('.')[0];
    } catch {
      return 'unknown';
    }
  };

  const hubRef = getProjectRef(env.SUPABASE_URL);
  const crmRef = getProjectRef(env.CRM_SUPABASE_URL);

  console.log(`[SUPABASE]\nhub=${hubRef}\ncrm=${crmRef}`);

  if (hubRef === crmRef && hubRef !== 'unknown') {
    console.warn('⚠️ WARNING: Hub and CRM are configured with the SAME Supabase project reference!');
  }

  // CORS Configuration: explicit trusted origins in production
  const allowedOrigins = env.ALLOWED_CORS_ORIGINS.split(',')
    .map((o) => o.trim().toLowerCase())
    .filter(Boolean);
  await app.register(cors, {
    origin: env.NODE_ENV === 'production'
      ? (origin, cb) => {
          if (!origin) return cb(null, true); // Native mobile clients omit Origin
          if (allowedOrigins.includes(origin.toLowerCase())) {
            return cb(null, true);
          }
          return cb(new Error('Origin not allowed by CORS'), false);
        }
      : true,
    credentials: true,
  });

  // JWT Configuration with issuer & audience enforcement
  await app.register(jwt, {
    secret: env.JWT_SECRET,
    sign: {
      iss: env.JWT_ISSUER,
      aud: env.JWT_AUDIENCE,
    },
    verify: {
      allowedIss: env.JWT_ISSUER,
      allowedAud: env.JWT_AUDIENCE,
    },
  });

  // WebSocket Plugin
  await app.register(websocket);

  // Health Check
  app.get('/health', async () => ({
    status: 'ok',
    service: 'GetAiPilot-BFF',
    timestamp: new Date().toISOString(),
  }));

  // WebSocket Realtime Gateway Route
  await app.register(async function (fastify) {
    fastify.get('/mobile/v1/realtime', { websocket: true }, async (socket: any, req) => {
      const ws = socket?.socket || socket;
      const token = extractRealtimeToken({
        query: req.query as Record<string, any>,
        headers: req.headers as Record<string, any>,
      });

      const auth = await authenticateRealtimeToken(token, {
        verifyJwt: (t) => fastify.jwt.verify<JWTPayload & { exp?: number; type?: string; token_type?: string }>(t),
        isSessionRevoked: (sid) => SessionSecurityService.isSessionRevoked(sid),
        isDeviceSessionActive: (uid, sid) => HubAdapter.isDeviceSessionActive(uid, sid),
        verifySupabaseAccessToken: (t) => HubAdapter.verifySupabaseAccessToken(t),
        getUserProfile: (uid, email) => HubAdapter.getUserProfile(uid, email),
      });

      if (!auth.ok) {
        console.warn(`[RealtimeWS] Rejected connection: ${auth.reason}`);
        ws.close(auth.code, auth.reason);
        return;
      }

      WebSocketService.registerConnection(auth.organizationId, ws, {
        userId: auth.userId,
        sessionId: auth.sessionId,
        tokenExpiresAtMs: auth.tokenExpiresAtMs,
        deviceSession: auth.deviceSession,
        validateSession: auth.deviceSession
          ? () => HubAdapter.isDeviceSessionActive(auth.userId, auth.sessionId)
          : undefined,
      });

      ws.on('message', (raw: any) => {
        try {
          const text = typeof raw === 'string' ? raw : raw?.toString?.('utf8');
          if (!text || text.length > 4096) return;
          const parsed = JSON.parse(text);
          if (parsed?.event === 'ping') {
            WebSocketService.markSocketAlive(ws);
            const nowIso = new Date().toISOString();
            ws.send(
              JSON.stringify({
                event: 'pong',
                data: { timestamp: nowIso },
                organizationId: auth.organizationId,
                timestamp: nowIso,
              })
            );
          }
        } catch {
          // Ignore malformed client frames
        }
      });

      console.log(`[RealtimeWS] Client connected (user=${auth.userId}, org=${auth.organizationId})`);
      ws.send(
        JSON.stringify({
          event: 'connected',
          data: {
            userId: auth.userId,
            organizationId: auth.organizationId,
          },
          organizationId: auth.organizationId,
          timestamp: new Date().toISOString(),
        })
      );
    });
  });

  // Register Mobile V1 API Routes
  await app.register(authRoutes, { prefix: '/mobile/v1/auth' });
  await app.register(dashboardRoutes, { prefix: '/mobile/v1' });
  await app.register(inboxRoutes, { prefix: '/mobile/v1' });
  await app.register(whatsappRoutes, { prefix: '/mobile/v1' });
  await app.register(crmRoutes, { prefix: '/mobile/v1' });
  await app.register(voiceRoutes, { prefix: '/mobile/v1' });
  await app.register(socialRoutes, { prefix: '/mobile/v1' });
  await app.register(telegramRoutes, { prefix: '/mobile/v1' });
  await app.register(billingRoutes, { prefix: '/mobile/v1' });
  await app.register(paymentRoutes, { prefix: '/mobile/v1' });
  await app.register(teamRoutes, { prefix: '/mobile/v1' });
  await app.register(toolsRoutes, { prefix: '/mobile/v1' });
  await app.register(webviewRoutes, { prefix: '/mobile/v1' });
  await app.register(redirectRoutes);

  // Error Handler (sanitize 5xx messages in production)
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const statusCode = error.statusCode || 500;
    const isProd5xx = env.NODE_ENV === 'production' && statusCode >= 500;
    reply.status(statusCode).send({
      statusCode,
      error: isProd5xx ? 'InternalServerError' : (error.name || 'InternalServerError'),
      message: isProd5xx ? 'An unexpected error occurred' : (error.message || 'An unexpected error occurred'),
    });
  });

  try {
    console.log('=== FASTIFY REGISTERED ROUTES ===');
    console.log(app.printRoutes());
    await app.listen({ port: env.PORT, host: env.HOST });
    console.log(`🚀 GetAiPilot-BFF running on http://${env.HOST}:${env.PORT}`);

    // Initialize Realtime DB notifications bridge (captures bot-dashboard Admin Broadcasts, Attendance, etc.)
    NotificationService.initRealtimeDbListener();

    // Initialize Inbox & Social Inbox realtime bridges (WhatsApp w_messages + SocialPilot inbox)
    InboxRealtimeService.init();

    // Initialize page clicks & views monitor for Landing and Bio pages (alerts page owner)
    NotificationService.initPageClickMonitor(30000);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
