import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { apiClient } from '../../../core/api/client';
import { authStorage } from '../../../core/storage/authStorage';
import { useAuthStore } from '../../../core/store/authStore';
import { supabase } from '../../../lib/supabase';
import { InboxChannel, NormalizedConversation, NormalizedMessage } from '../types';

const INITIAL_RETRY_MS = 1_000;
const MAX_RETRY_MS = 15_000;
const AUTH_RETRY_DELAY_MS = 30_000;
const CONNECT_TIMEOUT_MS = 15_000;
const CLIENT_PING_INTERVAL_MS = 25_000;
const CLIENT_PONG_TIMEOUT_MS = 10_000;
const EVENT_DEDUPE_TTL_MS = 5 * 60_000;
const MAX_SEEN_EVENTS = 2_000;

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

const WHATSAPP_BROADCAST_EVENTS = new Set([
  'whatsapp.broadcast.created',
  'whatsapp.broadcast.updated',
  'whatsapp.broadcast.completed',
]);

const CRM_EVENTS = new Set([
  'lead.created',
  'lead.updated',
  'deal.created',
  'deal.updated',
  'task.created',
  'task.updated',
  'activity.created',
]);

const VOICE_EVENTS = new Set(['call.started', 'call.completed']);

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

// Single shared WebSocket manager across tabs and stacked screens.
let sharedSocket: WebSocket | null = null;
let sharedAuthenticated = false;
let sharedRetryTimer: ReturnType<typeof setTimeout> | null = null;
let sharedConnectTimer: ReturnType<typeof setTimeout> | null = null;
let sharedPingTimer: ReturnType<typeof setInterval> | null = null;
let sharedPongTimer: ReturnType<typeof setTimeout> | null = null;
let sharedRetryCount = 0;
let consecutiveAuthRejections = 0;
let lastServerActivityAt = 0;
let connectionGeneration = 0;
let activeConnectAttempt: object | null = null;
let hasConnectedInSession = false;
let activeQueryClient: QueryClient | null = null;
let activeSessionKey = '';
let activeOrganizationId = '';
let subscriberCount = 0;
let isNetworkOnline = true;
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;
let netInfoSubscription: (() => void) | null = null;
let webOnlineHandler: (() => void) | null = null;
let webOfflineHandler: (() => void) | null = null;
const connectionListeners = new Set<(connected: boolean) => void>();
const activeConversationCounts = new Map<string, number>();
const recentMessageEvents = new Map<string, number>();

function rememberMessageEvent(key: string): boolean {
  const now = Date.now();
  const previous = recentMessageEvents.get(key);
  if (previous !== undefined && now - previous < EVENT_DEDUPE_TTL_MS) return false;
  recentMessageEvents.delete(key);
  recentMessageEvents.set(key, now);
  for (const [oldKey, time] of recentMessageEvents) {
    if (now - time < EVENT_DEDUPE_TTL_MS && recentMessageEvents.size <= MAX_SEEN_EVENTS) break;
    recentMessageEvents.delete(oldKey);
  }
  return true;
}

function canConnectInForeground(): boolean {
  return (
    Platform.OS === 'web' ||
    (AppState.currentState !== 'background' && AppState.currentState !== 'inactive')
  );
}

function canConnectNow(): boolean {
  return isNetworkOnline && canConnectInForeground();
}

function unifiedConversationKeys(convId: string): string[] {
  const rawId = convId.replace(/^conv_/, '');
  return [...new Set([convId, rawId, `conv_${rawId}`])];
}

function invalidateConversationDetails(qc: QueryClient, ids: string[]) {
  for (const id of new Set(ids.filter(Boolean))) {
    void qc.invalidateQueries({
      queryKey: ['conversation_details', id],
      exact: true,
      refetchType: 'active',
    });
  }
}

function resyncActiveInboxQueries() {
  const qc = activeQueryClient;
  if (!qc) return;
  for (const queryKey of [
    ['conversations'],
    ['conversation_details'],
    ['social', 'inbox', 'conversations'],
    ['social', 'inbox', 'messages'],
    ['whatsapp_broadcasts'],
    ['whatsapp_templates'],
    ['inbox_templates'],
    ['whatsapp_overview'],
    ['whatsapp_credits'],
  ]) {
    void qc.invalidateQueries({ queryKey, refetchType: 'active' });
  }
}

function isConversationOpen(candidateIds: (string | undefined | null)[]): boolean {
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
      if (list.some((m) => String(m.id) === String(incoming.id))) {
        return {
          ...old,
          messages: list.map((m) =>
            String(m.id) === String(incoming.id) ? { ...m, ...incoming } : m
          ),
        };
      }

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

      const nextList = [...list, { ...incoming, conversation_id: key }].sort(
        (a, b) =>
          (new Date(a.created_at).getTime() || 0) -
          (new Date(b.created_at).getTime() || 0)
      );
      return {
        ...old,
        messages: nextList,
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

    return [...prev, msg].sort(
      (a, b) =>
        (new Date(a?.createdAt || 0).getTime() || 0) -
        (new Date(b?.createdAt || 0).getTime() || 0)
    );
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
  const connected =
    sharedSocket?.readyState === WebSocket.OPEN && sharedAuthenticated === true;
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

function clearSharedConnectTimer() {
  if (sharedConnectTimer) {
    clearTimeout(sharedConnectTimer);
    sharedConnectTimer = null;
  }
}

function clearHeartbeatTimers() {
  if (sharedPingTimer) {
    clearInterval(sharedPingTimer);
    sharedPingTimer = null;
  }
  if (sharedPongTimer) {
    clearTimeout(sharedPongTimer);
    sharedPongTimer = null;
  }
}

function startClientHeartbeat(ws: WebSocket) {
  clearHeartbeatTimers();
  lastServerActivityAt = Date.now();
  sharedPingTimer = setInterval(() => {
    if (sharedSocket !== ws || !sharedAuthenticated || ws.readyState !== WebSocket.OPEN) {
      clearHeartbeatTimers();
      return;
    }
    if (Date.now() - lastServerActivityAt < CLIENT_PING_INTERVAL_MS) {
      return;
    }
    try {
      ws.send(JSON.stringify({ event: 'ping' }));
    } catch {
      retireSharedSocket(ws);
      return;
    }
    if (sharedPongTimer) clearTimeout(sharedPongTimer);
    sharedPongTimer = setTimeout(() => {
      if (sharedSocket === ws && Date.now() - lastServerActivityAt >= CLIENT_PING_INTERVAL_MS) {
        if (__DEV__) console.warn('[InboxWS] Heartbeat pong timed out');
        retireSharedSocket(ws);
      }
    }, CLIENT_PONG_TIMEOUT_MS);
  }, CLIENT_PING_INTERVAL_MS);
}

function detachSocket(ws: WebSocket) {
  ws.onopen = null;
  ws.onmessage = null;
  ws.onerror = null;
  ws.onclose = null;
}

function closeSocket(ws: WebSocket) {
  if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
    try {
      ws.close();
    } catch {}
  }
}

function removePlatformListeners() {
  appStateSubscription?.remove();
  appStateSubscription = null;
  netInfoSubscription?.();
  netInfoSubscription = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (webOnlineHandler) window.removeEventListener('online', webOnlineHandler);
    if (webOfflineHandler) window.removeEventListener('offline', webOfflineHandler);
  }
  webOnlineHandler = null;
  webOfflineHandler = null;
}

function teardownSharedWebSocket(options: { keepListeners?: boolean } = {}) {
  connectionGeneration += 1;
  activeConnectAttempt = null;
  sharedAuthenticated = false;
  clearSharedRetryTimer();
  clearSharedConnectTimer();
  clearHeartbeatTimers();
  sharedRetryCount = 0;
  consecutiveAuthRejections = 0;
  hasConnectedInSession = false;
  recentMessageEvents.clear();
  if (!options.keepListeners) {
    removePlatformListeners();
    activeQueryClient = null;
  }
  const ws = sharedSocket;
  sharedSocket = null;
  if (ws) {
    detachSocket(ws);
    closeSocket(ws);
  }
  notifyConnectionListeners();
}

export function resetSharedInboxWebSocket() {
  activeSessionKey = '';
  activeOrganizationId = '';
  activeConversationCounts.clear();
  teardownSharedWebSocket();
}

function scheduleSharedReconnect(overrideDelayMs?: number) {
  if (subscriberCount <= 0 || sharedRetryTimer || !canConnectNow()) return;
  const baseDelay =
    overrideDelayMs ??
    Math.min(MAX_RETRY_MS, INITIAL_RETRY_MS * Math.pow(2, sharedRetryCount));
  const delay = Math.min(
    overrideDelayMs ? overrideDelayMs : MAX_RETRY_MS,
    Math.round(baseDelay * (0.9 + Math.random() * 0.2))
  );
  if (overrideDelayMs === undefined) {
    sharedRetryCount += 1;
  }
  sharedRetryTimer = setTimeout(() => {
    sharedRetryTimer = null;
    if (subscriberCount > 0 && canConnectNow()) void initSharedWebSocket();
  }, delay);
}

function retireSharedSocket(ws: WebSocket, retryDelayMs?: number) {
  if (sharedSocket !== ws) return;
  sharedSocket = null;
  sharedAuthenticated = false;
  clearSharedConnectTimer();
  clearHeartbeatTimers();
  detachSocket(ws);
  closeSocket(ws);
  notifyConnectionListeners();
  scheduleSharedReconnect(retryDelayMs);
}

async function resolveValidAuthToken(forceRefresh = false): Promise<string | null> {
  let token = forceRefresh ? null : await authStorage.getAccessToken().catch(() => null);
  if (!isTokenUnexpired(token)) {
    try {
      await apiClient.get('/mobile/v1/user/push-status').catch(() => null);
      token = await authStorage.getAccessToken().catch(() => null);
    } catch {}
  }
  if (!isTokenUnexpired(token)) {
    try {
      const { data } = await supabase.auth.getSession();
      const sbToken = data?.session?.access_token;
      if (!forceRefresh && isTokenUnexpired(sbToken)) {
        token = sbToken || null;
      } else if (data?.session?.refresh_token) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        token = refreshed?.session?.access_token || null;
      }
    } catch {}
  }
  return token && isTokenUnexpired(token) ? token : null;
}

async function initSharedWebSocket() {
  if (subscriberCount <= 0 || !canConnectNow() || activeConnectAttempt) return;

  if (sharedSocket) {
    if (
      sharedSocket.readyState === WebSocket.OPEN ||
      sharedSocket.readyState === WebSocket.CONNECTING
    ) {
      return;
    }
    retireSharedSocket(sharedSocket);
  }

  const generation = connectionGeneration;
  const attempt = {};
  activeConnectAttempt = attempt;
  clearSharedRetryTimer();
  let retryDelayMs: number | undefined;
  let shouldRetry = false;
  const isCurrentAttempt = () =>
    generation === connectionGeneration &&
    activeConnectAttempt === attempt &&
    subscriberCount > 0;

  try {
    const token = await resolveValidAuthToken(consecutiveAuthRejections > 0);
    if (!isCurrentAttempt() || !canConnectNow()) return;
    if (!token) {
      shouldRetry = true;
      if (consecutiveAuthRejections > 0) retryDelayMs = AUTH_RETRY_DELAY_MS;
      return;
    }

    const baseUrl = apiClient.getBaseUrl().replace(/\/+$/, '');
    const wsProtocol = baseUrl.startsWith('https') ? 'wss' : 'ws';
    const host = baseUrl.replace(/^https?:\/\//, '');
    const wsUrl = `${wsProtocol}://${host}/mobile/v1/realtime?token=${encodeURIComponent(token)}`;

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
    sharedAuthenticated = false;
    sharedConnectTimer = setTimeout(() => {
      if (sharedSocket === ws && !sharedAuthenticated) {
        if (__DEV__) console.warn('[InboxWS] Authentication handshake timed out');
        retireSharedSocket(ws);
      }
    }, CONNECT_TIMEOUT_MS);

    ws.onopen = () => {
      if (sharedSocket !== ws || generation !== connectionGeneration || subscriberCount <= 0) {
        closeSocket(ws);
        return;
      }
      if (__DEV__) console.log('[InboxWS] Transport open, awaiting server connected event');
      notifyConnectionListeners();
    };

    ws.onmessage = (event) => {
      if (sharedSocket !== ws || generation !== connectionGeneration || subscriberCount <= 0) return;
      lastServerActivityAt = Date.now();
      if (sharedPongTimer) {
        clearTimeout(sharedPongTimer);
        sharedPongTimer = null;
      }

      const qc = activeQueryClient;
      try {
        const payload = JSON.parse(event.data);
        const eventName = payload?.event;
        if (typeof eventName !== 'string' || !eventName) return;

        const body = payload?.data;
        const data =
          body &&
          typeof body === 'object' &&
          (body.event === eventName || body.type === eventName) &&
          Object.prototype.hasOwnProperty.call(body, 'data')
            ? body.data ?? {}
            : body ?? {};

        if (eventName === 'connected') {
          sharedAuthenticated = true;
          consecutiveAuthRejections = 0;
          sharedRetryCount = 0;
          clearSharedConnectTimer();
          clearSharedRetryTimer();
          if (payload?.organizationId) {
            activeOrganizationId = String(payload.organizationId);
          }
          startClientHeartbeat(ws);
          const isReconnect = hasConnectedInSession;
          hasConnectedInSession = true;
          if (__DEV__) console.log('[InboxWS] Authenticated connected');
          notifyConnectionListeners();
          if (isReconnect) {
            resyncActiveInboxQueries();
          }
          return;
        }

        if (eventName === 'pong') {
          return;
        }

        if (!sharedAuthenticated) {
          return;
        }

        if (
          payload?.organizationId &&
          activeOrganizationId &&
          String(payload.organizationId) !== activeOrganizationId
        ) {
          return;
        }

        if (!qc) return;
        if (__DEV__) {
          console.log(`[InboxWS] Event received: ${eventName}`);
        }

        if (eventName === 'message.status') {
          const msgId = String(data?.id || data?.message_id || data?.messageId || '');
          const convId = String(data?.conversation_id || data?.conversationId || '');
          const nextStatus = data?.status;
          if (!msgId || !convId || !nextStatus) return;

          for (const key of unifiedConversationKeys(convId)) {
            qc.setQueryData(['conversation_details', key], (old: any) => {
              if (!old?.messages) return old;
              return {
                ...old,
                messages: old.messages.map((m: NormalizedMessage) =>
                  String(m.id) === msgId ? { ...m, status: nextStatus } : m
                ),
              };
            });
          }
          return;
        }

        if (eventName === 'message.created') {
          const convId = String(data?.conversation_id || data?.conversationId || '');
          const msgId = String(data?.id || data?.message_id || data?.messageId || '');
          const channel = String(data?.channel || 'whatsapp').toLowerCase() as InboxChannel;
          const direction = data?.direction === 'outbound' ? 'outbound' : 'inbound';
          const createdAt = data?.created_at || new Date().toISOString();
          const content =
            typeof data?.content === 'string'
              ? data.content
              : typeof data?.text === 'string'
                ? data.text
                : typeof data?.text_body === 'string'
                  ? data.text_body
                  : typeof data?.content?.text === 'string'
                    ? data.content.text
                    : typeof data?.content?.body === 'string'
                      ? data.content.body
                      : '';
          const media = Array.isArray(data?.media) ? data.media : [];

          if (convId && msgId && (content || media.length > 0)) {
            const dedupeKey = JSON.stringify([
              payload?.organizationId,
              eventName,
              channel,
              convId.replace(/^conv_/, ''),
              msgId,
            ]);
            if (!rememberMessageEvent(dedupeKey)) return;
            const isBot = Boolean(data?.is_bot_reply || data?.sender?.type === 'bot');
            const normalizedMsg: NormalizedMessage = {
              id: msgId,
              conversation_id: convId,
              channel,
              direction,
              content,
              media,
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

            const candidateKeys = unifiedConversationKeys(convId);
            const patchedDetails = appendMessageToDetailsCache(qc, candidateKeys, normalizedMsg);
            const open = isConversationOpen(candidateKeys);
            const patchedList = updateUnifiedConversationsList(qc, candidateKeys, {
              lastMessage: { content, created_at: createdAt, direction },
              incrementUnread: direction === 'inbound' && !open,
            });

            if (!patchedList) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
            if (!patchedDetails || open) {
              invalidateConversationDetails(qc, candidateKeys);
            }
          } else {
            qc.invalidateQueries({ queryKey: ['conversations'] });
            if (convId) invalidateConversationDetails(qc, unifiedConversationKeys(convId));
            else qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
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
            const candidateKeys = unifiedConversationKeys(convId);
            const updatedList = updateUnifiedConversationsList(qc, candidateKeys, {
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
            if (convId) invalidateConversationDetails(qc, unifiedConversationKeys(convId));
            else qc.invalidateQueries({ queryKey: ['conversation_details'], refetchType: 'active' });
          }
          return;
        }

        if (SOCIAL_INBOX_EVENTS.has(eventName)) {
          const convId = String(data?.conversationDatabaseId || data?.conversation_id || '');
          const platform = String(data?.platform || 'instagram').toLowerCase();
          const channel: InboxChannel = platform.includes('facebook') ? 'facebook' : 'instagram';

          if (eventName === 'social.inbox.message' && convId) {
            const msgId = String(data?.messageId || data?.id || data?.message_id || '');
            if (!msgId) {
              qc.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
              qc.invalidateQueries({
                queryKey: ['social', 'inbox', 'messages', convId],
                exact: true,
                refetchType: 'active',
              });
              qc.invalidateQueries({ queryKey: ['conversations'] });
              invalidateConversationDetails(qc, [convId, `ig_inbox_${convId}`, `ig_conv_${convId}`]);
              return;
            }
            if (
              !rememberMessageEvent(
                JSON.stringify([payload?.organizationId, eventName, platform, convId, msgId])
              )
            ) {
              return;
            }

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
            if (!patchedSocialMsgs || open) {
              qc.invalidateQueries({
                queryKey: ['social', 'inbox', 'messages', convId],
                exact: true,
                refetchType: 'active',
              });
            }
            if (!patchedUnifiedList) {
              qc.invalidateQueries({ queryKey: ['conversations'] });
            }
            if (!patchedUnifiedDetails || open) {
              invalidateConversationDetails(qc, unifiedKeys);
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
          return;
        }

        if (WHATSAPP_BROADCAST_EVENTS.has(eventName)) {
          const bcId = data?.id;
          if (bcId) {
            const queries = qc.getQueriesData<any>({ queryKey: ['whatsapp_broadcasts'] });
            for (const [qKey, val] of queries) {
              if (!val || !Array.isArray(val.broadcasts)) continue;
              const idx = val.broadcasts.findIndex((b: any) => b.id === bcId);
              if (idx !== -1) {
                const nextList = [...val.broadcasts];
                nextList[idx] = { ...nextList[idx], ...data };
                qc.setQueryData(qKey, { ...val, broadcasts: nextList });
              } else if (eventName === 'whatsapp.broadcast.created') {
                qc.setQueryData(qKey, {
                  ...val,
                  broadcasts: [data, ...val.broadcasts],
                  total_count: (val.total_count || val.broadcasts.length) + 1,
                });
              }
            }
          }
          qc.invalidateQueries({ queryKey: ['whatsapp_broadcasts'] });
          return;
        }

        if (eventName === 'whatsapp.template.updated') {
          qc.invalidateQueries({ queryKey: ['whatsapp_templates'] });
          qc.invalidateQueries({ queryKey: ['inbox_templates'] });
          return;
        }

        if (eventName === 'whatsapp.credits.updated') {
          qc.invalidateQueries({ queryKey: ['whatsapp_overview'] });
          qc.invalidateQueries({ queryKey: ['whatsapp_credits'] });
          qc.invalidateQueries({ queryKey: ['whatsapp_usage'] });
          return;
        }

        if (eventName === 'whatsapp.connection.updated') {
          qc.invalidateQueries({ queryKey: ['whatsapp_status'] });
          qc.invalidateQueries({ queryKey: ['whatsapp_accounts'] });
          qc.invalidateQueries({ queryKey: ['whatsapp_overview'] });
          return;
        }

        if (CRM_EVENTS.has(eventName)) {
          qc.invalidateQueries({ queryKey: ['crm'] });
          qc.invalidateQueries({ queryKey: ['crm-dashboard'] });
          qc.invalidateQueries({ queryKey: ['team-activity'] });
          return;
        }

        if (VOICE_EVENTS.has(eventName)) {
          qc.invalidateQueries({ queryKey: ['voice'] });
          return;
        }

        if (eventName === 'team.member.created') {
          qc.invalidateQueries({ queryKey: ['inbox_team_members'] });
          qc.invalidateQueries({ queryKey: ['team_members'] });
          qc.invalidateQueries({ queryKey: ['crm'] });
          return;
        }

        if (eventName === 'notification.created') {
          qc.invalidateQueries({ queryKey: ['notifications'] });
        }
      } catch {
        if (__DEV__) console.warn('[InboxWS] Could not process realtime event');
      }
    };

    ws.onerror = () => {
      if (sharedSocket !== ws) return;
      if (__DEV__) console.warn('[InboxWS] Socket error');
      retireSharedSocket(ws);
    };

    ws.onclose = (ev: any) => {
      if (sharedSocket !== ws) return;
      const code = Number(ev?.code || 0);
      const reason = String(ev?.reason || '');
      if (__DEV__) console.log(`[InboxWS] Closed (code=${code})`);

      const wasAuthenticated = sharedAuthenticated;
      let delayOverride: number | undefined;

      if (code === 1008 || code === 4401 || code === 4403) {
        consecutiveAuthRejections += 1;
        if (reason.toLowerCase().includes('revoked')) {
          delayOverride = AUTH_RETRY_DELAY_MS;
        } else if (consecutiveAuthRejections >= 3) {
          delayOverride = AUTH_RETRY_DELAY_MS;
        }
      } else if (wasAuthenticated) {
        consecutiveAuthRejections = 0;
      }

      retireSharedSocket(ws, delayOverride);
    };
  } catch {
    if (__DEV__) console.warn('[InboxWS] Connection initialization failed');
    shouldRetry = true;
  } finally {
    if (activeConnectAttempt === attempt) {
      activeConnectAttempt = null;
      if (shouldRetry && generation === connectionGeneration) {
        scheduleSharedReconnect(retryDelayMs);
      }
    }
  }
}

function subscribeConnectionState(listener: () => void): () => void {
  const wrapped = () => listener();
  connectionListeners.add(wrapped);
  return () => {
    connectionListeners.delete(wrapped);
  };
}

function getConnectionSnapshot(): boolean {
  return sharedSocket?.readyState === WebSocket.OPEN && sharedAuthenticated === true;
}

export function useInboxWebSocket(activeConversationId?: string) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id || '');
  const organizationId = useAuthStore((s) => s.user?.organizationId || '');
  const sessionKey = isAuthenticated && userId ? `${userId}:${organizationId}` : '';

  const socketConnected = useSyncExternalStore(
    subscribeConnectionState,
    getConnectionSnapshot,
    () => false
  );

  useEffect(() => {
    if (!sessionKey || !activeConversationId) return;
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
  }, [activeConversationId, sessionKey]);

  useEffect(() => {
    if (!sessionKey) {
      if (activeSessionKey || subscriberCount === 0) {
        resetSharedInboxWebSocket();
      }
      return;
    }

    if (activeSessionKey && activeSessionKey !== sessionKey) {
      // User or active organization changed: tear down the previous socket cleanly.
      teardownSharedWebSocket({ keepListeners: true });
    }
    activeSessionKey = sessionKey;
    activeOrganizationId = organizationId;
    activeQueryClient = queryClient;

    subscriberCount += 1;

    if (!appStateSubscription) {
      appStateSubscription = AppState.addEventListener(
        'change',
        (nextState: AppStateStatus) => {
          if (subscriberCount <= 0) return;
          if (nextState === 'background') {
            return;
          }
          if (nextState === 'active' && canConnectNow()) {
            const readyState = sharedSocket?.readyState;
            if (readyState === WebSocket.OPEN && sharedAuthenticated) {
              resyncActiveInboxQueries();
            } else if (readyState !== WebSocket.CONNECTING) {
              sharedRetryCount = 0;
              clearSharedRetryTimer();
              void initSharedWebSocket();
            }
          }
        }
      );
    }

    if (!netInfoSubscription && Platform.OS !== 'web') {
      netInfoSubscription = NetInfo.addEventListener((state: NetInfoState) => {
        const nextOnline = state.isConnected === true && state.isInternetReachable !== false;
        const wasOnline = isNetworkOnline;
        isNetworkOnline = nextOnline;
        if (!nextOnline) {
          clearSharedRetryTimer();
          return;
        }
        if (!wasOnline && nextOnline && subscriberCount > 0 && canConnectNow()) {
          if (sharedSocket?.readyState === WebSocket.OPEN && sharedAuthenticated) {
            resyncActiveInboxQueries();
          } else {
            sharedRetryCount = 0;
            clearSharedRetryTimer();
            void initSharedWebSocket();
          }
        }
      });
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined' && !webOnlineHandler) {
      isNetworkOnline = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
      webOnlineHandler = () => {
        isNetworkOnline = true;
        if (subscriberCount > 0 && canConnectInForeground()) {
          if (sharedSocket?.readyState === WebSocket.OPEN && sharedAuthenticated) {
            resyncActiveInboxQueries();
          } else {
            sharedRetryCount = 0;
            clearSharedRetryTimer();
            void initSharedWebSocket();
          }
        }
      };
      webOfflineHandler = () => {
        isNetworkOnline = false;
        clearSharedRetryTimer();
      };
      window.addEventListener('online', webOnlineHandler);
      window.addEventListener('offline', webOfflineHandler);
    }

    void initSharedWebSocket();

    return () => {
      subscriberCount = Math.max(0, subscriberCount - 1);
      if (subscriberCount === 0) {
        teardownSharedWebSocket();
      }
    };
  }, [sessionKey, organizationId, queryClient]);

  return { isConnected: Boolean(sessionKey) && socketConnected };
}
