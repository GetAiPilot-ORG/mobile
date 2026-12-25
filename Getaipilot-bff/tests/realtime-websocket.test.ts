import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { WebSocket } from 'ws';
import {
  authenticateRealtimeToken,
  extractRealtimeToken,
  redactUrlToken,
} from '../src/services/realtime-auth.service.js';
import { SessionSecurityService } from '../src/services/session-security.service.js';
import { WebSocketService } from '../src/services/websocket.service.js';
import { extractInboundMessageText } from '../src/services/inbox-realtime.service.js';

class MockWebSocket extends EventEmitter {
  public readyState = WebSocket.OPEN;
  public bufferedAmount = 0;
  public sent: string[] = [];
  public pings = 0;
  public closedWith: { code?: number; reason?: string } | null = null;
  public terminated = false;

  public send(payload: string, cb?: (err?: Error) => void) {
    this.sent.push(payload);
    cb?.();
  }

  public ping() {
    this.pings += 1;
  }

  public close(code?: number, reason?: string) {
    this.closedWith = { code, reason };
    this.readyState = WebSocket.CLOSED;
    this.emit('close', code, reason);
  }

  public terminate() {
    this.terminated = true;
    this.readyState = WebSocket.CLOSED;
    this.emit('close', 1006, 'terminated');
  }
}

test('extractRealtimeToken reads header, protocol, and query and redactUrlToken masks tokens', () => {
  assert.equal(
    extractRealtimeToken({
      headers: { authorization: 'Bearer hdr_tok' },
      query: { token: 'qry_tok' },
    }),
    'hdr_tok'
  );
  assert.equal(
    extractRealtimeToken({
      headers: { 'sec-websocket-protocol': 'chat, bearer.proto_tok' },
      query: { token: 'qry_tok' },
    }),
    'proto_tok'
  );
  assert.equal(
    extractRealtimeToken({
      headers: {},
      query: { token: 'qry_tok' },
    }),
    'qry_tok'
  );
  assert.equal(
    redactUrlToken('/mobile/v1/realtime?token=supersecretjwt&foo=1'),
    '/mobile/v1/realtime?token=[REDACTED]&foo=1'
  );
});

test('authenticateRealtimeToken enforces auth rules, prevents fallback bypass, and checks org membership', async () => {
  const bffHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const bffPayload = Buffer.from(
    JSON.stringify({ iss: 'getaipilot-bff', aud: 'getaipilot-mobile', user_id: 'u1' })
  ).toString('base64url');
  const forgedBffToken = `${bffHeader}.${bffPayload}.bad_sig`;

  let supabaseCalled = false;
  const tamperedRes = await authenticateRealtimeToken(forgedBffToken, {
    verifyJwt: () => {
      throw new Error('bad signature');
    },
    isSessionRevoked: () => false,
    isDeviceSessionActive: async () => true,
    verifySupabaseAccessToken: async () => {
      supabaseCalled = true;
      return { id: 'u1', email: 'u1@example.com' };
    },
    getUserProfile: async () => ({ organizationId: 'org_1' }),
  });
  assert.equal(tamperedRes.ok, false);
  assert.equal(supabaseCalled, false, 'Forged/expired BFF JWT must never fall back to Supabase');

  // Device validation error fails closed without Supabase bypass
  const deviceErrRes = await authenticateRealtimeToken('valid_bff_token', {
    verifyJwt: () => ({
      user_id: 'u1',
      email: 'u1@example.com',
      organization_id: 'org_1',
      role: 'Agent',
      permissions: [],
      session_id: 'sess_1',
      device_session: true,
      token_type: 'access',
    }),
    isSessionRevoked: () => false,
    isDeviceSessionActive: async () => {
      throw new Error('db down');
    },
    verifySupabaseAccessToken: async () => null,
    getUserProfile: async () => ({ organizationId: 'org_1' }),
  });
  assert.equal(deviceErrRes.ok, false);
  if (!deviceErrRes.ok) {
    assert.equal(deviceErrRes.code, 1011);
  }

  // Removed/changed org membership rejects stale org JWT
  const orgMismatchRes = await authenticateRealtimeToken('valid_bff_token', {
    verifyJwt: () => ({
      user_id: 'u1',
      email: 'u1@example.com',
      organization_id: 'org_old',
      role: 'Agent',
      permissions: [],
      session_id: 'sess_1',
      token_type: 'access',
    }),
    isSessionRevoked: () => false,
    isDeviceSessionActive: async () => true,
    verifySupabaseAccessToken: async () => null,
    getUserProfile: async () => ({ organizationId: 'org_new' }),
  });
  assert.equal(orgMismatchRes.ok, false);
  if (!orgMismatchRes.ok) {
    assert.equal(orgMismatchRes.reason, 'Organization access revoked');
  }

  // Refresh/webview tokens cannot open realtime socket
  const refreshRes = await authenticateRealtimeToken('refresh_tok', {
    verifyJwt: () => ({
      user_id: 'u1',
      email: 'u1@example.com',
      organization_id: 'org_1',
      role: 'Agent',
      permissions: [],
      session_id: 'sess_1',
      token_type: 'refresh',
    }),
    isSessionRevoked: () => false,
    isDeviceSessionActive: async () => true,
    verifySupabaseAccessToken: async () => null,
    getUserProfile: async () => ({ organizationId: 'org_1' }),
  });
  assert.equal(refreshRes.ok, false);

  // Valid Supabase fallback succeeds with server org lookup
  const sbOk = await authenticateRealtimeToken('supabase.access.jwt', {
    verifyJwt: () => {
      throw new Error('not a bff jwt');
    },
    isSessionRevoked: () => false,
    isDeviceSessionActive: async () => true,
    verifySupabaseAccessToken: async () => ({ id: 'sb_user_1', email: 'sb@example.com' }),
    getUserProfile: async () => ({ organizationId: 'org_sb' }),
  });
  assert.equal(sbOk.ok, true);
  if (sbOk.ok) {
    assert.equal(sbOk.userId, 'sb_user_1');
    assert.equal(sbOk.organizationId, 'org_sb');
  }
});

test('WebSocketService supports multi-room routing, org isolation, deduplication, backpressure, and session revocation', () => {
  const wsAgent = new MockWebSocket();
  const wsOtherOrg = new MockWebSocket();
  const sessionAlpha = `sess_alpha_${crypto.randomUUID()}`;
  const sessionBeta = `sess_beta_${crypto.randomUUID()}`;

  WebSocketService.registerConnection('org_alpha', wsAgent as unknown as WebSocket, {
    userId: 'agent_1',
    sessionId: sessionAlpha,
  });
  // Duplicate registration on same org must remain idempotent without extra timers
  WebSocketService.registerConnection('org_alpha', wsAgent as unknown as WebSocket, {
    userId: 'agent_1',
    sessionId: sessionAlpha,
  });
  WebSocketService.registerConnection('org_beta', wsOtherOrg as unknown as WebSocket, {
    userId: 'owner_2',
    sessionId: sessionBeta,
  });

  assert.equal(WebSocketService.getConnectionCount('org_alpha'), 1);
  assert.equal(WebSocketService.getConnectionCount('agent_1'), 1);
  assert.equal(WebSocketService.getConnectionCount('org_beta'), 1);
  assert.equal(WebSocketService.getConnectionCount(), 2);

  // Org broadcast + User broadcast + flat envelope normalization + concurrent burst
  WebSocketService.broadcastToOrg('org_alpha', 'message.status', {
    id: 'm1',
    conversation_id: 'c1',
    status: 'delivered',
  });
  WebSocketService.broadcastToUser('agent_1', 'connected', { userId: 'agent_1' }, 'org_alpha');
  WebSocketService.broadcast('org_alpha', {
    event: 'message.status',
    data: { id: 'm1', conversation_id: 'c1', status: 'read' },
  });
  WebSocketService.broadcastToOrg('org_beta', 'message.status', {
    id: 'm_beta',
    conversation_id: 'cb1',
    status: 'delivered',
  });

  assert.equal(wsAgent.sent.length, 3);
  const parsed0 = JSON.parse(wsAgent.sent[0]);
  const parsed1 = JSON.parse(wsAgent.sent[1]);
  const parsed2 = JSON.parse(wsAgent.sent[2]);
  assert.equal(parsed0.event, 'message.status');
  assert.equal(parsed0.organizationId, 'org_alpha');
  assert.equal(typeof parsed0.timestamp, 'string');
  assert.equal(parsed1.event, 'connected');
  assert.equal(parsed2.event, 'message.status');
  assert.equal(parsed2.data.status, 'read');

  // Cross-org isolation: wsOtherOrg only saw org_beta
  assert.equal(wsOtherOrg.sent.length, 1);
  assert.equal(JSON.parse(wsOtherOrg.sent[0]).data.id, 'm_beta');

  // Backpressure protection: oversized buffer terminates client cleanly
  const wsSlow = new MockWebSocket();
  wsSlow.bufferedAmount = 2 * 1024 * 1024;
  WebSocketService.registerConnection('org_slow', wsSlow as unknown as WebSocket, {
    userId: 'slow_u',
    sessionId: 'sess_slow',
  });
  WebSocketService.broadcastToOrg('org_slow', 'message.status', { id: 'm_slow' });
  assert.equal(wsSlow.terminated, true);
  assert.equal(WebSocketService.getConnectionCount('org_slow'), 0);

  // Session revocation disconnects live established socket with 1008
  SessionSecurityService.revokeSession(sessionAlpha);
  const closed = WebSocketService.disconnectSession(sessionAlpha, 'Session revoked');
  assert.equal(closed, 1);
  assert.deepEqual(wsAgent.closedWith, { code: 1008, reason: 'Session revoked' });
  assert.equal(WebSocketService.getConnectionCount('org_alpha'), 0);

  wsOtherOrg.close(1000, 'test done');
  assert.equal(WebSocketService.getConnectionCount(), 0);
});

test('WebSocketService heartbeat disconnects dead sockets and enforces token expiry', () => {
  const originalSetInterval = globalThis.setInterval;
  const heartbeatCallbacks: (() => void)[] = [];
  globalThis.setInterval = ((fn: () => void) => {
    heartbeatCallbacks.push(fn);
    return { unref() {} } as any;
  }) as typeof setInterval;

  try {
    // 1. Dead socket misses pong on second heartbeat tick -> terminated
    const deadWs = new MockWebSocket();
    WebSocketService.registerConnection('org_hb', deadWs as unknown as WebSocket, {
      userId: 'u_hb',
      sessionId: 'sess_hb',
    });
    assert.equal(heartbeatCallbacks.length, 1);
    heartbeatCallbacks[0](); // Sends ping, sets alive=false
    assert.equal(deadWs.pings, 1);
    assert.equal(deadWs.terminated, false);
    heartbeatCallbacks[0](); // Missed pong -> terminates
    assert.equal(deadWs.terminated, true);

    // 2. Expired token closes with 1008 on heartbeat tick
    const expiredWs = new MockWebSocket();
    WebSocketService.registerConnection('org_exp', expiredWs as unknown as WebSocket, {
      userId: 'u_exp',
      sessionId: 'sess_exp',
      tokenExpiresAtMs: Date.now() - 1000,
    });
    heartbeatCallbacks[1]();
    assert.deepEqual(expiredWs.closedWith, { code: 1008, reason: 'Token expired' });
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});

test('extractInboundMessageText handles text_body, body, nested content objects, and blank values cleanly', () => {
  assert.equal(extractInboundMessageText({ text_body: '  Hello  ' }), 'Hello');
  assert.equal(extractInboundMessageText({ body: '  Social DM body  ' }), 'Social DM body');
  assert.equal(extractInboundMessageText({ last_message_text: 'Latest social' }), 'Latest social');
  assert.equal(extractInboundMessageText({ content: { text: 'Caption' } }), 'Caption');
  assert.equal(extractInboundMessageText({ content: { body: 'Body' } }), 'Body');
  assert.equal(extractInboundMessageText({ last_message_preview: 'Preview' }), 'Preview');
  assert.equal(extractInboundMessageText(null), '');
});
