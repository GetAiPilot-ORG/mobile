# Audit verification — December 4, 2026

Verdict: the report identifies real defects, including serious authorization and payment bugs. Its severity totals and production-exploit claims should not be treated as independently verified.

Method: inspected the current working tree, including existing uncommitted fixes; ran the mobile TypeScript and ESLint checks. No production exploitation, payments, messages, or database mutations were performed. Deployment state, external database policies/triggers, upstream authorization, and Edge gateway JWT settings were not verified.

## Critical findings

| Report ID | Verdict | Evidence and qualification |
|---|---|---|
| CRIT-01 | Authentication defect confirmed; live reachability conditional | `getaipilot-app/supabase/functions/web-handoff/index.ts:374–418` accepts decoded, unsigned claims and finally a caller-supplied email. `createHandoff` passes that identity to Social SSO generation or stores a code; insertion errors are only logged. Social SSO internally generates and verifies a magic link. External unauthenticated reachability depends on the deployed Edge gateway configuration, which is absent here. |
| CRIT-02 | Confirmed in WebView | `RazorpayOfficialCheckoutModal.tsx:238–257` constructs `status: 'SUCCESS'` on verification error and calls `onSuccess`. This proves false client success, not independently verified server entitlement activation. The native service already fails closed on verification errors (`nativeRazorpayService.ts:148–154`). |
| CRIT-03 | Local discount defect confirmed; financial impact conditional | `app/account/plans.tsx:475–507` activates a discount before referral validation and keeps it after validation errors. Direct payment metadata updates exist. Whether invalid discounts affect server pricing or rewards requires server/DB enforcement checks. The claim that PATCH ignores `limit` was not demonstrated. |
| CRIT-04 | Confirmed missing tenant checks | `whatsapp.adapter.ts:1200` fetches messages solely by conversation ID. `inbox.service.ts:66–102` still fetches messages when the caller's conversation lookup fails. Outbound lookup joins a conversation's account credentials without an organization filter. Actual delivery requires valid Meta credentials. |
| CRIT-05 | Confirmed missing call ownership checks | `voice.adapter.ts:819–920` fetches call details, transcripts, and recordings using shared provider credentials before checking caller ownership. Provider-side scope and available call IDs determine exploit impact. Other campaign/credit subclaims were not exhaustively verified. |
| CRIT-06 | Confirmed | Telegram adapter landing-page mutations, tracker mutations, and chatbot history/session queries lack caller ownership filters. Plans ignore `effectiveUserId`; the dashboard falls back to platform-wide successful payment totals; chatbot responses include `api_key`. Service-role configuration bypasses ordinary user RLS; an anon-only configuration may instead deny queries. |
| CRIT-07 | Confirmed arithmetic and ordering bugs | `telegram.adapter.ts:1586–1640` inserts a completed order before wallet validation. Negative quantity makes cost negative, so subtracting cost increases balance. The route only casts the body; it performs no runtime quantity validation. Database constraints/triggers can block specific writes; these were not inspected on the deployed database. Missing/insufficient wallets do not cause this code to reject the order. |
| CRIT-08 | Confirmed | CRM context matches organizations by email local-part prefix without membership proof and does not require active membership. `crm.service.ts:109–113` trusts `data.org_id`. CRM/team/inbox route guards authenticate without permission checks. Repository member queries select access/tracker tokens. CRM client uses a service-role key. |
| CRIT-09 | SSRF confirmed; token bypass impact overstated | Social post creation fetches arbitrary media URL strings and buffers full responses without destination or size restrictions. Token classifier only decodes claims, but passing its local check does not establish that upstream Supabase accepts an invalid signature. Also, the application preHandler hook runs before route-level authentication, so assignment of header tokens depends on request-user state at that point. |
| CRIT-10 | Unsafe patterns confirmed; cross-tenant exploit conditional | CRM fallbacks use the public anon identity; Telegram client deletes child records before its ownership-scoped parent delete. This is unsafe ordering and unreliable authentication, but cross-tenant deletion/read access depends on deployed RLS. A Supabase anon key is public by design, not inherently a leaked secret. |

## Additional findings checked

- Production-to-local HTTP fallback exists without a development guard (`src/core/api/client.ts:125–155`); whether a release permits HTTP depends on platform networking configuration. New fallback clients have separate refresh mutexes.
- Unauthorized callback clears BFF storage without locally signing out Supabase (`authStore.ts:111–123`); session revival depends on subsequent hydration behavior.
- Refresh route verifies a shared JWT without enforcing a refresh-token type; realtime WebSocket verifies JWT signatures without checking device/session revocation or organization presence.
- WhatsApp broadcast validation accepts an unmatched template, estimates exactly 150 recipients, and the inspected service does not debit credits. Upstream billing enforcement was not verified.
- Voice number claiming inserts a 30-day database record without charging in the inspected method. This does not prove an actual provider-side number purchase or allocation.
- CRM member update spreads arbitrary patch fields, confirming mass-assignment risk. Not every insert allows organization override: `createMember` deliberately writes `org_id` after spreading caller data.
- PostgREST filter strings interpolate search input. This establishes filter manipulation risk, not SQL injection or automatic bypass of separate organization filters.
- `/admin` redirects to `/(tabs)/admin`, for which no route file exists.
- Admin sales-lead call and WhatsApp buttons pass email addresses as phone numbers.
- Social overview Connect handler has its actual connection callback commented out.
- Page click monitor schedules only one check with `setTimeout`, with no repeat scheduling in the callback.
- Tools routes are not registered by `server.ts`. Missing guards on an unmounted route are a latent concern, not an exposed endpoint.

## Corrections and remaining evidence

- The report says upstream sessions store only one session per user. In fact, `sessionsBySessionId` preserves multiple sessions; `sessionsByUserId` maps fallback lookup to the latest session. Multi-device impact needs to be described in those terms.
- The claim that `WebviewAuthCodeService.pendingCodes` grows indefinitely is overstated: both `create` and `consume` call `removeExpired()`. There is no hard capacity limit for a burst within the TTL, but expired entries are pruned on subsequent operations.
- A hardcoded key cannot be called *live* without checking its validity. No credentials were tested or reproduced here.
- Public HTML/SVG upload is not sufficient evidence of application-origin stored XSS; serving origin, content disposition, CSP, and embedding behavior matter.
- Client-only tab locks prove a UI entitlement gap, not a server authorization bypass without endpoint checks.
- Existing screenshot files are present, but UI clipping, slow loading, back-button behavior, and tap-through were not independently reproduced. Android tracker icon choice is a design concern rather than a security defect.
- Existing workspace changes align with some fixes listed in Section 6, including verified Supabase bearer validation. The claimed 13/13 security tests and live deployment status were not independently reproduced.
- Remaining medium/low and UI subclaims have not all been individually verified. Do not interpret this review as confirmation of every line or of the executive-summary counts.

## Diagnostics

- Mobile TypeScript: reproduced 11 diagnostics across 8 files. One Razorpay diagnostic is unsupported `StatusBar.backgroundColor`; the report groups it loosely with WebView errors. The campaign style errors specifically include misspelled `shadowcolor`.
- Mobile ESLint: reproduced 1,104 issues: 689 errors and 415 warnings. These diagnostics are not equivalent to 1,104 distinct runtime bugs.

Priority: fix handoff identity verification, tenant authorization, payment verification failure handling, reaction-wallet transactions, and CRM context/RBAC before cosmetic issues.
