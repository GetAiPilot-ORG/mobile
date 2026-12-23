import { WebSocket } from 'ws';
import { NotificationService } from './notification.service.js';

export interface RealtimeEvent {
  event:
    | 'message.created'
    | 'conversation.updated'
    | 'lead.created'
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

export class WebSocketService {
  private static connections = new Map<string, Set<WebSocket>>();

  public static registerConnection(organizationId: string, socket: WebSocket) {
    if (!this.connections.has(organizationId)) {
      this.connections.set(organizationId, new Set());
    }
    this.connections.get(organizationId)?.add(socket);

    const cleanup = () => {
      clearInterval(heartbeat);
      this.connections.get(organizationId)?.delete(socket);
      if (this.connections.get(organizationId)?.size === 0) {
        this.connections.delete(organizationId);
      }
    };

    const heartbeat = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        try {
          socket.ping();
        } catch {
          cleanup();
        }
      } else {
        cleanup();
      }
    }, 20_000);

    socket.on('close', cleanup);
    socket.on('error', cleanup);
  }

  public static getConnectionCount(organizationId?: string): number {
    if (organizationId) {
      return this.connections.get(organizationId)?.size || 0;
    }
    const unique = new Set<WebSocket>();
    for (const set of this.connections.values()) {
      for (const ws of set) unique.add(ws);
    }
    return unique.size;
  }

  public static broadcast(organizationId: string, eventOrPayload: any, data?: any) {
    if (typeof eventOrPayload === 'string') {
      this.broadcastToOrg(organizationId, eventOrPayload, data);
    } else if (eventOrPayload && (eventOrPayload.event || eventOrPayload.type)) {
      this.broadcastToOrg(organizationId, eventOrPayload.event || eventOrPayload.type, eventOrPayload);
    } else {
      this.broadcastToOrg(organizationId, 'conversation.updated', eventOrPayload);
    }
  }

  public static broadcastToOrg(organizationId: string, event: RealtimeEvent['event'], data: any) {
    // 1. Deliver to open WebSocket clients (Foreground real-time stream)
    const orgSockets = this.connections.get(organizationId);
    if (orgSockets && orgSockets.size > 0) {
      const payload = JSON.stringify({
        event,
        data,
        organizationId,
        timestamp: new Date().toISOString(),
      });

      for (const socket of orgSockets) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(payload);
        }
      }
    }

    // 2. Dispatch high-priority Push Notification (covers Foreground, Background, and Kill/Terminated mode)
    NotificationService.dispatchOrgEventNotification(organizationId, event, data).catch((err) => {
      console.warn(`[WebSocketService] Push notification dispatch notice (${event}):`, err?.message || err);
    });
  }
}
