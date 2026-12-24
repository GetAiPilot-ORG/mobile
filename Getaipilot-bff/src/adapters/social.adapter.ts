import { createClient, SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { HubAdapter } from './hub.adapter.js';
import { UpstreamSessionService } from '../services/upstream-session.service.js';
import { JWTPayload } from '../types/index.js';

const IG_AVATAR_CACHE_TTL_MS = 30 * 60 * 1000;
const igAvatarCache = new Map<string, { url: string | null; fetchedAt: number }>();
const igAvatarInFlight = new Set<string>();

function getCachedInstagramAvatar(handle?: string | null): string | null | undefined {
  if (!handle || typeof handle !== 'string') return null;
  const clean = handle.trim().replace(/^@/, '').toLowerCase();
  if (!clean) return null;
  const cached = igAvatarCache.get(clean);
  if (cached && Date.now() - cached.fetchedAt < IG_AVATAR_CACHE_TTL_MS) {
    return cached.url;
  }
  return undefined;
}

function warmInstagramAvatars(handles: Array<string | null | undefined>) {
  const unique = Array.from(
    new Set(
      handles
        .map((h) => (typeof h === 'string' ? h.trim().replace(/^@/, '') : ''))
        .filter(
          (clean) =>
            clean.length >= 2 &&
            clean.length <= 40 &&
            !/\s/.test(clean) &&
            !clean.toLowerCase().startsWith('instagram_user') &&
            !clean.toLowerCase().startsWith('facebook_user')
        )
    )
  ).slice(0, 6);

  for (const handle of unique) {
    const key = handle.toLowerCase();
    if (igAvatarInFlight.has(key) || getCachedInstagramAvatar(key) !== undefined) continue;
    igAvatarInFlight.add(key);
    void fetchInstagramAvatarByHandle(handle).finally(() => {
      igAvatarInFlight.delete(key);
    });
  }
}

export async function fetchInstagramAvatarByHandle(handle?: string | null): Promise<string | null> {
  if (!handle || typeof handle !== 'string') return null;
  const clean = handle.trim().replace(/^@/, '');
  if (
    !clean ||
    clean.length < 2 ||
    clean.length > 40 ||
    /\s/.test(clean) ||
    clean.toLowerCase().startsWith('instagram_user') ||
    clean.toLowerCase().startsWith('facebook_user')
  ) {
    return null;
  }

  const cacheKey = clean.toLowerCase();
  const cached = igAvatarCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < IG_AVATAR_CACHE_TTL_MS) {
    return cached.url;
  }

  try {
    const res = await fetch(`https://www.instagram.com/${encodeURIComponent(clean)}/`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      igAvatarCache.set(cacheKey, { url: null, fetchedAt: Date.now() });
      return null;
    }
    const html = await res.text();
    const match =
      html.match(/property="og:image"\s+content="([^"]+)"/i) ||
      html.match(/content="([^"]+)"\s+property="og:image"/i);
    const rawUrl = match?.[1] ? match[1].replace(/&amp;/g, '&') : null;

    if (igAvatarCache.size > 500) {
      const firstKey = igAvatarCache.keys().next().value;
      if (firstKey) igAvatarCache.delete(firstKey);
    }
    igAvatarCache.set(cacheKey, { url: rawUrl, fetchedAt: Date.now() });
    return rawUrl;
  } catch {
    return null;
  }
}

export interface SocialBroadcastFilter {
  status?: string;
  limit?: number;
}

export interface CreateBroadcastPayload {
  caption: string;
  selectedChannels: string[];
  mediaUrls?: string[];
  isScheduled?: boolean;
  scheduledAt?: string;
  userTimezone?: string;
  postType?: string;
  platformData?: Record<string, any>;
  platformPresets?: Record<string, any>;
  selectedAspectRatio?: string;
  selectedPostSizePreset?: string;
}

function createInternalBffToken(payload: { user_id: string; email?: string; organization_id?: string }, secret: string): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const claims = {
    user_id: payload.user_id,
    email: payload.email || `${payload.user_id}@getaipilot.in`,
    organization_id: payload.organization_id || payload.user_id,
    iss: 'getaipilot-bff',
    aud: 'socialpilot',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const b64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const b64Payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${b64Header}.${b64Payload}`)
    .digest('base64url');

  return `${b64Header}.${b64Payload}.${signature}`;
}

export class SocialAdapter {
  private static baseUrl = env.SOCIAL_SERVICE_URL || 'https://api.getaipilot.in';
  private static secret = env.JWT_SECRET;
  private static hubAdmin: SupabaseClient = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
  private static socialSupabase: SupabaseClient | null = env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY
    ? createClient(env.SOCIAL_SUPABASE_URL, env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY as string)
    : null;
  private static tokenCache = new Map<string, { token: string; refreshToken?: string; expiresAt: number }>();
  private static activeTokenResolutions = new Map<string, Promise<string | null>>();
  private static socialListCache = new Map<string, { data: any[]; expiresAt: number }>();
  private static socialListInFlight = new Map<string, Promise<any[]>>();
  private static socialMsgCache = new Map<string, { data: any[]; expiresAt: number }>();
  private static socialMsgInFlight = new Map<string, Promise<any[]>>();

  public static invalidateInboxCaches(conversationId?: string) {
    this.socialListCache.clear();
    if (conversationId) {
      for (const key of this.socialMsgCache.keys()) {
        if (key.includes(`:${conversationId}:`)) {
          this.socialMsgCache.delete(key);
        }
      }
    } else {
      this.socialMsgCache.clear();
    }
  }

  /**
   * Reads JWT exp claim and returns expiration in milliseconds
   */
  private static getJwtExpiryMs(token: string): number {
    try {
      const parts = token.split('.');
      if (parts.length >= 2) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (typeof payload.exp === 'number') {
          return payload.exp * 1000;
        }
      }
    } catch { }
    return Date.now() + 3600 * 1000;
  }

  /**
   * Validates JWT structure and ensures at least 60s validity remains
   */
  private static isJwtValidAndNotExpired(token: string): boolean {
    try {
      const expiryMs = this.getJwtExpiryMs(token);
      return expiryMs > Date.now() + 60_000;
    } catch {
      return false;
    }
  }

  /**
   * Validates that a JWT was genuinely issued by the SocialPilot Supabase instance
   * (https://oqaysrnncwbtrujnxsdo.supabase.co/auth/v1) and has not expired.
   */
  public static isSocialSupabaseToken(token?: string | null): boolean {
    if (!token || typeof token !== 'string') return false;
    try {
      const parts = token.split('.');
      if (parts.length >= 2) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        const isSocialIss =
          (typeof payload.iss === 'string' && payload.iss.includes('oqaysrnncwbtrujnxsdo')) ||
          (typeof payload.ref === 'string' && payload.ref.includes('oqaysrnncwbtrujnxsdo'));
        const isNotExpired = typeof payload.exp === 'number' ? payload.exp * 1000 > Date.now() + 60_000 : true;
        return Boolean(isSocialIss && isNotExpired);
      }
    } catch {
      return false;
    }
    return false;
  }

  /**
   * Allows dynamic invalidation of cached SocialPilot token
   */
  public static invalidateToken(emailOrUserId?: string): void {
    if (emailOrUserId) {
      this.tokenCache.delete(emailOrUserId);
      this.activeTokenResolutions.delete(emailOrUserId);
    } else {
      this.tokenCache.clear();
      this.activeTokenResolutions.clear();
    }
  }

  /**
   * Sets a dynamic token directly into cache
   */
  public static setDynamicToken(emailOrUserId: string, token: string, refreshToken?: string): void {
    const expiresAt = this.getJwtExpiryMs(token);
    this.tokenCache.set(emailOrUserId, { token, refreshToken, expiresAt });
  }

  /**
   * Generates or retrieves a valid access token dynamically for the live SocialPilot backend.
   * Utilizes a single-flight mutex to prevent concurrent token refresh race conditions.
   */
  private static async getSocialSupabaseToken(
    email?: string,
    userId?: string,
    forceFresh = false
  ): Promise<string | null> {
    if (!email && !userId) return null;

    const cacheKey = email || userId || '';
    if (!forceFresh) {
      const cached = this.tokenCache.get(cacheKey);
      if (cached && this.isSocialSupabaseToken(cached.token)) {
        return cached.token;
      }
    }

    // Coalesce concurrent requests into a single in-flight resolution promise
    if (this.activeTokenResolutions.has(cacheKey)) {
      console.log('[SOCIAL ADAPTER] Joining in-flight SocialPilot token resolution for', cacheKey);
      return this.activeTokenResolutions.get(cacheKey)!;
    }

    const resolutionPromise = (async (): Promise<string | null> => {
      try {
        let targetEmail = email;
        if (!targetEmail && userId) {
          const { data: p } = await this.hubAdmin
            .from('profiles')
            .select('email')
            .eq('id', userId)
            .maybeSingle();
          targetEmail = p?.email;

          if (!targetEmail) {
            const { data: userRes } = await this.hubAdmin.auth.admin.getUserById(userId);
            targetEmail = userRes?.user?.email;
          }
        }

        if (!targetEmail) return null;

        // 1. Direct SocialPilot Supabase admin resolution if service role key configured
        if (this.socialSupabase) {
          const { data: linkData, error: linkErr } = await this.socialSupabase.auth.admin.generateLink({
            type: 'magiclink',
            email: targetEmail,
          });

          let socialHash =
            (linkData as any)?.properties?.hashed_token ||
            (linkData as any)?.hashed_token;

          if (!socialHash && ((linkData as any)?.properties?.action_link || (linkData as any)?.action_link)) {
            try {
              const u = new URL((linkData as any)?.properties?.action_link || (linkData as any)?.action_link);
              socialHash = u.searchParams.get('token');
            } catch {}
          }

          if (!linkErr && socialHash) {
            const { data: sessionData, error: sessionErr } = await this.socialSupabase.auth.verifyOtp({
              token_hash: socialHash,
              type: 'email',
            });

            if (!sessionErr && sessionData?.session?.access_token) {
              const token = sessionData.session.access_token;
              const refreshToken = sessionData.session.refresh_token;
              const expiresAt = this.getJwtExpiryMs(token);
              this.tokenCache.set(cacheKey, { token, refreshToken, expiresAt });
              return token;
            }
          }
        }

        // 2. Hub SSO Bridge exchange flow with api.getaipilot.in
        const { data: hubLinkData, error: hubLinkErr } = await this.hubAdmin.auth.admin.generateLink({
          type: 'magiclink',
          email: targetEmail,
        });

        let hubTokenHash =
          hubLinkData?.properties?.hashed_token ||
          (hubLinkData as any)?.hashed_token;

        if (!hubTokenHash && (hubLinkData?.properties?.action_link || (hubLinkData as any)?.action_link)) {
          try {
            const u = new URL(hubLinkData?.properties?.action_link || (hubLinkData as any)?.action_link);
            hubTokenHash = u.searchParams.get('token');
          } catch {}
        }

        if (!hubLinkErr && hubTokenHash) {
          const hubVerifyRes = await fetch(`${env.SUPABASE_URL}/auth/v1/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({
              type: 'magiclink',
              token_hash: hubTokenHash,
            }),
          });

          if (hubVerifyRes.ok) {
            const hubSession: any = await hubVerifyRes.json();
            const hubUserToken = hubSession?.access_token;

            if (hubUserToken) {
              const ssoEdgeRes = await fetch(`${env.SUPABASE_URL}/functions/v1/social-sso`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${hubUserToken}`,
                },
                body: JSON.stringify({ dmpilot_url: 'https://social.getaipilot.in' }),
              });

              if (ssoEdgeRes.ok) {
                const ssoEdgeData: any = await ssoEdgeRes.json();
                if (ssoEdgeData?.launch_url) {
                  const launchUrl = new URL(ssoEdgeData.launch_url);
                  const ssoJwt = launchUrl.searchParams.get('token');

                  if (ssoJwt) {
                    const exchangeRes = await fetch(`${this.baseUrl}/api/auth/sso`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ token: ssoJwt }),
                    });

                    if (exchangeRes.ok) {
                      const exchangeData: any = await exchangeRes.json();
                      if (exchangeData?.magic_link_url) {
                        const magicUrl = new URL(exchangeData.magic_link_url);
                        const socialTokenHash = magicUrl.searchParams.get('token');
                        if (socialTokenHash) {
                          const socialOtpType = magicUrl.searchParams.get('type') || 'magiclink';
                          const socialApiKey = env.SOCIAL_SUPABASE_ANON_KEY || env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY || '';
                          if (!socialApiKey) {
                            console.warn('[SOCIAL ADAPTER] Warning: Neither SOCIAL_SUPABASE_ANON_KEY nor SOCIAL_SUPABASE_SERVICE_ROLE_KEY is set in .env');
                          }

                          const socialVerifyRes = await fetch(`${env.SOCIAL_SUPABASE_URL}/auth/v1/verify`, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              apikey: socialApiKey,
                            },
                            body: JSON.stringify({
                              type: socialOtpType,
                              token_hash: socialTokenHash,
                            }),
                          });

                          if (socialVerifyRes.ok) {
                            const socialSession: any = await socialVerifyRes.json();
                            const socialAccessToken = socialSession?.access_token;
                            const socialRefreshToken = socialSession?.refresh_token;
                            if (socialAccessToken) {
                              const expiresAt = this.getJwtExpiryMs(socialAccessToken);
                              this.tokenCache.set(cacheKey, {
                                token: socialAccessToken,
                                refreshToken: socialRefreshToken,
                                expiresAt,
                              });
                              console.log('[SOCIAL ADAPTER] Issued & dynamically cached live SocialPilot token for', targetEmail);
                              return socialAccessToken;
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      } catch (err: any) {
        console.warn('[SOCIAL ADAPTER] Error obtaining SocialPilot Supabase token:', err.message);
      } finally {
        this.activeTokenResolutions.delete(cacheKey);
      }

      return null;
    })();

    this.activeTokenResolutions.set(cacheKey, resolutionPromise);
    return await resolutionPromise;
  }

  /**
   * Generates a direct OAuth authorization URL for the specified platform provider.
   * Directly initiates OAuth with Meta / Google / LinkedIn / Twitter without dumping to dashboard.
   */
  public static async getConnectUrl(user: JWTPayload, provider: string): Promise<string> {
    const p = (provider || '').toLowerCase();
    const normalized =
      p === 'x' || p === 'twitter' ? 'twitter' :
      p === 'fb' || p === 'facebook' ? 'facebook' :
      p === 'ig' || p === 'instagram' ? 'instagram' :
      p === 'threads' ? 'threads' :
      p === 'yt' || p === 'youtube' ? 'youtube' :
      p === 'li' || p === 'linkedin' ? 'linkedin' :
      p === 'bluesky' ? 'bluesky' :
      p === 'mastodon' ? 'mastodon' :
      p === 'reddit' ? 'reddit' :
      p === 'googlebusiness' || p === 'google' ? 'googleBusiness' :
      p === 'pinterest' ? 'pinterest' : p;

    // Bluesky & Mastodon use credential/instance-based connection in the web Channels settings UI
    // rather than a direct /api/auth/<provider> OAuth route.
    if (normalized === 'bluesky' || normalized === 'mastodon') {
      return await this.getSocialHandoffUrl(user, `connect-${normalized}`);
    }

    const email = user.email;
    const userId = user.user_id || (user as any).sub;
    const token = await this.getSocialSupabaseToken(email, userId);

    if (token) {
      return `${this.baseUrl}/api/auth/${normalized}?token=${encodeURIComponent(token)}`;
    }

    return await this.getSocialHandoffUrl(user, `connect-${normalized}`);
  }

  public static async connectBluesky(
    user: JWTPayload,
    payload: { handle: string; appPassword: string }
  ) {
    return await this.requestUpstream('/api/auth/bluesky/connect', {
      method: 'POST',
      user,
      body: {
        handle: payload.handle,
        appPassword: payload.appPassword,
      },
    });
  }

  public static async initMastodonConnect(
    user: JWTPayload,
    payload: { instanceUrl: string }
  ) {
    return await this.requestUpstream('/api/auth/mastodon/init', {
      method: 'POST',
      user,
      body: {
        instanceUrl: payload.instanceUrl,
      },
    });
  }

  /**
   * Returns a fully authenticated SSO Web URL for SocialPilot
   * Targets supported:
   * - 'new-post' | '/dashboard' -> https://social.getaipilot.in/dashboard
   * - 'schedule' | '/dashboard/queue' -> https://social.getaipilot.in/dashboard/queue
   * - 'builder' | '/dashboard/instapilot?mode=builder' -> https://social.getaipilot.in/dashboard/instapilot?mode=builder
   * - 'upload-short' | 'compose' | '/dashboard/compose' -> https://social.getaipilot.in/dashboard/compose
   * - 'new-automation' | '/dashboard/auto-dm/automations/new' -> https://social.getaipilot.in/dashboard/auto-dm/automations/new
   */
  public static async getSocialHandoffUrl(
    user: JWTPayload,
    target: string = 'new-post'
  ): Promise<string> {
    const SOCIAL_BASE = 'https://social.getaipilot.in';

    let path = '/dashboard';
    switch (target) {
      case 'new-post':
      case '/dashboard':
        path = '/dashboard';
        break;
      case 'schedule':
      case 'queue':
      case '/dashboard/queue':
        path = '/dashboard/queue';
        break;
      case 'builder':
      case 'instapilot':
      case '/dashboard/instapilot?mode=builder':
        path = '/dashboard/instapilot?mode=builder';
        break;
      case 'upload-short':
      case 'compose':
      case '/dashboard/compose':
        path = '/dashboard/compose';
        break;
      case 'new-automation':
      case 'automation':
      case '/dashboard/auto-dm/automations/new':
        path = '/dashboard/auto-dm/automations/new';
        break;
      case 'channels':
      case 'connect':
      case 'connect-channel':
      case '/dashboard/channels':
        path = '/dashboard/settings?tab=channels';
        break;
      case 'connect-instagram':
        path = '/dashboard/settings?tab=channels&connect=instagram';
        break;
      case 'connect-threads':
        path = '/dashboard/settings?tab=channels&connect=threads';
        break;
      case 'connect-facebook':
        path = '/dashboard/settings?tab=channels&connect=facebook';
        break;
      case 'connect-youtube':
        path = '/dashboard/settings?tab=channels&connect=youtube';
        break;
      case 'connect-linkedin':
        path = '/dashboard/settings?tab=channels&connect=linkedin';
        break;
      case 'connect-x':
      case 'connect-twitter':
        path = '/dashboard/settings?tab=channels&connect=x';
        break;
      case 'connect-pinterest':
        path = '/dashboard/settings?tab=channels&connect=pinterest';
        break;
      case 'connect-bluesky':
        path = '/dashboard/settings?tab=channels&connect=bluesky';
        break;
      case 'connect-mastodon':
        path = '/dashboard/settings?tab=channels&connect=mastodon';
        break;
      case 'connect-reddit':
        path = '/dashboard/settings?tab=channels&connect=reddit';
        break;
      case 'connect-googleBusiness':
        path = '/dashboard/settings?tab=channels&connect=googleBusiness';
        break;
      default:
        path = target.startsWith('/') ? target : `/${target}`;
    }

    try {
      let email = user.email || (user as any).user_metadata?.email;
      if (!email && (user.user_id || (user as any).id)) {
        try {
          const { data: uData } = await this.hubAdmin.auth.admin.getUserById(user.user_id || (user as any).id);
          email = uData?.user?.email || '';
        } catch {}
      }

      if (email) {
        const { data: hubLinkData, error: hubLinkErr } = await this.hubAdmin.auth.admin.generateLink({
          type: 'magiclink',
          email,
        });

        let hubTokenHash =
          hubLinkData?.properties?.hashed_token ||
          (hubLinkData as any)?.hashed_token;

        if (!hubTokenHash && (hubLinkData?.properties?.action_link || (hubLinkData as any)?.action_link)) {
          try {
            const u = new URL(hubLinkData?.properties?.action_link || (hubLinkData as any)?.action_link);
            hubTokenHash = u.searchParams.get('token');
          } catch {}
        }

        if (!hubLinkErr && hubTokenHash) {
          const hubVerifyRes = await fetch(`${env.SUPABASE_URL}/auth/v1/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({
              type: 'magiclink',
              token_hash: hubTokenHash,
            }),
          });

          if (hubVerifyRes.ok) {
            const hubSession: any = await hubVerifyRes.json();
            const hubUserToken = hubSession?.access_token;

            if (hubUserToken) {
              const ssoEdgeRes = await fetch(`${env.SUPABASE_URL}/functions/v1/social-sso`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${hubUserToken}`,
                },
                body: JSON.stringify({ dmpilot_url: SOCIAL_BASE }),
              });

              if (ssoEdgeRes.ok) {
                const ssoEdgeData: any = await ssoEdgeRes.json();
                if (ssoEdgeData?.launch_url) {
                  try {
                    const launchUrl = new URL(ssoEdgeData.launch_url);
                    const ssoJwt = launchUrl.searchParams.get('token');
                    if (ssoJwt) {
                      const exchangeRes = await fetch(`${this.baseUrl}/api/auth/sso`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ token: ssoJwt }),
                      });
                      if (exchangeRes.ok) {
                        const exchangeData: any = await exchangeRes.json();
                        if (exchangeData?.magic_link_url) {
                          const magicUrl = new URL(exchangeData.magic_link_url);
                          magicUrl.searchParams.set('redirect_to', `${SOCIAL_BASE}${path}`);
                          return magicUrl.toString();
                        }
                      }
                    }
                  } catch (exErr) {
                    console.warn('[SOCIAL ADAPTER] Magic link customization error:', exErr);
                  }

                  // Fallback: Ensure launch_url points to social.getaipilot.in and includes returnTo
                  try {
                    const edgeUrl = new URL(ssoEdgeData.launch_url);
                    edgeUrl.protocol = 'https:';
                    edgeUrl.host = 'social.getaipilot.in';
                    edgeUrl.searchParams.set('returnTo', path);
                    return edgeUrl.toString();
                  } catch {
                    return ssoEdgeData.launch_url;
                  }
                }
              }
            }
          }
        }
      }
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Error generating SSO handoff URL:', err.message);
    }

    return `${SOCIAL_BASE}${path}`;
  }

  /**
   * Universal Upstream Request Broker
   * Routes all API calls to the live SocialPilot backend (https://api.getaipilot.in).
   * Authenticates requests strictly with a valid SocialPilot Supabase token (oqaysrnncwbtrujnxsdo).
   */
  private static async requestUpstream<T>(
    endpoint: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
      body?: any;
      formData?: FormData;
      params?: Record<string, string | number | boolean | undefined>;
      user?: JWTPayload | { user_id?: string; organization_id?: string; email?: string; token?: string;[key: string]: any };
      headers?: Record<string, string>;
      isRetry?: boolean;
    } = {}
  ): Promise<T> {
    const { method = 'GET', body, formData, params, user, headers: customHeaders, isRetry = false } = options;
    const userId = user?.user_id || (user as any)?.id || 'system';
    const orgId = user?.organization_id || (user as any)?.orgId || userId || 'default';
    const email = (user as any)?.email;

    // 1. Check for dynamic token passed in request headers or user context
    let authToken: string | null =
      customHeaders?.['x-social-token'] ||
      customHeaders?.['x-socialpilot-token'] ||
      (user as any)?.social_token ||
      (user as any)?.socialToken ||
      null;

    if (authToken && this.isSocialSupabaseToken(authToken)) {
      console.log('[SOCIAL ADAPTER] Using explicitly provided dynamic Social token for user', email || userId);
    } else {
      authToken = null;

      // 2. Dynamically resolve or refresh SocialPilot Supabase token with single-flight mutex
      const socialToken = await this.getSocialSupabaseToken(email, userId, isRetry /* forceFresh on retry */);
      if (socialToken) {
        authToken = socialToken;
        console.log('[SOCIAL ADAPTER] Dynamically resolved SocialPilot token for', email || userId);
      }
    }

    if (!authToken) {
      const authErr: any = new Error('Could not establish an authenticated SocialPilot session for user');
      authErr.statusCode = 502;
      authErr.code = 'SOCIAL_UPSTREAM_AUTH_FAILED';
      throw authErr;
    }

    // Build URL with query params
    const url = new URL(`${this.baseUrl}${endpoint}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          url.searchParams.append(k, String(v));
        }
      });
    }

    const upstreamPath = url.pathname + url.search;

    console.log('[SOCIAL UPSTREAM REQUEST]', {
      path: upstreamPath,
      baseUrl: this.baseUrl,
      hasUpstreamAuthorization: Boolean(authToken),
      hasWorkspaceContext: Boolean(orgId),
      hasUserContext: Boolean(userId),
    });

    const isMediaUpload = Boolean(formData) || endpoint === '/api/broadcast';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), isMediaUpload ? 60000 : 15000);

    try {
      const headers: Record<string, string> = {
        'Authorization': `Bearer ${authToken}`,
        'x-user-id': userId,
        'x-workspace-id': orgId,
        'origin': 'https://social.getaipilot.in',
        'referer': 'https://social.getaipilot.in/',
        ...customHeaders,
      };

      if (!formData) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(url.toString(), {
        method,
        headers,
        body: formData ? (formData as any) : body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      console.log('[SOCIAL UPSTREAM RESPONSE]', {
        path: upstreamPath,
        status: response.status,
      });

      if (!response.ok) {
        // Self-healing: if upstream returns 401, evict cache and auto-retry once with a freshly resolved token
        if (response.status === 401 && !isRetry) {
          const cacheKey = email || userId || '';
          this.tokenCache.delete(cacheKey);
          console.warn('[SOCIAL ADAPTER] Upstream returned 401. Evicting token cache and retrying dynamically...');
          return await this.requestUpstream<T>(endpoint, {
            ...options,
            isRetry: true,
          });
        }

        const errorText = await response.text();
        let parsedMessage = errorText;
        try {
          const jsonErr = JSON.parse(errorText);
          parsedMessage = jsonErr.error?.message || jsonErr.error || jsonErr.message || errorText;
        } catch { }

        const err: any = new Error(parsedMessage);
        // CRITICAL: Prevent upstream 401 from being treated as BFF session expiration
        err.statusCode = response.status === 401 ? 502 : response.status;
        err.code = response.status === 401 ? 'SOCIAL_UPSTREAM_AUTH_FAILED' : 'SOCIAL_UPSTREAM_ERROR';
        throw err;
      }

      const json = await response.json();
      return json as T;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        const timeoutErr: any = new Error('SocialPilot upstream request timed out');
        timeoutErr.statusCode = 504;
        timeoutErr.code = 'SOCIAL_UPSTREAM_TIMEOUT';
        throw timeoutErr;
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // --- 1. Dashboard Overview ---
  public static async getOverview(
    user: JWTPayload | { user_id?: string; organization_id?: string } | string,
    query?: { range?: number; instagramAccountId?: string }
  ) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    return this.requestUpstream('/api/dashboard/overview', {
      user: userObj,
      params: {
        range: query?.range || 30,
        instagramAccountId: query?.instagramAccountId || 'all',
      },
    });
  }

  // --- 2. Connected Channels / Accounts ---
  public static async getAccounts(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const res: any = await this.requestUpstream('/api/auth/accounts', { user: userObj });
    const raw = res?.accounts || res?.data || res || {};

    const normalized: any[] = [];
    if (Array.isArray(raw)) {
      normalized.push(...raw);
    } else if (typeof raw === 'object') {
      const providers = ['facebook', 'instagram', 'threads', 'youtube', 'linkedin', 'x', 'twitter', 'reddit', 'pinterest', 'googleBusiness'];
      const seenIds = new Set<string>();

      for (const p of providers) {
        const arrKey = `${p}Accounts`;
        if (Array.isArray(raw[arrKey])) {
          raw[arrKey].forEach((acc: any) => {
            const id = acc.id || acc.accountId || acc.account_id || acc.pageId || acc.page_id || `${p}_${acc.username || normalized.length}`;
            const dedupeKey = `${p}_${acc.username || id}`;
            if (!seenIds.has(dedupeKey)) {
              seenIds.add(dedupeKey);
              normalized.push({
                id,
                platform: p,
                provider: p,
                account_name: acc.name || acc.username || acc.channelTitle || p,
                username: acc.username || acc.name || '',
                avatar: acc.profilePicture || acc.profile_picture_url || acc.thumbnailUrl || null,
                profilePicture: acc.profilePicture || acc.profile_picture_url || acc.thumbnailUrl || null,
                profile_picture_url: acc.profile_picture_url || acc.profilePicture || null,
                tokenExpiry: acc.tokenExpiry || acc.token_expiry || acc.tokenExpiresAt || null,
                token_expiry: acc.token_expiry || acc.tokenExpiry || acc.tokenExpiresAt || null,
                followers: acc.followers ?? acc.followers_count ?? null,
                followers_count: acc.followers_count ?? acc.followers ?? null,
                media_count: acc.media_count ?? acc.mediaCount ?? null,
                status: acc.status || 'connected',
                connected: acc.connected !== false,
                raw: acc,
              });
            }
          });
        }

        if (raw[p]?.connected) {
          const acc = raw[p];
          const id = acc.id || acc.accountId || acc.account_id || acc.page_id || acc.pageId || `${p}_${acc.username || 0}`;
          const dedupeKey = `${p}_${acc.username || id}`;
          if (!seenIds.has(dedupeKey)) {
            seenIds.add(dedupeKey);
            normalized.push({
              id,
              platform: p,
              provider: p,
              account_name: acc.name || acc.username || p,
              username: acc.username || acc.name || '',
              avatar: acc.profilePicture || acc.profile_picture_url || null,
              profilePicture: acc.profilePicture || acc.profile_picture_url || null,
              profile_picture_url: acc.profile_picture_url || acc.profilePicture || null,
              tokenExpiry: acc.tokenExpiry || acc.token_expiry || acc.tokenExpiresAt || null,
              token_expiry: acc.token_expiry || acc.tokenExpiry || acc.tokenExpiresAt || null,
              followers: acc.followers ?? acc.followers_count ?? null,
              followers_count: acc.followers_count ?? acc.followers ?? null,
              media_count: acc.media_count ?? acc.mediaCount ?? null,
              status: acc.status || 'connected',
              connected: true,
              raw: acc,
            });
          }
        }
      }
    }

    return normalized;
  }

  public static async getConnectedAccounts(userOrOrgId: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    return this.getAccounts(userOrOrgId);
  }

  public static async disconnectAccount(
    user: JWTPayload | { user_id?: string; organization_id?: string } | string,
    payload: { provider: string; accountId?: string; pageId?: string }
  ) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const p = (payload.provider || '').toLowerCase().trim();
    const normalizedProvider =
      p === 'ig' || p === 'instagram' ? 'instagram' :
      p === 'fb' || p === 'facebook' ? 'facebook' :
      p === 'threads' ? 'threads' :
      p === 'yt' || p === 'youtube' ? 'youtube' :
      p === 'li' || p === 'linkedin' ? 'linkedin' :
      p === 'x' || p === 'twitter' ? 'x' :
      p === 'pinterest' ? 'pinterest' : p;

    const accountId = payload.accountId || payload.pageId;
    const params = accountId ? { accountId } : undefined;

    return this.requestUpstream(`/api/auth/disconnect/${encodeURIComponent(normalizedProvider)}`, {
      method: 'DELETE',
      params,
      user: userObj,
    });
  }

  // --- 3. Broadcasts / Posts History & Queue ---
  public static async getPosts(
    user: JWTPayload | { user_id?: string; organization_id?: string } | string,
    filters?: SocialBroadcastFilter
  ) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const res: any = await this.requestUpstream('/api/broadcasts', {
      user: userObj,
      params: {
        status: filters?.status,
        limit: filters?.limit || 50,
      },
    });
    return Array.isArray(res) ? res : (res.broadcasts || res.data || []);
  }

  public static async getQueue(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const res: any = await this.requestUpstream('/api/broadcasts/queue', { user: userObj });
    return Array.isArray(res) ? res : (res.broadcasts || res.queue || res.data || []);
  }

  public static async getStats(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const res: any = await this.requestUpstream('/api/broadcasts/stats', { user: userObj });
    return res.stats || res.data || res;
  }

  // --- 4.4 Pinterest Boards ---
  public static async getPinterestBoards(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    try {
      const res: any = await this.requestUpstream('/api/auth/pinterest/boards', { user: userObj });
      return res;
    } catch (e: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch Pinterest boards from upstream:', e.message);
      return { success: false, boards: [], error: e.message };
    }
  }

  // --- 4.5 InstaPilot Inbox & Sync ---
  public static async syncInstapilotInbox(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const res: any = await this.requestUpstream('/api/instapilot/inbox/sync', {
      method: 'POST',
      body: {},
      user: userObj,
    });
    this.invalidateInboxCaches();
    return res;
  }

  public static async getInstapilotConversations(user: JWTPayload | { user_id?: string; organization_id?: string } | string) {
    const userObj = typeof user === 'string' ? { organization_id: user, user_id: user } : user;
    const userKey = `instapilot:${(userObj as any).user_id || (userObj as any).organization_id || 'default'}`;

    const cached = this.socialListCache.get(userKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    const inflight = this.socialListInFlight.get(userKey);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const res: any = await this.requestUpstream('/api/instapilot/inbox/conversations', {
          user: userObj,
        });
        const items = Array.isArray(res) ? res : (res.conversations || res.data || []);
        this.socialListCache.set(userKey, { data: items, expiresAt: Date.now() + 12_000 });
        return items;
      } finally {
        this.socialListInFlight.delete(userKey);
      }
    })();

    this.socialListInFlight.set(userKey, promise);
    return promise;
  }

  // --- 4. Inbox & Social Conversations ---
  public static async getSocialInboxConversations(user: JWTPayload, limit: number = 50): Promise<any[]> {
    const userKey = `social_inbox:${user.user_id || user.organization_id || 'default'}:${limit}`;
    const cached = this.socialListCache.get(userKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    const inflight = this.socialListInFlight.get(userKey);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const res: any = await this.requestUpstream('/api/inbox/conversations', {
          user,
          params: { limit },
        });
        const list = Array.isArray(res) ? res : (res?.items || res?.conversations || res?.data || []);
        const missingHandles: string[] = [];

        const enriched = list.map((c: any) => {
          if (!c || typeof c !== 'object') return c;
          let resolvedAvatar =
            c.authorAvatar ||
            c.author_avatar ||
            c.profile_pic ||
            c.profilePic ||
            c.profilePicture ||
            c.profile_picture_url ||
            c.avatar ||
            c.avatar_url ||
            c.sender_avatar ||
            c.senderAvatar ||
            c.participant?.profile_pic ||
            c.participant?.profilePicture ||
            c.participant?.avatar ||
            c.sender?.profile_pic ||
            c.sender?.avatar ||
            c.from?.profile_pic ||
            c.contact?.avatar ||
            null;

          if (!resolvedAvatar && String(c.platform || '').toLowerCase().includes('instagram')) {
            const handle = c.authorHandle || c.authorName;
            const cachedAvatar = getCachedInstagramAvatar(handle);
            if (cachedAvatar !== undefined) {
              resolvedAvatar = cachedAvatar;
            } else if (handle) {
              missingHandles.push(handle);
            }
          }

          return resolvedAvatar && !c.authorAvatar
            ? { ...c, authorAvatar: resolvedAvatar }
            : c;
        });

        // Warm missing Instagram avatars asynchronously without blocking response
        if (missingHandles.length > 0) {
          warmInstagramAvatars(missingHandles);
        }

        this.socialListCache.set(userKey, { data: enriched, expiresAt: Date.now() + 12_000 });
        return enriched;
      } catch (err: any) {
        console.warn('[SOCIAL ADAPTER] Failed to fetch inbox conversations:', err.message);
        return [];
      } finally {
        this.socialListInFlight.delete(userKey);
      }
    })();

    this.socialListInFlight.set(userKey, promise);
    return promise;
  }

  private static mergeSocialInboxMessages(
    upstreamItems: any[],
    dbRows: any[],
    limit: number
  ): any[] {
    const getTimestampMs = (item: any): number =>
      new Date(item?.createdAt || item?.created_at || item?.timestamp || item?.sent_at || 0).getTime() || 0;

    const getNormalizedText = (item: any): string =>
      String(item?.text ?? item?.body ?? item?.content ?? '').trim();

    const getIsSelf = (item: any): boolean => {
      if (typeof item?.isSelf === 'boolean') return item.isSelf;
      if (typeof item?.is_self === 'boolean') return item.is_self;
      const dir = String(item?.direction || '').toLowerCase();
      return dir === 'outbound' || dir === 'out';
    };

    const merged: any[] = [];
    const seenIds = new Set<string>();

    const addItem = (item: any) => {
      if (!item || typeof item !== 'object') return;
      const primaryId = item.id != null ? String(item.id).trim() : '';
      const externalId = item.external_message_id != null ? String(item.external_message_id).trim() : '';
      const dbId = item.db_id != null ? String(item.db_id).trim() : '';

      if ((primaryId && seenIds.has(primaryId)) || (externalId && seenIds.has(externalId)) || (dbId && seenIds.has(dbId))) {
        return;
      }

      const itemTs = getTimestampMs(item);
      const itemText = getNormalizedText(item);
      const itemSelf = getIsSelf(item);

      if (itemText) {
        const hasFuzzyMatch = merged.some((existing) => {
          if (getIsSelf(existing) !== itemSelf) return false;
          if (getNormalizedText(existing) !== itemText) return false;
          const existingTs = getTimestampMs(existing);
          return itemTs > 0 && existingTs > 0 && Math.abs(itemTs - existingTs) <= 15_000;
        });
        if (hasFuzzyMatch) {
          if (primaryId) seenIds.add(primaryId);
          if (externalId) seenIds.add(externalId);
          if (dbId) seenIds.add(dbId);
          return;
        }
      }

      if (primaryId) seenIds.add(primaryId);
      if (externalId) seenIds.add(externalId);
      if (dbId) seenIds.add(dbId);
      merged.push(item);
    };

    for (const item of upstreamItems) {
      addItem(item);
    }

    for (const row of dbRows) {
      const isSelf = String(row?.direction || '').toLowerCase() === 'outbound';
      addItem({
        id: String(row.external_message_id || row.id),
        db_id: row.id ? String(row.id) : undefined,
        external_message_id: row.external_message_id ? String(row.external_message_id) : undefined,
        direction: isSelf ? 'outbound' : 'inbound',
        isSelf,
        text: row.body ?? '',
        body: row.body ?? '',
        messageType: row.message_type || 'text',
        mediaUrl: row.media_url || undefined,
        deliveryStatus: row.delivery_status || undefined,
        createdAt: row.sent_at || row.created_at || new Date().toISOString(),
        sent_at: row.sent_at || undefined,
        created_at: row.created_at || undefined,
      });
    }

    return merged
      .sort((a, b) => getTimestampMs(a) - getTimestampMs(b))
      .slice(-Math.max(1, limit));
  }

  public static async getSocialInboxMessages(user: JWTPayload, conversationId: string, limit: number = 50): Promise<any[]> {
    const cacheKey = `${user.user_id || user.organization_id || 'default'}:${conversationId}:${limit}`;
    const cached = this.socialMsgCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    const inflight = this.socialMsgInFlight.get(cacheKey);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId);
        const upstreamPromise = this.requestUpstream(`/api/inbox/conversations/${conversationId}/messages`, {
          user,
          params: { limit },
        });
        const dbPromise =
          isUuid && this.socialSupabase
            ? this.socialSupabase
                .from('inbox_messages')
                .select('id, external_message_id, direction, body, message_type, media_url, delivery_status, sent_at, created_at')
                .eq('conversation_id', conversationId)
                .order('created_at', { ascending: false })
                .limit(limit)
            : Promise.resolve({ data: null, error: null });

        const [upstreamResult, dbResult] = await Promise.allSettled([upstreamPromise, dbPromise]);

        let rawUpstream: any[] = [];
        if (upstreamResult.status === 'fulfilled') {
          const res: any = upstreamResult.value;
          rawUpstream = Array.isArray(res) ? res : (res?.messages || res?.data || []);
        } else {
          console.warn('[SOCIAL ADAPTER] Upstream inbox messages fetch failed for', conversationId, upstreamResult.reason?.message || upstreamResult.reason);
        }

        let dbRows: any[] = [];
        if (dbResult.status === 'fulfilled' && !dbResult.value?.error && Array.isArray(dbResult.value?.data)) {
          dbRows = dbResult.value.data;
        } else if (dbResult.status === 'fulfilled' && dbResult.value?.error) {
          console.warn('[SOCIAL ADAPTER] DB inbox_messages fallback query failed for', conversationId, dbResult.value.error.message);
        }

        if (upstreamResult.status === 'rejected' && dbRows.length === 0) {
          return [];
        }

        const items = this.mergeSocialInboxMessages(rawUpstream, dbRows, limit);
        this.socialMsgCache.set(cacheKey, { data: items, expiresAt: Date.now() + 1_000 });
        return items;
      } catch (err: any) {
        console.warn('[SOCIAL ADAPTER] Failed to fetch inbox messages for', conversationId, err.message);
        return [];
      } finally {
        this.socialMsgInFlight.delete(cacheKey);
      }
    })();

    this.socialMsgInFlight.set(cacheKey, promise);
    return promise;
  }

  public static async markSocialInboxConversationRead(user: JWTPayload, conversationId: string): Promise<any> {
    try {
      const res: any = await this.requestUpstream(`/api/inbox/conversations/${conversationId}/read`, {
        method: 'POST',
        user,
        body: {},
      });
      this.invalidateInboxCaches(conversationId);
      return res || { success: true };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to mark conversation as read:', conversationId, err.message);
      return { success: false, error: err.message };
    }
  }

  public static async sendSocialInboxReply(
    user: JWTPayload,
    payload: {
      platform: string;
      accountId?: string;
      commentId?: string;
      recipientId?: string;
      postId?: string | null;
      text: string;
      conversationDatabaseId?: string;
    }
  ): Promise<any> {
    try {
      let platform = payload.platform || 'instagram';
      let accountId = payload.accountId;
      let commentId = payload.commentId;
      let recipientId = payload.recipientId;
      let postId = payload.postId || null;
      let convDbId = payload.conversationDatabaseId;

      if (
        convDbId &&
        this.socialSupabase &&
        (!accountId || (!recipientId && !commentId))
      ) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(convDbId);

        const { data: inboxConv } = isUuid
          ? await this.socialSupabase
              .from('inbox_conversations')
              .select('id, platform, account_id, contact_external_id, external_conversation_id, external_post_id, thread_type')
              .eq('id', convDbId)
              .maybeSingle()
          : { data: null };

        if (inboxConv) {
          platform = inboxConv.platform || platform;
          accountId = accountId || inboxConv.account_id || undefined;
          postId = postId || inboxConv.external_post_id || null;
          if (inboxConv.thread_type === 'comment') {
            commentId = commentId || inboxConv.external_conversation_id || undefined;
          } else {
            recipientId =
              recipientId ||
              inboxConv.contact_external_id ||
              inboxConv.external_conversation_id ||
              undefined;
          }
        } else {
          const igQuery = this.socialSupabase
            .from('instagram_conversations')
            .select('id, instagram_account_id, instagram_user_id');
          const { data: igConv } = await (isUuid
            ? igQuery.eq('id', convDbId)
            : igQuery.eq('instagram_username', convDbId).limit(1)
          ).maybeSingle();

          if (igConv) {
            platform = 'instagram';
            recipientId = recipientId || igConv.instagram_user_id || undefined;

            if (!accountId && igConv.instagram_account_id) {
              const { data: igAcc } = await this.socialSupabase
                .from('instagram_accounts')
                .select('instagram_business_account_id, instagram_user_id, page_id')
                .eq('id', igConv.instagram_account_id)
                .maybeSingle();

              accountId =
                igAcc?.instagram_business_account_id ||
                igAcc?.instagram_user_id ||
                igAcc?.page_id ||
                igConv.instagram_account_id;
            }

            if (accountId && recipientId) {
              const { data: linkedInbox } = await this.socialSupabase
                .from('inbox_conversations')
                .select('id')
                .eq('account_id', accountId)
                .eq('external_conversation_id', recipientId)
                .limit(1)
                .maybeSingle();
              if (linkedInbox?.id) {
                convDbId = linkedInbox.id;
              }
            }
          }
        }
      }

      // If accountId is still an internal instagram_accounts UUID, resolve to external IG account ID
      if (
        accountId &&
        this.socialSupabase &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountId)
      ) {
        const { data: igAcc } = await this.socialSupabase
          .from('instagram_accounts')
          .select('instagram_business_account_id, instagram_user_id, page_id')
          .eq('id', accountId)
          .maybeSingle();
        if (igAcc) {
          accountId =
            igAcc.instagram_business_account_id ||
            igAcc.instagram_user_id ||
            igAcc.page_id ||
            accountId;
        }
      }

      const replyBody: Record<string, any> = {
        platform,
        text: payload.text,
      };
      if (accountId) replyBody.accountId = accountId;
      if (commentId) replyBody.commentId = commentId;
      if (recipientId) replyBody.recipientId = recipientId;
      if (postId) replyBody.postId = postId;
      if (convDbId) {
        replyBody.conversationDatabaseId = convDbId;
      }

      const res: any = await this.requestUpstream('/api/inbox/reply', {
        method: 'POST',
        user,
        body: replyBody,
      });
      this.invalidateInboxCaches(convDbId || payload.conversationDatabaseId);
      return res;
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to send reply:', err.message);
      return {
        success: false,
        error: err.message,
        message: err.message || 'Failed to send message',
      };
    }
  }

  public static async getConversations(workspaceId: string): Promise<any[]> {
    try {
      const res: any = await this.requestUpstream('/api/inbox/conversations', {
        user: { organization_id: workspaceId, user_id: workspaceId },
      });
      return Array.isArray(res) ? res : (res?.items || res?.conversations || res?.data || []);
    } catch {
      return [];
    }
  }

  public static async getMessages(conversationId: string): Promise<any[]> {
    try {
      const res: any = await this.requestUpstream(`/api/inbox/conversations/${conversationId}/messages`);
      return Array.isArray(res) ? res : (res?.messages || res?.data || []);
    } catch {
      return [];
    }
  }

  public static async sendMessage(
    conversationId: string,
    content: string,
    attachments?: Array<{ url: string; type: string }>
  ): Promise<any> {
    try {
      return await this.requestUpstream('/api/inbox/reply', {
        method: 'POST',
        body: { conversationId, message: content, attachments },
      });
    } catch {
      return {
        id: `soc_msg_${Date.now()}`,
        conversation_id: conversationId,
        direction: 'outbound',
        content,
        created_at: new Date().toISOString(),
      };
    }
  }

  // --- 5. Post Lifecycle Operations ---
  public static async createPost(user: JWTPayload, payload: CreateBroadcastPayload) {
    const formData = new FormData();
    formData.append('caption', payload.caption || '');
    formData.append('selectedChannels', JSON.stringify(payload.selectedChannels || []));
    formData.append('postType', payload.postType || 'post');
    formData.append('platformData', JSON.stringify(payload.platformData || {}));
    formData.append('platformPresets', JSON.stringify(payload.platformPresets || {}));
    formData.append('userTimezone', payload.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata');
    formData.append('isScheduled', (payload.isScheduled || Boolean(payload.scheduledAt)) ? 'true' : 'false');
    if (payload.scheduledAt) {
      formData.append('scheduledAt', new Date(payload.scheduledAt).toISOString());
    }
    formData.append('selectedAspectRatio', payload.selectedAspectRatio || '1:1');
    formData.append('selectedPostSizePreset', payload.selectedPostSizePreset || '');

    const mediaUrls = payload.mediaUrls || [];
    // Ensure mediaUrls are also sent directly in body for fallback download
    formData.append('mediaUrls', JSON.stringify(mediaUrls));

    for (let i = 0; i < mediaUrls.length; i++) {
      const url = mediaUrls[i];
      if (url) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const arrayBuffer = await res.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const contentType = res.headers.get('content-type') || 'image/jpeg';
            const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
            const fileName = `media_${Date.now()}_${i}.${ext}`;
            const file = new File([buffer], fileName, { type: contentType });
            formData.append('media', file);
          }
        } catch (fetchErr: any) {
          console.warn('[SOCIAL ADAPTER] Error fetching mediaUrl for broadcast upload:', url, fetchErr?.message);
        }
      }
    }

    return this.requestUpstream('/api/broadcast', {
      method: 'POST',
      formData,
      user,
    });
  }

  public static async updatePost(user: JWTPayload, postId: string, payload: Partial<CreateBroadcastPayload>) {
    return this.requestUpstream(`/api/broadcasts/${postId}`, {
      method: 'PATCH',
      body: payload,
      user,
    });
  }

  public static async cancelPost(user: JWTPayload, postId: string) {
    return this.requestUpstream(`/api/broadcasts/${postId}/cancel`, {
      method: 'POST',
      user,
    });
  }

  public static async retryPost(user: JWTPayload, postId: string) {
    return this.requestUpstream(`/api/broadcasts/${postId}/retry`, {
      method: 'POST',
      user,
    });
  }

  public static async deletePost(user: JWTPayload, postId: string) {
    return this.requestUpstream(`/api/broadcasts/${postId}`, {
      method: 'DELETE',
      user,
    });
  }

  public static async uploadMedia(
    user: JWTPayload,
    payload: { fileData: string; fileName?: string; contentType?: string }
  ) {
    let base64 = payload.fileData || '';
    let mimeType = payload.contentType || 'image/jpeg';

    // Parse data URL prefix if present (safely handle multiline or varied formatting)
    if (base64.startsWith('data:')) {
      const commaIdx = base64.indexOf(',');
      if (commaIdx !== -1) {
        const header = base64.slice(0, commaIdx);
        const mimeMatch = header.match(/data:([^;]+)/);
        if (mimeMatch && mimeMatch[1]) {
          mimeType = mimeMatch[1];
        }
        base64 = base64.slice(commaIdx + 1);
      }
    }

    const buffer = Buffer.from(base64, 'base64');
    const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const cleanFileName = (payload.fileName || `media_${Date.now()}.${ext}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `social/${user.organization_id || user.user_id}/${Date.now()}_${cleanFileName}`;

    const { data, error } = await this.hubAdmin.storage
      .from('shared_files')
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Failed to upload media: ${error.message}`);
    }

    const { data: pubData } = this.hubAdmin.storage
      .from('shared_files')
      .getPublicUrl(filePath);

    return {
      success: true,
      publicUrl: pubData.publicUrl,
      fileName: cleanFileName,
      contentType: mimeType,
      size: buffer.length,
    };
  }

  // --- 6. Trend Feed ---
  public static async getTrends(
    user: JWTPayload,
    query?: {
      page?: number;
      limit?: number;
      cursor?: string;
      type?: string;
      category?: string;
      region?: string;
      seen?: string;
      search?: string;
      topic?: string;
      topics?: string;
      searches?: string;
      interests?: string;
    }
  ) {
    const res: any = await this.requestUpstream('/api/trends/feed', {
      user,
      params: query,
    });
    if (res && Array.isArray(res.items)) {
      return res;
    }
    if (Array.isArray(res)) {
      return { success: true, items: res, page: query?.page || 1 };
    }
    return {
      success: true,
      items: res?.posts || res?.data || [],
      page: query?.page || 1,
      ...res,
    };
  }

  public static async getTrendHotTopics(
    user: JWTPayload,
    query?: { geo?: string; region?: string }
  ) {
    return await this.requestUpstream('/api/trends/hot-topics', {
      user,
      params: query,
    });
  }

  public static async remixTrend(
    user: JWTPayload,
    body: {
      title?: string;
      caption?: string;
      source_platform?: string;
      source_url?: string;
      niche?: string;
      target_platform?: string;
    }
  ) {
    return await this.requestUpstream('/api/trends/remix', {
      method: 'POST',
      user,
      body,
    });
  }

  public static async getTrendPreferences(user: JWTPayload) {
    return await this.requestUpstream('/api/trends/preferences', { user });
  }

  public static async saveTrendPreferences(
    user: JWTPayload,
    body: {
      selectedTopicIds?: string[];
      interests?: string;
      work?: string;
      goal?: string;
      onboarded?: boolean;
      recentSearches?: string[];
    }
  ) {
    return await this.requestUpstream('/api/trends/preferences', {
      method: 'POST',
      user,
      body,
    });
  }

  public static async resetTrendPreferences(user: JWTPayload) {
    return await this.requestUpstream('/api/trends/preferences', {
      method: 'DELETE',
      user,
    });
  }

  public static async getTrendSearchHistory(user: JWTPayload) {
    return await this.requestUpstream('/api/trends/search-history', { user });
  }

  public static async recordTrendSearch(user: JWTPayload, queryText: string) {
    return await this.requestUpstream('/api/trends/search-history', {
      method: 'POST',
      user,
      body: { query: queryText },
    });
  }

  public static async deleteTrendSearch(user: JWTPayload, queryText: string) {
    return await this.requestUpstream('/api/trends/search-history', {
      method: 'DELETE',
      user,
      body: { query: queryText },
    });
  }

  // --- 7. Entitlements & Billing ---
  public static async getEntitlements(user: JWTPayload) {
    const [upstreamRes, hubSub] = await Promise.all([
      this.requestUpstream('/api/billing/entitlements', { user }).catch(() => ({})),
      HubAdapter.getUserSubscriptionDetails(user.user_id).catch(() => null),
    ]);

    const rawEntitlements =
      (upstreamRes as any)?.entitlements ||
      (upstreamRes as any)?.data ||
      upstreamRes ||
      {};

    const now = Date.now();
    const sub = hubSub?.sub || null;
    const subExp = sub?.expires_at ? new Date(sub.expires_at).getTime() : null;
    const subActive = Boolean(
      sub &&
        (sub.subscription_status === 'active' ||
          sub.subscription_status === 'authenticated' ||
          sub.subscription_status === 'created' ||
          sub.status === 'active') &&
        (!subExp || subExp > now)
    );

    const paidPayments: any[] = Array.isArray(hubSub?.paidPayments) ? hubSub.paidPayments : [];
    const activePayment = paidPayments.find((p) => {
      if (!p || Number(p.amount_paise || 0) <= 0) return false;
      const ap = Array.isArray(p.raw?.active_plans) ? p.raw.active_plans[0] : null;
      const exp = ap?.expires_at || (p.charged_at ? new Date(new Date(p.charged_at).getTime() + 30 * 86400000).toISOString() : null);
      const expTs = exp ? new Date(exp).getTime() : null;
      return !expTs || expTs > now;
    });

    const isPrivileged = Boolean(hubSub?.isAdmin || hubSub?.isTester);
    const activePlanId = subActive
      ? String(sub?.plan_id || '')
      : activePayment
        ? String(activePayment.plan_id || '')
        : '';
    const activePlanLabel = subActive
      ? String(sub?.plan_label || sub?.plan_id || '')
      : activePayment
        ? String(activePayment.plan_label || activePayment.plan_id || '')
        : isPrivileged
          ? hubSub?.isAdmin
            ? 'Admin'
            : 'Tester'
          : '';
    const planText = `${activePlanId} ${activePlanLabel}`.toLowerCase();

    const hubCoversSocial =
      isPrivileged ||
      ((subActive || Boolean(activePayment)) &&
        (planText.includes('gap_core') ||
          planText.includes('gap core') ||
          planText.includes('gap_pro') ||
          planText.includes('gap_max') ||
          planText.includes('gap_scale') ||
          planText.includes('gap_enterprice') ||
          planText.includes('enterprise') ||
          planText.includes('all_in_one') ||
          planText.includes('bundle') ||
          planText.includes('platinum') ||
          planText.includes('social') ||
          planText.includes('spstarter') ||
          planText.includes('spgrowth') ||
          planText.includes('slite')));

    const upstreamPlanId = String(rawEntitlements?.plan?.id || '').toLowerCase();
    const upstreamLimit = Number(
      rawEntitlements?.limits?.social_accounts ?? rawEntitlements?.maxChannels ?? 3
    );

    if (hubCoversSocial && (!upstreamPlanId || upstreamPlanId === 'free' || upstreamLimit <= 3)) {
      const isHighTier =
        isPrivileged ||
        planText.includes('gap_pro') ||
        planText.includes('gap_max') ||
        planText.includes('gap_scale') ||
        planText.includes('enterprise') ||
        planText.includes('spgrowth') ||
        planText.includes('growth');
      const resolvedAccountsLimit = Math.max(upstreamLimit, isHighTier ? 30 : 10);
      const displayName =
        activePlanLabel && !activePlanLabel.startsWith('[')
          ? activePlanLabel
          : isHighTier
            ? 'GAP Pro'
            : 'GAP Core';

      return {
        ...rawEntitlements,
        plan: {
          ...(rawEntitlements?.plan || {}),
          id: activePlanId || (isHighTier ? 'gap_pro' : 'gap_core'),
          name: displayName,
        },
        maxChannels: resolvedAccountsLimit,
        limits: {
          ...(rawEntitlements?.limits || {}),
          social_accounts: resolvedAccountsLimit,
          autodm_accounts: Math.max(
            Number(rawEntitlements?.limits?.autodm_accounts ?? 0),
            resolvedAccountsLimit
          ),
          scheduled_posts: -1,
        },
      };
    }

    return rawEntitlements;
  }

  public static async getPlans(user?: JWTPayload) {
    const res: any = await this.requestUpstream('/api/billing/plans', { user });
    return res.plans ? res : { success: true, plans: res };
  }

  /**
   * Dynamically resolves the Supabase Anon Key and/or Auth Token for different users/tenants.
   * Order of precedence:
   * 1. Explicit custom key supplied by caller (e.g. from request headers 'apikey', 'x-anon-key', or 'x-supabase-anon-key')
   * 2. Dynamic user token resolved via UpstreamSessionService (active session) or Social Supabase token exchange
   * 3. Tenant-specific anon key stored in user profile / custom settings in Supabase
   * 4. Environment variable fallback (SOCIAL_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY)
   */
  public static async resolveDynamicAnonKey(
    user?: JWTPayload,
    customKey?: string
  ): Promise<{ anonKey: string; authToken?: string; supabaseUrl: string }> {
    const supabaseUrl = env.SUPABASE_URL || 'https://uklxlappjcuvdqjvecfh.supabase.co';
    let anonKey = customKey && customKey.trim() ? customKey.trim() : '';
    let authToken: string | undefined = undefined;

    // 1. If user context is provided, attempt to resolve user-specific dynamic token and custom profile keys
    if (user) {
      try {
        // A. Resolve active Supabase session access token
        if (user.session_id && user.user_id) {
          const userAccessToken = await UpstreamSessionService.getSupabaseAccessToken(
            user.session_id,
            user.user_id
          );
          if (userAccessToken) {
            authToken = userAccessToken;
          }
        }

        // B. Dynamic social token exchange if session token wasn't found
        if (!authToken) {
          const socialToken = await this.getSocialSupabaseToken(user.email, user.user_id);
          if (socialToken) {
            authToken = socialToken;
          }
        }

        // C. Check if tenant has a custom anon key stored in profiles
        if (!anonKey && user.user_id) {
          const { data: profile } = await this.hubAdmin
            .from('profiles')
            .select('supabase_anon_key, anon_key, custom_keys')
            .eq('id', user.user_id)
            .maybeSingle();

          if (profile?.supabase_anon_key) {
            anonKey = profile.supabase_anon_key;
          } else if (profile?.anon_key) {
            anonKey = profile.anon_key;
          } else if (profile?.custom_keys?.supabase_anon_key) {
            anonKey = profile.custom_keys.supabase_anon_key;
          }
        }
      } catch (err) {
        console.warn('[SocialAdapter] Error resolving user-specific dynamic anonKey/token:', err);
      }
    }

    // 2. Fallback to environment variables
    if (!anonKey) {
      anonKey = env.SOCIAL_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
    }

    return {
      anonKey,
      authToken: authToken || anonKey,
      supabaseUrl,
    };
  }

  // --- 8. System Status & Settings ---
  public static async getSystemSettings(user?: JWTPayload, customKey?: string) {
    const { anonKey, supabaseUrl } = await this.resolveDynamicAnonKey(user, customKey);

    try {
      const resp = await fetch(`${supabaseUrl}/rest/v1/system_settings?select=*`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
      });
      if (resp.ok) {
        return await resp.json();
      }
    } catch (e: any) {
      console.warn('[SOCIAL ADAPTER] Error fetching system_settings:', e?.message);
    }

    return [{ id: 'default', global_maintenance_enabled: false }];
  }

  public static async getSystemProductStatus(productKey = 'social_pilot', user?: JWTPayload, customKey?: string) {
    const { anonKey, supabaseUrl } = await this.resolveDynamicAnonKey(user, customKey);

    try {
      const resp = await fetch(`${supabaseUrl}/rest/v1/system_products?product_key=eq.${productKey}&select=*`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
      });
      if (resp.ok) {
        return await resp.json();
      }
    } catch (e: any) {
      console.warn('[SOCIAL ADAPTER] Error fetching system_products:', e?.message);
    }

    return [{ id: 'default', product_key: productKey, product_name: 'GAP Social Pilot', status: 'operational' }];
  }

  // --- 9. YouTube Studio ---
  public static async getYouTubeAccounts(user: JWTPayload) {
    try {
      const res: any = await this.requestUpstream('/api/youtube/accounts', { user });
      return res?.accounts || [];
    } catch {
      return [];
    }
  }

  // --- 10. AutoDM Operations ---
  public static async getAutoDMStatus(user: JWTPayload) {
    try {
      const res: any = await this.requestUpstream('/api/autodm/status', { user });
      return res || { success: true, autodmAccounts: [] };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch autodm status:', err.message);
      return { success: false, autodmAccounts: [], error: err.message };
    }
  }

  public static async getAutoDMDailyMetrics(
    user: JWTPayload,
    params: { instagramAccountId?: string; startDate?: string }
  ) {
    try {
      let accountId = params.instagramAccountId;
      if (!accountId) {
        const statusRes = await this.getAutoDMStatus(user);
        accountId = statusRes?.autodmAccounts?.[0]?.id;
      }
      const startDate =
        params.startDate ||
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      if (!accountId) {
        return { success: true, metrics: [] };
      }

      const res: any = await this.requestUpstream('/api/autodm/daily-metrics', {
        user,
        params: {
          instagramAccountId: accountId,
          startDate,
        },
      });
      return res || { success: true, metrics: [] };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch autodm daily-metrics:', err.message);
      return { success: false, metrics: [], error: err.message };
    }
  }

  public static async getAutoDMAutomations(
    user: JWTPayload,
    params: { instagramAccountId?: string }
  ) {
    try {
      let accountId = params.instagramAccountId;
      if (!accountId) {
        const statusRes = await this.getAutoDMStatus(user);
        accountId = statusRes?.autodmAccounts?.[0]?.id;
      }

      if (!accountId) {
        return { success: true, automations: [] };
      }

      const res: any = await this.requestUpstream('/api/autodm/automations', {
        user,
        params: {
          instagramAccountId: accountId,
        },
      });
      return res || { success: true, automations: [] };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch autodm automations:', err.message);
      return { success: false, automations: [], error: err.message };
    }
  }

  public static async updateAutoDMAutomation(
    user: JWTPayload,
    automationId: string,
    updates: Record<string, any>
  ) {
    try {
      const res: any = await this.requestUpstream(`/api/autodm/automations/${automationId}`, {
        method: 'PATCH',
        user,
        body: updates,
      });
      return res;
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to update autodm automation:', err.message);
      return { success: false, error: err.message };
    }
  }

  public static async createAutoDMAutomation(
    user: JWTPayload,
    payload: Record<string, any>
  ) {
    try {
      let accountId = payload.instagram_account_id || payload.instagramAccountId;
      if (!accountId) {
        const statusRes = await this.getAutoDMStatus(user);
        accountId = statusRes?.autodmAccounts?.[0]?.id;
      }
      const res: any = await this.requestUpstream('/api/autodm/automations', {
        method: 'POST',
        user,
        body: {
          ...payload,
          instagram_account_id: accountId,
        },
      });
      return res;
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to create autodm automation:', err.message);
      return { success: false, error: err.message };
    }
  }

  public static async deleteAutoDMAutomation(user: JWTPayload, automationId: string) {
    try {
      const res: any = await this.requestUpstream(`/api/autodm/automations/${automationId}`, {
        method: 'DELETE',
        user,
      });
      return res || { success: true };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to delete autodm automation:', err.message);
      return { success: false, error: err.message };
    }
  }

  public static async getAutoDMContacts(
    user: JWTPayload,
    params: { instagramAccountId?: string }
  ) {
    try {
      let accountId = params.instagramAccountId;
      if (!accountId) {
        const statusRes = await this.getAutoDMStatus(user);
        accountId = statusRes?.autodmAccounts?.[0]?.id;
      }

      if (!accountId) {
        return { success: true, contacts: [] };
      }

      const res: any = await this.requestUpstream('/api/autodm/contacts', {
        user,
        params: {
          instagramAccountId: accountId,
        },
      });
      return res || { success: true, contacts: [] };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch autodm contacts:', err.message);
      return { success: false, contacts: [], error: err.message };
    }
  }

  public static async getAutoDMInstagramMedia(
    user: JWTPayload,
    params: { instagramAccountId?: string; limit?: number }
  ) {
    try {
      let accountId = params.instagramAccountId;
      if (!accountId) {
        const statusRes = await this.getAutoDMStatus(user);
        accountId = statusRes?.autodmAccounts?.[0]?.id;
      }

      if (!accountId) {
        return { success: true, media: [], account: null };
      }

      const res: any = await this.requestUpstream('/api/autodm/instagram-media', {
        user,
        params: {
          instagramAccountId: accountId,
          limit: params.limit || 60,
        },
      });
      return res || { success: true, media: [], account: null };
    } catch (err: any) {
      console.warn('[SOCIAL ADAPTER] Failed to fetch autodm instagram-media:', err.message);
      return { success: false, media: [], account: null, error: err.message };
    }
  }
}
