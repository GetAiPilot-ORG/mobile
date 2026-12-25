import { WebSocket } from 'ws';
import { NotificationService } from './notification.service.js';
import { SessionSecurityService } from './session-security.service.js';

export interface RealtimeEvent {
  event:
    | 'connected'
    | 'pong'
    | 'message.created'
    | 'message.status'
    | 'conversation.updated'
    | 'conversation.assigned'
    | 'conversation.bot_toggled'
    | 'lead.created'
    | 'lead.updated'
    | 'deal.created'
    | 'deal.updated'
    | 'task.created'
    | 'task.updated'
    | 'activity.created'
    | 'team.member.created'
    | 'call.started'
    | 'call.completed'
    | 'payment.failed'
    | 'notification.created'
    | 'whatsapp.connection.updated'
    | 'whatsapp.template.updated'
    | 'whatsapp.broadcast.created'
    | 'whatsapp.broadcast.updated'
    | 'whatsapp.broadcast.completed'
    | 'whatsapp.credits.updated'
    | 'social.inbox.message'
    | 'social.inbox.updated'
    | string;
  data: any;
  organizationId: string;
  timestamp: string;
}

export interface RegisterConnectionOptions {
  userId?: string;
  sessionId?: string;
  tokenExpiresAtMs?: number;
  deviceSession?: boolean;
  validateSession?: () => Promise<boolean>;
}

const HEARTBEAT_INTERVAL_MS = 20_000;
const DEVICE_CHECK_INTERVAL_MS = 60_000;
const MAX_BUFFERED_BYTES = 1_048_576;
const WS_ONLY_EVENTS = new Set(['connected', 'pong', 'message.status']);

type Registration = {
  organizationId: string;
  userId?: string;
  sessionId?: string;
  rooms: string[];
  markAlive: () => void;
  closeWithReason: (code: number, reason: string) => void;
  disconnect: () => void;
};

export class WebSocketService {
  private static rooms = new Map<string, Set<WebSocket>>();
  private static registrations = new Map<WebSocket, Registration>();

  private static addToRoom(room: string, socket: WebSocket) {
    let set = this.rooms.get(room);
    if (!set) {
      set = new Set<WebSocket>();
      this.rooms.set(room, set);
    }
    set.add(socket);
  }

  private static removeFromRoom(room: string, socket: WebSocket) {
    const set = this.rooms.get(room);
    if (!set) return;
    set.delete(socket);
    if (set.size === 0) {
      this.rooms.delete(room);
    }
  }

  /**
   * Registers one authenticated physical socket across both organization (`org:<id>`)
   * and user (`user:<id>`) routing rooms with a single heartbeat timer.
   */
  public static registerConnection(
    organizationId: string,
    socket: WebSocket,
    options: RegisterConnectionOptions = {}
  ) {
    const existing = this.registrations.get(socket);
    if (existing) {
      if (existing.organizationId !== organizationId) {
        existing.closeWithReason(1008, 'Organization mismatch');
      }
      return;
    }

    if (!organizationId || socket.readyState !== WebSocket.OPEN) return;

    const rooms: string[] = [`org:${organizationId}`];
    if (options.userId) {
      rooms.push(`user:${options.userId}`);
    }
    for (const room of rooms) {
      this.addToRoom(room, socket);
    }

    let alive = true;
    let cleaned = false;
    let lastDeviceCheckAt = Date.now();
    let heartbeat: ReturnType<typeof setInterval> | undefined;

    const onPong = () => {
      alive = true;
    };

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (heartbeat !== undefined) clearInterval(heartbeat);
      socket.off('pong', onPong);
      this.registrations.delete(socket);
      for (const room of rooms) {
        this.removeFromRoom(room, socket);
      }
    };

    const closeWithReason = (code: number, reason: string) => {
      if (cleaned) return;
      cleanup();
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        try {
          socket.close(code, reason);
        } catch {
          try {
            socket.terminate();
          } catch {}
        }
      }
    };

    const disconnect = () => {
      if (cleaned) return;
      cleanup();
      if (socket.readyState !== WebSocket.CLOSED) {
        try {
          socket.terminate();
        } catch {
          // Transport may already be closed.
        }
      }
    };

    this.registrations.set(socket, {
      organizationId,
      userId: options.userId,
      sessionId: options.sessionId,
      rooms,
      markAlive: onPong,
      closeWithReason,
      disconnect,
    });

    socket.on('pong', onPong);
    socket.once('close', cleanup);
    socket.on('error', disconnect);

    heartbeat = setInterval(() => {
      if (socket.readyState !== WebSocket.OPEN) {
        disconnect();
        return;
      }

      if (options.tokenExpiresAtMs && Date.now() >= options.tokenExpiresAtMs) {
        closeWithReason(1008, 'Token expired');
        return;
      }

      if (options.sessionId && SessionSecurityService.isSessionRevoked(options.sessionId)) {
        closeWithReason(1008, 'Session revoked');
        return;
      }

      if (!alive) {
        disconnect();
        return;
      }

      if (
        options.deviceSession &&
        options.validateSession &&
        Date.now() - lastDeviceCheckAt >= DEVICE_CHECK_INTERVAL_MS
      ) {
        lastDeviceCheckAt = Date.now();
        void options
          .validateSession()
          .then((active) => {
            if (!active) closeWithReason(1008, 'Session revoked');
          })
          .catch(() => {
            // Do not terminate on transient lookup hiccups; next tick retries.
          });
      }

      alive = false;
      try {
        socket.ping();
      } catch {
        disconnect();
      }
    }, HEARTBEAT_INTERVAL_MS);

    heartbeat.unref?.();
  }

  public static markSocketAlive(socket: WebSocket) {
    this.registrations.get(socket)?.markAlive();
  }

  public static disconnectSession(sessionId?: string, reason = 'Session revoked'): number {
    if (!sessionId) return 0;
    let closed = 0;
    for (const reg of [...this.registrations.values()]) {
      if (reg.sessionId === sessionId) {
        reg.closeWithReason(1008, reason);
        closed += 1;
      }
    }
    return closed;
  }

  public static getConnectionCount(targetId?: string): number {
    if (targetId) {
      const unique = new Set<WebSocket>();
      for (const room of [`org:${targetId}`, `user:${targetId}`]) {
        const set = this.rooms.get(room);
        if (!set) continue;
        for (const ws of set) {
          if (ws.readyState === WebSocket.OPEN) unique.add(ws);
        }
      }
      return unique.size;
    }

    let count = 0;
    for (const socket of this.registrations.keys()) {
      if (socket.readyState === WebSocket.OPEN) count++;
    }
    return count;
  }

  private static sendEnvelope(
    sockets: Set<WebSocket>,
    envelope: RealtimeEvent
  ) {
    if (sockets.size === 0) return;
    let payload: string | undefined;
    try {
      payload = JSON.stringify(envelope);
    } catch {
      console.warn('[WebSocketService] Unable to serialize realtime event:', envelope.event);
      return;
    }

    const byteLen = Buffer.byteLength(payload, 'utf8');
    for (const socket of sockets) {
      const disconnect = this.registrations.get(socket)?.disconnect;
      if (
        socket.readyState !== WebSocket.OPEN ||
        socket.bufferedAmount + byteLen > MAX_BUFFERED_BYTES
      ) {
        disconnect?.();
        continue;
      }
      try {
        socket.send(payload, (error) => {
          if (error) disconnect?.();
        });
      } catch {
        disconnect?.();
      }
    }
  }

  public static broadcast(organizationId: string, eventOrPayload: any, data?: any) {
    if (typeof eventOrPayload === 'string') {
      this.broadcastToOrg(organizationId, eventOrPayload, data);
      return;
    }

    if (eventOrPayload && typeof eventOrPayload === 'object') {
      const event = eventOrPayload.event || eventOrPayload.type;
      if (typeof event === 'string' && event) {
        const body = Object.prototype.hasOwnProperty.call(eventOrPayload, 'data')
          ? eventOrPayload.data
          : eventOrPayload;
        this.broadcastToOrg(organizationId, event, body);
        return;
      }
    }

    this.broadcastToOrg(organizationId, 'conversation.updated', eventOrPayload);
  }

  public static broadcastToUser(
    userId: string,
    event: RealtimeEvent['event'],
    data: any,
    organizationId?: string
  ) {
    if (!userId) return;
    const sockets = new Set<WebSocket>(this.rooms.get(`user:${userId}`) || []);
    if (sockets.size > 0) {
      this.sendEnvelope(sockets, {
        event,
        data,
        organizationId: organizationId || userId,
        timestamp: new Date().toISOString(),
      });
    }
  }

  public static broadcastToOrg(
    organizationId: string,
    event: RealtimeEvent['event'],
    data: any
  ) {
    if (!organizationId) return;

    const uniqueSockets = new Set<WebSocket>();
    for (const room of [`org:${organizationId}`, `user:${organizationId}`]) {
      const set = this.rooms.get(room);
      if (!set) continue;
      for (const socket of set) {
        uniqueSockets.add(socket);
      }
    }

    if (uniqueSockets.size > 0) {
      this.sendEnvelope(uniqueSockets, {
        event,
        data,
        organizationId,
        timestamp: new Date().toISOString(),
      });
    }

    if (WS_ONLY_EVENTS.has(event)) {
      return;
    }

    // Push delivery is independent of active foreground WebSockets.
    void Promise.resolve()
      .then(() => NotificationService.dispatchOrgEventNotification(organizationId, event, data))
      .catch((err) => {
        console.warn(
          `[WebSocketService] Push notification dispatch notice (${event}):`,
          err?.message || err
        );
      });
  }
}
