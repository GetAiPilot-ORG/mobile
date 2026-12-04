import { randomUUID } from 'crypto';

interface RefreshEntry {
  currentJti: string;
  usedJtis: Set<string>;
  expiresAt: number;
}

const MAX_TRACKED_SESSIONS = 10_000;

/**
 * In-memory session revocation and refresh-token rotation store.
 * Bounded with TTL cleanup to prevent unbounded memory growth.
 */
export class SessionSecurityService {
  private static revokedSessions = new Map<string, number>();
  private static refreshRegistry = new Map<string, RefreshEntry>();

  private static prune(): void {
    const now = Date.now();
    for (const [sid, exp] of this.revokedSessions.entries()) {
      if (exp <= now) this.revokedSessions.delete(sid);
    }
    for (const [sid, entry] of this.refreshRegistry.entries()) {
      if (entry.expiresAt <= now) this.refreshRegistry.delete(sid);
    }
    if (this.revokedSessions.size > MAX_TRACKED_SESSIONS) {
      const oldest = this.revokedSessions.keys().next().value;
      if (oldest) this.revokedSessions.delete(oldest);
    }
    if (this.refreshRegistry.size > MAX_TRACKED_SESSIONS) {
      const oldest = this.refreshRegistry.keys().next().value;
      if (oldest) this.refreshRegistry.delete(oldest);
    }
  }

  public static revokeSession(sessionId?: string, ttlMs = 30 * 24 * 60 * 60 * 1000): void {
    if (!sessionId) return;
    this.prune();
    this.revokedSessions.set(sessionId, Date.now() + ttlMs);
    this.refreshRegistry.delete(sessionId);
  }

  public static isSessionRevoked(sessionId?: string): boolean {
    if (!sessionId) return false;
    const exp = this.revokedSessions.get(sessionId);
    if (!exp) return false;
    if (exp <= Date.now()) {
      this.revokedSessions.delete(sessionId);
      return false;
    }
    return true;
  }

  public static issueRefreshJti(sessionId: string, ttlMs = 30 * 24 * 60 * 60 * 1000): string {
    this.prune();
    const jti = randomUUID();
    const existing = this.refreshRegistry.get(sessionId);
    if (existing) {
      existing.usedJtis.add(existing.currentJti);
      existing.currentJti = jti;
      existing.expiresAt = Date.now() + ttlMs;
    } else {
      this.refreshRegistry.set(sessionId, {
        currentJti: jti,
        usedJtis: new Set<string>(),
        expiresAt: Date.now() + ttlMs,
      });
    }
    return jti;
  }

  /**
   * Validates and rotates a refresh token JTI.
   * Returns a new JTI if valid, or null if revoked or replayed (replay revokes the session).
   */
  public static rotateRefreshJti(sessionId: string, presentedJti?: string): string | null {
    if (this.isSessionRevoked(sessionId)) {
      return null;
    }

    const entry = this.refreshRegistry.get(sessionId);
    if (!entry) {
      // No tracked JTI (e.g. server restarted before first rotation); if presentedJti exists, bind and rotate.
      return this.issueRefreshJti(sessionId);
    }

    if (!presentedJti) {
      // Legacy refresh token without jti when session already has tracked jti -> reject
      this.revokeSession(sessionId);
      return null;
    }

    if (entry.usedJtis.has(presentedJti)) {
      // Replay detected: revoke the entire session immediately
      this.revokeSession(sessionId);
      return null;
    }

    if (entry.currentJti !== presentedJti) {
      this.revokeSession(sessionId);
      return null;
    }

    return this.issueRefreshJti(sessionId);
  }
}
