import { Platform } from 'react-native';
import { apiClient } from '../../../core/api/client';

/**
 * Resolves the best avatar URI for a Social Inbox conversation,
 * proxying Meta CDN URLs on web to avoid CORS/referrer blocks.
 */
export function resolveInboxAvatarUri(conv: any): string | null {
  if (!conv || typeof conv !== 'object') return null;

  const rawAvatarUri =
    conv.authorAvatar ||
    conv.author_avatar ||
    conv.profile_pic ||
    conv.profilePicture ||
    conv.profile_picture_url ||
    conv.avatar ||
    conv.avatarUrl ||
    conv.participant?.profile_pic ||
    conv.sender?.profile_pic ||
    null;

  const rawHandle = String(conv.authorHandle || '').trim().replace(/^@/, '');
  const validHandle =
    rawHandle &&
    !rawHandle.toLowerCase().startsWith('instagram user') &&
    !rawHandle.toLowerCase().startsWith('facebook user') &&
    !/\s/.test(rawHandle)
      ? rawHandle
      : '';

  const isInstagram = String(conv.platform || '').toLowerCase().includes('instagram');
  const bffBase = apiClient.getBaseUrl().replace(/\/$/, '');

  if (typeof rawAvatarUri !== 'string' || !rawAvatarUri.trim()) {
    if (Platform.OS === 'web' && isInstagram && validHandle) {
      return `${bffBase}/mobile/v1/social/avatar-proxy?handle=${encodeURIComponent(validHandle)}`;
    }
    return null;
  }

  const isMetaCdn = /(?:cdninstagram\.com|fbcdn\.net|fbsbx\.com|instagram\.com)/i.test(rawAvatarUri);
  if (Platform.OS === 'web' && isMetaCdn) {
    const handleParam = isInstagram && validHandle ? `&handle=${encodeURIComponent(validHandle)}` : '';
    return `${bffBase}/mobile/v1/social/avatar-proxy?url=${encodeURIComponent(rawAvatarUri)}${handleParam}`;
  }

  if (rawAvatarUri.startsWith('/')) {
    return `${bffBase}${rawAvatarUri}`;
  }

  return rawAvatarUri;
}

/**
 * Normalizes contact display name, handle, platform, and avatar URL
 * for Social Inbox list rows and the SocialConversationScreen header.
 */
export function resolveInboxAuthorIdentity(conv: any): {
  isFacebook: boolean;
  isInstagram: boolean;
  authorName: string;
  authorHandle: string;
  avatarUrl: string | null;
} {
  const platformStr = String(conv?.platform || '').toLowerCase();
  const isFacebook = platformStr.includes('facebook');
  const isInstagram = !isFacebook;

  const rawName = typeof conv?.authorName === 'string' ? conv.authorName.trim() : '';
  const rawHandle = typeof conv?.authorHandle === 'string' ? conv.authorHandle.trim() : '';

  const isGenericAuthor =
    !rawName ||
    rawName.toLowerCase().startsWith('instagram user') ||
    rawName.toLowerCase().startsWith('facebook user');

  const hasValidHandle =
    Boolean(rawHandle) &&
    !rawHandle.toLowerCase().startsWith('@instagram user') &&
    !rawHandle.toLowerCase().startsWith('@facebook user');

  const authorName = !isGenericAuthor
    ? rawName
    : hasValidHandle
      ? rawHandle.replace(/^@/, '')
      : isFacebook
        ? 'Facebook Contact'
        : 'Instagram Contact';

  const authorHandle = hasValidHandle
    ? rawHandle.startsWith('@')
      ? rawHandle
      : `@${rawHandle}`
    : `@${authorName.replace(/\s+/g, '_').toLowerCase()}`;

  return {
    isFacebook,
    isInstagram,
    authorName,
    authorHandle,
    avatarUrl: resolveInboxAvatarUri(conv),
  };
}
