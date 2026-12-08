# Razorpay Payment & Route API Integration Audit

**Audit Scope:** `getaipilot-app` (Mobile App + Supabase Edge Functions) and `Getaipilot-bff` (Mobile Backend / API Gateway)  
**Mode:** Read-Only Investigation  
**Context:** Razorpay Route API returning `HTTP 403 Forbidden`; Razorpay Support Ticket `#22269388` requesting static outbound IP (`getaipilot.in` -> `89.116.133.158`, Mobile BFF VPS -> `72.60.202.148`).

---

## 1. Executive Summary

1. **Where Razorpay API Requests Originate Today:**
   - **Standard Payments (`/v1/orders`, verification):** Both the mobile app (`RazorpayApiService` in `getaipilot-app`) and the BFF (`RazorpayService` in `Getaipilot-bff`) **prioritize calling Supabase Edge Functions** (`create-payment-session`, `verify-platform-payment`) first. The BFF only calls `https://api.razorpay.com/v1/orders`, `/v1/payments/{id}`, and `/v1/orders/{id}` directly as a **fallback** if the Edge Function fails or is unavailable.
   - **Payment Links (`/v1/payment_links`) & Dynamic UPI QR (`/v1/payments/qr_codes`):** Implemented in `Getaipilot-bff` (`RazorpayService`) and wrapped in `getaipilot-app` (`RazorpayApiService`), but **unused in active mobile UI** (`createPaymentLink` also tries Supabase Edge Function `create-razorpay-payment-link` first).
   - **Razorpay Route (Linked Accounts, Stakeholders, Products, Transfers):** **100% routed through Supabase Edge Functions** (`create-linked-account` and `release-transfer`) invoked directly by the mobile app (`subManagerService.ts`). **`Getaipilot-bff` has zero Razorpay Route endpoints or `api.razorpay.com/v2/*` / `/v1/transfers` calls.**
2. **Root Cause of `HTTP 403 Forbidden`:**
   - Because `create-linked-account` and `release-transfer` run on **Supabase Edge Functions** (`https://uklxlappjcuvdqjvecfh.supabase.co/functions/v1/...`), outbound requests to `api.razorpay.com` originate from **Supabase/Deno dynamic shared IPs**, not the static VPS IP (`72.60.202.148`) or website IP (`89.116.133.158`). Razorpay Route endpoints enforce IP whitelisting, causing `403 Forbidden`.
3. **Can `Getaipilot-bff` Handle Razorpay Route Using the VPS IP (`72.60.202.148`)?**
   - **Yes.** `Getaipilot-bff` already runs on the VPS (`https://app.getaipilot.com` in production `eas.json`), already holds `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`, and already connects to Hub Supabase (`HubAdapter`) and Telegram Supabase (`TelegramAdapter`).
   - No separate proxy service is needed. However, Route logic does **not** currently exist in `Getaipilot-bff` and must be implemented in `RazorpayService` + `payment.routes.ts` (or `telegram.routes.ts`), and `subManagerService.ts` must be updated to call the BFF instead of Supabase Edge Functions.
4. **Missing Source Code Note:**
   - The source code for `create-payment-session`, `verify-platform-payment`, `create-razorpay-payment-link`, `create-linked-account`, and `release-transfer` is **not present** in either `getaipilot-app` or `Getaipilot-bff`. In `getaipilot-app/supabase/functions/`, only `web-handoff/index.ts` exists. Those five functions are deployed externally to `uklxlappjcuvdqjvecfh.supabase.co`.

---

## 2. Architecture & Request Flow Diagram

```mermaid
flowchart LR
    subgraph Mobile["getaipilot-app (Mobile Client)"]
        UI_Plans["app/account/plans.tsx\nSocialPlansScreen.tsx"]
        UI_SubMgr["SubManagerScreen.tsx\nSubManagerPayoutModal.tsx"]
        UI_Ref["referralService.ts"]
        RzpCtx["RazorpayContext.tsx\nNativeRazorpayService / WebViewModal"]
        RzpSvc["RazorpayApiService\n(razorpayService.ts)"]
        SubSvc["subManagerService.ts"]
    end

    subgraph BFF["Getaipilot-bff (VPS: 72.60.202.148 / app.getaipilot.com)"]
        PayRoutes["payment.routes.ts\n/mobile/v1/payments/razorpay/*"]
        PaySvc["RazorpayService\n(razorpay.service.ts)"]
        TgAdapter["TelegramAdapter\n(read-only linked_accounts/payments)"]
    end

    subgraph SupabaseEdge["Supabase Edge Functions (uklxlappjcuvdqjvecfh.supabase.co - Dynamic IPs)"]
        EF_Order["create-payment-session"]
        EF_Verify["verify-platform-payment"]
        EF_Link["create-razorpay-payment-link"]
        EF_RouteAcc["create-linked-account"]
        EF_RouteXfer["release-transfer"]
    end

    subgraph Razorpay["api.razorpay.com"]
        RZP_V1["/v1/orders, /v1/payments,\n/v1/payment_links, /v1/payments/qr_codes"]
        RZP_Route["Route APIs (IP-Whitelisted):\n/v2/accounts, /stakeholders,\n/products, /v1/transfers"]
    end

    UI_Plans --> RzpCtx --> RzpSvc
    RzpSvc -->|"Primary (createOrder, verifyPayment)"| EF_Order & EF_Verify
    RzpSvc -->|"Fallback (createOrder, verifyPayment)\n& Primary (config, QR)"| PayRoutes --> PaySvc
    PaySvc -->|"Primary"| EF_Order & EF_Verify
    PaySvc -->|"Fallback & Direct (QR, Links, Webhook)"| RZP_V1
    EF_Order & EF_Verify & EF_Link --> RZP_V1

    UI_SubMgr --> SubSvc
    SubSvc -->|"Direct (NO BFF)"| EF_RouteAcc & EF_RouteXfer
    EF_RouteAcc & EF_RouteXfer -->|"Dynamic IP -> HTTP 403"| RZP_Route

    UI_Ref -->|"DB insert only (pending)"| SupabaseDB[("Supabase DB\nreferral_withdrawals")]
    TgAdapter -.->|"Read-only"| SupabaseDB2[("Telegram Supabase\nlinked_accounts, payments")]
```

---

## 3. Inventory of Razorpay-Related Files, Functions & Routes

### 3.1 `Getaipilot-bff`

| File | Lines | Symbol / Route | Purpose / Notes |
| :--- | :--- | :--- | :--- |
| `Getaipilot-bff/package.json` | 18 | `"axios": "^1.7.9"` | No `razorpay` Node SDK installed; uses raw `axios` + Node `crypto`. |
| `Getaipilot-bff/src/config/env.ts` | 48–50 | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Env schema defaults to `''` if unset. |
| `Getaipilot-bff/src/server.ts` | 144 | `app.register(paymentRoutes, { prefix: '/mobile/v1' })` | Mounts all payment routes under `/mobile/v1`. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 64–67 | `GET /mobile/v1/payments/razorpay/config` | Returns `keyId`, `currency`, `merchantName`, `isTestMode`, `themeColor`. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 70–110 | `POST /mobile/v1/payments/razorpay/create-order` | Auth-protected order creation via `RazorpayService.createOrder`. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 113–154 | `POST /mobile/v1/payments/razorpay/create-payment-link` | Auth-protected hosted payment link creation. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 157–200 | `POST /mobile/v1/payments/razorpay/verify-payment` | Auth-protected payment signature + amount verification. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 203–243 | `POST /mobile/v1/payments/razorpay/create-qr` | Auth-protected Dynamic UPI QR creation. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 246–288 | `POST /mobile/v1/payments/razorpay/verify-qr-number` | Auth-protected QR payment verification by phone/UTR/paymentId. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 291–299 | `GET /mobile/v1/payments/razorpay/qr-status/:qrId` | Polls QR payment status. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 302–465 | `GET /mobile/v1/payments/razorpay/checkout-page` | Serves HTML page loading `https://checkout.razorpay.com/v1/checkout.js`. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 468–508 | `POST /mobile/v1/payments/razorpay/verify-web-checkout` | Authenticated callback for `checkout-page`. |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 511–534 | `POST /mobile/v1/payments/razorpay/webhook` | Raw-body HMAC-SHA256 webhook handler (`x-razorpay-signature`). |
| `Getaipilot-bff/src/routes/payment.routes.ts` | 537–565 | `GET /mobile/v1/payments/razorpay/payment-success` | Success HTML page with `getaipilot://` deep link. |
| `Getaipilot-bff/src/services/razorpay.service.ts` | 63–995 | `RazorpayService` | `RAZORPAY_BASE_URL = 'https://api.razorpay.com/v1'` (L64). See Section 4 for direct calls. |
| `Getaipilot-bff/src/adapters/hub.adapter.ts` | 515–620 | `getUserSubscriptionDetails`, `getUserInvoices`, `getBillingStatus` | Reads `app_subscription_payments` and `app_user_subscriptions` in Hub Supabase. |
| `Getaipilot-bff/src/adapters/telegram.adapter.ts` | 962–1083 | `getSubManagerDashboard` (approx.) | Read-only queries to `payments` (`razorpay_payment_id`) and `linked_accounts` (`razorpay_account_status`). |

### 3.2 `getaipilot-app`

| File | Lines | Symbol / Component | Purpose / Notes |
| :--- | :--- | :--- | :--- |
| `getaipilot-app/package.json` | 54 | `"react-native-razorpay": "^3.0.0"` | Native Razorpay checkout SDK. |
| `getaipilot-app/src/types/react-native-razorpay.d.ts` | 1–51 | `RazorpayCheckout`, `RazorpayOptions` | TypeScript declarations for native SDK. |
| `getaipilot-app/src/contexts/RazorpayContext.tsx` | 16–84 | `RazorpayProvider`, `useRazorpay` | Entry point for checkout; tries native SDK first, falls back to WebView modal. |
| `getaipilot-app/src/core/payments/nativeRazorpayService.ts` | 10–196 | `NativeRazorpayService` | Checks `NativeModules.RNRazorpayCheckout` / `TurboModuleRegistry`, creates order, opens SDK, verifies payment. |
| `getaipilot-app/src/components/payments/RazorpayOfficialCheckoutModal.tsx` | 28–477 | `RazorpayOfficialCheckoutModal` | WebView fallback loading `https://checkout.razorpay.com/v1/checkout.js`. |
| `getaipilot-app/src/core/payments/razorpayService.ts` | 44–302 | `RazorpayApiService` | Calls Supabase Edge Functions first (`create-payment-session`, `create-razorpay-payment-link`, `verify-platform-payment`), falls back to BFF `apiClient`. |
| `getaipilot-app/src/core/payments/types.ts` | 1–110 | Payment interfaces | Types for Orders, Config, QR, Payment Links. |
| `getaipilot-app/src/core/payments/validation.ts` | 1–193 | Validation helpers | Name, email, Indian mobile validation. |
| `getaipilot-app/src/core/api/client.ts` | 31–56, 144–152 | `resolveBffBaseUrl`, `getFallbackBaseUrl`, `apiClient` | Production routes to `EXPO_PUBLIC_BFF_URL` (`https://app.getaipilot.com`); rejects `bff.getaipilot.in`; fallbacks disabled in `!__DEV__`. |
| `getaipilot-app/eas.json` | 16–63 | `EXPO_PUBLIC_BFF_URL`, `EXPO_PUBLIC_SUPABASE_URL` | Production points to `https://app.getaipilot.com` and `https://uklxlappjcuvdqjvecfh.supabase.co`. |
| `getaipilot-app/app/account/plans.tsx` | 33, 211, 667, 770 | `openRazorpayCheckout` | Active UI caller for platform/ecosystem plan purchases. |
| `getaipilot-app/src/features/social/screens/SocialPlansScreen.tsx` | 21, 125, 250 | `openRazorpayCheckout` | Active UI caller for SocialPilot plan purchases. |
| `getaipilot-app/src/features/telegram/api/subManagerService.ts` | 811–881 | `releasePayout`, `saveLinkedAccount`, `disconnectLinkedAccount` | **Direct calls to Supabase Edge Functions** `release-transfer` & `create-linked-account`, plus DB update on `linked_accounts`. |
| `getaipilot-app/src/features/telegram/components/SubManagerPayoutModal.tsx` | 109, 148 | `handleSubmit`, disconnect | Active UI caller for `saveLinkedAccount` & `disconnectLinkedAccount`. |
| `getaipilot-app/src/features/telegram/screens/SubManagerScreen.tsx` | 241–272, 679 | `handleReleasePayout` | Active UI caller for `releasePayout`. |
| `getaipilot-app/src/services/referralService.ts` | 316–317, 1150–1211 | `createReferralWithdrawal` | Inserts `status: 'pending'` into `referral_withdrawals`; **no Razorpay API calls**. |
| `getaipilot-app/src/types/database.ts` | 16–55, 195 | DB table types | Defines `linked_accounts`, `payments`, `app_user_subscriptions` fields. |
| `getaipilot-app/app/admin/monetize.tsx` | 606–644 | UI labels | Static admin dashboard UI text only. |

---

## 4. Direct Calls to `api.razorpay.com`

Every direct HTTP call to `api.razorpay.com` in both repositories resides in `Getaipilot-bff/src/services/razorpay.service.ts` (via `axios` with Basic Auth `RAZORPAY_KEY_ID:RAZORPAY_KEY_SECRET`):

| Endpoint | Method | File & Lines | Trigger Condition |
| :--- | :--- | :--- | :--- |
| `https://api.razorpay.com/v1/orders` | `POST` | `razorpay.service.ts:142-157` | **Fallback only** — executed only if Edge Function `create-payment-session` fails or omits `razorpay_order_id`. |
| `https://api.razorpay.com/v1/payment_links` | `POST` | `razorpay.service.ts:187-221` | Direct when `POST /mobile/v1/payments/razorpay/create-payment-link` is called (unused in mobile UI). |
| `https://api.razorpay.com/v1/payments/{paymentId}` | `GET` | `razorpay.service.ts:305-308` | **Fallback only** — executed during `verifyPayment` only if Edge Function `verify-platform-payment` does not return `status === 'success'`. |
| `https://api.razorpay.com/v1/orders/{orderId}` | `GET` | `razorpay.service.ts:309-312` | **Fallback only** — paired with `/v1/payments/{id}` above. |
| `https://api.razorpay.com/v1/payments/qr_codes` | `POST` | `razorpay.service.ts:460-486` | Direct when `create-qr` is called (unused in mobile UI). |
| `https://api.razorpay.com/v1/payments/qr_codes/{qrId}/payments` | `GET` | `razorpay.service.ts:515-521, 558-564` | Direct when `qr-status/:qrId` or `verify-qr-number` is called (unused in mobile UI). |
| `https://api.razorpay.com/v1/payments?count=15` | `GET` | `razorpay.service.ts:586-592` | Direct fallback inside `verifyQrPaymentByNumber` (unused in mobile UI). |
| `https://api.razorpay.com/v2/accounts` | — | **Not present** | **Not implemented in either repo.** Expected inside external Supabase Edge Function `create-linked-account`. |
| `https://api.razorpay.com/v2/accounts/{id}/stakeholders` | — | **Not present** | **Not implemented in either repo.** Expected inside external Supabase Edge Function `create-linked-account`. |
| `https://api.razorpay.com/v2/accounts/{id}/products` | — | **Not present** | **Not implemented in either repo.** Expected inside external Supabase Edge Function `create-linked-account`. |
| `https://api.razorpay.com/v1/transfers` | — | **Not present** | **Not implemented in either repo.** Expected inside external Supabase Edge Function `release-transfer`. |

> **Client-side Checkout SDKs:** `react-native-razorpay` (`NativeRazorpayService.ts:134-135`) and `https://checkout.razorpay.com/v1/checkout.js` (`RazorpayOfficialCheckoutModal.tsx:163`, `payment.routes.ts:323`) run on the user's device/WebView to collect payment authorization, not server-to-server `api.razorpay.com` calls.

---

## 5. Operation-Wise Comparison & Execution Flow

| Operation | Active Mobile Entry Point | Primary Execution Path (Production) | Fallback Path | Outbound Infra Initiating `api.razorpay.com` | Status in BFF |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Payment Order Creation (`/v1/orders`)** | `app/account/plans.tsx`, `SocialPlansScreen.tsx` -> `RazorpayApiService.createOrder()` | Mobile -> `supabase.functions.invoke('create-payment-session')` | Mobile -> BFF `/create-order` -> tries `create-payment-session` again -> direct `POST /v1/orders` | **Supabase Edge Function** (Primary); **BFF VPS (`72.60.202.148`)** (Fallback) | Active (as fallback) |
| **Payment Signature Verification** | `NativeRazorpayService.ts:139` / `RazorpayOfficialCheckoutModal.tsx:238` -> `RazorpayApiService.verifyPayment()` | Mobile -> `supabase.functions.invoke('verify-platform-payment')` | Mobile -> BFF `/verify-payment` -> tries `verify-platform-payment` again -> local HMAC + `GET /v1/payments/{id}` & `/v1/orders/{id}` | **Supabase Edge Function** (Primary); **BFF VPS** (Fallback) | Active (as fallback) |
| **Subscription Activation** | Post-verification in `verify-platform-payment` or BFF `verifyPayment` | `verify-platform-payment` updates Supabase DB | BFF writes `app_subscription_payments` & `app_user_subscriptions` + `syncVoiceSubscription()` (Voice Supabase) | N/A (Supabase DB writes) | Active (as fallback + webhook) |
| **Route Linked Account Creation (`/v2/accounts`)** | `SubManagerPayoutModal.tsx:109` -> `subManagerService.saveLinkedAccount()` | Mobile -> `fetch(${SUPABASE_URL}/functions/v1/create-linked-account)` | **None** | **Supabase Edge Function** (Dynamic IP -> **403 Forbidden**) | **Missing** |
| **Stakeholder Creation (`/v2/accounts/{id}/stakeholders`)** | Bundled inside `saveLinkedAccount()` | Mobile -> `create-linked-account` Edge Function | **None** | **Supabase Edge Function** (Dynamic IP -> **403 Forbidden**) | **Missing** |
| **Product Configuration (`/v2/accounts/{id}/products`)** | Bundled inside `saveLinkedAccount()` | Mobile -> `create-linked-account` Edge Function | **None** | **Supabase Edge Function** (Dynamic IP -> **403 Forbidden**) | **Missing** |
| **Fund Transfers (`/v1/transfers`)** | `SubManagerScreen.tsx:260` -> `subManagerService.releasePayout()` | Mobile -> `fetch(${SUPABASE_URL}/functions/v1/release-transfer)` | **None** | **Supabase Edge Function** (Dynamic IP -> **403 Forbidden**) | **Missing** |
| **Settlements** | `SubManagerScreen.tsx` / `admin/monetize.tsx` | Read-only display of `pending_earnings` (`eligible_for_payout_at` 24h/7d hold) & `payments` | N/A | None (no Razorpay `/v1/settlements` API calls found) | Read-only (`TelegramAdapter`) |
| **Refunds** | None | **Not implemented** for Razorpay | N/A | None (only internal wallet balance refund in `TelegramAdapter.createReactionOrder:1674`) | **Missing** |
| **Webhook Processing** | Razorpay Dashboard -> BFF endpoint (if configured) | `POST /mobile/v1/payments/razorpay/webhook` (`payment.routes.ts:520`) | N/A | Inbound to **BFF VPS** (`payment.captured`, `order.paid` only) | Implemented (needs Dashboard URL verification) |
| **Referral Payments & Rewards** | `referralService.ts:1173` (`createReferralWithdrawal`) | Mobile inserts directly into Supabase `referral_withdrawals` (`status: 'pending'`) | N/A | None (manual/offline payout queue, no RazorpayX/Route API) | **Not in BFF** |
| **Payment Links (`/v1/payment_links`)** | None (unused) | `RazorpayApiService.createPaymentLink` -> `create-razorpay-payment-link` Edge Function | BFF `/create-payment-link` -> `POST /v1/payment_links` | **Supabase Edge Function** / **BFF VPS** | **Unused** |
| **Dynamic UPI QR (`/v1/payments/qr_codes`)** | None (unused) | `RazorpayApiService.createQrCode` -> BFF `/create-qr` | N/A | **BFF VPS** | **Unused** |

---

## 6. Dependencies & Production Routing Evidence

### 6.1 `getaipilot-app` Dependencies & Production Routing
- **Production BFF URL (`eas.json:62`, `client.ts:40-53`):** `EXPO_PUBLIC_BFF_URL` is set to `https://app.getaipilot.com` in `eas.json` (`production` profile). `client.ts:41` explicitly blocks `bff.getaipilot.in`. In production (`!__DEV__`), `getFallbackBaseUrl()` returns `null` (`client.ts:145-147`), so there is no localhost fallback.
- **Production Supabase URL (`eas.json:60`, `supabase.ts:7`):** `https://uklxlappjcuvdqjvecfh.supabase.co`.
- **Direct Edge Function Bypass:** `subManagerService.ts:818,853` constructs `${SUPABASE_URL}/functions/v1/release-transfer` and `create-linked-account` directly, completely bypassing `apiClient` and `Getaipilot-bff`.

### 6.2 `Getaipilot-bff` Dependencies
- **Runtime:** Fastify (`^4.29.1`), Axios (`^1.7.9`), Zod (`^3.24.2`), `@supabase/supabase-js` (`^2.49.1`).
- **Databases:** Hub Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), Voice Supabase (`VOICE_SUPABASE_URL`), Telegram Supabase (configured in `TelegramAdapter`), CRM Supabase, Social Supabase.
- **Credentials:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` in `env.ts`.
- **Evidence vs. Assumption:**
  - *Verified in code:* `Getaipilot-bff` has working `/v1/orders`, `/v1/payments`, `/v1/payment_links`, `/v1/payments/qr_codes`, and webhook handlers, but **zero** Route (`/v2/accounts*`, `/v1/transfers`) code.
  - *Verified in code:* `getaipilot-app` calls `create-linked-account` and `release-transfer` on Supabase Edge Functions directly.
  - *Inferred (external to these 2 repos):* The `403 Forbidden` occurs when `create-linked-account` / `release-transfer` (hosted on `uklxlappjcuvdqjvecfh.supabase.co`) call `api.razorpay.com/v2/accounts*` or `/v1/transfers` from non-whitelisted dynamic Supabase IPs.

---

## 7. Minimal Changes to Route Razorpay Route Requests Through Existing BFF

To route all Razorpay Route operations through the existing BFF VPS (`72.60.202.148`) without creating a separate proxy service or duplicating core payment logic:

1. **Whitelist `72.60.202.148` with Razorpay Support (Ticket `#22269388`):**
   - Provide `72.60.202.148` (Mobile BFF VPS IP) as the static outbound IP for Route APIs. (If `getaipilot.in` at `89.116.133.158` also calls Route APIs from the web backend, whitelist both IPs.)
2. **Add Route Endpoints to `Getaipilot-bff`:**
   - Extend `RazorpayService` (`Getaipilot-bff/src/services/razorpay.service.ts`) with:
     - `createLinkedAccount(...)`: Calls `POST https://api.razorpay.com/v2/accounts`, `POST https://api.razorpay.com/v2/accounts/{id}/stakeholders`, `POST https://api.razorpay.com/v2/accounts/{id}/products` (requesting `route` product), and `PATCH .../products/{product_id}` for bank/T&C activation, then persists to Telegram Supabase `linked_accounts`.
     - `releaseTransfer(...)`: Queries eligible `pending_earnings` (`eligible_for_payout_at <= now()`), validates `linked_accounts.razorpay_account_id`, calls `POST https://api.razorpay.com/v1/transfers` (or payment-linked transfer `/v1/payments/{id}/transfers`) from the BFF VPS, and updates `pending_earnings` / `payments`.
   - Expose authenticated routes in `Getaipilot-bff/src/routes/payment.routes.ts` (under `/mobile/v1/payments/razorpay/route/linked-account` and `/mobile/v1/payments/razorpay/route/release-transfer` with `authenticateToken`).
3. **Update `getaipilot-app/src/features/telegram/api/subManagerService.ts`:**
   - Replace `fetch('${SUPABASE_URL}/functions/v1/create-linked-account')` (L853) with `apiClient.post('/mobile/v1/payments/razorpay/route/linked-account', ...)`.
   - Replace `fetch('${SUPABASE_URL}/functions/v1/release-transfer')` (L818) with `apiClient.post('/mobile/v1/payments/razorpay/route/release-transfer', ...)`.
4. **(Optional Consistency Improvement) Remove Edge Function First-Hop in `RazorpayService`:**
   - In `Getaipilot-bff/src/services/razorpay.service.ts`, `createOrder` (L99-135) and `verifyPayment` (L243-281) still call Supabase Edge Functions first before falling back to `api.razorpay.com`. Removing that Edge Function hop ensures all BFF-initiated Razorpay calls also exit from `72.60.202.148`.

---

## 8. Payment, Security & Backward-Compatibility Risks

1. **Dual-Path Entitlement Drift (`create-payment-session` / `verify-platform-payment` vs. BFF):**
   - In `Getaipilot-bff/src/services/razorpay.service.ts:264-277`, when `verify-platform-payment` Edge Function succeeds, the BFF immediately returns a hardcoded `expiresAt` of `30 days` (`Date.now() + 30 * 86400000`) and **skips** `syncVoiceSubscription()` and `NotificationService.notifyAdminActivity()`, whereas the fallback path (L367-430) computes `30/90/180/365` days and syncs Voice Supabase.
2. **Webhook Secret Fallback (`razorpay.service.ts:906`):**
   - `const secret = env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_KEY_SECRET;` — if `RAZORPAY_WEBHOOK_SECRET` is unset, it falls back to `RAZORPAY_KEY_SECRET`, which is a different secret than Razorpay's webhook signing secret and will cause valid webhooks to fail signature verification.
3. **Webhook Event Coverage (`razorpay.service.ts:924`):**
   - `handleWebhook` only processes `payment.captured` and `order.paid`. It ignores Route events (`account.activated`, `account.suspended`, `transfer.processed`, `transfer.failed`, `settlement.processed`, `refund.processed`).
4. **Backward Compatibility with Existing Mobile Builds:**
   - Already-released mobile binaries (`getaipilot-app` v10.0.0) will continue calling `${SUPABASE_URL}/functions/v1/create-linked-account` and `release-transfer` until users update the app. Those Edge Functions should not be deleted until mobile clients are updated—or they can be converted into thin authenticated proxies to `https://app.getaipilot.com/mobile/v1/payments/razorpay/route/*` (if allowed by architecture) during the transition window.
5. **Hardcoded Fallback Key in Mobile Client (`razorpayService.ts:57,122`):**
   - `rzp_live_TDiBRMBEMB7Mcc` (public Key ID) is hardcoded as a fallback in `getConfig()` and `createOrder()`. While Key ID is public, rotating Razorpay keys would break clients if `getConfig()` fails.
6. **Client-Side Referral Withdrawal Insertion (`referralService.ts:1173-1200`):**
   - `createReferralWithdrawal` inserts directly into `referral_withdrawals` and updates `referral_rewards` from the client via Supabase RLS rather than an atomic server-side RPC/endpoint, creating race-condition / double-spend risk if RLS is permissive.
