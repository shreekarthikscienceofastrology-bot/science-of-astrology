/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Sacred Navaratna Gemstones Directory & Ordering Engine
 * Natural Vedic Gemstones — ONLY STONES (NO ORNAMENTS)
 */

const SACRED_GEMSTONES = [
  {
    id: 'ruby',
    name: 'Burmese Pigeon Blood Ruby (Manikya)',
    planet: 'Sun (Surya Bhagwan)',
    sanskritName: 'माणिक्य',
    origin: 'Mogok, Burma (Myanmar)',
    certification: 'Natural Natural Corundum',
        colorName: 'Pigeon Blood Crimson Red',
    colorHex: '#B22234',
    cutShape: 'Faceted Oval / Cushion Cut Stone',
    // Realistic faceted ruby SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="rubyGlow" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FF5277" />
            <stop offset="35%" stop-color="#D61A46" />
            <stop offset="70%" stop-color="#9E0C2E" />
            <stop offset="100%" stop-color="#4A0012" />
          </radialGradient>
          <linearGradient id="facetHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(255,255,255,0.7)" />
            <stop offset="50%" stop-color="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <!-- Shadow beneath stone -->
        <ellipse cx="100" cy="165" rx="60" ry="14" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Stone Body Outer Facets -->
        <polygon points="100,28 148,48 172,96 156,146 100,162 44,146 28,96 52,48" fill="url(#rubyGlow)" stroke="#FF85A1" stroke-width="1.2" />
        <!-- Crown & Table Facets -->
        <polygon points="100,52 134,66 150,98 138,132 100,144 62,132 50,98 66,66" fill="#BD1038" stroke="#FFA3B8" stroke-width="0.8" opacity="0.9" />
        <!-- Table Top -->
        <polygon points="100,68 124,78 134,98 126,120 100,128 74,120 66,98 76,78" fill="#FF2E5B" stroke="#FFF" stroke-width="0.7" />
        <!-- Specular Highlight glint -->
        <polygon points="85,74 110,72 98,90 76,86" fill="url(#facetHighlight)" />
        <circle cx="78" cy="80" r="3" fill="#FFFFFF" opacity="0.9" />
      </svg>
    `,
    pricePerRattiUSD: 180,
    pricePerRattiINR: 14900,
    rattiOptions: [3.25, 4.5, 5.25, 7.25, 9.5],
    finger: 'Ring Finger (Anamika) of Right Hand',
    day: 'Sunday at Sunrise during Shukla Paksha',
    mantra: 'Om Hram Hreem Hroum Sah Suryaya Namaha (ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः)',
    energy: 'Solar Radiance, Executive Authority & Immune Fortification',
    description: 'Natural Burmese Ruby crystal. Free from glass filling or chemical treatment. Bestows sovereign leadership, clearing obstacles and empowering career elevation.',
    rulingDeity: 'Surya Narayana',
    auspiciousFor: 'Aries, Leo, and Sagittarius ascendants seeking leadership and executive power.'
  },
  {
    id: 'pearl',
    name: 'Natural Basra Saltwater Pearl (Mukta)',
    planet: 'Moon (Chandra Deva)',
    sanskritName: 'मुक्ता / मोती',
    origin: 'Persian Gulf / South Sea',
    certification: 'Natural Saltwater Specimen',
        colorName: 'Lustrous Alabaster White with Rosy Overtones',
    colorHex: '#F8F4EA',
    cutShape: 'Smooth Spherical Natural Pearl',
    // Realistic pearl SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="pearlGlow" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="25%" stop-color="#FFFDF7" />
            <stop offset="55%" stop-color="#F2EBE0" />
            <stop offset="80%" stop-color="#DECFC0" />
            <stop offset="100%" stop-color="#9E9080" />
          </radialGradient>
          <radialGradient id="pearlNacre" cx="40%" cy="38%" r="40%">
            <stop offset="0%" stop-color="rgba(255, 230, 240, 0.6)" />
            <stop offset="100%" stop-color="rgba(255, 255, 255, 0)" />
          </radialGradient>
        </defs>
        <!-- Shadow beneath pearl -->
        <ellipse cx="100" cy="168" rx="55" ry="12" fill="rgba(0,0,0,0.16)" filter="blur(4px)" />
        <!-- Pearl Spherical Body -->
        <circle cx="100" cy="100" r="65" fill="url(#pearlGlow)" stroke="rgba(212,175,55,0.25)" stroke-width="1" />
        <!-- Iridescent Nacre Sheen -->
        <circle cx="95" cy="95" r="50" fill="url(#pearlNacre)" />
        <!-- Highlight Glint -->
        <ellipse cx="75" cy="72" rx="14" ry="8" fill="#FFFFFF" opacity="0.85" transform="rotate(-25 75 72)" />
        <circle cx="88" cy="65" r="3" fill="#FFFFFF" opacity="0.95" />
      </svg>
    `,
    pricePerRattiUSD: 120,
    pricePerRattiINR: 9900,
    rattiOptions: [4.25, 5.5, 6.25, 8.25, 11.25],
    finger: 'Little Finger (Kanishtha) of Right Hand',
    day: 'Monday Evening during Waxing Moon',
    mantra: 'Om Shram Shreem Shroum Sah Chandraya Namaha (ॐ श्रां श्रीं श्रौं सः चन्द्राय नमः)',
    energy: 'Psychic Serenity, Emotional Equanimity & Mental Clarity',
    description: 'Genuine non-nucleated natural saltwater pearl. Radiates soft silver-white iridescence. Calms emotional turbulence, stabilizes mental pressure, and nurtures intuition.',
    rulingDeity: 'Chandra / Shiva',
    auspiciousFor: 'Cancer ascendants, Moon-Saturn afflictions, and those seeking mental peace.'
  },
  {
    id: 'red-coral',
    name: 'Mediterranean Oxblood Red Coral (Moonga)',
    planet: 'Mars (Mangala Deva)',
    sanskritName: 'मूँगा / प्रवाल',
    origin: 'Sardinia, Italy (Mediterranean Sea)',
    certification: '100% Natural Organic Coral Certificate',
        colorName: 'Deep Crimson Oxblood',
    colorHex: '#D64028',
    cutShape: 'Polished Triangular / Oval Cabochon Stone',
    // Realistic red coral cabochon SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="coralGlow" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FF6B4A" />
            <stop offset="40%" stop-color="#D6301A" />
            <stop offset="80%" stop-color="#9C1705" />
            <stop offset="100%" stop-color="#540800" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="58" ry="13" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Triangular-Cabochon Stone -->
        <path d="M 100,32 C 145,36 168,78 162,125 C 158,154 125,162 100,162 C 75,162 42,154 38,125 C 32,78 55,36 100,32 Z" fill="url(#coralGlow)" stroke="#FF8566" stroke-width="1.2" />
        <!-- Smooth Porcelain Surface Specular Glow -->
        <ellipse cx="85" cy="75" rx="26" ry="14" fill="rgba(255,255,255,0.45)" transform="rotate(-18 85 75)" filter="blur(1px)" />
        <ellipse cx="78" cy="70" rx="8" ry="4" fill="#FFFFFF" opacity="0.85" transform="rotate(-18 78 70)" />
      </svg>
    `,
    pricePerRattiUSD: 95,
    pricePerRattiINR: 7800,
    rattiOptions: [5.25, 6.5, 7.25, 9.25, 12.5],
    finger: 'Ring Finger (Anamika)',
    day: 'Tuesday Morning within 1 hour of sunrise',
    mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namaha (ॐ क्रां क्रीं क्रौं सः भौमाय नमः)',
    energy: 'Physical Stamina, Real Estate Mastery & Victory',
    description: 'Smooth, porcelain-luster Mediterranean Red Coral. Unblemished natural texture. Mitigates Manglik Dosha, fortifies vitality, and grants victory in competitive ventures.',
    rulingDeity: 'Lord Kartikeya (Murugan)',
    auspiciousFor: 'Aries & Scorpio ascendants, real estate entrepreneurs, and athletes.'
  },
  {
    id: 'emerald',
    name: 'Zambian Royal Green Emerald (Panna)',
    planet: 'Mercury (Budha Deva)',
    sanskritName: 'मरकत / पन्ना',
    origin: 'Kagem Mines, Zambia',
    certification: 'Natural Certified Specimen',
        colorName: 'Vivid Forest Emerald Green',
    colorHex: '#1E792C',
    cutShape: 'Classic Emerald Step Cut Stone',
    // Realistic emerald step cut SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="emeraldGlow" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#3CD070" />
            <stop offset="40%" stop-color="#1B8A3B" />
            <stop offset="75%" stop-color="#0E5823" />
            <stop offset="100%" stop-color="#05280E" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="166" rx="60" ry="13" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Step Cut Emerald Outline -->
        <polygon points="56,38 144,38 168,62 168,138 144,162 56,162 32,138 32,62" fill="url(#emeraldGlow)" stroke="#5AE88E" stroke-width="1.5" />
        <!-- Step Facets Outer -->
        <polygon points="66,50 134,50 152,68 152,132 134,150 66,150 48,132 48,68" fill="#147530" stroke="#7DF5A9" stroke-width="0.8" opacity="0.85" />
        <!-- Table Center -->
        <polygon points="76,62 124,62 138,76 138,124 124,138 76,138 62,124 62,76" fill="#2ECC71" stroke="#FFF" stroke-width="0.8" />
        <!-- Specular Facet Flash -->
        <polygon points="68,68 108,68 96,88 68,88" fill="rgba(255,255,255,0.6)" />
        <line x1="56" y1="38" x2="76" y2="62" stroke="#A3F7C1" stroke-width="1" />
        <line x1="144" y1="38" x2="124" y2="62" stroke="#A3F7C1" stroke-width="1" />
        <line x1="168" y1="62" x2="138" y2="76" stroke="#A3F7C1" stroke-width="1" />
        <line x1="168" y1="138" x2="138" y2="124" stroke="#A3F7C1" stroke-width="1" />
      </svg>
    `,
    pricePerRattiUSD: 160,
    pricePerRattiINR: 13200,
    rattiOptions: [3.25, 4.25, 5.5, 7.25, 8.5],
    finger: 'Little Finger (Kanishtha)',
    day: 'Wednesday Morning during Shukla Paksha',
    mantra: 'Om Bram Breem Broum Sah Budhaya Namaha (ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः)',
    energy: 'Commercial Genius, Eloquence & Intellectual Power',
    description: 'Vivid green natural emerald with fine silky inclusions. Sharp step-cut geometry. Sharpens communication, analytical business intellect, and financial acumen.',
    rulingDeity: 'Lord Vishnu',
    auspiciousFor: 'Gemini & Virgo ascendants, traders, consultants, and intellectuals.'
  },
  {
    id: 'yellow-sapphire',
    name: 'Ceylon Imperial Yellow Sapphire (Pukhraj)',
    planet: 'Jupiter (Brihaspati / Guru Bhagwan)',
    sanskritName: 'पुष्पराग / पुखराज',
    origin: 'Ratnapura, Sri Lanka (Ceylon)',
    certification: 'Certified Natural Natural Corundum',
        colorName: 'Canary Golden Yellow',
    colorHex: '#E5A93C',
    cutShape: 'Faceted Cushion Cut Gemstone',
    // Realistic yellow sapphire SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="sapphireGlow" cx="38%" cy="36%" r="65%">
            <stop offset="0%" stop-color="#FFF0A3" />
            <stop offset="35%" stop-color="#F5B82E" />
            <stop offset="70%" stop-color="#C2820A" />
            <stop offset="100%" stop-color="#6B4200" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="58" ry="13" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Cushion Outline -->
        <rect x="42" y="42" width="116" height="116" rx="28" fill="url(#sapphireGlow)" stroke="#FFE885" stroke-width="1.5" />
        <!-- Inner Facets -->
        <rect x="56" y="56" width="88" height="88" rx="18" fill="#D49413" stroke="#FFF2B2" stroke-width="0.8" opacity="0.9" />
        <!-- Table Facet -->
        <rect x="70" y="70" width="60" height="60" rx="10" fill="#FFC933" stroke="#FFF" stroke-width="0.8" />
        <!-- Facet Diagonals -->
        <line x1="42" y1="42" x2="70" y2="70" stroke="#FFF8CC" stroke-width="1" />
        <line x1="158" y1="42" x2="130" y2="70" stroke="#FFF8CC" stroke-width="1" />
        <line x1="42" y1="158" x2="70" y2="130" stroke="#FFF8CC" stroke-width="1" />
        <line x1="158" y1="158" x2="130" y2="130" stroke="#FFF8CC" stroke-width="1" />
        <!-- Brilliant Star Glint -->
        <circle cx="80" cy="80" r="4" fill="#FFFFFF" />
      </svg>
    `,
    pricePerRattiUSD: 210,
    pricePerRattiINR: 17400,
    rattiOptions: [3.5, 4.75, 5.25, 6.5, 8.25],
    finger: 'Index Finger (Tarjani) of Right Hand',
    day: 'Thursday Morning during Guru Hora',
    mantra: 'Om Gram Greem Groum Sah Gurave Namaha (ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः)',
    energy: 'Divine Wisdom, Generational Wealth & Auspicious Marriage',
    description: 'Natural Ceylon Yellow Sapphire of radiant golden brilliance. Enhances higher spiritual wisdom, marital fulfillment, academic honors, and continuous fortune.',
    rulingDeity: 'Dakshinamurthy & Brihaspati',
    auspiciousFor: 'Sagittarius & Pisces ascendants, spiritual teachers, and leaders.'
  },
  {
    id: 'diamond',
    name: 'Certified Natural White Diamond (Heera)',
    planet: 'Venus (Shukra Deva)',
    sanskritName: 'वज्र / हीरा',
    origin: 'Surat Certified / Golconda Lineage',
    certification: 'Natural Diamond Specimen',
        colorName: 'D-E Colorless Fire & Scintillation',
    colorHex: '#E2EEFF',
    cutShape: 'Round Brilliant Cut Diamond',
    // Realistic brilliant diamond SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="diamondGlow" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="40%" stop-color="#E8F4FF" />
            <stop offset="70%" stop-color="#BCD8F8" />
            <stop offset="100%" stop-color="#7B9EBF" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="55" ry="12" fill="rgba(0,0,0,0.16)" filter="blur(4px)" />
        <!-- Round Brilliant Outline -->
        <circle cx="100" cy="100" r="62" fill="url(#diamondGlow)" stroke="#D4AF37" stroke-width="1.2" />
        <!-- Triangular Star Facets -->
        <polygon points="100,42 118,72 100,68 82,72" fill="#FFFFFF" stroke="#ADC8E6" stroke-width="0.7" />
        <polygon points="158,100 128,118 132,100 128,82" fill="#E8F4FF" stroke="#ADC8E6" stroke-width="0.7" />
        <polygon points="100,158 82,128 100,132 118,128" fill="#D0E6FC" stroke="#ADC8E6" stroke-width="0.7" />
        <polygon points="42,100 72,82 68,100 72,118" fill="#F0F8FF" stroke="#ADC8E6" stroke-width="0.7" />
        <!-- Table Octagon -->
        <polygon points="85,68 115,68 132,85 132,115 115,132 85,132 68,115 68,85" fill="#FFFFFF" stroke="#ADC8E6" stroke-width="0.9" />
        <!-- Rainbow Prism dispersion accents -->
        <path d="M 85,85 L 115,115" stroke="rgba(255, 105, 180, 0.5)" stroke-width="1.5" />
        <path d="M 115,85 L 85,115" stroke="rgba(0, 191, 255, 0.5)" stroke-width="1.5" />
        <circle cx="85" cy="85" r="3.5" fill="#FFFFFF" />
      </svg>
    `,
    pricePerRattiUSD: 350,
    pricePerRattiINR: 28900,
    rattiOptions: [1.0, 1.5, 2.0, 2.5, 3.25],
    finger: 'Middle or Little Finger of Right Hand',
    day: 'Friday Morning at Sunrise',
    mantra: 'Om Dram Dreem Droum Sah Shukraya Namaha (ॐ द्रां द्रीं द्रौं सः शुक्राय नमः)',
    energy: 'Magnetic Charm, Luxury Aesthetics & Opulence',
    description: 'Unblemished natural diamond reflecting crisp rainbow fire. Enhances creative charisma, artistic fame, luxury lifestyle, and harmonious marital bliss.',
    rulingDeity: 'Maha Lakshmi & Lord Shukra',
    auspiciousFor: 'Taurus & Libra ascendants, artists, entrepreneurs, and cinema creators.'
  },
  {
    id: 'blue-sapphire',
    name: 'Kashmir Royal Blue Sapphire (Neelam)',
    planet: 'Saturn (Shani Deva)',
    sanskritName: 'इन्द्रनील / नीलम',
    origin: 'Kashmir / Ceylon Highlands',
    certification: 'Certified Royal Velvet Blue Corundum',
        colorName: 'Royal Cornflower Velvet Blue',
    colorHex: '#1A3B6B',
    cutShape: 'Faceted Oval Cut Stone',
    // Realistic blue sapphire SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="neelamGlow" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#4D88E0" />
            <stop offset="35%" stop-color="#1A4FA8" />
            <stop offset="70%" stop-color="#0F2B66" />
            <stop offset="100%" stop-color="#051026" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="58" ry="13" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Oval Outline -->
        <ellipse cx="100" cy="100" rx="64" ry="54" fill="url(#neelamGlow)" stroke="#70A6FF" stroke-width="1.3" />
        <!-- Facet Ring -->
        <ellipse cx="100" cy="100" rx="48" ry="38" fill="#143D85" stroke="#94BEFF" stroke-width="0.8" opacity="0.85" />
        <!-- Table -->
        <ellipse cx="100" cy="100" rx="34" ry="24" fill="#2966CC" stroke="#FFF" stroke-width="0.8" />
        <!-- Highlight -->
        <ellipse cx="80" cy="85" rx="12" ry="6" fill="rgba(255,255,255,0.7)" transform="rotate(-15 80 85)" />
        <circle cx="82" cy="84" r="3" fill="#FFFFFF" />
      </svg>
    `,
    pricePerRattiUSD: 260,
    pricePerRattiINR: 21500,
    rattiOptions: [3.25, 4.5, 5.25, 7.5, 9.25],
    finger: 'Middle Finger (Madhyama) of Right Hand',
    day: 'Saturday Sunset during Shani Hora',
    mantra: 'Om Pram Preem Proum Sah Shanaishcharaya Namaha (ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः)',
    energy: 'Discipline, Karmic Protection & Elevation to Power',
    description: 'The most potent gem in Vedic science. Pure Natural blue sapphire. Bestows sharp mental discipline, removes poverty, and protects against sudden calamities.',
    rulingDeity: 'Shani Bhagwan / Hanuman',
    auspiciousFor: 'Capricorn & Aquarius ascendants, industrialists, and magistrates.'
  },
  {
    id: 'hessonite',
    name: 'Ceylon Cinnamon Hessonite Garnet (Gomedha)',
    planet: 'Rahu (North Lunar Node)',
    sanskritName: 'गोमेद',
    origin: 'Ratnapura, Sri Lanka',
    certification: 'Certified Natural Grossular Garnet Stone',
        colorName: 'Honey Cinnamon Reddish-Brown',
    colorHex: '#8B3A1C',
    cutShape: 'Faceted Oval / Cushion Gemstone',
    // Realistic hessonite SVG (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="gomedGlow" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#E07038" />
            <stop offset="35%" stop-color="#A84318" />
            <stop offset="70%" stop-color="#6E2308" />
            <stop offset="100%" stop-color="#330D00" />
          </radialGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="58" ry="13" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Cushion-Oval Stone -->
        <rect x="42" y="46" width="116" height="108" rx="32" fill="url(#gomedGlow)" stroke="#F5935E" stroke-width="1.3" />
        <!-- Inner Facets -->
        <rect x="56" y="58" width="88" height="84" rx="20" fill="#8F3510" stroke="#FFB085" stroke-width="0.8" opacity="0.9" />
        <!-- Table -->
        <rect x="70" y="70" width="60" height="60" rx="12" fill="#C45321" stroke="#FFF" stroke-width="0.8" />
        <ellipse cx="82" cy="78" rx="10" ry="5" fill="rgba(255,255,255,0.6)" transform="rotate(-15 82 78)" />
      </svg>
    `,
    pricePerRattiUSD: 85,
    pricePerRattiINR: 6900,
    rattiOptions: [4.25, 5.5, 6.75, 8.5, 11.25],
    finger: 'Middle Finger (Madhyama)',
    day: 'Saturday Night after Sunset',
    mantra: 'Om Bhram Bhreem Bhroum Sah Rahave Namaha (ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः)',
    energy: 'Dissolves Confusion, Foreign Success & Sudden Wealth',
    description: 'Deep honey-cinnamon color Hessonite garnet. Free of cloudiness. Clears mental delusions, protects from hidden enemies, and sparks sudden foreign or tech breakthroughs.',
    rulingDeity: 'Goddess Durga / Saraswati',
    auspiciousFor: 'Those undergoing Rahu Mahadasha, high-tech innovators, and diplomats.'
  },
  {
    id: 'cats-eye',
    name: 'Chrysoberyl Golden Cat’s Eye (Vaidurya)',
    planet: 'Ketu (South Lunar Node)',
    sanskritName: 'वैडूर्य / लहसुनिया',
    origin: 'Orissa, India / Sri Lanka',
    certification: 'Natural Chatoyant Chrysoberyl Certified Stone',
        colorName: 'Greenish-Golden with Sharp Chatoyant Silk Band',
    colorHex: '#7C8C4E',
    cutShape: 'Smooth Oval Cabochon Gemstone',
    // Realistic cat's eye cabochon SVG with sharp chatoyant eye (Only Stone, No Ornaments)
    stoneSvg: `
      <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="catsEyeGlow" cx="40%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#C2DC76" />
            <stop offset="35%" stop-color="#8DA848" />
            <stop offset="70%" stop-color="#5B7029" />
            <stop offset="100%" stop-color="#28330D" />
          </radialGradient>
          <linearGradient id="chatoyantRay" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="rgba(255,255,255,0)" />
            <stop offset="42%" stop-color="rgba(255,255,255,0.4)" />
            <stop offset="50%" stop-color="#FFFFFF" />
            <stop offset="58%" stop-color="rgba(255,255,255,0.4)" />
            <stop offset="100%" stop-color="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <!-- Shadow -->
        <ellipse cx="100" cy="165" rx="56" ry="12" fill="rgba(0,0,0,0.18)" filter="blur(4px)" />
        <!-- Oval Cabochon Body -->
        <ellipse cx="100" cy="100" rx="60" ry="50" fill="url(#catsEyeGlow)" stroke="#D4EF88" stroke-width="1.2" />
        <!-- Sharp Luminous Chatoyant Silk Eye Ray (Vertical Band) -->
        <ellipse cx="100" cy="100" rx="8" ry="46" fill="url(#chatoyantRay)" />
        <!-- Glint -->
        <ellipse cx="82" cy="78" rx="14" ry="6" fill="rgba(255,255,255,0.6)" transform="rotate(-15 82 78)" />
      </svg>
    `,
    pricePerRattiUSD: 110,
    pricePerRattiINR: 8900,
    rattiOptions: [3.25, 4.5, 5.25, 7.25, 9.5],
    finger: 'Ring or Little Finger of Right Hand',
    day: 'Thursday or Tuesday Midnight during Waxing Moon',
    mantra: 'Om Stram Streem Stroum Sah Ketave Namaha (ॐ स्रां स्रीं स्रौं सः केतवे नमः)',
    energy: 'Moksha Liberation, Kundalini Awakening & Sudden Protection',
    description: 'chrysoberyl stone featuring a razor-sharp chatoyant milk-and-honey silk line that glides across the cabochon. Neutralizes unforeseen risks and awakens spiritual insight.',
    rulingDeity: 'Lord Ganesha / Matsya Avatar',
    auspiciousFor: 'Spiritual seekers, researchers, and individuals traversing Ketu Dasha.'
  }
];

/**
 * Order Calculation Helper with LocalStorage Override Support
 */
function getActiveGemstones() {
  let gems = typeof SACRED_GEMSTONES !== 'undefined' ? [...SACRED_GEMSTONES] : [];
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('shree_karthik_gemstones');
      if (saved) {
        const overrides = JSON.parse(saved);
        gems = gems.map(g => {
          const o = overrides.find(item => item.id === g.id);
          return o ? { ...g, ...o } : g;
        });
      }
    }
  } catch (e) {
    console.error('Error reading managed gemstones:', e);
  }
  return gems;
}

function calculateGemstonePrice(gemId, rattiWeight) {
  const gems = getActiveGemstones();
  const gem = gems.find(g => g.id === gemId) || SACRED_GEMSTONES[0];
  const gemTotal = Math.round((gem.pricePerRattiINR || 12000) * rattiWeight);
  return {
    currency: 'INR',
    symbol: '₹',
    gemSubtotal: gemTotal,
    grandTotal: gemTotal
  };
}
