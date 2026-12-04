# GetAiPilot Mobile & BFF — Security, Functional, and UI Bug Audit Report

**Repositories Covered:** `getaipilot-app` (Expo / React Native + Supabase Edge Functions) & `Getaipilot-bff` (Fastify API Gateway)  
**Audit Date:** December 4, 2026  
**Scope:** Static code review, runtime verification in Waydroid (Android / Expo Go), TypeScript/ESLint diagnostics, and BFF endpoint verification.

---

## Executive Summary

| Category | Open Issues | Already Fixed (Workspace) | Notes |
| --- | :---: | :---: | --- |
| **Critical — Security, Auth & Payment Integrity** | 10 | 5 | Immediate fix & BFF deployment required |
| **High — Auth, Network, RBAC & Data Integrity** | 10 | 5 | Includes cross-tenant risks, secrets, and validation gaps |
| **Medium / Low — Functional, Navigation & Infra** | 17 | 1 | Broken routes, placeholder actions, memory/session bugs |
| **UI, Layout & Encoding** | 10 | 2 | Live screenshots saved in `bugs/` |
| **Build Quality (TS / ESLint)** | 2 suites | — | `11` TS errors; `1,104` ESLint issues (`689` errors) |

> **Deployment Note:** Fixes already applied inside `Getaipilot-bff` (listed in [Section 6](#6-already-fixed-in-current-workspace)) will only protect live mobile traffic once `Getaipilot-bff` is deployed/restarted on `https://app.getaipilot.com`.

---

## 1. Critical Security, Auth & Payment Integrity Issues (Open)

### CRIT-01 · Unauthenticated Account Takeover in Supabase Edge Function `web-handoff`
- **Location:** `getaipilot-app/supabase/functions/web-handoff/index.ts`
  - `decodeJwtPayload` (L78–88), `resolveAuthenticatedUser` (L374–418), `createHandoff` (L420–500), `resolveSocialSsoUrl` (L262–372), `consumeHandoff` (L587–638)
- **Root Cause:** When `supabaseAuth.auth.getUser(token)` fails, `resolveAuthenticatedUser` decodes the JWT payload without signature verification (L392–408) and then **unconditionally falls back to `body.userEmail` with no auth header at all** (L413–415).
- **Impact:** Any unauthenticated attacker can send `{"userEmail":"victim@domain.com","targetTool":"social-dashboard"}` and receive a live `magiclink` / SocialPilot SSO URL (`resolveSocialSsoUrl` calls `supabaseAdmin.auth.admin.generateLink`). Forging an unsigned JWT also allows inserting and consuming `web_handoff_codes` to obtain `tokenHash`, `emailOtp`, and `actionLink`.
- **Additional Bug:** When `bodyEmail` fallback runs, `user.id` is set to the email string, failing `web_handoff_codes.user_id` (`uuid not null`), yet `createHandoff` logs and returns HTTP `200` (L492–494).
- **Recommended Fix:** Require valid, verified authentication (`supabaseAuth.auth.getUser(token)` or cryptographically verified BFF JWT), remove `decodeJwtPayload` and `body.userEmail` fallbacks, and abort on DB insert failure.

### CRIT-02 · WebView Razorpay Checkout Bypasses Failed Payment Verification
- **Location:**
  - `getaipilot-app/src/components/payments/RazorpayOfficialCheckoutModal.tsx` (`DEFAULT_KEY_ID` L27; `handleMessage` L217–257)
  - `getaipilot-app/src/core/payments/nativeRazorpayService.ts` (`DEFAULT_KEY_ID` L10; `launchCheckout` L39–87)
- **Root Cause:** Inside `RazorpayOfficialCheckoutModal.handleMessage`, any error thrown by `RazorpayApiService.verifyPayment(...)` is caught (L238–251), yet the `catch` block still constructs `{ status: 'SUCCESS' }` and invokes `options.onSuccess(verifiedResult)` (L255–257). Both files also default to `rzp_test_TDi7sLSJAYc8FV` and proceed without `orderId` if `getConfig()` or `createOrder()` fail.
- **Impact:** Failed, tampered, or unverified WebView checkout callbacks trigger client-side `onSuccess` (updating subscription UI and triggering client-side DB/referral writes in `plans.tsx`).
- **Recommended Fix:** Surface verification failure via `onFailure` / error state, never construct `'SUCCESS'` in `catch`, and require a server-created `orderId`.

### CRIT-03 · Client-Side Referral Discount Bypass & Unsafe Direct Subscription Writes
- **Location:**
  - `getaipilot-app/app/account/plans.tsx` (L188–200, `hasReferralDiscount` L472, `handleApplyReferralDiscount` L475–511, `handleCheckout` L606–789)
  - `getaipilot-app/src/services/referralService.ts` (`checkAndCompleteReferralReward` L914–1017)
- **Root Cause:** `handleApplyReferralDiscount` sets `isDiscountApplied(true)` for any string `code.length >= 3` even if `linkReferrerManually` throws (L490–507), and `hasReferralDiscount` trusts that local state. After checkout, `plans.tsx` runs client-side `.update(...).order(...).limit(1)` on `app_subscription_payments` (unsafe if PostgREST ignores `limit` on `PATCH`), and `checkAndCompleteReferralReward` falls back to direct client writes into `referrals` and `referral_rewards`.
- **Recommended Fix:** Move referral validation, discount computation, subscription activation, and reward crediting strictly server-side (BFF / verified Edge Function webhook).

### CRIT-04 · Cross-Tenant IDOR in WhatsApp Conversations & Outbound Messaging
- **Location:**
  - `Getaipilot-bff/src/adapters/whatsapp.adapter.ts` (`getMessages` L1200–1237, `sendMessage` L1328–1543, `getOrCreateConversation` L1644–1648)
  - `Getaipilot-bff/src/services/inbox.service.ts` (`getConversationDetails` L66–102, `sendMessage` L129–172)
- **Root Cause:** `getMessages` takes no `orgId` and queries `w_conversations` / `w_messages` without `.eq('organization_id', orgId)` (and `InboxService.getConversationDetails` still calls `getMessages` even if the org check returned `null`). `WhatsAppAdapter.sendMessage` looks up `w_conversations` and `w_contacts` without filtering by `organization_id`, decrypts the victim org's Meta access token (`access_token_encrypted`), and dispatches messages via the victim's `phone_number_id`.
- **Recommended Fix:** Scope every conversation, contact, message, and WABA lookup/insert by the authenticated caller's `organization_id`.

### CRIT-05 · Cross-Tenant IDOR in Voice AI (Calls, Recordings, Transcripts, Assistants, Campaigns)
- **Location:**
  - `Getaipilot-bff/src/adapters/voice.adapter.ts` (`resolveVoiceContext` L280–293, `getCallDetails` L819–878, `getCallTranscript` L884–895, `getCallRecording` L901–920, `triggerOutboundCall` L997–1165, `createCampaign` L1594–1618, `assignPhoneNumber` L2008–2031)
  - `Getaipilot-bff/src/routes/voice.routes.ts` (L40–59)
- **Root Cause:**
  - `getCallDetails`, `getCallTranscript`, and `getCallRecording` call `${vomyraBaseUrl}/v1/calls/${callId}` using the global `VOMYRA_API_KEY` without checking if `callId` belongs to `ctx.userWorkspaceIds` (plus unvalidated/unencoded `callId`).
  - `triggerOutboundCall`, `createCampaign`, and `assignPhoneNumber` query `assistants` and `phone_numbers` without `.in('workspace_id', ctx.userWorkspaceIds)`, accept unverified `assignedNumber`, fall back to global `GET /v1/numbers` `list[0]`, and ignore `reserve_workspace_credits` RPC errors (L1653–1661).
  - `resolveVoiceContext` (L280–293) adds `hubOrganizationId` to `userWorkspaceIds` if any workspace shares that UUID without checking membership/ownership.
- **Recommended Fix:** Verify ownership against `ctx.userWorkspaceIds` before every Vomyra lookup or outbound call/campaign mutation, encode path parameters, and fail closed on credit reservation errors.

### CRIT-06 · Cross-Tenant IDOR, Plaintext LLM Keys & Platform Revenue Leak in Telegram
- **Location:** `Getaipilot-bff/src/adapters/telegram.adapter.ts`
  - `getSubManagerDashboard` (L989–1002), `toggleSubManagerLandingPage` (L1166–1180), `deleteSubManagerLandingPage` (L1182–1195), `getSubPlans` (L1197–1240), `getChatbots` (L1707), `resetChatbotHistory` (L1743–1754), `getChatbotSessions` (L1756–1781), `getChatbotUserMessages` (L1783–1807), `mapTrackerChannel` (L2059–2079), `deleteTrackerBot` (L2081–2094)
- **Root Cause:**
  - `toggleSubManagerLandingPage`, `deleteSubManagerLandingPage`, `mapTrackerChannel`, and `deleteTrackerBot` update/delete strictly by `id` without `.eq('user_id', context.userId)`.
  - `getSubPlans` computes `effectiveUserId` and ignores it, returning all tenants' plans and slugs.
  - `getSubManagerDashboard` falls back to summing **all platform `payments`** where `status = 'success'` when a creator's own revenue is `0`.
  - Chatbot session/history endpoints do not verify bot ownership, and `getChatbots` returns plaintext LLM `api_key`.
- **Recommended Fix:** Enforce `user_id` ownership on all Telegram queries/mutations, remove platform-wide revenue fallback, and redact/omit LLM `api_key` in API responses.

### CRIT-07 · Negative-Quantity Wallet Credit & Free Reaction Orders (`TelegramAdapter`)
- **Location:**
  - `Getaipilot-bff/src/adapters/telegram.adapter.ts` (`createReactionOrder` L1586–1640)
  - `Getaipilot-bff/src/routes/telegram.routes.ts` (`POST /telegram/reactions/order` L273–283)
- **Root Cause:** `payload.quantity` lacks Zod validation. Negative `quantity` yields negative `costCharged`, passing `currentWallet.balance >= costCharged` (L1629) and **crediting** the user's wallet (`balance - (-cost)`). Even with positive quantity, orders are inserted as `status: 'Completed'` *before* checking wallet balance, and insufficient/missing wallets silently skip deduction.
- **Recommended Fix:** Validate positive integer `quantity` with Zod, deduct wallet balance atomically (RPC / conditional update) *before* creating the order, and reject insufficient balances.

### CRIT-08 · CRM Cross-Tenant Org Hijacking, Missing RBAC & Secret Exposure
- **Location:**
  - `Getaipilot-bff/src/services/crm/crm.repository.ts` (`resolveCrmContext` L50–54 & L106–119; `getMembers*` L765–790)
  - `Getaipilot-bff/src/services/crm.service.ts` (`createContact` L109–113)
  - `Getaipilot-bff/src/routes/crm.routes.ts` (`leadCreateSchema` L96; all routes L11–801), `team.routes.ts` (L15–417), `inbox.routes.ts` (L9–149)
- **Root Cause:**
  - `resolveCrmContext` matches organizations using email username prefix (`slug.ilike.${username}%,name.ilike.${username}%`), enabling any user with an email like `sales@...` to hijack another tenant's CRM, and omits `.eq('is_active', true)` on `crm_members`.
  - `createContact` allows overriding `org_id` via `data.org_id`.
  - None of `crm.routes.ts`, `team.routes.ts`, or `inbox.routes.ts` enforce `requirePermission(...)`, allowing `Agent` roles to delete CRM records, modify members/roles, approve leave/attendance, and reassign conversations. `getMembers*` also exposes `access_token` and `tracker_key`.
- **Recommended Fix:** Remove email-prefix org guessing, require active membership, ignore client `org_id`, strip sensitive token columns from member queries, and enforce `requirePermission(...)` on all routes.

### CRIT-09 · Unverified `x-social-token` Header & SSRF in `SocialAdapter`
- **Location:**
  - `Getaipilot-bff/src/routes/social.routes.ts` (`preHandler` L9–19, `createPostSchema` L152–175)
  - `Getaipilot-bff/src/adapters/social.adapter.ts` (`isSocialSupabaseToken` L99–115, `requestUpstream` L561–572, `createPost` L996–1014)
- **Root Cause:** `isSocialSupabaseToken` only base64-decodes the JWT payload without verifying its signature (and treats missing `exp` as valid), allowing spoofed `x-social-token` / `x-socialpilot-token` headers. `createPost` executes `await fetch(url)` on arbitrary `mediaUrls` without URL/IP/size restrictions (SSRF).
- **Recommended Fix:** Cryptographically verify social tokens via the Social Supabase Auth client and enforce strict `https://` + public-IP/DNS SSRF checks and size limits on `mediaUrls`.

### CRIT-10 · Unauthenticated CRM Anon-Key Fallbacks & Client Delete Before Ownership Check
- **Location:**
  - `getaipilot-app/src/features/crm/api/crm.api.ts` (L68–110, 182–304, 349–431, 540–685)
  - `getaipilot-app/src/features/telegram/api/subManagerService.ts` (`deleteLandingPage` L745–771)
- **Root Cause:** `crm.api.ts` falls back on BFF errors to direct PostgREST REST calls using only the hardcoded `anon` key (without user JWT), and `getContact` / `updateContact` omit `org_id`. `subManagerService.deleteLandingPage` deletes `pending_earnings`, `payments`, `tg_channel_subscriptions`, `tg_payment_links`, and `tg_plans` by `landing_page_id` *before* verifying `.eq('user_id', userId)` on `tg_landing_pages`.
- **Recommended Fix:** Remove `anon`-key REST fallbacks and perform all cascading deletes strictly on the BFF after verifying ownership.

---

## 2. High Risk Auth, Network, Secrets & Business Logic Flaws (Open)

1. **Production Cleartext HTTP Fallback, Refresh Mutex Bypass & Zombie Sessions:**
   - `getaipilot-app/src/core/api/client.ts` (`getFallbackBaseUrl` L125–130, `createFallbackClient` L149–155, L204–321): Lacks `__DEV__` guard, retrying failed/404 `https://app.getaipilot.com` requests against cleartext `http://192.168.240.1:4000` / `http://localhost:4000` with bearer tokens; `createFallbackClient` bypasses the single-flight refresh mutex.
   - `getaipilot-app/src/core/store/authStore.ts` (L111–123, L259, L348, L437–445, L553, L594–599): `setOnUnauthorized` clears BFF storage without calling `supabase.auth.signOut({ scope: 'local' })`, allowing `loadSession()` to revive the session; fallback `User` objects assign wildcard `permissions: ['*']`.
2. **JWT Type Confusion & Unchecked WebSocket Auth:**
   - `Getaipilot-bff/src/routes/auth.routes.ts` (L390–398, L452) & `Getaipilot-bff/src/server.ts` (L73–94): `accessToken`, `refreshToken`, and `webview_session` share `JWT_SECRET` without enforcing a `type` claim. `POST /refresh` accepts access/webview tokens; WebSocket `/mobile/v1/realtime` skips `webview_session` and `device_session` revocation checks and accepts query-string tokens lacking `organization_id`.
3. **Open Redirect & Credential Exposure in SSO Handoff URLs:**
   - `Getaipilot-bff/src/routes/auth.routes.ts` (`/sso-url` L650–733), `Getaipilot-bff/src/adapters/social.adapter.ts` (`getSocialHandoffUrl` L433–535, `getConnectUrl` L338–362), `Getaipilot-bff/src/adapters/voice.adapter.ts` (`getVoiceHandoffUrl` L485–551), and `getaipilot-app/src/lib/template-deep-link.ts` (L174–185): Unvalidated `webAppUrl` / `redirectPath` (including `//evil.com`) and URL path traversal via `provider`; live `access_token` / `refresh_token` appended to URL hashes/queries.
4. **Mass Assignment in CRM & Team Mutations:**
   - `Getaipilot-bff/src/routes/crm.routes.ts` (L314–790), `team.routes.ts` (L54–285), and `crm.repository.ts` (L800–1174): Unvalidated `request.body as any` spread directly into `.insert()` / `.update()`, allowing overwrite of `id`, `org_id`, `role`, `status`, `amount_paid`, or `is_deleted`.
5. **PostgREST Filter Injection:**
   - `Getaipilot-bff/src/services/crm/crm.repository.ts` (L112, L308–311, L699–702), `whatsapp.adapter.ts` (L448–450), `social.adapter.ts` (L1322): Unescaped user strings interpolated into `.or(...)` and `product_key=eq.${productKey}`.
6. **WhatsApp Broadcast Approval & Billing Bypass:**
   - `Getaipilot-bff/src/services/whatsapp.service.ts` (`createBroadcast` L238–265): Unmatched template names bypass `selectedTemplate.status !== 'APPROVED'`, recipient count is hardcoded to `150` for balance checks, and `whatsapp_wallets.balance_paise` is never locked/deducted.
7. **Free Voice Number Claiming:**
   - `Getaipilot-bff/src/adapters/voice.adapter.ts` (`buyPhoneNumber` L1949–1986) & `voice.routes.ts` (L194–204): Inserts 30-day `phone_numbers` rows without payment verification, credit deduction, or availability checks.
8. **Unauthenticated `social/system/*` Routes, Stored XSS Upload & Missing Write Guard:**
   - `Getaipilot-bff/src/routes/social.routes.ts` (L62–63, L294–318) & `social.adapter.ts` (`resolveDynamicAnonKey` L1233–1294, `uploadMedia` L1052–1099): `/social/system/*` accept arbitrary caller `apikey`/`x-anon-key` headers; `uploadMedia` permits `text/html` and `image/svg+xml` uploads to public `shared_files`; `/social/accounts/disconnect` requires only `social.read`.
9. **Hardcoded Secrets & Plaintext/False-Success Token Fallbacks:**
   - Live `VOMYRA_API_KEY` hardcoded in `Getaipilot-bff/src/config/env.ts` (L41) and `voice.adapter.ts` (L199, L1449); fallback `JWT_SECRET` in `social.adapter.ts` (L50).
   - `decryptToken` (`whatsapp.adapter.ts` L6–17) returns raw ciphertext when `TOKEN_ENCRYPTION_KEY` is missing/wrong length, and `sendMessage` (L1492–1513) skips Meta API delivery yet persists `status: 'sent'`.
10. **Client-Side Tab-Bar Paywall Bypass:**
    - `getaipilot-app/src/features/telegram/screens/TelegramScreen.tsx` (L489–685) & `src/features/voice/screens/VoiceScreen.tsx` (L268–300): Feature locks only guard Overview tiles; switching via `ProductFloatingBottomBar` opens `Calls`, `Campaigns`, `Contacts`, `Reactions`, `AutoForward`, and `Broadcast` screens without entitlement checks.

---

## 3. Medium / Low Functional, Reliability & Infra Bugs (Open)

### Mobile App (`getaipilot-app`)
1. **Broken `/admin` Redirect:** `app/admin/index.tsx` (L7–9) redirects to non-existent `/(tabs)/admin`.
2. **Broken Notification Deep-Link:** `src/contexts/NotificationContext.tsx` (L255) maps `social` / `social_connected` notifications to `/tools` instead of `/products/social`.
3. **Auth Guard Race Skipping Onboarding Tour:** `app/(tabs)/_layout.tsx` (L19–25) redirects directly to `/(auth)/login` without checking `HAS_SEEN_TOUR_KEY`, racing `AuthRouteGuard` in `app/_layout.tsx`.
4. **Empty Tools Category:** `app/(tabs)/tools.tsx` (L198, L241–250) lists `"AI AUDIO"` in `CATEGORIES`, but zero tools in `ALL_10_FREE_TOOLS` carry that category.
5. **Broken Phone/WhatsApp Actions on Admin Sales Leads:** `app/admin/sales-leads.tsx` (L148–160) passes `lead.email` into `handleWhatsApp` and `handleCall`.
6. **Non-Persistent Admin Monetize Screen:** `app/admin/monetize.tsx` (L379–425) uses hardcoded sample products and React `useState` with no backend persistence.
7. **Silent Supabase Failures (`link-shortener` & `NotificationContext`):** `app/tools/link-shortener.tsx` (L142–171) and `NotificationContext.tsx` (`deleteNotification` L656, `clearAllNotifications` L682) ignore Supabase `{ error }` results.
8. **Fabricated Website Audit + Timer Leaks:** `app/tools/website-audit.tsx` (L72–157) synthesizes fake vitals locally without network calls and leaves uncleaned `setTimeout`s.
9. **Social Dead/Misleading Flows:**
   - `SocialOverviewTab.tsx` (L200–231): `onOpenConnectModal()` is commented out (Connect button is a no-op).
   - `ConnectChannelModal.tsx` (L141–235) & `socialHandoff.ts` (L207–225): Returns `{ completed: true }` on OAuth cancel/dismiss and fires duplicate `'Account Connected'` alerts.
   - `SocialPlansScreen.tsx` (L228–247): Free-plan downgrade fakes success locally with no API call.
   - `ActivityInstapilotSubTab.tsx` (L134–149): AI caption generator returns a static string via uncleaned `setTimeout`.
10. **Telegram ChatBotScreen Fake Actions & Unscoped Chat Query:** `src/features/telegram/screens/ChatBotScreen.tsx` (L97–120, L231–235, L470–520): Save/Pause/Reset only show alerts; Delete button has no `onPress`; `fetchLiveChatData` falls back to querying `tg_chat_messages` unfiltered across all bots.
11. **Voice CSV Import Stub & Uncleaned Dialog Timer:** `src/features/voice/screens/ContactsScreen.tsx` (L279–285) shows a static alert instead of picking/importing CSV; `ThemedDialogContext.tsx` (L438–441) doesn't clear `hideTimerRef` on unmount.

### Backend (`Getaipilot-bff`)
12. **Multi-Device Session Overwrite & Leak (`UpstreamSessionService`):** `src/services/upstream-session.service.ts` (L56–188) stores one session per `userId`, has a refresh mutex key mismatch on single-use token rotation, and has unbounded memory growth.
13. **Broken Page Click Monitor & Push Gaps (`NotificationService`):** `src/services/notification.service.ts` (`initPageClickMonitor` L1133–1299) uses `setTimeout` instead of `setInterval` (fires once and stalls), reads entire tables unboundedly, sends sequential un-timeouted Expo requests, mixes `organizationId` into `targetUserIds` (`sendToOrg` L406–408), and ignores `user_push_tokens` in `sendToOrg`/`sendToAdmins`.
14. **Broken Upstream Service Calls & Unvalidated Params:**
    - `SocialAdapter.getMessages` (L946) / `sendMessage` (L955) omit `user`, breaking `InboxService` social inbox calls (`inbox.service.ts` L90, L144).
    - `dashboard.service.ts` (L95–98) passes `orgId` string instead of `user` to `VoiceAdapter`/`SocialAdapter` and omits `context` on Telegram.
    - `telegram.routes.ts` (L45–363), `social.routes.ts` (L117–368), `voice.routes.ts` (L112–256) lack Zod validation and URL encoding; `TelegramAdapter.userForwardRulesStore` (L820) and `WebviewAuthCodeService.pendingCodes` (L31) grow unboundedly.
    - `VoiceAdapter.getCampaignDetails` (L1550–1551) returns `campaigns[0]` on miss; `resolveVoiceContext` (L230–234) relies on default 50-user `auth.admin.listUsers()`.
    - `webview.routes.ts` (L56–93) only checks template ownership for `bio-builder` (not `landing-templates`, `flow-builder`, or `workflow-builder`).
15. **WebSocket Room Mismatch, Missing Heartbeat & Permissive CORS:**
    - `crm.service.ts` broadcasts WS events to `user.organization_id`, whereas `team.routes.ts` (L65) uses `crmOrgId`.
    - `websocket.service.ts` (L28–74) lacks socket `error` handlers/heartbeats and `try/catch` around `socket.send`.
    - `server.ts` (L51–54, L113–121) uses `cors({ origin: true, credentials: true })` and returns raw `error.message` in the global error handler.
16. **Unmounted Routes (`tools.routes.ts`):** `src/routes/tools.routes.ts` (L13–95) is not mounted in `server.ts`, lacks `requirePermission('tools.use')` & payload limits, and leaks upstream OpenAI error responses.

---

## 4. UI, Layout & Encoding Bugs (Open)

Screenshots captured from live Waydroid sessions are stored in `bugs/`:

| ID | Screen / Component | Observed Bug | Evidence / Location |
| --- | --- | --- | --- |
| **UI-01** | **Home** (`AnimatedWorkspaceCards`) | `Forms` (`0`) truncates `"Tap to create your first f..."`; `Links` (`0`) shows hardcoded `"+1 this week"`; `botsCount` hardcoded to `5`. | [bugs/01-home-links-and-forms-cards.png](file:///home/metabull/Projects/mobile/bugs/01-home-links-and-forms-cards.png) · `AnimatedWorkspaceCards.tsx` L51, L65 · `app/(tabs)/index.tsx` L181 |
| **UI-02** | **Inbox → Start New Chat** | Channel chip icons (`WhatsApp`, `Telegram`, `InstaPilot`) and search icon have zero gap before text; switching to `Telegram`/`InstaPilot` still lists WhatsApp `w_contacts`. | [bugs/02-inbox-new-chat-group-jid-and-chip-spacing.png](file:///home/metabull/Projects/mobile/bugs/02-inbox-new-chat-group-jid-and-chip-spacing.png) · `NewChatBottomSheet.tsx` L52–64, L154–171, L222–235 |
| **UI-03** | **Inbox Multi-Select Bar** | `selectionBar` (`height: 52`, no top safe-area padding inside `safeArea={false}`) collides with Android status bar clock (`12:11`). | `InboxHeader.tsx` L226–233 · `InboxScreen.tsx` L407 |
| **UI-04** | **Telegram** | Connected phone pill displays `@+917067612077` (unconditional `@`); `Tracker` tab uses `logo-android` robot icon. | [bugs/03-telegram-phone-at-prefix-and-android-icon.png](file:///home/metabull/Projects/mobile/bugs/03-telegram-phone-at-prefix-and-android-icon.png) · `TelegramScreen.tsx` L82–86, L547 |
| **UI-05** | **Plans** | `Yearly` interval pill clips at right edge (`Ye`); `Single Engines` clips `Smart CRM` (`Smart`); bottom `Continue to Purchase` dock crowds `Build` card price. | [bugs/06-plans-yearly-pill-clipped.png](file:///home/metabull/Projects/mobile/bugs/06-plans-yearly-pill-clipped.png) · `app/account/plans.tsx` L1150–1209 |
| **UI-06** | **Floating Bottom Nav Overlap** | Absolutely positioned `FloatingTabBar` / `ProductFloatingBottomBar` clips/overlaps resting cards (`Upgrade` on Home, `Recent broadcasts` on WhatsApp, `Mobile Agent` on Voice AI, `Tasks` on CRM) and permits underlying card taps on Home. | [bugs/04-whatsapp-bottom-nav-overlap.png](file:///home/metabull/Projects/mobile/bugs/04-whatsapp-bottom-nav-overlap.png) · [bugs/05-voice-bottom-nav-overlap.png](file:///home/metabull/Projects/mobile/bugs/05-voice-bottom-nav-overlap.png) |
| **UI-07** | **Tools & Activity** | `Tools` clips `AI AUDIT` (`AI AUD`) & truncates `My Designs` subtitle; `Activity` takes ~8–10s on initial skeleton, clips `CRM` chip, and renders dummy/test rows (`DUMMY 5/4/3`). | `app/(tabs)/tools.tsx` · `app/(tabs)/activity.tsx` |
| **UI-08** | **Account** | `Active Platform` truncates (`Free Sandbox M...`); bottom tab bar overlaps scrolled rows below `Role`. | `app/(tabs)/account.tsx` |
| **UI-09** | **Expo Go Deep Links & Back Nav** | `app/+native-intent.tsx` (L13–37) does not strip `127.0.0.1:8082/--/`, causing **Unmatched Route**; hardware back / `<` was unresponsive on `CRM` and `Plans` in Waydroid. | `app/+native-intent.tsx` L13–37 |
| **UI-10** | **ISO-8859-1 Encoding Corruption** | Corrupted `₹` (`?`) and `\uFFFD` characters rendered across multiple files. | `SocialInboxTab.tsx` L648, L773 · `BuyDedicatedNumberModal.tsx` L82, L125, L251 · `PipelineScreen.tsx` L46–50 · `PaymentsScreen.tsx` L89, L138, L157 |

---

## 5. Build Quality: TypeScript & ESLint Diagnostics (`getaipilot-app`)

- **`npx tsc --noEmit`:** **11 errors** across 8 files:
  - `app/admin/sales-leads.tsx:84` (`RefreshControl` `onRefresh` return type mismatch)
  - `app/tools/bio-templates.tsx:323` (`Element | null` passed where `null` disallowed)
  - `app/tools/speech-to-text.tsx:896` (`WebView` props typing)
  - `src/components/payments/RazorpayOfficialCheckoutModal.tsx:291, 327, 337` (`WebView` props + implicit `any`)
  - `src/features/crm/screens/CRMHomeScreen.tsx:82` (overload mismatch)
  - `src/features/telegram/api/subManagerService.ts:297` (`acc` possibly `null`)
  - `src/features/voice/components/CreateCampaignModal.tsx:592` & `EditCampaignModal.tsx:391` (`StyleSheet.create` typing)
  - `src/services/HeadlessAudioBridge.tsx:169` (`WebView` / overload typing)
- **`npx eslint .`:** **1,104 problems** (**689 errors**, **415 warnings**).

---

## 6. Already Fixed in Current Workspace

| Area | Fix Applied | Files Updated |
| --- | --- | --- |
| **BFF Auth Bypass & JWT Forgery** | Removed passwordless email-only login fallbacks, removed email-substring admin elevation (`includes('admin')`), verified Supabase Bearer JWTs via `auth.getUser`, locked `updateUserProfile` / `saveUserBillingProfile` fields, stopped `/auth/magic-link` from returning `action_link`/`hashed_token`/`email_otp`, verified JWTs in `social.routes.ts` & `whatsapp.routes.ts`. *(Verified 13/13 BFF security tests passing; requires BFF deploy/restart.)* | `Getaipilot-bff/src/adapters/hub.adapter.ts`, `middleware/auth.middleware.ts`, `routes/auth.routes.ts`, `routes/social.routes.ts`, `routes/whatsapp.routes.ts` |
| **Razorpay BFF Verification, Pricing & XSS** | Removed `isTestMode` / `pay_test_` / `sig_test_` / QR bypasses, added server-side `pricing_plans` validation, required auth or order-bound `X-Checkout-Token` on `verify-web-checkout`, escaped HTML/JS in `checkout-page` and `payment-success`, required strict `status === 'success'` on client edge verify. | `Getaipilot-bff/src/services/razorpay.service.ts`, `routes/payment.routes.ts` · `getaipilot-app/src/core/payments/razorpayService.ts` |
| **Admin, Push & Redirect Routes** | Required `authenticateToken` + `requireAdmin` on `/admin/*` broadcast routes, bound `/user/push-token` & `/user/test-push` to authenticated `user_id` (and removed `skipAuth` on mobile), enforced `isSafeUrl` (`http:`/`https:` + allowlisted domains) in `/r/:slug`. | `Getaipilot-bff/src/routes/billing.routes.ts`, `routes/redirect.routes.ts` · `getaipilot-app/src/services/notificationService.ts` |
| **WhatsApp Group Leak in Contacts** | Filtered `@g.us`, `@broadcast`, and `@newsletter` out of Inbox **Start New Chat**, WhatsApp contacts UI, and BFF `WhatsAppAdapter.getContacts()`. | `getaipilot-app/src/lib/utils.ts`, `NewChatBottomSheet.tsx`, `inboxApi.ts`, `WhatsAppContactsScreen.tsx` · `Getaipilot-bff/src/adapters/whatsapp.adapter.ts` |
| **Unread Inbox Card Shadow Bleed** | Replaced semi-transparent `rgba` backgrounds with opaque hex colors in `ConversationCard` to eliminate Android `elevation` shadow bleed. | `getaipilot-app/src/features/inbox/components/ConversationCard.tsx` |
