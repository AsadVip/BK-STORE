-- ============================================================================
-- Migration: 010_create_combo_deals.sql
-- Run once in Supabase Dashboard -> SQL Editor
-- Description: Creates public.combo_deals so Admin can create custom combo
--              deals with manually chosen products and exact manual pricing.
-- ============================================================================

create table if not exists public.combo_deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text,
  badge_text text default 'COMBO DEAL',
  image_url text,
  items jsonb not null default '[]'::jsonb,
  original_price numeric(12, 2) not null default 0,
  combo_price numeric(12, 2) not null default 0,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_combo_deals_active_sort
  on public.combo_deals (is_active, sort_order, created_at desc);

alter table public.combo_deals enable row level security;

-- Public storefront can read active combo deals
drop policy if exists "Public read active combo deals" on public.combo_deals;
create policy "Public read active combo deals"
  on public.combo_deals for select
  using (is_active = true);

-- Active admins can view all combo deals (including inactive/drafts)
drop policy if exists "Admin read all combo deals" on public.combo_deals;
create policy "Admin read all combo deals"
  on public.combo_deals for select
  using (
    exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  );

-- Active admins can insert, update, and delete combo deals
drop policy if exists "Admin insert combo deals" on public.combo_deals;
create policy "Admin insert combo deals"
  on public.combo_deals for insert
  with check (
    exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  );

drop policy if exists "Admin update combo deals" on public.combo_deals;
create policy "Admin update combo deals"
  on public.combo_deals for update
  using (
    exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  );

drop policy if exists "Admin delete combo deals" on public.combo_deals;
create policy "Admin delete combo deals"
  on public.combo_deals for delete
  using (
    exists (
      select 1 from public.admin_users au
      where au.id = auth.uid() and au.is_active = true
    )
  );

grant select on public.combo_deals to anon, authenticated;
grant insert, update, delete on public.combo_deals to authenticated;
