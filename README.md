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

### Local Development Server
Start the full Java web server, including the gemstone, order, and contact APIs:

```bash
# Compile and start the Java backend
npm start
# Or run the same launcher directly
node server.js
```

Open your browser to:
**`http://localhost:3000`**

The launcher requires a JDK (Java 21 or newer) available on `PATH`. It compiles the server before starting it. To use another port, pass it after `--` (for example, `npm start -- 3001`) or set `PORT` before starting.

The main navigation opens independent pages: `/`, `/about`, `/services`, `/gemstones`, and `/contact`.

### Production Deployment (Render)
This application runs a persistent Java HTTP server, so deploy it as a Docker web service on a host that supports long-running Java processes. The included [render.yaml](./render.yaml) and [Dockerfile](./Dockerfile) configure Render. In Render, create a Blueprint from this repository and provide `ADMIN_PASSWORD`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` when prompted. Choose a strong admin passcode and keep the service-role key private. The blueprint includes a 1 GB persistent disk for local order and inquiry data, which requires Render's paid Starter service plan. SMTP is optional; configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASSWORD` in the Render environment if order and contact emails should be sent.

Do not deploy this Java launcher as a Vercel Function. Vercel Functions require request-handler exports and cannot run this application's persistent Java server; that configuration causes `FUNCTION_INVOCATION_FAILED`. Use the Render deployment for the complete site and API.

### SMTP Email Configuration
The Java backend reads SMTP settings from the root `.env` file. The file is ignored by Git so credentials are not committed. Enter the sending mailbox and its app-specific password in `.env`, then restart the Java backend. The recipient for contact inquiries and gemstone order notifications is `shreekarthikscienceofastrology@gmail.com`. Admin notifications and customer order/contact confirmations use branded HTML emails with a plain-text fallback.

For Gmail, use `smtp.gmail.com` on port `465`, and create an App Password for the sending account. Never use your regular Gmail password or commit `.env`.

Gemstone deletion is cloud-first: the server requires a server-side Supabase service-role key and confirms the cloud deletion (or that the row is already absent) before removing a gemstone locally. If the cloud request fails, the local catalog is left unchanged; no pending-delete state is recorded. Configure `SUPABASE_SERVICE_ROLE_KEY` in the server's ignored `.env` file or in the protected admin Supabase settings. The backend supports current `sb_secret_...` keys and legacy `service_role` JWTs; current keys are sent only in Supabase's `apikey` header. Never expose a secret key in browser code. If Supabase reports PostgreSQL error `42501`, run `GRANT DELETE ON TABLE public.gemstones TO service_role;` in the Supabase SQL Editor (also included in [supabase_schema.sql](./supabase_schema.sql)). If it reports `PGRST205`, verify the configured project URL, run [supabase_schema.sql](./supabase_schema.sql) in that project's SQL Editor, and refresh the PostgREST schema cache with `NOTIFY pgrst, 'reload schema';`.

The server also provides the admin route at `/updates`. On Windows, `run-server.bat` is an alternative launcher. Do not open `index.html` directly or use a static-only file server: the portal needs its Java APIs for gemstones, orders, and contact inquiries.

---

## 📁 Architecture

```
d:\Netcraft Studio\scienceofastrology\
├── index.html               # Main application and semantic structure
├── server.js                # Port-adaptive Node.js HTTP server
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
