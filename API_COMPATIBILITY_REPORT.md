# API Compatibility Report

## 1. Breaking / Security-Critical Changes Requiring Client Alignment
| Endpoint | Change | Legacy App Impact | Migration Path |
|---|---|---|---|
| `POST /supabase/functions/v1/web-handoff` | Requires valid Supabase Bearer token; `body.userEmail` & unverified JWTs rejected (`401`) | Old clients passing only `userEmail` without valid session fail securely | Clients must send a valid Supabase `Authorization: Bearer <access_token>` |
| `POST /mobile/v1/auth/login` | Enforces real Supabase password verification; `token_type: 'access'` / `'refresh'` added; access token TTL `1h` | Invalid credentials no longer fall back to DB/admin user lookup | Transparent to valid users; `ApiClient` single-flight refresh handles `1h` expiry |
| `POST /mobile/v1/auth/refresh` | Requires `token_type === 'refresh'`; rotates `refreshToken` (`jti` replay protection) | Clients must persist returned `refreshToken` (already supported in `ApiClient.executeSingleRefresh`) | Supported by current `getaipilot-app` `client.ts` |
| `POST/GET /mobile/v1/auth/sso-url` | Returns `?auth_code=...` instead of `#access_token=...` fragment; requires allowlisted `webAppUrl` | Web app destination must exchange `auth_code` via `/webview/session-token/exchange` | Aligns with `webview.routes.ts` exchange flow |
| `POST /mobile/v1/payments/razorpay/verify-payment` & `verify-web-checkout` | Rejects `isTestMode` / `pay_test_` bypasses; `verify-web-checkout` requires `Authorization` header | Exploitable unauthenticated/test-mode activations blocked | Standard Razorpay SDK/WebView checkout continues working |
| `POST /mobile/v1/telegram/reactions/order` | Rejects negative/non-integer quantities, missing wallets, and insufficient balances (`400`/`402`) | Invalid/negative orders blocked | Normal positive integer orders with funded wallet continue working |
| `GET /mobile/v1/social/system/*` | Requires `authenticateToken` + `social.read` permission | Unauthenticated polling blocked | Authenticated app sessions pass Bearer token |
| `POST /mobile/v1/tools/transcribe` & `GET /mobile/v1/tools/transcriptions` | Mounted under `/mobile/v1` in `server.ts` | Restores Speech-to-Text BFF integration | Authenticated mobile requests succeed when `OPENAI_API_KEY` is configured |

## 2. Backward Compatibility Notes
- Legacy Play Store builds with valid logins, Razorpay server orders, and BFF refresh flows remain compatible, except where a build relied on an exploitable bypass (e.g., unauthenticated `/verify-web-checkout` or `web-handoff` `userEmail` spoofing), which is intentionally blocked.
