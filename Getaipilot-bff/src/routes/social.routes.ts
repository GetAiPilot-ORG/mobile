import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SocialAdapter, fetchInstagramAvatarByHandle } from '../adapters/social.adapter.js';
import { authenticateToken, requirePermission } from '../middleware/auth.middleware.js';
import { WebSocketService } from '../services/websocket.service.js';
import { JWTPayload } from '../types/index.js';

export async function socialRoutes(fastify: FastifyInstance) {
  // Log BFF Auth diagnostics after route preHandlers (authenticateToken) populate request.user
  fastify.addHook('onSend', async (request) => {
    const user = request.user as any;
    if (!user) return;
    console.log('[SOCIAL BFF AUTH]', {
      route: request.url,
      bffAuthenticated: true,
      userIdPresent: Boolean(user?.id || user?.userId || user?.user_id),
      orgIdPresent: Boolean(
        user?.organizationId ||
        user?.orgId ||
        user?.organization_id
      ),
    });
  });

  // 1. Overview & Summary
  fastify.get('/social/overview', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { range?: string; instagramAccountId?: string };
    const overview = await SocialAdapter.getOverview(user, {
      range: query.range ? parseInt(query.range) : undefined,
      instagramAccountId: query.instagramAccountId || 'all',
    });
    return reply.send(overview);
  });

  // 2. Connected Channels / Accounts
  fastify.get('/social/accounts', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const accounts = await SocialAdapter.getAccounts(user);
    return reply.send(accounts);
  });

  const handleDisconnect = async (request: any, reply: any) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { provider?: string; accountId?: string; pageId?: string };
    const query = (request.query || {}) as { provider?: string; accountId?: string; pageId?: string };
    const provider = body.provider || query.provider || '';
    const accountId = body.accountId || query.accountId;
    const pageId = body.pageId || query.pageId;
    const result = await SocialAdapter.disconnectAccount(user, { provider, accountId, pageId });
    return reply.send(result);
  };

  fastify.post('/social/accounts/disconnect', { preHandler: [authenticateToken, requirePermission('social.post')] }, handleDisconnect);
  fastify.delete('/social/accounts/disconnect', { preHandler: [authenticateToken, requirePermission('social.post')] }, handleDisconnect);

  // 2.5 Pinterest Boards
  fastify.get('/social/pinterest/boards', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.getPinterestBoards(user);
    return reply.send(result);
  });

  // 3. Posts History & Queue
  fastify.get('/social/posts', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { status?: string; limit?: string };
    const posts = await SocialAdapter.getPosts(user, {
      status: query.status,
      limit: query.limit ? parseInt(query.limit) : undefined,
    });
    return reply.send(posts);
  });

  fastify.get('/social/queue', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const queue = await SocialAdapter.getQueue(user);
    return reply.send(queue);
  });

  fastify.get('/social/stats', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const stats = await SocialAdapter.getStats(user);
    return reply.send(stats);
  });

  // 3.5. InstaPilot Inbox Sync & Conversations
  fastify.post('/social/instapilot/sync', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.syncInstapilotInbox(user);
    return reply.send(result);
  });

  fastify.get('/social/instapilot/conversations', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.getInstapilotConversations(user);
    return reply.send(result);
  });

  // 3.6. Social Inbox (Conversations, Messages, Read, Reply)
  fastify.get('/social/inbox/conversations', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { limit?: string };
    const limit = query.limit ? parseInt(query.limit, 10) : 50;
    const items = await SocialAdapter.getSocialInboxConversations(user, limit);
    return reply.send({ success: true, items });
  });

  fastify.get('/social/inbox/conversations/:id/messages', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const query = request.query as { limit?: string };
    const limit = query.limit ? parseInt(query.limit, 10) : 50;
    const messages = await SocialAdapter.getSocialInboxMessages(user, id, limit);
    return reply.send({ success: true, messages });
  });

  fastify.post('/social/inbox/conversations/:id/read', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.markSocialInboxConversationRead(user, id);
    if (result?.success !== false && user.organization_id) {
      WebSocketService.broadcastToOrg(user.organization_id, 'social.inbox.updated', {
        conversationDatabaseId: id,
        unread: false,
      });
    }
    return reply.send(result);
  });

  fastify.post('/social/inbox/reply', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = request.body as {
      platform: string;
      accountId?: string;
      commentId?: string;
      recipientId?: string;
      postId?: string | null;
      text: string;
      conversationDatabaseId?: string;
    };
    const result = await SocialAdapter.sendSocialInboxReply(user, body);
    if (result?.success === false) {
      return reply.status(502).send(result);
    }
    if (user.organization_id) {
      const nowIso = new Date().toISOString();
      WebSocketService.broadcastToOrg(user.organization_id, 'social.inbox.message', {
        id: result?.replyId || `soc_reply_${Date.now()}`,
        messageId: result?.replyId,
        conversationDatabaseId: body.conversationDatabaseId,
        conversation_id: body.conversationDatabaseId,
        platform: body.platform || 'instagram',
        direction: 'outbound',
        isSelf: true,
        text: body.text,
        createdAt: nowIso,
      });
      WebSocketService.broadcastToOrg(user.organization_id, 'social.inbox.updated', {
        conversationDatabaseId: body.conversationDatabaseId,
        platform: body.platform,
        replied: true,
        unread: false,
        lastText: body.text,
        createdAt: nowIso,
      });
    }
    return reply.send(result);
  });

  // 4. Create, Schedule, Update, Cancel, Retry, Delete Post
  const createPostSchema = z.object({
    caption: z.string().min(1, 'Caption is required'),
    selectedChannels: z.array(z.string()).min(1, 'Select at least one channel'),
    mediaUrls: z.array(z.string()).optional(),
    isScheduled: z.boolean().optional(),
    scheduledAt: z.string().optional(),
    userTimezone: z.string().optional(),
    postType: z.string().optional(),
    platformData: z.record(z.any()).optional(),
    platformPresets: z.record(z.any()).optional(),
    selectedAspectRatio: z.string().optional(),
    selectedPostSizePreset: z.string().optional(),
  });

  fastify.post('/social/posts', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = createPostSchema.parse(request.body);
    const result = await SocialAdapter.createPost(user, body);
    return reply.status(201).send(result);
  });

  fastify.post('/social/schedule', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = createPostSchema.parse(request.body);
    const result = await SocialAdapter.createPost(user, { ...body, isScheduled: true });
    return reply.status(201).send(result);
  });

  fastify.patch('/social/posts/:id', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.updatePost(user, id, request.body as any);
    return reply.send(result);
  });

  fastify.post('/social/posts/:id/cancel', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.cancelPost(user, id);
    return reply.send(result);
  });

  fastify.post('/social/posts/:id/retry', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.retryPost(user, id);
    return reply.send(result);
  });

  fastify.delete('/social/posts/:id', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.deletePost(user, id);
    return reply.send(result);
  });

  // Media Upload from Mobile
  const uploadMediaSchema = z.object({
    fileData: z.string().min(1, 'fileData is required'),
    fileName: z.string().optional(),
    contentType: z.string().optional(),
  });

  fastify.post('/social/media/upload', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = uploadMediaSchema.parse(request.body);
    const result = await SocialAdapter.uploadMedia(user, body);
    return reply.status(201).send(result);
  });

  // 4.5 Public Avatar Proxy (bypasses browser CORP/Referer blocks on Meta/IG CDN avatars)
  const ALLOWED_AVATAR_HOSTS = [
    'cdninstagram.com',
    'fbcdn.net',
    'fbsbx.com',
    'instagram.com',
    'googleusercontent.com',
    'ggpht.com',
    'ytimg.com',
    'pinimg.com',
    'twimg.com',
    'licdn.com',
  ];

  fastify.get('/social/avatar-proxy', async (request, reply) => {
    const rawUrl = String((request.query as any)?.url || '').trim();
    const handle = String((request.query as any)?.handle || '').trim();
    if (!rawUrl && !handle) {
      return reply.status(400).send({ error: 'Missing url or handle parameter' });
    }

    const fetchAllowedImage = async (targetUrl: string) => {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      const isAllowed = ALLOWED_AVATAR_HOSTS.some(
        (allowed) => host === allowed || host.endsWith(`.${allowed}`)
      );
      if (!isAllowed) return null;
      return fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(5000),
      });
    };

    try {
      let upstream: Response | null = rawUrl ? await fetchAllowedImage(rawUrl) : null;

      // If CDN URL expired (403/404/410) or missing, refresh from Instagram handle
      if ((!upstream || !upstream.ok) && handle) {
        const freshUrl = await fetchInstagramAvatarByHandle(handle);
        if (freshUrl && freshUrl !== rawUrl) {
          upstream = await fetchAllowedImage(freshUrl);
        }
      }

      if (!upstream || !upstream.ok) {
        return reply.status(upstream?.status || 404).send({ error: 'Upstream image fetch failed' });
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const arrayBuf = await upstream.arrayBuffer();
      return reply
        .header('Content-Type', contentType)
        .header('Cache-Control', 'public, max-age=3600')
        .header('Cross-Origin-Resource-Policy', 'cross-origin')
        .send(Buffer.from(arrayBuf));
    } catch {
      return reply.status(502).send({ error: 'Failed to proxy avatar' });
    }
  });

  // 5. Trend Feed
  fastify.get('/social/trends', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as any;
    const trends = await SocialAdapter.getTrends(user, query);
    return reply.send(trends);
  });

  fastify.get('/social/trends/hot-topics', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { geo?: string; region?: string };
    const result = await SocialAdapter.getTrendHotTopics(user, query);
    return reply.send(result);
  });

  fastify.post('/social/trends/remix', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.remixTrend(user, (request.body || {}) as any);
    return reply.send(result);
  });

  fastify.get('/social/trends/preferences', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.getTrendPreferences(user);
    return reply.send(result);
  });

  fastify.post('/social/trends/preferences', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.saveTrendPreferences(user, (request.body || {}) as any);
    return reply.send(result);
  });

  fastify.delete('/social/trends/preferences', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.resetTrendPreferences(user);
    return reply.send(result);
  });

  fastify.get('/social/trends/search-history', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const result = await SocialAdapter.getTrendSearchHistory(user);
    return reply.send(result);
  });

  fastify.post('/social/trends/search-history', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { query?: string };
    const result = await SocialAdapter.recordTrendSearch(user, body.query || '');
    return reply.send(result);
  });

  fastify.delete('/social/trends/search-history', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { query?: string };
    const q = (request.query as any)?.query || body.query || '';
    const result = await SocialAdapter.deleteTrendSearch(user, q);
    return reply.send(result);
  });

  // 6. Entitlements
  fastify.get('/social/entitlements', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const entitlements = await SocialAdapter.getEntitlements(user);
    return reply.send(entitlements);
  });

  // 6.1 Billing Plans
  fastify.get('/social/plans', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const plans = await SocialAdapter.getPlans(user);
    return reply.send(plans);
  });

  // 7. System Settings & Product Health (authenticated, no unverified header bypasses)
  fastify.get('/social/system/settings', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const settings = await SocialAdapter.getSystemSettings(user);
    return reply.send(settings);
  });

  fastify.get('/social/system/product', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { product_key?: string };
    const product = await SocialAdapter.getSystemProductStatus(query.product_key || 'social_pilot', user);
    return reply.send(product);
  });

  // 8. YouTube Studio Accounts
  fastify.get('/social/youtube/accounts', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const accounts = await SocialAdapter.getYouTubeAccounts(user);
    return reply.send(accounts);
  });

  // 9. AutoDM Routes (Status, Daily Metrics, Automations)
  fastify.get('/social/autodm/status', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const status = await SocialAdapter.getAutoDMStatus(user);
    return reply.send(status);
  });

  fastify.get('/social/autodm/daily-metrics', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { instagramAccountId?: string; startDate?: string };
    const metrics = await SocialAdapter.getAutoDMDailyMetrics(user, query);
    return reply.send(metrics);
  });

  fastify.get('/social/autodm/automations', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { instagramAccountId?: string };
    const automations = await SocialAdapter.getAutoDMAutomations(user, query);
    return reply.send(automations);
  });

  fastify.patch('/social/autodm/automations/:id', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const body = request.body as Record<string, any>;
    const result = await SocialAdapter.updateAutoDMAutomation(user, id, body);
    return reply.send(result);
  });

  fastify.post('/social/autodm/automations', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = request.body as Record<string, any>;
    const result = await SocialAdapter.createAutoDMAutomation(user, body);
    return reply.status(201).send(result);
  });

  fastify.delete('/social/autodm/automations/:id', { preHandler: [authenticateToken, requirePermission('social.post')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const result = await SocialAdapter.deleteAutoDMAutomation(user, id);
    return reply.send(result);
  });

  fastify.get('/social/autodm/contacts', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { instagramAccountId?: string };
    const contacts = await SocialAdapter.getAutoDMContacts(user, query);
    return reply.send(contacts);
  });

  fastify.get('/social/autodm/instagram-media', { preHandler: [authenticateToken, requirePermission('social.read')] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = request.query as { instagramAccountId?: string; limit?: number };
    const media = await SocialAdapter.getAutoDMInstagramMedia(user, query);
    return reply.send(media);
  });

  // 10. SocialPilot Authenticated SSO Web Handoff URL
  fastify.post('/social/sso-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { target?: string; redirectPath?: string };
    const target = body.target || body.redirectPath || 'new-post';
    const ssoUrl = await SocialAdapter.getSocialHandoffUrl(user, target);
    return reply.send({ success: true, ssoUrl });
  });

  fastify.get('/social/sso-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = (request.query || {}) as { target?: string; redirectPath?: string };
    const target = query.target || query.redirectPath || 'new-post';
    const ssoUrl = await SocialAdapter.getSocialHandoffUrl(user, target);
    return reply.send({ success: true, ssoUrl });
  });

  // 11. Direct Social OAuth Connect URL
  fastify.get('/social/connect-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const query = (request.query || {}) as { platform?: string; provider?: string };
    const provider = query.platform || query.provider || 'instagram';
    const connectUrl = await SocialAdapter.getConnectUrl(user, provider);
    return reply.send({ success: true, connectUrl, platform: provider });
  });

  fastify.post('/social/connect-url', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { platform?: string; provider?: string };
    const provider = body.platform || body.provider || 'instagram';
    const connectUrl = await SocialAdapter.getConnectUrl(user, provider);
    return reply.send({ success: true, connectUrl, platform: provider });
  });

  // 12. Direct Bluesky Connect (Handle + App Password)
  fastify.post('/social/bluesky/connect', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { handle?: string; appPassword?: string };
    const handle = String(body.handle || '').trim();
    const appPassword = String(body.appPassword || '').trim();

    if (!handle || !appPassword) {
      return reply.status(400).send({
        success: false,
        message: 'Bluesky handle and app password are required.',
      });
    }

    const res: any = await SocialAdapter.connectBluesky(user, { handle, appPassword });
    return reply.send(res);
  });

  // 13. Direct Mastodon OAuth Init (Instance URL -> Direct OAuth authUrl)
  fastify.post('/social/mastodon/init', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const body = (request.body || {}) as { instanceUrl?: string };
    const instanceUrl = String(body.instanceUrl || '').trim();

    if (!instanceUrl) {
      return reply.status(400).send({
        success: false,
        message: 'Mastodon server URL is required.',
      });
    }

    const res: any = await SocialAdapter.initMastodonConnect(user, { instanceUrl });
    return reply.send(res);
  });
}
