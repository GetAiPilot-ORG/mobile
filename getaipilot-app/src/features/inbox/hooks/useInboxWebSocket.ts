import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { apiClient } from '../../../core/api/client';
import { authStorage } from '../../../core/storage/authStorage';
import { useAuthStore } from '../../../core/store/authStore';
import { supabase } from '../../../lib/supabase';
import { InboxChannel, NormalizedConversation, NormalizedMessage } from '../types';

const INITIAL_RETRY_MS = 1_000;
const MAX_RETRY_MS = 15_000;

const INBOX_EVENTS = new Set([
  'message.created',
  'message.status',
  'conversation.updated',
  'conversation.assigned',
  'conversation.bot_toggled',
]);

const SOCIAL_INBOX_EVENTS = new Set([
  'social.inbox.message',
  'social.inbox.updated',
]);

function isTokenUnexpired(token?: string | null): boolean {
  if (!token) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded = typeof globalThis.atob === 'function' ? globalThis.atob(padded) : '';
    if (!decoded) return true;
    const payload = JSON.parse(decoded);
    if (typeof payload.exp !== 'number') return true;
    return payload.exp > Math.floor(Date.now() / 1000) + 30;
  } catch {
    return true;
  }
}

// Single shared WebSocket manager across TabLayout, InboxScreen, ConversationScreen,
// SocialInboxTab, and SocialConversationScreen so navigating into a thread never
// tears down or opens duplicate sockets.
let sharedSocket: WebSocket | null = null;
let sharedRetryTimer: ReturnType<typeof setTimeout> | null = null;
let sharedRetryCount = 0;
let activeQueryClient: QueryClient | null = null;
let subscriberCount = 0;
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;
const connectionListeners = new Set<(connected: boolean) => void>();
const activeConversationCounts = new Map<string, number>();

function isConversationOpen(candidateIds: Array<string | undefined | null>): boolean {
  for (const id of candidateIds) {
    if (!id) continue;
    const clean = String(id).replace(/^(ig_inbox_|ig_conv_|social_conv_)/, '');
    if ((activeConversationCounts.get(String(id)) || 0) > 0) return true;
    if ((activeConversationCounts.get(clean) || 0) > 0) return true;
    if ((activeConversationCounts.get(`ig_inbox_${clean}`) || 0) > 0) return true;
    if ((activeConversationCounts.get(`ig_conv_${clean}`) || 0) > 0) return true;
  }
  return false;
}

function appendMessageToDetailsCache(
  qc: QueryClient,
  keys: string[],
  incoming: NormalizedMessage
): boolean {
  let matchedAnyCache = false;
  const incomingTime = new Date(incoming.created_at).getTime() || Date.now();

  for (const key of keys) {
    if (!key) continue;
    const existing = qc.getQueryData<any>(['conversation_details', key]);
    if (!existing) continue;
    matchedAnyCache = true;

    qc.setQueryData(['conversation_details', key], (old: any) => {
      if (!old) return old;
      const list: NormalizedMessage[] = Array.isArray(old.messages) ? old.messages : [];
      if (list.some((m) => m.id === incoming.id)) {
        return {
          ...old,
          messages: list.map((m) => (m.id === incoming.id ? { ...m, ...incoming } : m)),
        };
      }

      // Reconcile optimistic outbound bubble with confirmed server message
      if (incoming.direction === 'outbound') {
        const optIdx = list.findIndex((m) => {
          if (!String(m.id).startsWith('optimistic_') && m.status !== 'pending') return false;
          if (m.direction !== 'outbound' || m.content !== incoming.content) return false;
          const mTime = new Date(m.created_at).getTime() || 0;
          return Math.abs(incomingTime - mTime) < 60_000;
        });
        if (optIdx !== -1) {
          const next = [...list];
          next[optIdx] = { ...incoming, status: incoming.status || 'sent' };
          return { ...old, messages: next };
        }
      }

      return {
        ...old,
        messages: [...list, { ...incoming, conversation_id: key }],
      };
    });
  }

  return matchedAnyCache;
}

function updateUnifiedConversationsList(
  qc: QueryClient,
  candidateConvIds: string[],
  patch: {
    lastMessage?: { content: string; created_at: string; direction: 'inbound' | 'outbound' };
    incrementUnread?: boolean;
    unreadCount?: number;
    assignedAgentId?: string | null;
    assignedAgentName?: string | null;
    botEnabled?: boolean;
  }
): boolean {
  let foundInAnyList = false;
  const queries = qc.getQueriesData<NormalizedConversation[]>({ queryKey: ['conversations'] });

  for (const [queryKey, list] of queries) {
    if (!Array.isArray(list)) continue;
    const idx = list.findIndex((c) => {
      const cleanC = String(c.id).replace(/^(ig_inbox_|ig_conv_|social_conv_)/, '');
      const cleanDb = c.database_id ? String(c.database_id) : '';
      return candidateConvIds.some(
        (id) => id === c.id || id === cleanC || (cleanDb && id === cleanDb)
      );
    });
    if (idx === -1) continue;
    foundInAnyList = true;

    const current = list[idx];
    const nextUnread =
      typeof patch.unreadCount === 'number'
        ? patch.unreadCount
        : patch.incrementUnread
          ? (current.unread_count || 0) + 1
          : current.unread_count;

    const updated: NormalizedConversation = {
      ...current,
      unread_count: nextUnread,
      ...(patch.lastMessage ? { last_message: patch.lastMessage } : {}),
      ...(patch.assignedAgentId !== undefined
        ? { assigned_agent_id: patch.assignedAgentId || undefined }
        : {}),
      ...(patch.assignedAgentName !== undefined
        ? {
            assigned_agent_name: patch.assignedAgentName || undefined,
            assigned_to: patch.assignedAgentName || undefined,
          }
        : {}),
      ...(typeof patch.botEnabled === 'boolean'
        ? { bot_enabled: patch.botEnabled, bot_paused: !patch.botEnabled }
        : {}),
    };

    const nextList = [...list];
    if (patch.lastMessage) {
      nextList.splice(idx, 1);
      nextList.unshift(updated);
    } else {
      nextList[idx] = updated;
    }
    qc.setQueryData(queryKey, nextList);
  }

  return foundInAnyList;
}

function appendSocialInboxMessageCache(
  qc: QueryClient,
  convId: string,
  msg: {
    id: string;
    text: string;
    createdAt: string;
    isSelf: boolean;
    status: 'sending' | 'sent' | 'delivered' | 'failed';
  }
): boolean {
  const existing = qc.getQueryData<any[]>(['social', 'inbox', 'messages', convId]);
  if (!Array.isArray(existing)) return false;

  const incomingTime = new Date(msg.createdAt).getTime() || Date.now();
  qc.setQueryData(['social', 'inbox', 'messages', convId], (prev: any[] = []) => {
    if (prev.some((m) => String(m.id) === String(msg.id))) {
      return prev.map((m) => (String(m.id) === String(msg.id) ? { ...m, ...msg } : m));
    }

    if (msg.isSelf) {
      const optIdx = prev.findIndex((m) => {
        const isTemp = String(m.id).startsWith('optimistic_') || m.status === 'sending';
        if (!isTemp || !m.isSelf || m.text !== msg.text) return false;
        const mTime = new Date(m.createdAt || '').getTime() || 0;
        return Math.abs(incomingTime - mTime) < 60_000;
      });
      if (optIdx !== -1) {
        const next = [...prev];
        next[optIdx] = { ...msg, status: 'sent' };
        return next;
      }
    }

    return [...prev, msg];
  });
  return true;
}

function updateSocialConversationsCache(
  qc: QueryClient,
  convId: string,
  patch: { text?: string; createdAt?: string; unread?: boolean; replied?: boolean; bumpToTop?: boolean }
): boolean {
  const existing = qc.getQueryData<any[]>(['social', 'inbox', 'conversations']);
  if (!Array.isArray(existing)) return false;

  const idx = existing.findIndex(
    (c) => String(c.databaseId) === String(convId) || String(c.id) === String(convId)
  );
  if (idx === -1) return false;

  const current = existing[idx];
  const updated = {
    ...current,
    ...(patch.text !== undefined ? { text: patch.text } : {}),
    ...(patch.createdAt !== undefined ? { createdAt: patch.createdAt } : {}),
    ...(typeof patch.unread === 'boolean' ? { unread: patch.unread } : {}),
    ...(typeof patch.replied === 'boolean' ? { replied: patch.replied } : {}),
  };
  const next = [...existing];
  if (patch.bumpToTop) {
    next.splice(idx, 1);
    next.unshift(updated);
  } else {
    next[idx] = updated;
  }
  qc.setQueryData(['social', 'inbox', 'conversations'], next);
  return true;
}

function notifyConnectionListeners() {
  const connected = sharedSocket?.readyState === WebSocket.OPEN;
  for (const cb of connectionListeners) {
    try {
      cb(Boolean(connected));
    } catch {}
  }
}

function clearSharedRetryTimer() {
  if (sharedRetryTimer) {
    clearTimeout(sharedRetryTimer);
    sharedRetryTimer = null;
  }
}

function teardownSharedWebSocket() {
  clearSharedRetryTimer();
  appStateSubscription?.remove();
  appStateSubscription = null;
  if (sharedSocket) {
    try {
      sharedSocket.close();
    } catch {}
    sharedSocket = null;
  }
  notifyConnectionListeners();
}

function scheduleSharedReconnect() {
  if (subscriberCount <= 0 || sharedRetryTimer) return;
  const delay = Math.min(MAX_RETRY_MS, INITIAL_RETRY_MS * Math.pow(2, sharedRetryCount));
  sharedRetryCount += 1;
  sharedRetryTimer = setTimeout(() => {
    sharedRetryTimer = null;
    if (subscriberCount > 0) {
      void initSharedWebSocket();
    }
  }, delay);
}

async function initSharedWebSocket() {
  if (subscriberCount <= 0) return;

  if (
    sharedSocket &&
    (sharedSocket.readyState === WebSocket.OPEN ||
      sharedSocket.readyState === WebSocket.CONNECTING)
  ) {
    return;
  }

  let token = await authStorage.getAccessToken();
  if (!isTokenUnexpired(token)) {
    try {
      await apiClient.get('/mobile/v1/user/push-status').catch(() => null);
      token = await authStorage.getAccessToken();
    } catch {}
  }
  if (!isTokenUnexpired(token)) {
    try {
      const { data } = await supabase.auth.getSession();
      const sbToken = data?.session?.access_token;
      if (isTokenUnexpired(sbToken)) {
        token = sbToken || null;
      } else if (data?.session?.refresh_token) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        token = refreshed?.session?.access_token || null;
      }
    } catch {}
  }
  if (!token || subscriberCount <= 0) return;

  const baseUrl = apiClient.getBaseUrl().replace(/\/+$/, '');
  const wsProtocol = baseUrl.startsWith('https') ? 'wss' : 'ws';
  const host = baseUrl.replace(/^https?:\/\//, '');
  const wsUrl = `${wsProtocol}://${host}/mobile/v1/realtime?token=${encodeURIComponent(token)}`;

  try {
    if (__DEV__) {
      console.log(`[InboxWS] Connecting to ${wsProtocol}://${host}/mobile/v1/realtime`);
    }
    let ws: WebSocket;
    if (Platform.OS !== 'web') {
      try {
        ws = new (WebSocket as any)(wsUrl, undefined, {
          headers: { 'ngrok-skip-browser-warning': 'true' },
        });
      } catch {
        ws = new WebSocket(wsUrl);
      }
    } else {
      ws = new WebSocket(wsUrl);
    }
    sharedSocket = ws;

    ws.onopen = () => {
      if (subscriberCount <= 0) {
        ws.close();
        return;
      }
      if (__DEV__) console.log('[InboxWS] Connected');
      sharedRetryCount = 0;
      clearSharedRetryTimer();
      notifyConnectionListeners();
    };

    ws.onmessage = (event) => {
      const qc = activeQueryClient;
      if (!qc) return;
      try {
        const payload = JSON.parse(event.data);
        const eventName = payload?.event;
        const data = payload?.data || {};
        if (!eventName) return;
        if (__DEV__ && eventName !== 'connected' && eventName !== 'pong') {
          console.log(`[InboxWS] Event received: ${eventName}`);
        }

        if (eventName === 'message.status') {
          const msgId = String(data?.id || '');
          const convId = String(data?.conversation_id || '');
          const nextStatus = data?.status;
          if (!msgId || !convId || !nextStatus) return;

          for (const key of [convId, `conv_${convId}`]) {
            qc.setQueryData(['conversation_details', key], (old: any) => {
              if (!old?.messages) return old;
              return {
                ...old,
                messages: old.messages.map((m: NormalizedMessage) =>
                  m.id === msgId ? { ...m, status: nextStatus } : m
                ),
              };
            });
          }
          return;
        }

        if (eventName === 'message.created') {
          const convId = String(data?.conversation_id || data?.conversationId || '');
          const msgId = String(data?.id || `ws_${Date.now()}`);
          const channel = String(data?.channel || 'whatsapp').toLowerCase() as InboxChannel;
          const direction = data?.direction === 'outbound' ? 'outbound' : 'inbound';
          const createdAt = data?.created_at || new Date().toISOString();
          const content =
            typeof data?.content === 'string'
              ? data.content
              : typeof data?.text === 'string'
                ? data.text
                : '';

          if (convId && content) {
            const isBot = Boolean(data?.is_bot_reply || data?.sender?.type === 'bot');
            const normalizedMsg: NormalizedMessage = {
              id: msgId,
              conversation_id: convId,
              channel,
              direction,
              content,
              media: Array.isArray(data?.media) ? data.media : [],
              sender: {
                name:
                  data?.sender?.name ||
                  data?.sender_name ||
                  (direction === 'outbound' ? (isBot ? 'AI Bot' : 'Agent') : 'Contact'),
                type:
                  data?.sender?.type ||
                  (direction === 'outbound' ? (isBot ? 'bot' : 'agent') : 'contact'),
              },
              is_internal_note: Boolean(data?.is_internal_note),
              is_bot_reply: isBot,
              status: data?.status || (direction === 'outbound' ? 'sent' : 'delivered'),
              created_at: createdAt,
            };

            const candidateKeys = [convId, `conv_${convId}`];
            const patchedDetails = appendMessageToDetailsCache(qc, candidateKeys, normalizedMsg);
            const open = isConversationOpen(candidateKeys);
            const patchedList = updateUnifiedConversationsList(qc, candidateKeys, {
              lastMessage: { content, created_at: createdAt, direction },
              incrementUnread: direction === 'inbound' && !open,
            });

            if (!patchedList) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
            if (!patchedDetails) {
              qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
            }
          } else {
            qc.invalidateQueries({ queryKey: ['conversations'] });
            qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
          }

          if (channel === 'instagram' || channel === 'facebook') {
            qc.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
            qc.invalidateQueries({
              queryKey: ['social', 'inbox', 'messages'],
              refetchType: 'active',
            });
          }
          return;
        }

        if (INBOX_EVENTS.has(eventName)) {
          const convId = String(data?.conversation_id || data?.conversationId || '');
          const isReadOnlyUpdate =
            eventName === 'conversation.updated' &&
            data?.unread_count === 0 &&
            !data?.last_message;

          if (convId) {
            const updatedList = updateUnifiedConversationsList(qc, [convId, `conv_${convId}`], {
              lastMessage: data?.last_message,
              unreadCount: typeof data?.unread_count === 'number' ? data.unread_count : undefined,
              assignedAgentId: data?.assigned_agent_id,
              assignedAgentName: data?.assigned_agent_name,
              botEnabled:
                typeof data?.bot_enabled === 'boolean' ? data.bot_enabled : undefined,
            });
            if (!updatedList && !isReadOnlyUpdate) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
          } else {
            qc.invalidateQueries({ queryKey: ['conversations'] });
          }

          if (!isReadOnlyUpdate && eventName !== 'conversation.updated') {
            qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
          }
          return;
        }

        if (SOCIAL_INBOX_EVENTS.has(eventName)) {
          const convId = String(data?.conversationDatabaseId || data?.conversation_id || '');
          const platform = String(data?.platform || 'instagram').toLowerCase();
          const channel: InboxChannel = platform.includes('facebook') ? 'facebook' : 'instagram';

          if (eventName === 'social.inbox.message' && convId) {
            const msgId = String(data?.messageId || data?.id || `soc_${Date.now()}`);
            const text = String(data?.text || data?.content || '');
            const createdAt = data?.createdAt || data?.created_at || new Date().toISOString();
            const isSelf = Boolean(data?.isSelf || data?.direction === 'outbound');
            const open = isConversationOpen([convId, `ig_inbox_${convId}`, `ig_conv_${convId}`]);

            const patchedSocialMsgs = appendSocialInboxMessageCache(qc, convId, {
              id: msgId,
              text,
              createdAt,
              isSelf,
              status: isSelf ? 'sent' : 'delivered',
            });

            const unifiedKeys = [`ig_inbox_${convId}`, `ig_conv_${convId}`, convId];
            const patchedUnifiedDetails = appendMessageToDetailsCache(qc, unifiedKeys, {
              id: msgId,
              conversation_id: `ig_inbox_${convId}`,
              channel,
              direction: isSelf ? 'outbound' : 'inbound',
              content: text,
              media: [],
              sender: {
                name: isSelf ? 'You' : data?.authorName || 'Contact',
                type: isSelf ? 'agent' : 'contact',
              },
              is_internal_note: false,
              status: isSelf ? 'sent' : 'delivered',
              created_at: createdAt,
            });

            const patchedSocialList = updateSocialConversationsCache(qc, convId, {
              text,
              createdAt,
              unread: !isSelf && !open,
              replied: isSelf ? true : undefined,
              bumpToTop: true,
            });

            const patchedUnifiedList = updateUnifiedConversationsList(qc, unifiedKeys, {
              lastMessage: {
                content: text,
                created_at: createdAt,
                direction: isSelf ? 'outbound' : 'inbound',
              },
              incrementUnread: !isSelf && !open,
            });

            if (!patchedSocialList) {
              qc.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
            }
            if (!patchedSocialMsgs) {
              qc.invalidateQueries({
                queryKey: ['social', 'inbox', 'messages'],
                refetchType: 'active',
              });
            }
            if (!patchedUnifiedList) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
            if (!patchedUnifiedDetails) {
              qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
            }
            return;
          }

          if (eventName === 'social.inbox.updated' && convId) {
            const patchedSocialList = updateSocialConversationsCache(qc, convId, {
              text: data?.lastText,
              createdAt: data?.createdAt,
              unread: typeof data?.unread === 'boolean' ? data.unread : undefined,
              replied: typeof data?.replied === 'boolean' ? data.replied : undefined,
              bumpToTop: Boolean(data?.lastText),
            });
            const patchedUnifiedList = updateUnifiedConversationsList(
              qc,
              [`ig_inbox_${convId}`, `ig_conv_${convId}`, convId],
              {
                unreadCount: data?.unread === false ? 0 : undefined,
                lastMessage: data?.lastText
                  ? {
                      content: data.lastText,
                      created_at: data?.createdAt || new Date().toISOString(),
                      direction: data?.replied ? 'outbound' : 'inbound',
                    }
                  : undefined,
              }
            );
            if (!patchedSocialList) {
              qc.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
            }
            if (!patchedUnifiedList) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
            return;
          }

          qc.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
          qc.invalidateQueries({
            queryKey: ['social', 'inbox', 'messages'],
            refetchType: 'active',
          });
          qc.invalidateQueries({ queryKey: ['conversations'] });
          qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
        }
      } catch (_) {}
    };

    ws.onerror = (err: any) => {
      if (__DEV__) {
        console.warn('[InboxWS] Socket error:', err?.message || 'connection error');
      }
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.close();
        } catch (_) {}
      }
    };

    ws.onclose = (ev: any) => {
      if (__DEV__) {
        console.log(`[InboxWS] Closed (code=${ev?.code}, reason=${ev?.reason || 'none'})`);
      }
      if (sharedSocket === ws) {
        sharedSocket = null;
      }
      notifyConnectionListeners();
      if (subscriberCount > 0) {
        scheduleSharedReconnect();
      }
    };
  } catch (_) {
    scheduleSharedReconnect();
  }
}

export function useInboxWebSocket(activeConversationId?: string) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isConnected, setIsConnected] = useState(
    () => sharedSocket?.readyState === WebSocket.OPEN
  );

  useEffect(() => {
    if (!activeConversationId) return;
    const key = String(activeConversationId);
    activeConversationCounts.set(key, (activeConversationCounts.get(key) || 0) + 1);
    return () => {
      const next = (activeConversationCounts.get(key) || 1) - 1;
      if (next <= 0) {
        activeConversationCounts.delete(key);
      } else {
        activeConversationCounts.set(key, next);
      }
    };
  }, [activeConversationId]);

  useEffect(() => {
    connectionListeners.add(setIsConnected);
    setIsConnected(sharedSocket?.readyState === WebSocket.OPEN);

    activeQueryClient = queryClient;

    if (!isAuthenticated) {
      if (subscriberCount === 0) {
        teardownSharedWebSocket();
      }
      return () => {
        connectionListeners.delete(setIsConnected);
      };
    }

    subscriberCount += 1;

    if (!appStateSubscription) {
      appStateSubscription = AppState.addEventListener(
        'change',
        (nextState: AppStateStatus) => {
          if (nextState === 'active' && subscriberCount > 0) {
            const readyState = sharedSocket?.readyState;
            if (
              readyState !== WebSocket.OPEN &&
              readyState !== WebSocket.CONNECTING
            ) {
              sharedRetryCount = 0;
              clearSharedRetryTimer();
              void initSharedWebSocket();
            }
          }
        }
      );
    }

    void initSharedWebSocket();

    return () => {
      connectionListeners.delete(setIsConnected);
      subscriberCount = Math.max(0, subscriberCount - 1);
      if (subscriberCount === 0) {
        teardownSharedWebSocket();
      }
    };
  }, [isAuthenticated, queryClient]);

  return { isConnected };
}
