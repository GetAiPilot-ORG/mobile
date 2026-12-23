import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { apiClient } from '../../../core/api/client';
import { authStorage } from '../../../core/storage/authStorage';
import { useAuthStore } from '../../../core/store/authStore';
import { supabase } from '../../../lib/supabase';

const INITIAL_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

const INBOX_EVENTS = new Set([
  'message.created',
  'conversation.updated',
  'conversation.assigned',
  'conversation.bot_toggled',
]);

const SOCIAL_INBOX_EVENTS = new Set([
  'social.inbox.message',
  'social.inbox.updated',
]);

export function useInboxWebSocket(activeConversationId?: string) {
  const queryClient = useQueryClient();
  const socketRef = useRef<WebSocket | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    let isMounted = true;

    const clearRetryTimer = () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };

    const scheduleReconnect = () => {
      if (!isMounted || retryTimerRef.current) return;
      const delay = Math.min(
        MAX_RETRY_MS,
        INITIAL_RETRY_MS * Math.pow(2, retryCountRef.current)
      );
      retryCountRef.current += 1;
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        if (isMounted) {
          initWebSocket();
        }
      }, delay);
    };

    async function initWebSocket() {
      const existing = socketRef.current;
      if (
        existing &&
        (existing.readyState === WebSocket.OPEN ||
          existing.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      let token = await authStorage.getAccessToken();
      if (!token) {
        try {
          const { data } = await supabase.auth.getSession();
          token = data?.session?.access_token || null;
        } catch {}
      }
      if (!token || !isMounted) return;

      const baseUrl = apiClient.getBaseUrl().replace(/\/+$/, '');
      const wsProtocol = baseUrl.startsWith('https') ? 'wss' : 'ws';
      const host = baseUrl.replace(/^https?:\/\//, '');
      const wsUrl = `${wsProtocol}://${host}/mobile/v1/realtime?token=${encodeURIComponent(token)}`;

      try {
        const ws = new WebSocket(wsUrl);
        socketRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) {
            ws.close();
            return;
          }
          retryCountRef.current = 0;
          clearRetryTimer();
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const payload = JSON.parse(event.data);
            const eventName = payload?.event;
            if (!eventName) return;

            if (INBOX_EVENTS.has(eventName)) {
              const eventConversationId = payload?.data?.conversation_id;
              const targetId = activeConversationId || eventConversationId;

              if (targetId) {
                queryClient.invalidateQueries({
                  queryKey: ['conversation_details', targetId],
                });
              }
              queryClient.invalidateQueries({ queryKey: ['conversations'] });

              const channel = String(payload?.data?.channel || '').toLowerCase();
              if (channel === 'instagram' || channel === 'facebook') {
                queryClient.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
                if (targetId) {
                  queryClient.invalidateQueries({
                    queryKey: ['social', 'inbox', 'messages', targetId],
                  });
                }
              }
              return;
            }

            if (SOCIAL_INBOX_EVENTS.has(eventName)) {
              const socialConvId =
                payload?.data?.conversationDatabaseId ||
                payload?.data?.conversation_id ||
                payload?.data?.id;
              const targetId = activeConversationId || socialConvId;

              queryClient.invalidateQueries({ queryKey: ['social', 'inbox', 'conversations'] });
              if (targetId) {
                queryClient.invalidateQueries({
                  queryKey: ['social', 'inbox', 'messages', String(targetId)],
                });
              }
            }
          } catch (_) {}
        };

        ws.onerror = () => {
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            try {
              ws.close();
            } catch (_) {}
          }
        };

        ws.onclose = () => {
          if (socketRef.current === ws) {
            socketRef.current = null;
          }
          if (isMounted) {
            scheduleReconnect();
          }
        };
      } catch (_) {
        scheduleReconnect();
      }
    }

    initWebSocket();

    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active' && isMounted) {
          const readyState = socketRef.current?.readyState;
          if (
            readyState !== WebSocket.OPEN &&
            readyState !== WebSocket.CONNECTING
          ) {
            retryCountRef.current = 0;
            clearRetryTimer();
            initWebSocket();
          }
        }
      }
    );

    return () => {
      isMounted = false;
      appStateSub.remove();
      clearRetryTimer();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, activeConversationId, queryClient]);
}
