# Production Deployment Guide

> **Rule**: Do not execute production deployments or destructive migrations without explicit authorization.

## 1. Pre-Deployment Checklist
1. Take full backups of Hub, CRM, Voice, and Social Supabase databases.
2. Rotate all credentials listed in [CREDENTIAL_ROTATION_CHECKLIST.md](file:///C:/Users/win/Desktop/mobile/CREDENTIAL_ROTATION_CHECKLIST.md).
3. Ensure `Getaipilot-bff/.env.production` sets:
   - `NODE_ENV=production`
   - `JWT_SECRET` (new >= 32-char secret)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VOMYRA_API_KEY`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `TOKEN_ENCRYPTION_KEY` (32 chars)
   - `ALLOWED_CORS_ORIGINS`, `ALLOWED_WEB_ORIGINS`

## 2. Deployment Sequence
1. **Database Migrations** (after review):
   ```bash
   cd getaipilot-app
   supabase db push
   ```
2. **Supabase Edge Functions**:
   ```bash
   supabase functions deploy web-handoff
   ```
3. **BFF Build & Restart**:
   ```bash
   cd Getaipilot-bff
   npm ci
   npm run build
   npm test
   pm2 restart getaipilot-bff # or target process manager
   ```
4. **Smoke Tests**:
   - `GET /health` -> `200 OK`
   - Unauthenticated `POST /functions/v1/web-handoff` -> `401`
   - Invalid Razorpay `verify-payment` -> `400`
5. **Mobile Release Build** (`getaipilot-app`):
   ```bash
   cd getaipilot-app
   npx tsc --noEmit
   eas build --platform android --profile production
   ```
6. **Staged Rollout & Rollback**:
   - Release to Google Play Internal / Closed Testing first, then 10% -> 50% -> 100%.
   - Rollback: redeploy previous BFF artifact/container and Edge Function revision if error rate spikes.
