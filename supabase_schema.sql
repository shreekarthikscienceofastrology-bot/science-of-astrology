-- =============================================================================
-- SHREE KARTHIK SCIENCE OF ASTROLOGY — SUPABASE ENTERPRISE DATABASE SCHEMA
-- Sacred Navaratna Inventory, Consecration Orders, and Customer Inquiries
-- =============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. TABLE: gemstones (Navaratna Sacred Gemstones Catalog)
-- -----------------------------------------------------------------------------
create table if not exists public.gemstones (
    id text primary key,
    name text not null,
    sanskrit_name text,
    planet text not null,
    vedic_name text,
    mantra text,
    chakra text,
    origin text not null,
    price_per_ratti_inr numeric not null,
    ideal_weight text,
    day text,
    finger text,
    metal text,
    benefits text[] default '{}',
    in_stock boolean default true,
    image_url text default '',
    stone_svg text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) for gemstones
alter table public.gemstones enable row level security;

-- Public can read active gemstones
create policy "Public can view active gemstones"
    on public.gemstones for select
    using (true);

-- Authenticated admins / service role can insert, update, or delete gemstones
create policy "Admins can manage gemstones"
    on public.gemstones for all
    using (auth.role() = 'authenticated' or auth.role() = 'service_role')
    with check (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- -----------------------------------------------------------------------------
-- 2. TABLE: orders (Seeker Gemstone Consecration Orders)
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
    id text primary key,
    gem_id text references public.gemstones(id) on delete set null,
    gem_name text not null,
    planet text,
    ratti numeric not null,
    carats text,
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

-- Row Level Security (RLS) for orders
alter table public.orders enable row level security;

-- Anyone can insert a new order (online checkout)
create policy "Anyone can submit orders"
    on public.orders for insert
    with check (true);

-- Admins / service role can view and update orders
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
create policy "Public can submit inquiries"
    on public.inquiries for insert
    with check (true);

-- Admins can view all inquiries
create policy "Admins can view inquiries"
    on public.inquiries for select
    using (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- -----------------------------------------------------------------------------
-- 4. TABLE: email_dispatches (Audit log of dispatched order notifications)
-- -----------------------------------------------------------------------------
create table if not exists public.email_dispatches (
    id uuid primary key default uuid_generate_v4(),
    order_id text references public.orders(id) on delete cascade,
    recipient text default 'shreekarthikastrology@gmail.com' not null,
    subject text not null,
    body_text text not null,
    status text default 'SENT' not null,
    sent_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- -----------------------------------------------------------------------------
-- 5. SEED DATA: Sacred Navaratna Gemstones
-- -----------------------------------------------------------------------------
insert into public.gemstones (id, name, sanskrit_name, planet, vedic_name, mantra, chakra, origin, price_per_ratti_inr, ideal_weight, day, finger, metal, in_stock, image_url)
values
  ('ruby', 'Burmese Pigeon Blood Ruby (Manikya)', 'माणिक्य (Manikya)', 'Sun (Surya Bhagwan)', 'Ruby', 'Om Suryaya Namaha', 'Anahata (Heart Chakra)', 'Mogok, Burma', 14900, '3.25 to 6.5 Ratti', 'Sunday Sunrise', 'Ring Finger (Right Hand)', 'Pure 24K Gold / Copper', true, ''),
  ('pearl', 'Basra Natural Saltwater Pearl (Moti)', 'मुक्ता (Moti)', 'Moon (Chandra Bhagwan)', 'Pearl', 'Om Chandraya Namaha', 'Swadhisthana (Sacral Chakra)', 'Persian Gulf / Basra', 8200, '5 to 9 Ratti', 'Monday Evening during Waxing Moon', 'Little Finger (Right Hand)', 'Pure Silver', true, ''),
  ('red-coral', 'Mediterranean Oxblood Red Coral (Moonga)', 'विद्रुम (Moonga)', 'Mars (Mangal Dev)', 'Red Coral', 'Om Angarakaya Namaha', 'Muladhara (Root Chakra)', 'Sardinia, Mediterranean Sea', 6400, '5.25 to 10 Ratti', 'Tuesday Morning during Sunrise', 'Ring Finger (Right Hand)', 'Copper / Yellow Gold', true, ''),
  ('emerald', 'Zambian Vivid Green Emerald (Panna)', 'मरकत (Panna)', 'Mercury (Budha Dev)', 'Emerald', 'Om Budhaya Namaha', 'Anahata (Heart Chakra)', 'Kafubu River, Zambia', 12500, '3.75 to 7.5 Ratti', 'Wednesday Morning during Sunrise', 'Little Finger (Right Hand)', 'Gold / Panchadhatu', true, ''),
  ('yellow-sapphire', 'Ceylon Royal Yellow Sapphire (Pukhraj)', 'पुष्पराज (Pukhraj)', 'Jupiter (Guru Bhagwan)', 'Yellow Sapphire', 'Om Brihaspataye Namaha', 'Manipura (Solar Plexus)', 'Ratnapura, Sri Lanka (Ceylon)', 18200, '4.25 to 8.5 Ratti', 'Thursday Morning during Guru Hora', 'Index Finger (Right Hand)', 'Pure Yellow Gold', true, ''),
  ('diamond', 'Natural Flawless Diamond (Heera)', 'वज्र (Heera)', 'Venus (Shukra Dev)', 'Diamond', 'Om Shukraya Namaha', 'Ajna (Third Eye Chakra)', 'Kimberley Mine, Natural VVS1', 48000, '0.75 to 2.5 Ratti', 'Friday Morning at Sunrise', 'Middle or Little Finger', 'Platinum / White Gold', true, ''),
  ('blue-sapphire', 'Ceylon Royal Blue Sapphire (Neelam)', 'नीलम (Neelam)', 'Saturn (Shani Dev)', 'Blue Sapphire', 'Om Sham Shanaishcharaya Namaha', 'Ajna (Third Eye Chakra)', 'Ratnapura, Sri Lanka', 21000, '4 to 7.5 Ratti', 'Saturday Sunset / Shani Hora', 'Middle Finger (Right Hand)', 'Silver / White Gold', true, ''),
  ('hessonite', 'Ceylon Cinnamon Hessonite Garnet (Gomed)', 'गोमेद (Gomed)', 'Rahu (North Lunar Node)', 'Hessonite', 'Om Rahave Namaha', 'Muladhara (Root Chakra)', 'Matale, Sri Lanka', 5600, '4.5 to 8.5 Ratti', 'Saturday Night during Rahu Kalam', 'Middle Finger (Right Hand)', 'Silver / Ashtadhatu', true, ''),
  ('cats-eye', 'Chrysoberyl Chatoyant Cat''s Eye (Vaidurya)', 'वैडूर्य (Vaidurya)', 'Ketu (South Lunar Node)', 'Cat''s Eye', 'Om Ketave Namaha', 'Sahasrara (Crown Chakra)', 'Orissa / Sri Lanka Mines', 9400, '3.5 to 6.5 Ratti', 'Thursday or Tuesday Midnight', 'Middle or Ring Finger', 'Silver / Panchadhatu', true, '')
on conflict (id) do update set
  price_per_ratti_inr = excluded.price_per_ratti_inr,
  origin = excluded.origin,
  in_stock = excluded.in_stock,
  image_url = excluded.image_url;
