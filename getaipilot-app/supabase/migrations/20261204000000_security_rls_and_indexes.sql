-- Phase 3 & Phase 7: Database-Level Tenant Isolation, RLS Policies, Unique Payment Constraints & Performance Indexes
-- NOTE: Review and apply via `supabase db push` with explicit production authorization.

-- 1. Idempotency constraint on Razorpay payments
create unique index if not exists app_subscription_payments_razorpay_payment_id_uidx
  on public.app_subscription_payments (razorpay_payment_id)
  where razorpay_payment_id is not null;

create index if not exists app_subscription_payments_user_created_idx
  on public.app_subscription_payments (user_id, created_at desc);

-- 2. Strict RLS on billing & referral tables (block direct client tampering)
do $$
begin
  if to_regclass('public.app_subscription_payments') is not null then
    alter table public.app_subscription_payments enable row level security;
    drop policy if exists "Users read own subscription payments" on public.app_subscription_payments;
    create policy "Users read own subscription payments"
      on public.app_subscription_payments
      for select to authenticated
      using (auth.uid() = user_id);
  end if;

  if to_regclass('public.app_user_subscriptions') is not null then
    alter table public.app_user_subscriptions enable row level security;
    drop policy if exists "Users read own subscription" on public.app_user_subscriptions;
    create policy "Users read own subscription"
      on public.app_user_subscriptions
      for select to authenticated
      using (auth.uid() = user_id);
  end if;

  if to_regclass('public.referral_rewards') is not null then
    alter table public.referral_rewards enable row level security;
    drop policy if exists "Users read own referral rewards" on public.referral_rewards;
    create policy "Users read own referral rewards"
      on public.referral_rewards
      for select to authenticated
      using (auth.uid() = user_id);
  end if;

  if to_regclass('public.tele_user_wallets') is not null then
    alter table public.tele_user_wallets enable row level security;
    drop policy if exists "Users read own telegram wallet" on public.tele_user_wallets;
    create policy "Users read own telegram wallet"
      on public.tele_user_wallets
      for select to authenticated
      using (auth.uid() = user_id);
  end if;

  if to_regclass('public.tg_tracker') is not null then
    alter table public.tg_tracker enable row level security;
    drop policy if exists "Users manage own tg_tracker" on public.tg_tracker;
    create policy "Users manage own tg_tracker"
      on public.tg_tracker
      for all to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if to_regclass('public.tg_chatbot_configs') is not null then
    alter table public.tg_chatbot_configs enable row level security;
    drop policy if exists "Users manage own tg_chatbot_configs" on public.tg_chatbot_configs;
    create policy "Users manage own tg_chatbot_configs"
      on public.tg_chatbot_configs
      for all to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if to_regclass('public.tg_landing_pages') is not null then
    alter table public.tg_landing_pages enable row level security;
    drop policy if exists "Users manage own tg_landing_pages" on public.tg_landing_pages;
    create policy "Users manage own tg_landing_pages"
      on public.tg_landing_pages
      for all to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

-- 3. Performance indexes for Telegram Join Tracker & Bot queries
create index if not exists tg_bot_join_users_user_created_idx
  on public.tg_bot_join_users (user_id, created_at desc);

create index if not exists tg_bot_join_links_user_created_idx
  on public.tg_bot_join_links (user_id, created_at desc);

create index if not exists tg_bot_channel_mappings_bot_id_idx
  on public.tg_bot_channel_mappings (bot_id);
