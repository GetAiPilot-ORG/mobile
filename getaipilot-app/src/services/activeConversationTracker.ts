let activeConversationId: string | null = null;

function normalizeConversationId(id?: string | null): string | null {
  if (!id || typeof id !== 'string') return null;
  const trimmed = id.trim();
  if (!trimmed) return null;
  // Strip known inbox prefixes so `ig_inbox_<uuid>` matches `<uuid>` from social push payloads
  return trimmed.replace(/^ig_inbox_/, '').replace(/^social_/, '');
}

/**
 * Marks a conversation as actively viewed on screen so foreground pushes
 * for that exact thread can be suppressed without hiding other notifications.
 */
export function setActiveConversationId(id?: string | null): void {
  activeConversationId = normalizeConversationId(id);
}

/**
 * Clears the active conversation only if it still matches `id`,
 * preventing screen unmount races when navigating straight from one chat to another.
 */
export function clearActiveConversationId(id?: string | null): void {
  const normalized = normalizeConversationId(id);
  if (!normalized || activeConversationId === normalized) {
    activeConversationId = null;
  }
}

export function getActiveConversationId(): string | null {
  return activeConversationId;
}

/**
 * Returns true if the incoming notification payload targets the conversation
 * currently open in the foreground.
 */
export function isConversationCurrentlyActive(data?: Record<string, any> | null): boolean {
  if (!activeConversationId || !data) return false;
  const candidates = [
    data.socialConversationId,
    data.conversationId,
    data.conversation_id,
    data.conversationDatabaseId,
  ];
  return candidates.some((raw) => {
    const normalized = normalizeConversationId(raw != null ? String(raw) : null);
    return Boolean(normalized && normalized === activeConversationId);
  });
}
