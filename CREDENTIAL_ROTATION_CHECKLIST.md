# Credential Rotation Checklist

> **Security Notice**: Never store or commit actual secret values in source code, documentation, or logs. Rotate all credentials listed below before or immediately after deploying Phase 1 remediations.

## 1. Exposed / Hardcoded Credentials Found & Removed
1. **Vomyra API Key**
   - Previous location: `Getaipilot-bff/src/config/env.ts` & `Getaipilot-bff/src/adapters/voice.adapter.ts`
   - Action: Rotate `VOMYRA_API_KEY` in the Vomyra dashboard, set the new key in production `.env`, and redeploy `Getaipilot-bff`.
2. **BFF JWT Signing Secret**
   - Previous location: Hardcoded fallback `'getaipilot-super-secure-mobile-bff-jwt-secret-2026'` in `Getaipilot-bff/src/adapters/social.adapter.ts`
   - Action: Generate a new high-entropy 256-bit `JWT_SECRET`, update `.env`, and restart `Getaipilot-bff` (note: invalidates active BFF JWTs; users re-authenticate cleanly).
3. **Supabase Service Role Keys (Hub, CRM, Voice, Social)**
   - Action: Verify `.env` files are never committed to Git; rotate `SUPABASE_SERVICE_ROLE_KEY`, `CRM_SUPABASE_SERVICE_ROLE_KEY`, `VOICE_SUPABASE_SERVICE_ROLE_KEY`, and `SOCIAL_SUPABASE_SERVICE_ROLE_KEY` if any `.env` was ever shared or committed.
4. **Razorpay Keys & Webhook Secret**
   - Action: Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in production `.env`; rotate in Razorpay Dashboard if previously exposed in client/test configs.
5. **Token Encryption Key (`TOKEN_ENCRYPTION_KEY`)**
   - Action: Ensure a 32-character AES-256 key is set in production `.env`; if rotating, re-encrypt stored WhatsApp tokens in a planned migration window.

## 2. Verification Steps
- Confirm `grep`/`Select-String` across both repositories returns 0 hardcoded API keys or JWT fallback strings.
- Confirm `Getaipilot-bff` starts and validates required env vars (`JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` in production, `TOKEN_ENCRYPTION_KEY` length = 32).
- Confirm `web-handoff` Edge Function rejects unauthenticated requests (`401`) and does not log `code`, `targetUrl`, or `socialSsoUrl`.
