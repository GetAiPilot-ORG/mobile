# Security Remediation Report

## 1. Executive Summary
This report documents all critical and high-severity security vulnerabilities remediated across `getaipilot-app` (Expo/React Native + Supabase Edge Functions) and `Getaipilot-bff` (Fastify API Gateway).

## 2. Remediated Vulnerabilities

### Phase 1: Authentication, Session Security & Secrets (CRIT-01)
- **Supabase `web-handoff` Edge Function** (`getaipilot-app/supabase/functions/web-handoff/index.ts`):
  - Removed `decodeJwtPayload()` and unauthenticated `body.userEmail` fallback.
  - Enforced cryptographic verification via `supabaseAuth.auth.getUser(token)`.
  - Enforced error return (`500`) on `web_handoff_codes` insert failure.
  - Restricted `localhost`/`.local` origins behind `ALLOW_LOCAL_WEB_APP_URL === "true"` and required `https:` for allowlisted domains.
  - Redacted `email`, `targetUrl`, and `socialSsoUrl` from logs.
- **BFF Auth Middleware & HubAdapter** (`Getaipilot-bff/src/middleware/auth.middleware.ts`, `src/adapters/hub.adapter.ts`):
  - Removed unverified JWT base64 decoding fallback that granted `role: 'Owner'`, `permissions: ['*']`, `subscription_tier: 'GAP Pro'`. Replaced with cryptographic `HubAdapter.verifySupabaseAccessToken(rawToken)` and persisted role lookup.
  - Removed password-bypass fallbacks (`profiles`/`users`/`auth.admin.listUsers`/`createUser`) in `HubAdapter.authenticateUser()`.
  - Removed email-domain/substring admin elevation (`@getaipilot.in`, `admin@metabull.io`, `includes('admin')`).
  - Added field allowlist to `HubAdapter.updateUserProfile()` preventing mass-assignment of `is_admin`, `role`, `organization_id`.
- **Token Purpose Separation, Rotation & Revocation** (`src/routes/auth.routes.ts`, `src/services/session-security.service.ts`, `src/server.ts`):
  - Enforced `token_type` (`access` vs `refresh` vs `webview_session`) and JWT `iss`/`aud`.
  - Implemented refresh token `jti` rotation & replay revocation in `SessionSecurityService`.
  - Revoked sessions are blocked on both HTTP (`authenticateToken`) and WebSocket (`/mobile/v1/realtime`).
  - Replaced `/sso-url` `#access_token=...` fragment leakage with short-lived opaque `WebviewAuthCodeService` `auth_code` exchange and origin allowlisting.
  - Restricted `/magic-link` to authenticated callers without returning `action_link`/`hashed_token`/`email_otp` in HTTP responses.
- **Mobile Cleartext HTTP & Hardcoded Secrets**:
  - Blocked `http://` BFF URLs and local fallbacks when `!__DEV__` (`getaipilot-app/src/core/api/client.ts`).
  - Removed hardcoded `VOMYRA_API_KEY` defaults (`env.ts`, `voice.adapter.ts`) and JWT fallback secret (`social.adapter.ts`).
  - Enforced fail-closed `TOKEN_ENCRYPTION_KEY` validation in `whatsapp.adapter.ts` `decryptToken()`.

### Phase 2: Payment, Referral & Wallet Integrity (CRIT-02, CRIT-03, CRIT-07)
- **Razorpay**:
  - Removed test-mode verification bypasses (`isTestMode`, `pay_test_`, `sig_test_`, `rzp_test_`) and hardcoded keys.
  - Enforced timing-safe HMAC-SHA256 signature verification + authoritative Razorpay `/payments/:id` & `/orders/:id` checks (status, `notes.userId` ownership, amount, currency) + idempotent `razorpay_payment_id` check.
  - Added raw-body `POST /mobile/v1/payments/razorpay/webhook` with timing-safe `x-razorpay-signature` verification.
  - Secured `POST /payments/razorpay/verify-web-checkout` with `authenticateToken`.
  - Updated `RazorpayOfficialCheckoutModal.tsx` and `nativeRazorpayService.ts` to require a server-created order before launching checkout and never invoke `onSuccess` on verification failure.
- **Referrals**: Removed direct client-side `referrals.update` / `referral_rewards.insert` fallback in `referralService.ts`.
- **Telegram Wallet & Reactions**: Validated `quantity` as integer `[10, 100000]`, enforced server-side pricing, rejected missing/insufficient wallets, implemented optimistic-locked atomic balance deduction with rollback on failure, and set initial order status to `Pending`.
- **WhatsApp & Voice Billing**: Enforced approved template + non-zero eligible recipients + credit balance check in `whatsapp.adapter.ts`, and duplicate check + atomic credit reservation/ledger entry in `voice.adapter.ts` `buyPhoneNumber()`.

### Phase 3 & 4: Tenant Isolation, RBAC, SSRF, CORS & WebSocket
- Removed Voice implicit UUID workspace membership & `list[0]` phone fallback (`voice.adapter.ts`).
- Added ownership checks to Telegram `resetChatbotHistory`, `getChatbotSessions`, `getChatbotUserMessages`, `mapTrackerChannel`, `deleteTrackerBot`, and redacted plaintext `api_key` in `getChatbots` (`telegram.adapter.ts`).
- Removed `data.org_id` override in `crm.service.ts` and enforced `requirePermission` across `crm.routes.ts` & `team.routes.ts`.
- Removed caller-supplied `x-social-token` / `apikey` / unverified JWT decode bypasses and secured `/social/system/*` in `social.routes.ts`.
- Created `Getaipilot-bff/src/utils/security.ts` (`assertSafeRemoteUrl`, `sanitizePostgrestValue`, `createRateLimiter`), enforced `https:` in `redirect.routes.ts`, restricted production CORS in `server.ts`, and added WS heartbeat/cleanup in `websocket.service.ts`.
