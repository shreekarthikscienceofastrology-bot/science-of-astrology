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
-- 1a. TABLE: gemstone_page_content (Public Rasi and non-precious guide cards)
-- -----------------------------------------------------------------------------
create table if not exists public.gemstone_page_content (
    id text primary key,
    section text not null check (section in ('rasi', 'non_precious')),
    display_order integer not null,
    name text not null,
    rasi_tamil text not null default '',
    symbol text not null default '',
    planet text not null default '',
    gemstone_name text not null default '',
    description text not null default '',
    benefit text not null default '',
    image_url text not null default '',
    image_credit text not null default '',
    image_source text not null default '',
    image_license text not null default '',
    image_license_url text not null default '',
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gemstone_page_content enable row level security;
revoke all on table public.gemstone_page_content from anon, authenticated, public;
grant select, update on table public.gemstone_page_content to service_role;

insert into public.gemstone_page_content
    (id, section, display_order, name, rasi_tamil, symbol, planet, gemstone_name, description, benefit, image_url)
values
    ('rasi-aries', 'rasi', 1, 'Aries', 'மேஷம்', '♈', 'Mars (Mangala)', 'Red Coral (Moonga)', '', 'Strengthens courage, vitality, leadership, and protection from Martian obstacles.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264104/gemstones/guide-red-coral.jpg'),
    ('rasi-taurus', 'rasi', 2, 'Taurus', 'ரிஷபம்', '♉', 'Venus (Shukra)', 'Diamond / White Sapphire (Heera)', '', 'Attracts harmony, luxury, artistic brilliance, and stable financial prosperity.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264114/gemstones/guide-white-sapphire.jpg'),
    ('rasi-gemini', 'rasi', 3, 'Gemini', 'மிதுனம்', '♊', 'Mercury (Budha)', 'Emerald (Panna)', '', 'Enhances intellect, eloquence, business acumen, and calm mental clarity.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264136/gemstones/guide-emerald.jpg'),
    ('rasi-cancer', 'rasi', 4, 'Cancer', 'கடகம்', '♋', 'Moon (Chandra)', 'Natural Pearl (Moti)', '', 'Brings emotional balance, inner peace, intuition, and domestic serenity.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264142/gemstones/guide-pearl.svg'),
    ('rasi-leo', 'rasi', 5, 'Leo', 'சிம்மம்', '♌', 'Sun (Surya)', 'Ruby (Manik)', '', 'Awakens royal authority, confidence, health, and career recognition.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264156/gemstones/guide-ruby.jpg'),
    ('rasi-virgo', 'rasi', 6, 'Virgo', 'கன்னி', '♍', 'Mercury (Budha)', 'Emerald (Panna)', '', 'Sharpens analytical focus, communication mastery, and steady career growth.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264136/gemstones/guide-emerald.jpg'),
    ('rasi-libra', 'rasi', 7, 'Libra', 'துலாம்', '♎', 'Venus (Shukra)', 'Diamond / White Sapphire (Heera)', '', 'Supports relationship harmony, refined grace, and balanced abundance.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264114/gemstones/guide-white-sapphire.jpg'),
    ('rasi-scorpio', 'rasi', 8, 'Scorpio', 'விருச்சிகம்', '♏', 'Mars (Mangala)', 'Red Coral (Moonga)', '', 'Builds resilience, decisive willpower, and spiritual protection.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264104/gemstones/guide-red-coral.jpg'),
    ('rasi-sagittarius', 'rasi', 9, 'Sagittarius', 'தனுசு', '♐', 'Jupiter (Guru)', 'Yellow Sapphire (Pukhraj)', '', 'Blesses with wisdom, fortune, righteous growth, and family auspiciousness.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264171/gemstones/guide-yellow-sapphire.jpg'),
    ('rasi-capricorn', 'rasi', 10, 'Capricorn', 'மகரம்', '♑', 'Saturn (Shani)', 'Blue Sapphire (Neelam)', '', 'Accelerates disciplined success, focus, and protection from Saturnine delays.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264179/gemstones/guide-blue-sapphire.jpg'),
    ('rasi-aquarius', 'rasi', 11, 'Aquarius', 'கும்பம்', '♒', 'Saturn (Shani)', 'Blue Sapphire (Neelam)', '', 'Elevates clarity of vision, stability, and long-term material breakthroughs.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264179/gemstones/guide-blue-sapphire.jpg'),
    ('rasi-pisces', 'rasi', 12, 'Pisces', 'மீனம்', '♓', 'Jupiter (Guru)', 'Yellow Sapphire (Pukhraj)', '', 'Nurtures spiritual wisdom, prosperity, peace of mind, and divine grace.', 'https://res.cloudinary.com/byessntf/image/upload/v1798264171/gemstones/guide-yellow-sapphire.jpg'),
    ('non-precious-amethyst', 'non_precious', 1, 'Amethyst', '', '', '', '', 'A purple quartz variety prized for its rich color.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264106/gemstones/guide-non-precious-amethyst.jpg'),
    ('non-precious-rose-quartz', 'non_precious', 2, 'Rose Quartz', '', '', '', '', 'A soft pink quartz with a gentle translucent glow.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264117/gemstones/guide-non-precious-rose-quartz.jpg'),
    ('non-precious-citrine', 'non_precious', 3, 'Citrine', '', '', '', '', 'A golden-yellow quartz with warm sunny tones.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264124/gemstones/guide-non-precious-citrine.jpg'),
    ('non-precious-garnet', 'non_precious', 4, 'Garnet', '', '', '', '', 'A deep red gemstone known for its bold, glassy luster.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264141/gemstones/guide-non-precious-garnet.jpg'),
    ('non-precious-peridot', 'non_precious', 5, 'Peridot', '', '', '', '', 'A bright olive-green gemstone with lively sparkle.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264158/gemstones/guide-non-precious-peridot.jpg'),
    ('non-precious-turquoise', 'non_precious', 6, 'Turquoise', '', '', '', '', 'A blue-green stone with distinctive natural character.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264160/gemstones/guide-non-precious-turquoise.jpg'),
    ('non-precious-lapis-lazuli', 'non_precious', 7, 'Lapis Lazuli', '', '', '', '', 'A vivid blue stone with a timeless, celestial look.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264162/gemstones/guide-non-precious-lapis-lazuli.jpg'),
    ('non-precious-labradorite', 'non_precious', 8, 'Labradorite', '', '', '', '', 'A grey stone known for flashes of iridescent color.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264163/gemstones/guide-non-precious-labradorite.jpg'),
    ('non-precious-moonstone', 'non_precious', 9, 'Moonstone', '', '', '', '', 'A pale gemstone with a cool, luminous sheen.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264164/gemstones/guide-non-precious-moonstone.jpg'),
    ('non-precious-onyx', 'non_precious', 10, 'Onyx', '', '', '', '', 'A smooth black gemstone with a sleek, polished finish.', '', 'https://res.cloudinary.com/byessntf/image/upload/v1798264173/gemstones/guide-non-precious-onyx.jpg')
on conflict (id) do nothing;

update public.gemstone_page_content
set description = benefit,
    benefit = ''
where section = 'non_precious'
  and description = ''
  and benefit <> '';

update public.gemstone_page_content
set image_credit = seed.image_credit,
    image_source = seed.image_source,
    image_license = seed.image_license,
    image_license_url = seed.image_license_url
from (values
    ('non-precious-amethyst', 'Gonzalo Devia', 'https://commons.wikimedia.org/wiki/File:Amatista_Laye_2.jpg', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'),
    ('non-precious-rose-quartz', 'James St. John', 'https://commons.wikimedia.org/wiki/File:Rose_quartz_12.jpg', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'),
    ('non-precious-citrine', 'Didier Descouens', 'https://commons.wikimedia.org/wiki/File:Citrine_taillee.jpg', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'),
    ('non-precious-garnet', 'Moha112100', 'https://commons.wikimedia.org/wiki/File:Garnet_Andradite20.jpg', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'),
    ('non-precious-peridot', 'Robert M. Lavinsky', 'https://commons.wikimedia.org/wiki/File:Forsterite-Olivine-tmu14a.jpg', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'),
    ('non-precious-turquoise', 'Robert M. Lavinsky', 'https://commons.wikimedia.org/wiki/File:Turquoise-40031.jpg', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'),
    ('non-precious-lapis-lazuli', 'Hannes Grobe', 'https://commons.wikimedia.org/wiki/File:Lapis-lazuli_hg.jpg', 'CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/'),
    ('non-precious-labradorite', 'Parent Géry', 'https://commons.wikimedia.org/wiki/File:Labradorite_polie_3(Madagascar).jpg', 'Public domain', ''),
    ('non-precious-moonstone', 'Didier Descouens', 'https://commons.wikimedia.org/wiki/File:AdulaireSuisse2.jpg', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'),
    ('non-precious-onyx', 'Robert M. Lavinsky', 'https://commons.wikimedia.org/wiki/File:Agate-Quartz-49959.jpg', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/')
) as seed(id, image_credit, image_source, image_license, image_license_url)
where gemstone_page_content.id = seed.id
  and gemstone_page_content.image_credit = ''
  and gemstone_page_content.image_source = ''
  and gemstone_page_content.image_license = ''
  and gemstone_page_content.image_license_url = '';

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

create or replace function public.get_site_page_view_daily_counts(
    p_start_at timestamp with time zone,
    p_end_at timestamp with time zone
)
returns table (view_date date, views bigint)
language sql
stable
set search_path = pg_catalog, public
as $$
    select
        (page_view.viewed_at at time zone 'Asia/Kolkata')::date as view_date,
        count(*)::bigint as views
    from public.site_page_views as page_view
    where page_view.viewed_at >= p_start_at
      and page_view.viewed_at < p_end_at
    group by 1
    order by 1;
$$;

revoke all on function public.get_site_page_view_daily_counts(timestamp with time zone, timestamp with time zone)
    from public, anon, authenticated;
grant execute on function public.get_site_page_view_daily_counts(timestamp with time zone, timestamp with time zone)
    to service_role;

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