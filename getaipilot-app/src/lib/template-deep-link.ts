import * as Linking from "expo-linking";
import { Alert, Platform } from "react-native";
import { apiClient } from "../core/api/client";
import { authStorage } from "../core/storage/authStorage";
import { useAuthStore } from "../core/store/authStore";
import { supabase } from "./supabase";

export type SsoClientId =
  | "web"
  | "bio-builder"
  | "bio-dashboard"
  | "landing-templates"
  | "landing-dashboard"
  | "my-designs"
  | "quick-forms"
  | "telegram-conversions"
  | "whatsapp-launch";

interface SsoResponse {
  targetUrl: string;
  redirectPath?: string;
  webAppBaseUrl?: string;
}

export interface OpenExternalSsoOptions {
  clientId?: SsoClientId;
  templateId?: string;
  pageId?: string;
  quickFormId?: string;
}

const PRODUCTION_WEB_APP_URL = "https://getaipilot.in";

const isLoopbackUrl = (value: string): boolean =>
  /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(
    value.trim(),
  );

/** Returns a public web-app origin suitable for external mobile handoffs. */
export function getWebAppBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_WEB_APP_URL?.trim();
  if (configuredUrl && /^https?:\/\//i.test(configuredUrl) && !isLoopbackUrl(configuredUrl)) {
    return configuredUrl.replace(/\/+$/, "");
  }

  return PRODUCTION_WEB_APP_URL;
}

/**
 * Constructs the direct web redirect path for a given target tool.
 */
export function buildRedirectPath(
  clientId?: SsoClientId,
  templateId?: string,
  quickFormId?: string,
  pageId?: string,
): string {
  const pageSuffix =
    pageId && pageId.trim().length > 0
      ? `?pageId=${encodeURIComponent(pageId.trim())}`
      : "";
  switch (clientId) {
    case "quick-forms":
      return quickFormId && quickFormId !== "new"
        ? `/free-tools/quick-forms/builder/${encodeURIComponent(quickFormId)}`
        : `/free-tools/quick-forms/builder/new`;

    case "bio-builder":
      return `/free-tools/builder/${encodeURIComponent(templateId || "creators-v1")}${pageSuffix}`;

    case "bio-dashboard":
      return `/free-tools/bio-dashboard`;

    case "landing-templates":
      return templateId && templateId.trim().length > 0
        ? `/free-tools/landing-builder/${encodeURIComponent(templateId.trim())}${pageSuffix}`
        : `/free-tools/landing-templates`;

    case "landing-dashboard":
      return `/free-tools/landing-dashboard`;

    case "my-designs":
      return `/free-tools/dashboard`;

    case "telegram-conversions":
      return `/free-tools/telegram-conversions`;

    case "whatsapp-launch":
      return `/launch/whatsapp`;

    case "web":
      return `/dashboard`;

    default:
      return `/free-tools/dashboard`;
  }
}

/**
 * Constructs the fallback direct web URL for unauthenticated users or offline dev.
 */
export function buildDirectWebUrl(
  webAppUrl: string,
  clientId?: SsoClientId,
  templateId?: string,
  quickFormId?: string,
): string {
  const base = webAppUrl.replace(/\/+$/, "");
  const path = buildRedirectPath(clientId, templateId, quickFormId);
  return `${base}${path}`;
}

async function openUrlSafely(
  url: string,
  preOpenedWindow?: Window | null,
): Promise<void> {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (preOpenedWindow && !preOpenedWindow.closed) {
      preOpenedWindow.opener = null;
      preOpenedWindow.location.replace(url);
      return;
    }
    const opened = window.open(url, "_blank");
    if (opened) {
      opened.opener = null;
      return;
    }
    window.location.assign(url);
    return;
  }

  try {
    await Linking.openURL(url);
  } catch (err: any) {
    Alert.alert("Unable to open link", err?.message || "Please try again.");
  }
}

async function resolveSupabaseSession() {
  try {
    const { data } = await supabase.auth.getSession();
    const current = data?.session;
    if (current?.access_token) {
      const expiresAtMs = (current.expires_at ?? 0) * 1000;
      if (!expiresAtMs || expiresAtMs > Date.now() + 60_000) {
        return current;
      }

      const { data: refreshed } = await supabase.auth
        .refreshSession()
        .catch(() => ({ data: { session: null } }));
      return refreshed?.session ?? current;
    }
  } catch {}

  try {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed?.session?.access_token) {
      return refreshed.session;
    }
  } catch {}

  try {
    const { accessToken, refreshToken } = await authStorage.getSession();
    if (accessToken && refreshToken) {
      const { data: restored } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (restored?.session?.access_token) {
        return restored.session;
      }
    }
  } catch {}

  return null;
}

/** Opens the web app using the current session (with SSO) or direct web URL. */
export async function openExternalSSO({
  clientId = "web",
  templateId,
  pageId,
  quickFormId,
}: OpenExternalSsoOptions = {}): Promise<void> {
  const preOpenedWindow =
    Platform.OS === "web" && typeof window !== "undefined"
      ? window.open("about:blank", "_blank")
      : null;

  const webAppUrl = getWebAppBaseUrl();
  const redirectPath = buildRedirectPath(clientId, templateId, quickFormId, pageId);
  const directFallbackUrl = `${webAppUrl}${redirectPath}`;

  const [storedToken, supabaseSession] = await Promise.all([
    authStorage.getAccessToken().catch(() => null),
    Promise.race([
      resolveSupabaseSession(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]),
  ]);
  const supabaseToken = supabaseSession?.access_token || null;

  // 1. If we have a valid Supabase session locally, authenticate directly via
  // /auth/callback#access_token=...&refresh_token=... which sets the web
  // browser session and redirects to `next` (landing builder, bio builder, quick-forms, etc.).
  if (supabaseToken && supabaseSession?.refresh_token) {
    const ssoUrl = `${webAppUrl}/auth/callback?next=${encodeURIComponent(
      redirectPath,
    )}#access_token=${encodeURIComponent(
      supabaseToken,
    )}&refresh_token=${encodeURIComponent(
      supabaseSession.refresh_token,
    )}&token_type=bearer`;

    await openUrlSafely(ssoUrl, preOpenedWindow);
    return;
  }

  // 2. Request an authenticated callback or magic link from the BFF.
  if (storedToken) {
    try {
      const response = await apiClient.post<{ success: boolean; ssoUrl: string }>(
        "/mobile/v1/auth/sso-url",
        {
          redirectPath,
          webAppUrl,
        },
      );

      if (response?.ssoUrl && !isLoopbackUrl(response.ssoUrl)) {
        await openUrlSafely(response.ssoUrl, preOpenedWindow);
        return;
      }
    } catch (bffErr) {
      console.warn(
        "[openExternalSSO] BFF SSO generation failed:",
        bffErr,
      );
    }
  }

  // 3. Fallback: try Supabase token without refresh_token on /auth/callback
  if (supabaseToken) {
    const ssoUrl = `${webAppUrl}/auth/callback?next=${encodeURIComponent(
      redirectPath,
    )}#access_token=${encodeURIComponent(
      supabaseToken,
    )}&refresh_token=&token_type=bearer`;

    await openUrlSafely(ssoUrl, preOpenedWindow);
    return;
  }

  // An authenticated app session should never silently drop into a logged-out
  // page, so let the user choose to open the web login page or retry.
  if (useAuthStore.getState().isAuthenticated) {
    if (Platform.OS === "web") {
      await openUrlSafely(directFallbackUrl, preOpenedWindow);
      return;
    }

    Alert.alert(
      "Could not auto sign in to the web tool",
      "Your mobile session could not be synced automatically. You can open the page and sign in directly, or sign out and back in to refresh.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Open Web Page",
          onPress: () => {
            void openUrlSafely(directFallbackUrl);
          },
        },
      ],
    );
    return;
  }

  // 4. Guest fallback. This opens the requested tool without a session.
  await openUrlSafely(directFallbackUrl, preOpenedWindow);
}

/** Opens the full web application dashboard with a one-time Supabase SSO handoff. */
export async function openAuthenticatedWebApp(): Promise<void> {
  await openExternalSSO({ clientId: "web" });
}

/**
 * Opens GetAiPilot (/launch/whatsapp) via authenticated SSO, which then
 * automatically redirects to GAP WhatsApp (https://wb.getaipilot.in).
 */
export async function openWhatsAppSso(): Promise<void> {
  await openExternalSSO({ clientId: "whatsapp-launch" });
}

/** Opens specific web dashboards (Bio, Landing, or My Designs) with seamless SSO. */
export async function openAuthenticatedDashboard(
  target: "bio-dashboard" | "landing-dashboard" | "my-designs" = "my-designs",
): Promise<void> {
  await openExternalSSO({ clientId: target });
}

/**
 * Starts a browser builder or template editor with a one-time Supabase SSO handoff.
 */
export function openAuthenticatedTemplate(
  targetTool:
    | "landing-templates"
    | "bio-builder"
    | "bio-dashboard"
    | "landing-dashboard"
    | "my-designs"
    | "telegram-conversions",
  templateId?: string,
  pageId?: string,
): Promise<void>;
export function openAuthenticatedTemplate(options: {
  targetTool: "quick-forms";
  quickFormId?: string;
}): Promise<void>;
export async function openAuthenticatedTemplate(
  targetOrOptions:
    | "landing-templates"
    | "bio-builder"
    | "bio-dashboard"
    | "landing-dashboard"
    | "my-designs"
    | "telegram-conversions"
    | { targetTool: "quick-forms"; quickFormId?: string },
  templateId?: string,
  pageId?: string,
): Promise<void> {
  if (typeof targetOrOptions === "object") {
    const quickFormId = targetOrOptions.quickFormId?.trim();

    await openExternalSSO({
      clientId: "quick-forms",
      ...(quickFormId ? { quickFormId } : {}),
    });
    return;
  }

  const normalizedTemplateId = templateId?.trim() ?? "";
  const finalTemplateId =
    !normalizedTemplateId && targetOrOptions === "bio-builder"
      ? "creators-v1"
      : normalizedTemplateId;
  const normalizedPageId = pageId?.trim() ?? "";

  await openExternalSSO({
    clientId: targetOrOptions,
    ...(finalTemplateId ? { templateId: finalTemplateId } : {}),
    ...(normalizedPageId ? { pageId: normalizedPageId } : {}),
  });
}
