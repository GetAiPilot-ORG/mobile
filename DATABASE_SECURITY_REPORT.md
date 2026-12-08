# Database Security Report

## 1. Migration Added (Pending Authorized Apply)
- File: [20261204000000_security_rls_and_indexes.sql](file:///C:/Users/win/Desktop/mobile/getaipilot-app/supabase/migrations/20261204000000_security_rls_and_indexes.sql)
- **Important**: Not applied to production automatically per non-destructive deployment rules.

## 2. Database Controls Implemented
1. **Idempotent Payment Uniqueness**:
   - Unique partial index `app_subscription_payments_razorpay_payment_id_uidx` on `(razorpay_payment_id)` where non-null.
   - Composite index `app_subscription_payments_user_created_idx` on `(user_id, created_at desc)`.
2. **Row Level Security (RLS)**:
   - `app_subscription_payments`, `app_user_subscriptions`, `referral_rewards`, `tele_user_wallets`: RLS enabled with `SELECT` restricted to `auth.uid() = user_id` (blocking direct client-side `INSERT`/`UPDATE`/`DELETE`).
   - `tg_tracker`, `tg_chatbot_configs`, `tg_landing_pages`: RLS enabled with `FOR ALL` scoped strictly to `auth.uid() = user_id`.
3. **Performance Indexes**:
   - `tg_bot_join_users (user_id, created_at desc)`
   - `tg_bot_join_links (user_id, created_at desc)`
   - `tg_bot_channel_mappings (bot_id)`

## 3. Service-Role & Edge Function Audit
- `web-handoff`: `web_handoff_codes` has RLS enabled with `anon`/`authenticated` revoked; `consume_web_handoff_code` RPC executes atomically with `consumed_at is null and expires_at > now()`.
- BFF adapters using `SUPABASE_SERVICE_ROLE_KEY` now enforce user/tenant ownership checks in application logic before querying or mutating records.
