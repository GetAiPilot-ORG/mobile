import { createClient, SupabaseClient } from '@supabase/supabase-js';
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
  if (typeof row.text === 'string' && row.text.trim()) return row.text.trim();
  if (typeof row.message === 'string' && row.message.trim()) return row.message.trim();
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
  private static socialUserOrgCache = new Map<string, { orgIds: string[]; expiresAt: number }>();
  private static pollTimer: ReturnType<typeof setInterval> | null = null;
  private static isPolling = false;
  private static waWatermark = new Date().toISOString();
  private static socialMsgWatermark = new Date().toISOString();
  private static socialConvWatermark = new Date().toISOString();
  private static waStatus = 'stopped';
  private static socialStatus = 'stopped';
  private static lastPollAt: string | null = null;
  private static lastErrors: Record<string, string> = {};

  public static getStatus() {
    return {
      whatsappBridge: this.waStatus,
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
      const { data: userRes } = await this.socialSupabase.auth.admin.getUserById(socialUserId);
      const email = userRes?.user?.email?.trim().toLowerCase();
      if (!email) return [];

      const orgIds = new Set<string>();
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
          .eq('is_active', true);

        for (const m of memberships || []) {
          if (m.organization_id) orgIds.add(m.organization_id);
        }
      }

      const list = Array.from(orgIds);
      this.socialUserOrgCache.set(socialUserId, {
        orgIds: list,
        expiresAt: Date.now() + ORG_CACHE_TTL_MS,
      });
      return list;
    } catch (err: any) {
      console.warn('[InboxRealtimeService] Social user org resolution notice:', err?.message || err);
      return [];
    }
  }

  private static async handleWhatsAppMessageInsert(row: any) {
    if (!row || row.direction !== 'inbound' || row.is_internal_note === true) return;
    const msgId = String(row.id || '');
    if (!msgId || this.isDuplicateEvent(`w_msg:${msgId}`)) return;

    let orgId: string | undefined = row.organization_id;
    let contactId: string | undefined = row.contact_id;
    let senderName = 'WhatsApp Contact';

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

    if (contactId) {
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

    WebSocketService.broadcastToOrg(orgId, 'message.created', {
      id: msgId,
      conversation_id: row.conversation_id,
      channel: 'whatsapp',
      direction: 'inbound',
      content: preview,
      sender_name: senderName,
      created_at: createdAt,
    });

    WebSocketService.broadcastToOrg(orgId, 'conversation.updated', {
      conversation_id: row.conversation_id,
      last_message: {
        content: preview,
        created_at: createdAt,
        direction: 'inbound',
      },
    });
  }

  private static async handleSocialInboxMessageInsert(row: any) {
    if (!row || !this.socialSupabase) return;
    if (
      row.is_self === true ||
      row.direction === 'outbound' ||
      row.sender_type === 'agent' ||
      row.sender_type === 'bot'
    ) {
      return;
    }

    const msgId = String(row.id || '');
    const convId = String(row.conversation_id || '');
    if (!msgId || !convId || this.isDuplicateEvent(`soc_msg:${msgId}`)) return;

    const { data: conv } = await this.socialSupabase
      .from('inbox_conversations')
      .select(
        'id, user_id, organization_id, platform, thread_type, author_name, author_handle, author_avatar, contact_name'
      )
      .eq('id', convId)
      .maybeSingle();

    const hubOrgIds = conv?.organization_id
      ? [conv.organization_id]
      : await this.resolveHubOrgsForSocialUser(conv?.user_id || row.user_id);

    if (hubOrgIds.length === 0) return;

    const preview = extractInboundMessageText(row) || 'New message in Social Inbox';
    const createdAt = row.created_at || new Date().toISOString();
    // Suppress duplicate event from inbox_conversations UPDATE for the same conversation within 10s
    const convBucket = Math.floor(new Date(createdAt).getTime() / 10_000);
    this.isDuplicateEvent(`soc_conv:${convId}:${convBucket}`);

    const authorName =
      conv?.author_name ||
      conv?.contact_name ||
      conv?.author_handle ||
      row.author_name ||
      'Social Contact';

    for (const orgId of hubOrgIds) {
      WebSocketService.broadcastToOrg(orgId, 'social.inbox.message', {
        id: msgId,
        messageId: msgId,
        conversationDatabaseId: convId,
        conversation_id: convId,
        platform: conv?.platform || row.platform || 'instagram',
        threadType: conv?.thread_type || 'dm',
        authorName,
        authorHandle: conv?.author_handle || '',
        authorAvatar: conv?.author_avatar || '',
        text: preview,
        createdAt,
      });

      WebSocketService.broadcastToOrg(orgId, 'social.inbox.updated', {
        conversationDatabaseId: convId,
        platform: conv?.platform || row.platform || 'instagram',
        unread: true,
        lastText: preview,
        createdAt,
      });
    }
  }

  private static async handleSocialConversationChange(row: any) {
    if (!row || !this.socialSupabase) return;
    if (row.unread !== true && row.is_unread !== true) return;

    const convId = String(row.id || '');
    const ts = row.last_message_at || row.updated_at || row.created_at || '';
    const convBucket = ts ? Math.floor(new Date(ts).getTime() / 10_000) : 'na';
    if (!convId || this.isDuplicateEvent(`soc_conv:${convId}:${convBucket}`)) return;

    const hubOrgIds = row.organization_id
      ? [row.organization_id]
      : await this.resolveHubOrgsForSocialUser(row.user_id);

    if (hubOrgIds.length === 0) return;

    const preview = extractInboundMessageText(row) || 'New message in Social Inbox';
    const authorName =
      row.author_name || row.contact_name || row.author_handle || 'Social Contact';

    for (const orgId of hubOrgIds) {
      WebSocketService.broadcastToOrg(orgId, 'social.inbox.message', {
        id: `conv_${convId}_${convBucket}`,
        conversationDatabaseId: convId,
        conversation_id: convId,
        platform: row.platform || 'instagram',
        threadType: row.thread_type || 'dm',
        authorName,
        authorHandle: row.author_handle || '',
        authorAvatar: row.author_avatar || '',
        text: preview,
        createdAt: ts || new Date().toISOString(),
      });

      WebSocketService.broadcastToOrg(orgId, 'social.inbox.updated', {
        conversationDatabaseId: convId,
        platform: row.platform || 'instagram',
        unread: true,
        lastText: preview,
      });
    }
  }

  private static async pollInboundMessages() {
    if (this.isPolling) return;
    this.isPolling = true;
    this.lastPollAt = new Date().toISOString();

    try {
      // 1. Poll WhatsApp inbound w_messages (covers setups where Supabase Realtime publication is disabled)
      try {
        const { data: waRows, error: waErr } = await this.hubSupabase
          .from('w_messages')
          .select('id, organization_id, conversation_id, contact_id, direction, is_internal_note, text_body, content, created_at')
          .eq('direction', 'inbound')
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
      }
    } finally {
      this.isPolling = false;
    }
  }

  public static init() {
    this.teardown();

    const nowIso = new Date().toISOString();
    this.waWatermark = nowIso;
    this.socialMsgWatermark = nowIso;
    this.socialConvWatermark = nowIso;

    // 1. Unified Inbox (WhatsApp w_messages INSERT)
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
        .subscribe((status) => {
          this.waStatus = String(status);
          console.log(`[InboxRealtimeService] WhatsApp w_messages bridge: ${status}`);
        });
      this.channels.push(waChannel);
    } catch (err: any) {
      this.waStatus = 'error';
      console.warn('[InboxRealtimeService] Failed to init WhatsApp bridge:', err?.message || err);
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

    // 3. Reliable 8-second polling fallback (guarantees events even if Supabase Realtime publication is disabled)
    this.pollTimer = setInterval(() => {
      this.pollInboundMessages().catch((err) => {
        console.warn('[InboxRealtimeService] Poll loop notice:', err?.message || err);
      });
    }, 8_000);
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
    this.socialStatus = 'stopped';
  }
}
