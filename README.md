# ✦ Shree Karthik Science of Astrology

> **A Luxury White & Gold Celestial Astrological Web Portal**  
> Guided by **Acharya Shree Karthik** — Vedic Jyotish, Certified Royal Gemologist & Vastu Shastra Master.

---

## 🌟 Overview

**Shree Karthik Science of Astrology** is a luxury web portal designed in an imperial **White and Gold** aesthetic. Bridging ancient Vedic Jyotish, astronomical ephemerides, sacred geometry, and metaphysical mineralogy, the platform provides deep personal insight, divine horary answers, consecrated gemstone ordering, and spatial energy harmonization.

---

## ⚜️ The 6 Sacred Astrological Pillars

1. **Birth Chart (Janam Kundli)**
   - Mathematical astronomical calculation using **Vedic Sidereal (Nirayana / Lahiri Ayanamsha)** and **Western Tropical (Sayana)** systems.
   - Interactive SVG Visualizations: **Vedic North Indian Diamond Kundli** and **Western 360° Circular Natal Wheel**.
   - Full Navagraha ephemeris table: Signs, exact degrees, houses, 27 Nakshatras & Padas, and Essential Dignities (*Exalted, Own Sign, Debilitated*).
   - Vimshottari Mahadasha timeline and printable birth certificate.

2. **Horoscope & Natal Ephemeris**
   - Daily, weekly, and monthly ephemeris forecasts for all 12 sovereign zodiac signs (Aries through Pisces).
   - 4 Gold Energy Vectors: **Love & Romance**, **Career & Enterprise**, **Financial Inflow**, and **Pranic Vitality**.
   - Auspicious Sanskrit mantras, ruling planets, lucky gems, and lucky numbers.

3. **Number Prasanam (Horary Prashna Shastra)**
   - Based on the renowned **KP 1-249 Sub-Lord & Kerala Ashtamangala Horary** systems.
   - Seekers choose a seed number (1 to 249) or click **"🎲 Divine Pick"** to freeze the celestial clock and reveal the ruling Star Lord, Sub-Lord, activated house, and exact outcome verdict for their specific query.
   - Includes quick-pick buttons for auspicious Vedic master numbers (`#9`, `#21`, `#27`, `#54`, `#108`, `#144`, `#216`, `#249`).

4. **Vedic & Chaldean Numerology**
   - Calculates **Mulank** (Psychic/Radical Number from birth day) and **Bhagyank** (Destiny/Life Path Number from complete date of birth).
   - Real-time **Namank** (Name Vibration Number) using the ancient Chaldean alphabet matrix.
   - Harmonic resonance score evaluating whether the seeker's name vibration aligns with their destiny, with Acharya Shree Karthik's phonetic spelling tuning advice.

5. **Certified Gemologist & Luxury Online Boutique**
   - Gemstones are published to the catalog through the Admin page.
   - The catalog and checkout use the same fixed INR price entered by the Admin.
   - Orders include the selected gemstone, customer details, shipping address, and consecration request.

6. **Vedic Vastu Shastra (16-Zone Energy Audit)**
   - Spatial energy analysis for residential, luxury estate, and commercial premises.
   - Directional zones: *North-East (Ishan Kon), East (Purva), South-East (Agneya), South (Dakshin), South-West (Nairruti), West (Pashchim), North-West (Vayavya), North (Uttar), and Center (Brahmasthan)*.
   - Room placement suitability analysis with non-demolition energy correction remedies (*Pyramids, Copper Agni Helix, Parad Shivling, Crystal Lotus*).

---

## ✨ Additional Imperial Features

- **Synastry & Compatibility Matcher**: Ashta Kuta principles comparing any two zodiac signs across 4 vectors.
- **Live Moon Phase & 2026 Planetary Transits**: Real-time lunar illumination disk, age, and major epoch transit alerts (*Jupiter in Cancer, Saturn in Pisces, Rahu-Ketu axis*).
- **3-Card Golden Celestial Oracle**: Interactive 3D cards with gold-embossed backs for Past, Present, and Future pulls.
- **Web Audio 432Hz & 528Hz Harmonic Synthesizer**: Native in-browser harmonic sound generator with singing bowl chimes.
- **Sunlight Gold vs. Nocturne Mode**: Light white & gold default theme with an optional night-sky velvet alternate.
- **Floating Quick Consultation Pill**: One-click direct link to schedule sessions with Acharya Shree Karthik.

---

## 🚀 Getting Started

### Local Development
Install the Node.js dependencies and start the lightweight local development server:

```bash
npm install
npm run dev
```

Open **`http://localhost:3000`**. The local server reads the ignored `.env.local` file; `.env.example` is only a blank checklist/template. Never put production secrets in browser code or commit `.env.local`. Production continues to use Vercel serverless functions.

### Deploy to Vercel
Import this Git repository into Vercel and deploy it as a static site with Node.js serverless functions. No build command or output directory is required. `vercel.json` maps clean page routes including `/updates` (admin portal); API handlers are under `api/`.

Set these project environment variables in **Vercel → Project Settings → Environment Variables**, then redeploy:

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Optional | Bootstrap fallback if the Supabase admin credential row is empty; it is stored as a salted scrypt hash, not plaintext |
| `ADMIN_SESSION_SECRET` | Yes | Stable signing key for admin sessions; use a long random value |
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only database access; never expose it in browser code |
| `SUPABASE_ANON_KEY` | No | Optional; only used to show a masked configuration status |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | No | SMTP delivery for order and contact emails |
| `SMTP_FROM`, `NOTIFICATION_EMAIL` | No | Optional sender and business notification mailbox |

Use the settings in [.env.example](./.env.example) as a checklist, not as a file to commit with real credentials. Keep local Supabase and SMTP settings together in `.env.local`; the admin interface cannot save secrets. Vercel deployment settings are configured separately in Project Settings → Environment Variables.

Run [supabase_schema.sql](./supabase_schema.sql) in the SQL Editor for the same Supabase project. The schema initializes the admin credential as a random-salt scrypt hash and does not store the plaintext. Keep `ADMIN_SESSION_SECRET` configured for admin sessions. Change the initial passcode after setup before exposing the admin portal publicly. `ADMIN_PASSWORD` is only a fallback to initialize a salted hash if the database credential row is missing. The API stores gemstones, orders, inquiries, email dispatch records, anonymous unique-browser visitor IDs, and anonymous public page-view events in Supabase; it does not rely on Vercel's ephemeral filesystem. Admin gemstone changes and deletions are written directly to the database. The admin dashboard displays total public page views. Anonymous browser IDs are still recorded for visit tracking, but are not shown as a separate unique-visitors metric. Analytics does not store personal details. Page-view totals start counting after the `site_page_views` table is installed; historical visits are not backfilled. If that table is not installed yet, public visit tracking still succeeds and the dashboard explains that the schema must be run to enable totals. Run the schema in the Supabase SQL Editor to create these tables. The service-role key is used only by the serverless function.

For Gmail SMTP, use `smtp.gmail.com`, port `465`, and an app-specific password. Gemstone orders send a customer confirmation and a separate business notification using responsive, inline-styled email layouts. If email is not configured, orders and inquiries are still saved and the API returns `NOT_CONFIGURED` email statuses.

Run the focused API tests with `npm test`. The admin dashboard loads its counts and catalog data together, with refresh controls for total orders and page views. Dashboard reads have a five-second deadline (eight seconds during startup warming) to accommodate the slower first connection to Supabase. The local server warms a five-minute admin dashboard cache at startup; public page-view writes do not evict this snapshot, while admin order and catalog changes do. Forced refreshes query Supabase directly and show the last successful data if Supabase temporarily times out. Gemstone image payloads load only when the catalog tab is opened, keeping the initial dashboard response small. Public gemstone reads and contact submissions use a five-second deadline, while catalog mutations and all Supabase calls involved in public order submission use a ten-second deadline for slower connections. The public catalog response is cached for one minute between admin catalog changes. The admin portal requires the passcode again whenever `/updates` is opened or reloaded. Other Supabase requests retain their short timeout so an unavailable database cannot leave admin actions hanging indefinitely; if Supabase exceeds the limit, verify the operation's status before retrying. Admin order-status and manual-order emails are started after the database change returns, so email delivery does not block the admin action. The main navigation uses independent pages at `/`, `/about`, `/services`, `/gemstones`, and `/contact`. This repository currently has no separate public Updates page.

---

## 📁 Architecture

```
d:\Netcraft Studio\scienceofastrology\
├── index.html               # Main application and semantic structure
├── api/                     # Vercel serverless API handler
├── vercel.json              # Clean routes for Vercel hosting
├── package.json             # NPM metadata and scripts
├── README.md                # System documentation
├── css/
│   └── luxury-gold.css      # White & gold theme, gradients, shimmer & animations
└── js/
    ├── app.js               # Application orchestrator, canvas & event listeners
    ├── zodiac-data.js       # Complete 12 signs data, mantras & forecasts
    ├── kundli-engine.js     # Mathematical Kundli & Western SVG chart generator
    ├── compatibility.js     # Synastry algorithm for 144 sign combinations
    ├── prasanam-engine.js   # KP 1-249 Horary divination engine
    ├── numerology-engine.js # Vedic & Chaldean name & birth numerology analyzer
    ├── vastu-engine.js      # 16-zone spatial energy audit & remedial directory
    ├── moon-transits.js     # Real-time lunar phase & 2026 ephemeris transits
    ├── oracle-deck.js       # 3D Golden Tarot & Oracle card engine
    ├── gemstones-data.js    # Certified Navaratna gemstones & live ordering engine
    └── audio-synthesizer.js # Web Audio 432Hz / 528Hz cosmic harmonic soundscape
```

---

*Shree Karthik Science of Astrology • Where Ancient Celestial Wisdom Meets Imperial Perfection.*
