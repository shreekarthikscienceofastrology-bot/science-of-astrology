-- =============================================================================
-- SHREE KARTHIK SCIENCE OF ASTROLOGY — SUPABASE ENTERPRISE DATABASE SCHEMA
-- Sacred Navaratna Inventory, Consecration Orders, and Customer Inquiries
-- =============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 0. TABLE: admin_credentials (Salted admin password verifier)
-- -----------------------------------------------------------------------------
create table if not exists public.admin_credentials (
    id text primary key check (id = 'primary'),
    password_salt text not null,
    password_hash text not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.admin_credentials enable row level security;
revoke all on table public.admin_credentials from anon, authenticated, public;
grant select, insert on table public.admin_credentials to service_role;

-- Seed the initial admin credential as a salted scrypt verifier.
insert into public.admin_credentials (id, password_salt, password_hash)
values (
    'primary',
    '127GQZxiQxgm-VYYh7trxw',
    'Wugt9Ru1vLFi45flwtl_QG1Vz2rmym6DmWh19JwoASXjTmQO6LGXvTLUQ3nn-pHaQhrAhs11-PiwCbV8cVDBJQ'
)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 1. TABLE: gemstones (Navaratna Sacred Gemstones Catalog)
-- -----------------------------------------------------------------------------
create table if not exists public.gemstones (
    id text primary key,
    name text not null,
    description text not null default '',
    price_inr numeric not null,
    in_stock boolean default true,
    image_url text default '',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) for gemstones
alter table public.gemstones enable row level security;

-- Public can read active gemstones
drop policy if exists "Public can view active gemstones" on public.gemstones;
create policy "Public can view active gemstones"
    on public.gemstones for select
    using (true);

-- Authenticated admins / service role can insert, update, or delete gemstones
drop policy if exists "Admins can manage gemstones" on public.gemstones;
create policy "Admins can manage gemstones"
    on public.gemstones for all
    using (auth.role() = 'authenticated' or auth.role() = 'service_role')
    with check (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- Ensure the server-side service role can delete catalog rows through PostgREST.
grant select, insert, update, delete on table public.gemstones to service_role;

-- -----------------------------------------------------------------------------
-- 1b. TABLE: site_visitors (Anonymous unique-browser counts)
-- -----------------------------------------------------------------------------
create table if not exists public.site_visitors (
    visitor_id uuid primary key,
    first_seen timestamp with time zone default timezone('utc'::text, now()) not null,
    last_seen timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.site_visitors enable row level security;
grant select, insert, update on table public.site_visitors to service_role;

-- -----------------------------------------------------------------------------
-- 1c. TABLE: site_page_views (Anonymous public page-view totals)
-- -----------------------------------------------------------------------------
create table if not exists public.site_page_views (
    id bigint generated always as identity primary key,
    page_path text not null,
    viewed_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.site_page_views enable row level security;
revoke all on table public.site_page_views from anon, authenticated, public;
grant select, insert on table public.site_page_views to service_role;
create index if not exists site_page_views_viewed_at_idx on public.site_page_views (viewed_at);

-- -----------------------------------------------------------------------------
-- 2. TABLE: orders (Seeker Gemstone Consecration Orders)
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
    id text primary key,
    gem_id text references public.gemstones(id) on delete set null,
    gem_name text not null,
    planet text,
    currency text default 'INR' not null,
    total_price_inr numeric not null,
    buyer_name text not null,
    buyer_gotra text,
    buyer_email text not null,
    buyer_phone text not null,
    buyer_address text not null,
    special_notes text,
    puja_included boolean default true,
    status text default 'Pending Consecration' not null,
    notification_email_sent boolean default false,
    notification_recipient text default 'shreekarthikastrology@gmail.com',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Keep older installations compatible with the serverless order API.
alter table public.orders add column if not exists payload jsonb not null default '{}'::jsonb;
alter table public.orders add column if not exists gem_id text;
alter table public.orders add column if not exists gem_name text not null default '';
alter table public.orders add column if not exists currency text not null default 'INR';
alter table public.orders add column if not exists total_price_inr numeric not null default 0;
alter table public.orders add column if not exists buyer_name text not null default '';
alter table public.orders add column if not exists buyer_gotra text;
alter table public.orders add column if not exists buyer_email text not null default '';
alter table public.orders add column if not exists buyer_phone text not null default '';
alter table public.orders add column if not exists buyer_address text not null default '';
alter table public.orders add column if not exists special_notes text;
alter table public.orders add column if not exists puja_included boolean not null default true;
alter table public.orders add column if not exists status text not null default 'Pending Consecration';
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists notification_email_sent boolean not null default false;
alter table public.orders add column if not exists notification_recipient text not null default 'shreekarthikastrology@gmail.com';
alter table public.orders add column if not exists created_at timestamp with time zone not null default timezone('utc'::text, now());
alter table public.orders add column if not exists updated_at timestamp with time zone not null default timezone('utc'::text, now());

-- Row Level Security (RLS) for orders
alter table public.orders enable row level security;

-- Anyone can insert a new order (online checkout)
drop policy if exists "Anyone can submit orders" on public.orders;
create policy "Anyone can submit orders"
    on public.orders for insert
    with check (true);

-- Admins / service role can view and update orders
drop policy if exists "Admins can view and update orders" on public.orders;
create policy "Admins can view and update orders"
    on public.orders for all
    using (auth.role() = 'authenticated' or auth.role() = 'service_role')
    with check (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- -----------------------------------------------------------------------------
-- 3. TABLE: inquiries (Contact & Consultation Inquiries)
-- -----------------------------------------------------------------------------
create table if not exists public.inquiries (
    id uuid primary key default uuid_generate_v4(),
    full_name text not null,
    email text not null,
    phone text not null,
    service_requested text,
    birth_date text,
    birth_time text,
    birth_place text,
    message text,
    status text default 'New' not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) for inquiries
alter table public.inquiries enable row level security;

-- Public can submit inquiries
drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
    on public.inquiries for insert
    with check (true);

-- Admins can view all inquiries
drop policy if exists "Admins can view inquiries" on public.inquiries;
create policy "Admins can view inquiries"
    on public.inquiries for select
    using (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- -----------------------------------------------------------------------------
-- 4. TABLE: email_dispatches (Audit log of dispatched order notifications)
-- -----------------------------------------------------------------------------
create table if not exists public.email_dispatches (
    id uuid primary key default uuid_generate_v4(),
    order_id text references public.orders(id) on delete cascade,
    recipient text default 'shreekarthikscienceofastrology@gmail.com' not null,
    subject text not null,
    body_text text not null,
    status text default 'SENT' not null,
    sent_at timestamp with time zone default timezone('utc'::text, now()) not null
);

grant select, insert, update, delete on table public.orders, public.inquiries, public.email_dispatches to service_role;

-- Refresh PostgREST's schema cache after creating/updating the tables.
notify pgrst, 'reload schema';