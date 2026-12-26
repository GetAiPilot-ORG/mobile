import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SocialAdapter } from '../adapters/social.adapter.js';
import { env } from '../config/env.js';
import { WebSocketService } from './websocket.service.js';

const DEDUPE_TTL_MS = 5 * 60_000;
const ORG_CACHE_TTL_MS = 15 * 60_000;

/**
 * Pure helper to extract human-readable message preview text from inbound rows.
 */
export function extractInboundMessageText(row: Record<string, any> | null | undefined): string {
  if (!row || typeof row !== 'object') return '';
  if (typeof row.text_body === 'string' && row.text_body.trim()) return row.text_body.trim();
  if (typeof row.body === 'string' && row.body.trim()) return row.body.trim();
  if (typeof row.text === 'string' && row.text.trim()) return row.text.trim();
  if (typeof row.message === 'string' && row.message.trim()) return row.message.trim();
  if (typeof row.last_message_text === 'string' && row.last_message_text.trim()) {
    return row.last_message_text.trim();
  }
  if (typeof row.last_message_preview === 'string' && row.last_message_preview.trim()) {
    return row.last_message_preview.trim();
  }
  if (typeof row.last_message === 'string' && row.last_message.trim()) {
    return row.last_message.trim();
  }
  if (typeof row.content === 'string' && row.content.trim()) return row.content.trim();
  if (row.content && typeof row.content === 'object') {
    const nested = row.content.text || row.content.body || row.content.caption;
    if (typeof nested === 'string' && nested.trim()) return nested.trim();
  }
  return '';
}

/**
 * Bridges Supabase Realtime database inserts/updates for Unified Inbox (WhatsApp)
 * and Social Pilot Inbox (Instagram / Facebook) into WebSocketService broadcasts
 * and Expo push notifications.
 */
export class InboxRealtimeService {
  private static hubSupabase: SupabaseClient = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  private static socialSupabase: SupabaseClient | null = env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY
    ? createClient(env.SOCIAL_SUPABASE_URL, env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

  private static channels: any[] = [];
  private static seenEvents = new Map<string, number>();
  private static recentSocialMsgByConv = new Map<string, number>();
  private static socialUserOrgCache = new Map<string, { orgIds: string[]; expiresAt: number }>();
  private static tgBotOrgCache = new Map<string, { orgIds: string[]; expiresAt: number }>();
  private static pollTimer: ReturnType<typeof setInterval> | null = null;
  private static isPolling = false;
  private static waWatermark = '1970-01-01T00:00:00.000Z';
  private static tgWatermark = '1970-01-01T00:00:00.000Z';
  private static campaignWatermark = '1970-01-01T00:00:00.000Z';
  private static socialMsgWatermark = '1970-01-01T00:00:00.000Z';
  private static socialConvWatermark = '1970-01-01T00:00:00.000Z';
  private static igConvWatermark = '1970-01-01T00:00:00.000Z';
  private static waStatus = 'stopped';
  private static tgStatus = 'stopped';
  private static campaignStatus = 'stopped';
  private static socialStatus = 'stopped';
  private static lastPollAt: string | null = null;
  private static lastIdlePollAtMs = 0;
  private static lastErrors: Record<string, string> = {};
  private static watermarkSeedPromise: Promise<void> | null = null;

  private static async seedWatermark(
    client: SupabaseClient,
    table: string,
    column: string
  ): Promise<string> {
    try {
      const { data } = await client
        .from(table)
        .select(column)
        .not(column, 'is', null)
        .order(column, { ascending: false })
        .limit(1)
        .maybeSingle();
      const val = (data as any)?.[column];
      if (typeof val === 'string' && val.trim()) {
        return val;
      }
    } catch {}
    return '1970-01-01T00:00:00.000Z';
  }

  private static async seedWatermarksFromDb(): Promise<void> {
    const [wa, tg, campaign, socMsg, socConv, igConv] = await Promise.all([
      this.seedWatermark(this.hubSupabase, 'w_messages', 'created_at'),
      this.seedWatermark(this.hubSupabase, 'tg_chat_messages', 'created_at'),
      this.seedWatermark(this.hubSupabase, 'w_campaigns', 'created_at'),
      this.socialSupabase
        ? this.seedWatermark(this.socialSupabase, 'inbox_messages', 'created_at')
        : Promise.resolve('1970-01-01T00:00:00.000Z'),
      this.socialSupabase
        ? this.seedWatermark(this.socialSupabase, 'inbox_conversations', 'updated_at')
        : Promise.resolve('1970-01-01T00:00:00.000Z'),
      this.socialSupabase
        ? this.seedWatermark(this.socialSupabase, 'instagram_conversations', 'last_message_at')
        : Promise.resolve('1970-01-01T00:00:00.000Z'),
    ]);

    this.waWatermark = wa;
    this.tgWatermark = tg;
    this.campaignWatermark = campaign;
    this.socialMsgWatermark = socMsg;
    this.socialConvWatermark = socConv;
    this.igConvWatermark = igConv;
    console.log('[InboxRealtimeService] Seeded DB watermarks (clock-skew safe):', {
      waWatermark: this.waWatermark,
      tgWatermark: this.tgWatermark,
      campaignWatermark: this.campaignWatermark,
      socialMsgWatermark: this.socialMsgWatermark,
      socialConvWatermark: this.socialConvWatermark,
      igConvWatermark: this.igConvWatermark,
    });
  }

  public static getStatus() {
    return {
      whatsappBridge: this.waStatus,
      telegramBridge: this.tgStatus,
      broadcastBridge: this.campaignStatus,
      socialBridge: this.socialStatus,
      socialSupabaseConfigured: Boolean(this.socialSupabase),
      pollingActive: Boolean(this.pollTimer),
      lastPollAt: this.lastPollAt,
      lastErrors: this.lastErrors,
    };
  }

  private static isDuplicateEvent(key: string): boolean {
    const now = Date.now();
    const prev = this.seenEvents.get(key);
    if (prev && now - prev < DEDUPE_TTL_MS) {
      return true;
    }
    this.seenEvents.set(key, now);
    if (this.seenEvents.size > 5000) {
      for (const [k, ts] of this.seenEvents) {
        if (now - ts >= DEDUPE_TTL_MS) this.seenEvents.delete(k);
      }
    }
    return false;
  }

  private static async resolveHubOrgsForSocialUser(socialUserId?: string | null): Promise<string[]> {
    if (!socialUserId || !this.socialSupabase) return [];

    const cached = this.socialUserOrgCache.get(socialUserId);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.orgIds;
    }

    try {
      const orgIds = new Set<string>();
      let email: string | undefined;
      let hubUserId: string | undefined;

      // 1. SocialPilot public.users table stores both email and hub_user_id
      const { data: socialUserRow } = await this.socialSupabase
        .from('users')
        .select('email, hub_user_id')
        .eq('id', socialUserId)
        .maybeSingle();

      if (socialUserRow?.hub_user_id) {
        hubUserId = String(socialUserRow.hub_user_id);
      }
      if (socialUserRow?.email) {
        email = String(socialUserRow.email).trim().toLowerCase();
      }

      // 2. Fallback to SocialPilot profiles or auth.users
      if (!email && !hubUserId) {
        const { data: socProfile } = await this.socialSupabase
          .from('profiles')
          .select('email')
          .eq('id', socialUserId)
          .maybeSingle();
        if (socProfile?.email) {
          email = String(socProfile.email).trim().toLowerCase();
        }
      }

      if (!email && !hubUserId) {
        const { data: userRes } = await this.socialSupabase.auth.admin.getUserById(socialUserId);
        email = userRes?.user?.email?.trim().toLowerCase();
      }

      if (hubUserId) {
        for (const oid of await this.resolveHubOrgsForHubUser(hubUserId)) {
          orgIds.add(oid);
        }
      }

      if (email) {
        const { data: profile } = await this.hubSupabase
          .from('profiles')
          .select('id')
          .ilike('email', email)
          .maybeSingle();

        if (profile?.id) {
          orgIds.add(profile.id);
          const { data: memberships } = await this.hubSupabase
            .from('organization_members')
            .select('organization_id')
            .eq('user_id', profile.id)
            .neq('is_active', false);

          for (const m of memberships || []) {
            if (m.organization_id) orgIds.add(m.organization_id);
          }
        }
      }

      const list = Array.from(orgIds);
      if (list.length > 0) {
        this.socialUserOrgCache.set(socialUserId, {
          orgIds: list,
          expiresAt: Date.now() + ORG_CACHE_TTL_MS,
        });
      }
      return list;
    } catch (err: any) {
      console.warn('[InboxRealtimeService] Social user org resolution notice:', err?.message || err);
      return [];
    }
  }

  private static async resolveHubOrgsForHubUser(userId?: string | null): Promise<string[]> {
    if (!userId) return [];
    const orgIds = new Set<string>([String(userId)]);
    try {
      const { data: memberships } = await this.hubSupabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', userId)
        .eq('is_active', true);

      for (const m of memberships || []) {
        if (m.organization_id) orgIds.add(String(m.organization_id));
      }
    } catch {}
    return Array.from(orgIds);
  }

  private static async resolveHubOrgsForTelegramBot(botId?: string | null): Promise<string[]> {
    if (!botId) return [];
    const key = String(botId);
    const cached = this.tgBotOrgCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.orgIds;
    }

    try {
      const { data: cfg } = await this.hubSupabase
        .from('tg_chatbot_configs')
        .select('user_id')
        .or(`bot_id.eq.${key},id.eq.${key}`)
        .limit(1)
        .maybeSingle();

      const orgIds = cfg?.user_id
        ? await this.resolveHubOrgsForHubUser(String(cfg.user_id))
        : [];
      this.tgBotOrgCache.set(key, {
        orgIds,
        expiresAt: Date.now() + ORG_CACHE_TTL_MS,
      });
      return orgIds;
    } catch (err: any) {
      console.warn('[InboxRealtimeService] Telegram bot owner lookup notice:', err?.message || err);
      return [];
    }
  }

  private static async resolveHubOrgsForSocialRow(row: any, conv?: any): Promise<string[]> {
    // Explicit Hub organization_id takes priority (note: workspace_id is SocialPilot's internal workspace UUID)
    const directOrgId = conv?.organization_id || row?.organization_id;
    if (directOrgId) return [String(directOrgId)];

    const directUserId =
      conv?.user_id || row?.user_id || conv?.owner_id || row?.owner_id;
    if (directUserId) {
      const resolved = await this.resolveHubOrgsForSocialUser(String(directUserId));
      if (resolved.length > 0) return resolved;
    }

    const workspaceId = conv?.workspace_id || row?.workspace_id;
    if (workspaceId && this.socialSupabase) {
      try {
        const { data: ws } = await this.socialSupabase
          .from('workspaces')
          .select('owner_user_id')
          .eq('id', workspaceId)
          .maybeSingle();
        if (ws?.owner_user_id) {
          const resolved = await this.resolveHubOrgsForSocialUser(String(ws.owner_user_id));
          if (resolved.length > 0) return resolved;
        }
      } catch {}
    }

    const accountId =
      conv?.account_id ||
      row?.account_id ||
      conv?.social_account_id ||
      row?.social_account_id ||
      conv?.instagram_account_id ||
      row?.instagram_account_id;
    if (!accountId || !this.socialSupabase) return [];

    try {
      const { data: igAcc } = await this.socialSupabase
        .from('instagram_accounts')
        .select('user_id')
        .or(`id.eq.${accountId},instagram_business_account_id.eq.${accountId},instagram_user_id.eq.${accountId},page_id.eq.${accountId}`)
        .limit(1)
        .maybeSingle();
      if (igAcc?.user_id) {
        return await this.resolveHubOrgsForSocialUser(String(igAcc.user_id));
      }

      const { data: socAcc } = await this.socialSupabase
        .from('social_accounts')
        .select('user_id, owner_id')
        .or(`id.eq.${accountId},account_id.eq.${accountId}`)
        .limit(1)
        .maybeSingle();
      const socUserId = socAcc?.user_id || (socAcc as any)?.owner_id;
      if (socUserId) {
        return await this.resolveHubOrgsForSocialUser(String(socUserId));
      }
    } catch (err: any) {
      console.warn('[InboxRealtimeService] Account owner lookup notice:', err?.message || err);
    }

    return [];
  }

  private static async handleWhatsAppMessageInsert(row: any) {
    if (!row || row.is_internal_note === true) return;
    const msgId = String(row.id || '');
    if (!msgId || this.isDuplicateEvent(`w_msg:${msgId}`)) return;

    const isInbound = row.direction === 'inbound';
    const isBot =
      Boolean(row.is_bot_reply) ||
      row.sender_type === 'bot' ||
      row.sender_type === 'ai_agent';

    let orgId: string | undefined = row.organization_id;
    let contactId: string | undefined = row.contact_id;
    let senderName = isInbound ? 'WhatsApp Contact' : isBot ? 'AI Bot' : 'Agent';

    if (row.conversation_id && (!orgId || !contactId)) {
      const { data: conv } = await this.hubSupabase
        .from('w_conversations')
        .select('organization_id, contact_id')
        .eq('id', row.conversation_id)
        .maybeSingle();
      if (conv) {
        orgId = orgId || conv.organization_id;
        contactId = contactId || conv.contact_id;
      }
    }

    if (!orgId) return;

    if (isInbound && contactId) {
      const { data: contact } = await this.hubSupabase
        .from('w_contacts')
        .select('name, custom_name, phone')
        .eq('id', contactId)
        .maybeSingle();
      if (contact) {
        senderName = contact.name || contact.custom_name || contact.phone || senderName;
      }
    }

    const preview = extractInboundMessageText(row) || 'Sent an attachment / media';
    const createdAt = row.created_at || new Date().toISOString();
    const media = row.media_url
      ? [
          {
            url: row.media_url,
            type: row.type === 'audio' ? 'audio' : row.type === 'video' ? 'video' : 'image',
          },
        ]
      : [];

    console.log(
      `[InboxRealtimeService] WA ${isInbound ? 'inbound' : 'outbound'} msg ${msgId} -> org ${orgId} (${senderName})`
    );

    WebSocketService.broadcastToOrg(orgId, 'message.created', {
      id: msgId,
      conversation_id: row.conversation_id,
      channel: 'whatsapp',
      direction: isInbound ? 'inbound' : 'outbound',
      content: preview,
      media,
      sender_name: senderName,
      sender: {
        name: senderName,
        type: isInbound ? 'contact' : isBot ? 'bot' : 'agent',
      },
      is_bot_reply: isBot,
      status: row.status || (isInbound ? 'delivered' : 'sent'),
      created_at: createdAt,
    });

    WebSocketService.broadcastToOrg(orgId, 'conversation.updated', {
      conversation_id: row.conversation_id,
      last_message: {
        content: preview,
        created_at: createdAt,
        direction: isInbound ? 'inbound' : 'outbound',
      },
    });
  }

  private static async handleWhatsAppMessageUpdate(row: any) {
    if (!row || !row.id || !row.status || !row.conversation_id) return;
    const dedupeKey = `w_status:${row.id}:${row.status}`;
    if (this.isDuplicateEvent(dedupeKey)) return;

    let orgId: string | undefined = row.organization_id;
    if (!orgId) {
      const { data: conv } = await this.hubSupabase
        .from('w_conversations')
        .select('organization_id')
        .eq('id', row.conversation_id)
        .maybeSingle();
      orgId = conv?.organization_id;
    }
    if (!orgId) return;

    WebSocketService.broadcastToOrg(orgId, 'message.status', {
      id: String(row.id),
      conversation_id: String(row.conversation_id),
      status: String(row.status),
    });
  }

  private static handleCampaignChange(row: any, eventType: 'INSERT' | 'UPDATE') {
    if (!row?.id || !row?.organization_id) return;
    const status = String(row.status || 'queued').toLowerCase();
    const signature = `${row.id}:${status}:${row.sent_count || 0}:${row.delivered_count || 0}:${row.read_count || 0}:${row.failed_count || 0}`;
    if (this.isDuplicateEvent(`w_campaign:${signature}`)) return;

    const eventName =
      eventType === 'INSERT'
        ? 'whatsapp.broadcast.created'
        : status === 'completed'
          ? 'whatsapp.broadcast.completed'
          : 'whatsapp.broadcast.updated';

    WebSocketService.broadcastToOrg(String(row.organization_id), eventName, {
      id: row.id,
      organization_id: row.organization_id,
      name: row.name,
      status: row.status,
      template_name: row.template_name,
      recipients_count: row.total_contacts || 0,
      sent_count: row.sent_count || 0,
      delivered_count: row.delivered_count || 0,
      read_count: row.read_count || 0,
      failed_count: row.failed_count || 0,
      created_at: row.created_at,
      scheduled_at: row.scheduled_at || null,
    });
  }

  private static async handleTelegramMessageInsert(row: any) {
    if (!row) return;
    const msgId = String(row.id || '');
    const tgUid = row.telegram_user_id;
    const botId = row.bot_id ? String(row.bot_id) : '';
    if (!msgId || !tgUid || this.isDuplicateEvent(`tg_msg:${msgId}`)) return;

    const orgIds = await this.resolveHubOrgsForTelegramBot(botId);
    if (orgIds.length === 0) return;

    const role = String(row.role || row.sender_type || '').toLowerCase();
    const isInbound = role === 'user';
    const preview = extractInboundMessageText(row) || '/start';
    const createdAt = row.created_at || new Date().toISOString();
    const conversationId = botId ? `tg_conv_${tgUid}_bot_${botId}` : `tg_conv_${tgUid}`;
    const senderName = isInbound
      ? row.user_name || `Telegram User #${tgUid}`
      : 'Telegram Bot';

    console.log(
      `[InboxRealtimeService] TG ${isInbound ? 'inbound' : 'outbound'} msg ${msgId} -> orgs ${orgIds.join(', ')}`
    );

    for (const orgId of orgIds) {
      WebSocketService.broadcastToOrg(orgId, 'message.created', {
        id: msgId,
        conversation_id: conversationId,
        channel: 'telegram',
        direction: isInbound ? 'inbound' : 'outbound',
        content: preview,
        media: [],
        sender_name: senderName,
        sender: {
          name: senderName,
          type: isInbound ? 'contact' : 'bot',
        },
        is_bot_reply: !isInbound,
        status: 'delivered',
        created_at: createdAt,
      });

      WebSocketService.broadcastToOrg(orgId, 'conversation.updated', {
        conversation_id: conversationId,
        channel: 'telegram',
        last_message: {
          content: preview,
          created_at: createdAt,
          direction: isInbound ? 'inbound' : 'outbound',
        },
      });
    }
  }

  private static async handleSocialInboxMessageInsert(row: any) {
    if (!row || !this.socialSupabase) return;

    const msgId = String(row.id || '');
    const convId = String(row.conversation_id || '');
    if (!msgId || !convId || this.isDuplicateEvent(`soc_msg:${msgId}`)) return;

    const isOutbound = Boolean(
      row.is_self === true ||
        row.direction === 'outbound' ||
        row.sender_type === 'agent' ||
        row.sender_type === 'bot'
    );

    const { data: conv } = await this.socialSupabase
      .from('inbox_conversations')
      .select('*')
      .eq('id', convId)
      .maybeSingle();

    const hubOrgIds = await this.resolveHubOrgsForSocialRow(row, conv);

    if (hubOrgIds.length === 0) return;

    SocialAdapter.invalidateInboxCaches(convId);

    const preview = extractInboundMessageText(row) || 'New message in Social Inbox';
    const stableId = String(row.external_message_id || msgId);
    const createdAt = row.sent_at || row.created_at || new Date().toISOString();
    // Suppress duplicate event from inbox_conversations UPDATE across adjacent 10s buckets
    const nowMs = Date.now();
    this.recentSocialMsgByConv.set(convId, nowMs);
    if (this.recentSocialMsgByConv.size > 1000) {
      for (const [k, t] of this.recentSocialMsgByConv) {
        if (nowMs - t > 60_000) this.recentSocialMsgByConv.delete(k);
      }
    }
    const convBucket = Math.floor(new Date(createdAt).getTime() / 10_000);
    const nowBucket = Math.floor(nowMs / 10_000);
    this.isDuplicateEvent(`soc_conv:${convId}:${convBucket}`);
    this.isDuplicateEvent(`soc_conv:${convId}:${convBucket + 1}`);
    this.isDuplicateEvent(`soc_conv:${convId}:${nowBucket}`);

    const authorName =
      conv?.contact_name ||
      conv?.author_name ||
      conv?.authorName ||
      conv?.contact_handle ||
      conv?.author_handle ||
      row.author_name ||
      'Social Contact';

    console.log(
      `[InboxRealtimeService] Social ${isOutbound ? 'outbound' : 'inbound'} msg ${stableId} -> orgs ${hubOrgIds.join(', ')}`
    );

    for (const orgId of hubOrgIds) {
      WebSocketService.broadcastToOrg(orgId, 'social.inbox.message', {
        id: stableId,
        messageId: stableId,
        conversationDatabaseId: convId,
        conversation_id: convId,
        platform: conv?.platform || row.platform || 'instagram',
        threadType: conv?.thread_type || 'dm',
        direction: isOutbound ? 'outbound' : 'inbound',
        isSelf: isOutbound,
        authorName,
        authorHandle: conv?.contact_handle || conv?.author_handle || conv?.authorHandle || '',
        authorAvatar: conv?.contact_avatar_url || conv?.author_avatar || conv?.authorAvatar || '',
        text: preview,
        createdAt,
      });

      WebSocketService.broadcastToOrg(orgId, 'social.inbox.updated', {
        conversationDatabaseId: convId,
        platform: conv?.platform || row.platform || 'instagram',
        unread: !isOutbound,
        lastText: preview,
        createdAt,
      });
    }
  }

  private static async handleSocialConversationChange(row: any) {
    if (!row || !this.socialSupabase) return;
    const inboundTs = row.last_inbound_at ? new Date(row.last_inbound_at).getTime() : 0;
    const outboundTs = row.last_outbound_at ? new Date(row.last_outbound_at).getTime() : 0;
    const isOutbound =
      row.last_message_direction === 'outbound' ||
      row.last_message_sender === 'bot' ||
      row.last_message_sender === 'agent' ||
      (outboundTs > 0 && outboundTs >= inboundTs);
    const hasUnread =
      row.unread === true ||
      row.is_unread === true ||
      Number(row.unread_count || row.unreadCount || 0) > 0;
    if (!hasUnread && !isOutbound) return;

    const convId = String(row.id || '');
    const lastDirectMsgAt = convId ? this.recentSocialMsgByConv.get(convId) : undefined;
    if (lastDirectMsgAt && Date.now() - lastDirectMsgAt < 30_000) return;

    // Never push for background syncs (e.g. legacy_aggregator) or old conversations whose `updated_at` got bumped
    if (row.metadata?.source === 'legacy_aggregator') return;
    const msgTsRaw = row.last_message_at || row.last_inbound_at || '';
    const msgTsMs = msgTsRaw ? new Date(msgTsRaw).getTime() : 0;
    if (!msgTsMs || !Number.isFinite(msgTsMs) || Date.now() - msgTsMs > 2 * 60_000) return;

    const convBucket = Math.floor(msgTsMs / 10_000);
    if (!convId || this.isDuplicateEvent(`soc_conv:${convId}:${convBucket}`)) return;
    const ts = msgTsRaw;

    const hubOrgIds = await this.resolveHubOrgsForSocialRow(row);
    if (hubOrgIds.length === 0) return;

    SocialAdapter.invalidateInboxCaches(convId);

    const preview =
      extractInboundMessageText(row) ||
      'New message in Social Inbox';
    const authorName =
      row.contact_name ||
      row.author_name ||
      row.authorName ||
      row.contact_handle ||
      row.author_handle ||
      'Social Contact';

    console.log(
      `[InboxRealtimeService] Social conv change (${isOutbound ? 'outbound/bot' : 'inbound'}) ${convId} -> orgs ${hubOrgIds.join(', ')}`
    );

    for (const orgId of hubOrgIds) {
      WebSocketService.broadcastToOrg(orgId, 'social.inbox.message', {
        id: `conv_${convId}_${convBucket}`,
        conversationDatabaseId: convId,
        conversation_id: convId,
        platform: row.platform || 'instagram',
        threadType: row.thread_type || 'dm',
        direction: isOutbound ? 'outbound' : 'inbound',
        isSelf: isOutbound,
        authorName,
        authorHandle: row.contact_handle || row.author_handle || row.authorHandle || '',
        authorAvatar: row.contact_avatar_url || row.author_avatar || row.authorAvatar || '',
        text: preview,
        createdAt: ts || new Date().toISOString(),
      });

      WebSocketService.broadcastToOrg(orgId, 'social.inbox.updated', {
        conversationDatabaseId: convId,
        platform: row.platform || 'instagram',
        unread: !isOutbound && hasUnread,
        lastText: preview,
      });
    }
  }

  private static async handleInstagramConversationChange(row: any) {
    if (!row || !this.socialSupabase) return;
    const msgs = Array.isArray(row.instagram_messages) ? row.instagram_messages : [];
    const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
    const isOutbound = Boolean(lastMsg?.direction && lastMsg.direction !== 'inbound');

    const hasUnread = Number(row.unread_count || 0) > 0 || lastMsg?.direction === 'inbound';
    if (!hasUnread && !lastMsg) return;

    const convId = String(row.id || '');
    const ts = lastMsg?.created_at || row.last_message_at || row.updated_at || '';
    const convBucket = ts ? Math.floor(new Date(ts).getTime() / 10_000) : 'na';
    if (!convId || this.isDuplicateEvent(`ig_conv:${convId}:${convBucket}`)) return;

    const hubOrgIds = await this.resolveHubOrgsForSocialRow(row);
    if (hubOrgIds.length === 0) return;

    SocialAdapter.invalidateInboxCaches(convId);

    const preview =
      (typeof lastMsg?.message_text === 'string' && lastMsg.message_text.trim()) ||
      extractInboundMessageText(row) ||
      'New Instagram DM';
    const authorName = row.instagram_name || row.instagram_username || 'Instagram Contact';
    const authorHandle = row.instagram_username ? `@${String(row.instagram_username).replace(/^@/, '')}` : '';

    console.log(
      `[InboxRealtimeService] Instagram DM (${isOutbound ? 'bot/outbound' : 'inbound'}) ${convId} -> orgs ${hubOrgIds.join(', ')}`
    );

    for (const orgId of hubOrgIds) {
      WebSocketService.broadcastToOrg(orgId, 'social.inbox.message', {
        id: String(lastMsg?.id || `ig_${convId}_${convBucket}`),
        conversationDatabaseId: convId,
        conversation_id: convId,
        platform: 'instagram',
        threadType: 'dm',
        direction: isOutbound ? 'outbound' : 'inbound',
        isSelf: isOutbound,
        authorName,
        authorHandle,
        authorAvatar: row.profile_pic_url || '',
        text: preview,
        createdAt: ts || new Date().toISOString(),
      });

      WebSocketService.broadcastToOrg(orgId, 'social.inbox.updated', {
        conversationDatabaseId: convId,
        platform: 'instagram',
        unread: !isOutbound && hasUnread,
        lastText: preview,
      });
    }
  }

  private static async pollInboundMessages() {
    if (this.isPolling) return;
    if (this.watermarkSeedPromise) {
      await this.watermarkSeedPromise;
    }
    this.isPolling = true;
    this.lastPollAt = new Date().toISOString();

    try {
      // 1. Poll WhatsApp w_messages (covers inbound + AI bot / web dashboard replies when Supabase Realtime is disabled)
      try {
        const { data: waRows, error: waErr } = await this.hubSupabase
          .from('w_messages')
          .select('id, organization_id, conversation_id, contact_id, direction, is_internal_note, is_bot_reply, sender_type, status, type, media_url, text_body, content, created_at')
          .gt('created_at', this.waWatermark)
          .order('created_at', { ascending: true })
          .limit(50);

        if (waErr) {
          this.lastErrors.whatsappPoll = waErr.message;
        } else {
          delete this.lastErrors.whatsappPoll;
        }

        if (!waErr && Array.isArray(waRows) && waRows.length > 0) {
          for (const row of waRows) {
            if (row.created_at && row.created_at > this.waWatermark) {
              this.waWatermark = row.created_at;
            }
            await this.handleWhatsAppMessageInsert(row);
          }
        }
      } catch (waPollErr: any) {
        this.lastErrors.whatsappPoll = waPollErr?.message || String(waPollErr);
        console.warn('[InboxRealtimeService] WA poll notice:', waPollErr?.message || waPollErr);
      }

      // 1.5. Poll Telegram tg_chat_messages
      try {
        const { data: tgRows, error: tgErr } = await this.hubSupabase
          .from('tg_chat_messages')
          .select('*')
          .gt('created_at', this.tgWatermark)
          .order('created_at', { ascending: true })
          .limit(50);

        if (tgErr) {
          this.lastErrors.telegramPoll = tgErr.message;
        } else {
          delete this.lastErrors.telegramPoll;
        }

        if (!tgErr && Array.isArray(tgRows) && tgRows.length > 0) {
          for (const row of tgRows) {
            if (row.created_at && row.created_at > this.tgWatermark) {
              this.tgWatermark = row.created_at;
            }
            await this.handleTelegramMessageInsert(row);
          }
        }
      } catch (tgPollErr: any) {
        this.lastErrors.telegramPoll = tgPollErr?.message || String(tgPollErr);
        console.warn('[InboxRealtimeService] TG poll notice:', tgPollErr?.message || tgPollErr);
      }

      // 1.75. Poll WhatsApp w_campaigns (new broadcasts & live sending status)
      try {
        const { data: campRows, error: campErr } = await this.hubSupabase
          .from('w_campaigns')
          .select('id, organization_id, name, status, template_name, total_contacts, sent_count, delivered_count, read_count, failed_count, created_at, scheduled_at')
          .or(`created_at.gt.${this.campaignWatermark},status.in.(queued,sending,processing)`)
          .order('created_at', { ascending: true })
          .limit(20);

        if (!campErr && Array.isArray(campRows)) {
          for (const row of campRows) {
            const isNew = row.created_at && row.created_at > this.campaignWatermark;
            if (isNew) {
              this.campaignWatermark = row.created_at;
            }
            this.handleCampaignChange(row, isNew ? 'INSERT' : 'UPDATE');
          }
        }
      } catch {}

      // 2. Poll SocialPilot Supabase (inbox_messages & inbox_conversations)
      if (this.socialSupabase) {
        try {
          const { data: msgRows, error: msgErr } = await this.socialSupabase
            .from('inbox_messages')
            .select('*')
            .gt('created_at', this.socialMsgWatermark)
            .order('created_at', { ascending: true })
            .limit(50);

          if (msgErr) {
            this.lastErrors.socialMessagesPoll = msgErr.message;
          } else {
            delete this.lastErrors.socialMessagesPoll;
          }

          if (!msgErr && Array.isArray(msgRows) && msgRows.length > 0) {
            for (const row of msgRows) {
              if (row.created_at && row.created_at > this.socialMsgWatermark) {
                this.socialMsgWatermark = row.created_at;
              }
              await this.handleSocialInboxMessageInsert(row);
            }
          }
        } catch (smErr: any) {
          this.lastErrors.socialMessagesPoll = smErr?.message || String(smErr);
          console.warn('[InboxRealtimeService] Social msg poll notice:', smErr?.message || smErr);
        }

        try {
          let convRes = await this.socialSupabase
            .from('inbox_conversations')
            .select('*')
            .gt('updated_at', this.socialConvWatermark)
            .order('updated_at', { ascending: true })
            .limit(50);

          if (convRes.error && convRes.error.message?.includes('updated_at')) {
            convRes = await this.socialSupabase
              .from('inbox_conversations')
              .select('*')
              .gt('last_message_at', this.socialConvWatermark)
              .order('last_message_at', { ascending: true })
              .limit(50);
          }

          if (convRes.error) {
            this.lastErrors.socialConversationsPoll = convRes.error.message;
          } else {
            delete this.lastErrors.socialConversationsPoll;
          }

          const convRows = convRes.data;
          if (!convRes.error && Array.isArray(convRows) && convRows.length > 0) {
            for (const row of convRows) {
              const rowTs = row.updated_at || row.last_message_at;
              if (rowTs && rowTs > this.socialConvWatermark) {
                this.socialConvWatermark = rowTs;
              }
              await this.handleSocialConversationChange(row);
            }
          }
        } catch (scErr: any) {
          this.lastErrors.socialConversationsPoll = scErr?.message || String(scErr);
          console.warn('[InboxRealtimeService] Social conv poll notice:', scErr?.message || scErr);
        }

        try {
          const { data: igRows, error: igErr } = await this.socialSupabase
            .from('instagram_conversations')
            .select('*')
            .gt('last_message_at', this.igConvWatermark)
            .order('last_message_at', { ascending: true })
            .limit(50);

          if (igErr) {
            this.lastErrors.instagramConversationsPoll = igErr.message;
          } else {
            delete this.lastErrors.instagramConversationsPoll;
          }

          if (!igErr && Array.isArray(igRows) && igRows.length > 0) {
            for (const row of igRows) {
              if (row.last_message_at && row.last_message_at > this.igConvWatermark) {
                this.igConvWatermark = row.last_message_at;
              }
              await this.handleInstagramConversationChange(row);
            }
          }
        } catch (igPollErr: any) {
          this.lastErrors.instagramConversationsPoll = igPollErr?.message || String(igPollErr);
          console.warn('[InboxRealtimeService] IG conv poll notice:', igPollErr?.message || igPollErr);
        }
      }
    } finally {
      this.isPolling = false;
    }
  }

  public static init() {
    this.teardown();

    this.watermarkSeedPromise = this.seedWatermarksFromDb().catch((err) => {
      console.warn('[InboxRealtimeService] Watermark seed notice:', err?.message || err);
    });

    // 1. Unified Inbox (WhatsApp w_messages INSERT & status UPDATE)
    try {
      const waChannel = this.hubSupabase
        .channel('public:w_messages-realtime-bridge')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'w_messages' },
          (payload) => {
            this.handleWhatsAppMessageInsert(payload.new).catch((err) => {
              console.warn('[InboxRealtimeService] WA message handler notice:', err?.message || err);
            });
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'w_messages' },
          (payload) => {
            this.handleWhatsAppMessageUpdate(payload.new).catch((err) => {
              console.warn('[InboxRealtimeService] WA status handler notice:', err?.message || err);
            });
          }
        )
        .subscribe((status) => {
          this.waStatus = String(status);
          console.log(`[InboxRealtimeService] WhatsApp w_messages bridge: ${status}`);
        });
      this.channels.push(waChannel);
    } catch (err: any) {
      this.waStatus = 'error';
      console.warn('[InboxRealtimeService] Failed to init WhatsApp bridge:', err?.message || err);
    }

    // 1.5. Telegram Chatbot Inbox (tg_chat_messages INSERT)
    try {
      const tgChannel = this.hubSupabase
        .channel('public:tg_chat_messages-realtime-bridge')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'tg_chat_messages' },
          (payload) => {
            this.handleTelegramMessageInsert(payload.new).catch((err) => {
              console.warn('[InboxRealtimeService] TG message handler notice:', err?.message || err);
            });
          }
        )
        .subscribe((status) => {
          this.tgStatus = String(status);
          console.log(`[InboxRealtimeService] Telegram tg_chat_messages bridge: ${status}`);
        });
      this.channels.push(tgChannel);
    } catch (err: any) {
      this.tgStatus = 'error';
      console.warn('[InboxRealtimeService] Failed to init Telegram bridge:', err?.message || err);
    }

    // 1.75. WhatsApp Broadcast Campaigns (w_campaigns INSERT & UPDATE)
    try {
      const campChannel = this.hubSupabase
        .channel('public:w_campaigns-realtime-bridge')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'w_campaigns' },
          (payload) => {
            this.handleCampaignChange(payload.new, 'INSERT');
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'w_campaigns' },
          (payload) => {
            this.handleCampaignChange(payload.new, 'UPDATE');
          }
        )
        .subscribe((status) => {
          this.campaignStatus = String(status);
          console.log(`[InboxRealtimeService] WhatsApp w_campaigns bridge: ${status}`);
        });
      this.channels.push(campChannel);
    } catch (err: any) {
      this.campaignStatus = 'error';
    }

    // 2. Social Pilot Inbox (socialSupabase inbox_messages & inbox_conversations)
    if (this.socialSupabase) {
      try {
        const socialChannel = this.socialSupabase
          .channel('public:social-inbox-realtime-bridge')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'inbox_messages' },
            (payload) => {
              this.handleSocialInboxMessageInsert(payload.new).catch((err) => {
                console.warn('[InboxRealtimeService] Social message handler notice:', err?.message || err);
              });
            }
          )
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'inbox_conversations' },
            (payload) => {
              this.handleSocialConversationChange(payload.new).catch((err) => {
                console.warn('[InboxRealtimeService] Social conv insert notice:', err?.message || err);
              });
            }
          )
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'inbox_conversations' },
            (payload) => {
              this.handleSocialConversationChange(payload.new).catch((err) => {
                console.warn('[InboxRealtimeService] Social conv update notice:', err?.message || err);
              });
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'instagram_conversations' },
            (payload) => {
              this.handleInstagramConversationChange(payload.new).catch((err) => {
                console.warn('[InboxRealtimeService] IG conv handler notice:', err?.message || err);
              });
            }
          )
          .subscribe((status) => {
            this.socialStatus = String(status);
            console.log(`[InboxRealtimeService] SocialPilot inbox bridge: ${status}`);
          });
        this.channels.push(socialChannel);
      } catch (err: any) {
        this.socialStatus = 'error';
        console.warn('[InboxRealtimeService] Failed to init SocialPilot bridge:', err?.message || err);
      }
    } else {
      this.socialStatus = 'not_configured';
      console.log(
        '[InboxRealtimeService] SOCIAL_SUPABASE_SERVICE_ROLE_KEY not set; Social Inbox realtime relies on webhook /internal/realtime/emit.'
      );
    }

    // 3. Adaptive polling fallback: 1s while WebSocket clients are active, 20s when idle (push-only)
    setTimeout(() => {
      this.pollInboundMessages()
        .then(() => {
          console.log('[InboxRealtimeService] Initial poll diagnostic:', this.getStatus());
        })
        .catch(() => {});
    }, 2_000);

    this.pollTimer = setInterval(() => {
      const hasActiveWs = WebSocketService.getConnectionCount() > 0;
      const now = Date.now();
      if (!hasActiveWs && now - this.lastIdlePollAtMs < 20_000) {
        return;
      }
      if (!hasActiveWs) {
        this.lastIdlePollAtMs = now;
      }
      this.pollInboundMessages().catch((err) => {
        console.warn('[InboxRealtimeService] Poll loop notice:', err?.message || err);
      });
    }, 1_000);
  }

  public static teardown() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    for (const ch of this.channels) {
      try {
        this.hubSupabase.removeChannel(ch);
      } catch {}
      try {
        this.socialSupabase?.removeChannel(ch);
      } catch {}
    }
    this.channels = [];
    this.waStatus = 'stopped';
    this.tgStatus = 'stopped';
    this.campaignStatus = 'stopped';
    this.socialStatus = 'stopped';
  }
}
