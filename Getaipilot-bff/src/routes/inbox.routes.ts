import crypto from 'crypto';
import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { InboxService } from '../services/inbox.service.js';
import { WebSocketService } from '../services/websocket.service.js';
import { JWTPayload } from '../types/index.js';

export async function inboxRoutes(fastify: FastifyInstance) {
  // GET /mobile/v1/conversations - Normalized Omnichannel Conversations
  fastify.get('/conversations', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { channel, status, search } = request.query as {
      channel?: string;
      status?: string;
      search?: string;
    };

    const conversations = await InboxService.getConversations(user, {
      channel,
      status,
      search,
    });

    return reply.send(conversations);
  });

  // POST /mobile/v1/conversations - Start or retrieve conversation for contact
  fastify.post('/conversations', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const schema = z.object({
      contact_id: z.string().min(1),
    });

    const parseResult = schema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({ error: 'contact_id is required' });
    }

    const conv = await InboxService.getOrCreateConversation(parseResult.data.contact_id, user);
    return reply.status(201).send(conv);
  });

  // GET /mobile/v1/conversations/:id - Conversation details and message history
  fastify.get('/conversations/:id', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };

    const details = await InboxService.getConversationDetails(id, user);
    return reply.send(details);
  });

  // PATCH /mobile/v1/conversations/:id/assign - Assign conversation to agent
  fastify.patch('/conversations/:id/assign', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const schema = z.object({
      agent_id: z.string().nullable().optional(),
      agent_name: z.string().nullable().optional(),
    });

    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid assign payload' });
    }

    const updated = await InboxService.assignAgent(
      id,
      parsed.data.agent_id || null,
      parsed.data.agent_name || null,
      user
    );
    return reply.send({ success: true, updated });
  });

  // PATCH /mobile/v1/conversations/:id/bot - Toggle bot auto-reply
  fastify.patch('/conversations/:id/bot', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    const schema = z.object({
      bot_enabled: z.boolean(),
      assigned_bot_id: z.string().nullable().optional(),
    });

    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid bot toggle payload' });
    }

    const updated = await InboxService.toggleBot(
      id,
      parsed.data.bot_enabled,
      parsed.data.assigned_bot_id || null,
      user
    );
    return reply.send({ success: true, updated });
  });

  // PATCH /mobile/v1/conversations/:id/read - Mark conversation as read
  fastify.patch('/conversations/:id/read', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const { id } = request.params as { id: string };
    await InboxService.markConversationAsRead(id, user);
    return reply.send({ success: true, id, unread_count: 0 });
  });

  // GET /mobile/v1/inbox/team/members - Organization team members for agent assignment
  fastify.get('/inbox/team/members', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const members = await InboxService.getTeamMembers(user);
    return reply.send(members);
  });

  // POST /mobile/v1/messages - Send Message across any channel
  fastify.post('/messages', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const sendSchema = z.object({
      conversation_id: z.string().min(1),
      message: z.string().min(1),
      is_internal_note: z.boolean().optional(),
      template: z.any().optional(),
      attachments: z
        .array(
          z.object({
            url: z.string().url(),
            type: z.enum(['image', 'audio', 'video', 'document']),
          })
        )
        .default([]),
    });

    const parseResult = sendSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'BadRequest',
        message: 'conversation_id and non-empty message are required',
      });
    }

    const { conversation_id, message, attachments, is_internal_note, template } = parseResult.data;
    const sentMessage = await InboxService.sendMessage(
      conversation_id,
      message,
      attachments,
      user,
      { is_internal_note, template }
    );

    return reply.status(201).send(sentMessage);
  });

  // POST /mobile/v1/internal/realtime/emit - Internal webhook push from upstream product services
  fastify.post('/internal/realtime/emit', async (request, reply) => {
    const expectedSecret = env.INTERNAL_REALTIME_SECRET;
    if (!expectedSecret) {
      return reply.status(503).send({
        error: 'ServiceUnavailable',
        message: 'INTERNAL_REALTIME_SECRET is not configured',
      });
    }

    const providedHeader = request.headers['x-internal-secret'];
    const providedSecret = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;
    if (!providedSecret) {
      return reply.status(401).send({ error: 'Unauthorized', message: 'Missing x-internal-secret' });
    }

    const expectedBuf = Buffer.from(expectedSecret, 'utf8');
    const providedBuf = Buffer.from(providedSecret, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return reply.status(401).send({ error: 'Unauthorized', message: 'Invalid x-internal-secret' });
    }

    const emitSchema = z.object({
      organization_id: z.string().min(1),
      event: z.enum([
        'message.created',
        'conversation.updated',
        'conversation.assigned',
        'conversation.bot_toggled',
        'social.inbox.message',
        'social.inbox.updated',
        'notification.created',
      ]),
      data: z.unknown(),
      also_update_conversation: z.boolean().optional(),
    });

    const parseResult = emitSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        details: parseResult.error.flatten(),
      });
    }

    const { organization_id, event, data, also_update_conversation } = parseResult.data;

    WebSocketService.broadcastToOrg(organization_id, event, data);

    if (
      event === 'message.created' &&
      also_update_conversation !== false &&
      data &&
      typeof data === 'object' &&
      'conversation_id' in data
    ) {
      const msg = data as Record<string, any>;
      WebSocketService.broadcastToOrg(organization_id, 'conversation.updated', {
        conversation_id: msg.conversation_id,
        last_message: {
          content: msg.content ?? '',
          created_at: msg.created_at ?? new Date().toISOString(),
          direction: msg.direction ?? 'inbound',
        },
      });
    }

    if (
      event === 'social.inbox.message' &&
      also_update_conversation !== false &&
      data &&
      typeof data === 'object'
    ) {
      const msg = data as Record<string, any>;
      WebSocketService.broadcastToOrg(organization_id, 'social.inbox.updated', {
        conversationDatabaseId: msg.conversationDatabaseId || msg.conversation_id || msg.id,
        platform: msg.platform || 'instagram',
        unread: true,
        lastText: msg.text ?? msg.content ?? '',
      });
    }

    return reply.send({ ok: true });
  });
}