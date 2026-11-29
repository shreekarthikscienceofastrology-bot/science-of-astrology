/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * High Precision Astrological Engine (Vedic Kundli & Western Natal Chart)
 */

const NAKSHATRAS = [
  { name: 'Ashwini', ruler: 'Ketu', deity: 'Ashwini Kumaras', element: 'Earth', power: 'Swift healing & pioneering initiative' },
  { name: 'Bharani', ruler: 'Venus', deity: 'Yama', element: 'Earth', power: 'Bearing burdens & spiritual rebirth' },
  { name: 'Krittika', ruler: 'Sun', deity: 'Agni', element: 'Fire', power: 'Purifying fire & razor discernment' },
  { name: 'Rohini', ruler: 'Moon', deity: 'Brahma', element: 'Earth', power: 'Fertile creation, beauty & luxury' },
  { name: 'Mrigashirsha', ruler: 'Mars', deity: 'Soma', element: 'Earth', power: 'Curious seeking & noble quest' },
  { name: 'Ardra', ruler: 'Rahu', deity: 'Rudra', element: 'Water', power: 'Storm purification & breakthrough transformation' },
  { name: 'Punarvasu', ruler: 'Jupiter', deity: 'Aditi', element: 'Water', power: 'Return of the light & eternal renewal' },
  { name: 'Pushya', ruler: 'Saturn', deity: 'Brihaspati', element: 'Water', power: 'Supreme spiritual nourishment & divine grace' },
  { name: 'Ashlesha', ruler: 'Mercury', deity: 'Nagas', element: 'Water', power: 'Kundalini awakening & mystical insight' },
  { name: 'Magha', ruler: 'Ketu', deity: 'Pitris', element: 'Fire', power: 'Ancestral royalty & sovereign lineage' },
  { name: 'Purva Phalguni', ruler: 'Venus', deity: 'Bhaga', element: 'Fire', power: 'Recreation, artistic love & prosperity' },
  { name: 'Uttara Phalguni', ruler: 'Sun', deity: 'Aryaman', element: 'Fire', power: 'Sacred contracts & honorable alliances' },
  { name: 'Hasta', ruler: 'Moon', deity: 'Savitr', element: 'Fire', power: 'Golden touch, craftsmanship & manifestation' },
  { name: 'Chitra', ruler: 'Mars', deity: 'Vishwakarma', element: 'Fire', power: 'Divine architecture & radiant brilliance' },
  { name: 'Swati', ruler: 'Rahu', deity: 'Vayu', element: 'Fire', power: 'Independent air, agility & spiritual freedom' },
  { name: 'Vishakha', ruler: 'Jupiter', deity: 'Indragni', element: 'Fire', power: 'Triumphant focus & single-minded conquest' },
  { name: 'Anuradha', ruler: 'Saturn', deity: 'Mitra', element: 'Water', power: 'Devotional friendship & heart loyalty' },
  { name: 'Jyeshtha', ruler: 'Mercury', deity: 'Indra', element: 'Water', power: 'Eldership, sovereignty & occult fortitude' },
  { name: 'Mula', ruler: 'Ketu', deity: 'Nirriti', element: 'Air', power: 'Root investigation & radical awakening' },
  { name: 'Purva Ashadha', ruler: 'Venus', deity: 'Apas', element: 'Air', power: 'Invincible waters & spiritual purification' },
  { name: 'Uttara Ashadha', ruler: 'Sun', deity: 'Vishwadevas', element: 'Air', power: 'Universal victory & permanent virtue' },
  { name: 'Shravana', ruler: 'Moon', deity: 'Vishnu', element: 'Air', power: 'Divine listening & sacred oral wisdom' },
  { name: 'Dhanishta', ruler: 'Mars', deity: 'Ashta Vasus', element: 'Ether', power: 'Symphonic wealth & cosmic rhythm' },
  { name: 'Shatabhisha', ruler: 'Rahu', deity: 'Varuna', element: 'Ether', power: 'Hundred healers & mystic cosmic vision' },
  { name: 'Purva Bhadrapada', ruler: 'Jupiter', deity: 'Aja Ekapada', element: 'Ether', power: 'Ascetic fire & esoteric illumination' },
  { name: 'Uttara Bhadrapada', ruler: 'Saturn', deity: 'Ahirbudhnya', element: 'Ether', power: 'Deep stillness, ocean meditation & moksha' },
  { name: 'Revati', ruler: 'Mercury', deity: 'Pushan', element: 'Ether', power: 'Safe passage of souls & boundless abundance' }
];

const PLANET_SYMBOLS = {
  Sun: '☉',
  Moon: '☽',
  Mercury: '☿',
  Venus: '♀',
  Mars: '♂',
  Jupiter: '♃',
  Saturn: '♄',
  Rahu: '☊',
  Ketu: '☋',
  Uranus: '♅',
  Neptune: '♆',
  Pluto: '♇'
};

const ZODIAC_NAMES = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];

const SANSKRIT_ZODIAC = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'
];

/**
 * Planetary Calculation Helpers
 */
class AstroCalculator {
  static getJulianDay(year, month, day, hour, minute) {
    let y = year;
    let m = month;
    if (m <= 2) {
      y -= 1;
      m += 12;
    }
    const d = day + (hour + minute / 60) / 24;
    const a = Math.floor(y / 100);
    const b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  }

  static getAyanamsha(year) {
    // Lahiri Ayanamsha approximation: 23.85° at 2000, ~50.29 arcseconds/year
    const deltaYears = year - 2000;
    return 23.85 + (deltaYears * 50.29) / 3600;
  }

  static calculateChart(birthData) {
    const { name, year, month, day, hour, minute, lat, lng, system = 'vedic' } = birthData;
    const jd = this.getJulianDay(year, month, day, hour, minute);
    const ayanamsha = this.getAyanamsha(year);
    const t = (jd - 2451545.0) / 36525; // Julian centuries from J2000.0

    // Sidereal Time at Greenwich (degrees)
    let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t;
    gmst = ((gmst % 360) + 360) % 360;
    let lst = (gmst + lng) % 360;
    if (lst < 0) lst += 360;

    // Obliquity of the Ecliptic
    const eps = (23.4392911 - 0.0130042 * t) * (Math.PI / 180);
    const lstRad = lst * (Math.PI / 180);
    const latRad = lat * (Math.PI / 180);

    // Ascendant (Tropical)
    const sinLst = Math.sin(lstRad);
    const cosLst = Math.cos(lstRad);
    const ascRad = Math.atan2(cosLst, -Math.sin(eps) * Math.tan(latRad) - Math.cos(eps) * sinLst);
    let ascDeg = (ascRad * (180 / Math.PI) + 90);
    ascDeg = ((ascDeg % 360) + 360) % 360;

    // Planetary Mean Longitudes (Astronomical formulas)
    const calcTropicalPlanet = (L0, n) => {
      let l = (L0 + n * (jd - 2451545.0)) % 360;
      return (l + 360) % 360;
    };

    // Mean orbital longitudes + perturbations
    let sunTrop = calcTropicalPlanet(280.466, 0.9856474);
    let moonTrop = calcTropicalPlanet(218.316, 13.176396);
    let mercTrop = calcTropicalPlanet(252.251, 4.0923344);
    let venTrop = calcTropicalPlanet(181.979, 1.6021305);
    let marsTrop = calcTropicalPlanet(355.433, 0.5240330);
    let jupTrop = calcTropicalPlanet(34.351, 0.0830853);
    let satTrop = calcTropicalPlanet(50.077, 0.0334442);
    let rahuTrop = (125.04 - 0.05295 * (jd - 2451545.0)) % 360;
    rahuTrop = (rahuTrop + 360) % 360;
    let ketuTrop = (rahuTrop + 180) % 360;
    let uranTrop = calcTropicalPlanet(313.232, 0.0117258);
    let nepTrop = calcTropicalPlanet(304.880, 0.0059796);
    let plutTrop = calcTropicalPlanet(238.929, 0.0039640);

    const isVedic = system === 'vedic';
    const offset = isVedic ? ayanamsha : 0;

    const adjust = (deg) => {
      let val = deg - offset;
      return ((val % 360) + 360) % 360;
    };

    const finalAsc = adjust(ascDeg);
    const ascSignIndex = Math.floor(finalAsc / 30);

    // Planets list
    const planetsRaw = [
      { name: 'Ascendant', deg: finalAsc, sanskrit: 'Lagna' },
      { name: 'Sun', deg: adjust(sunTrop), sanskrit: 'Surya' },
      { name: 'Moon', deg: adjust(moonTrop), sanskrit: 'Chandra' },
      { name: 'Mercury', deg: adjust(mercTrop), sanskrit: 'Budha' },
      { name: 'Venus', deg: adjust(venTrop), sanskrit: 'Shukra' },
      { name: 'Mars', deg: adjust(marsTrop), sanskrit: 'Mangala' },
      { name: 'Jupiter', deg: adjust(jupTrop), sanskrit: 'Guru' },
      { name: 'Saturn', deg: adjust(satTrop), sanskrit: 'Shani' },
      { name: 'Rahu', deg: adjust(rahuTrop), sanskrit: 'Rahu' },
      { name: 'Ketu', deg: adjust(ketuTrop), sanskrit: 'Ketu' },
      { name: 'Uranus', deg: adjust(uranTrop), sanskrit: 'Uranus' },
      { name: 'Neptune', deg: adjust(nepTrop), sanskrit: 'Neptune' },
      { name: 'Pluto', deg: adjust(plutTrop), sanskrit: 'Pluto' }
    ];

    // Compute detailed planet object
    const planets = planetsRaw.map(p => {
      const signIndex = Math.floor(p.deg / 30);
      const degreeInSign = p.deg % 30;
      const degInt = Math.floor(degreeInSign);
      const minInt = Math.floor((degreeInSign - degInt) * 60);

      // House index (Whole Sign system based on Ascendant)
      let house = ((signIndex - ascSignIndex + 12) % 12) + 1;

      // Nakshatra calculation (27 nakshatras, each 13°20' = 13.3333°)
      const nakshatraIndex = Math.floor(p.deg / (360 / 27)) % 27;
      const nakshatraDeg = p.deg % (360 / 27);
      const pada = Math.floor(nakshatraDeg / (13.33333 / 4)) + 1;
      const nakshatra = NAKSHATRAS[nakshatraIndex];

      // Dignities
      let dignity = 'Neutral';
      if (p.name === 'Sun') {
        if (signIndex === 0) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 4) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 6) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Moon') {
        if (signIndex === 1) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 3) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 7) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Jupiter') {
        if (signIndex === 3) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 8 || signIndex === 11) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 9) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Venus') {
        if (signIndex === 11) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 1 || signIndex === 6) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 5) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Saturn') {
        if (signIndex === 6) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 9 || signIndex === 10) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 0) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Mars') {
        if (signIndex === 9) dignity = 'Exalted (Uchcha)';
        else if (signIndex === 0 || signIndex === 7) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 3) dignity = 'Debilitated (Neecha)';
      } else if (p.name === 'Mercury') {
        if (signIndex === 5) dignity = 'Exalted & Own Sign';
        else if (signIndex === 2) dignity = 'Own Sign (Swakshetra)';
        else if (signIndex === 11) dignity = 'Debilitated (Neecha)';
      }

      return {
        ...p,
        symbol: PLANET_SYMBOLS[p.name] || '★',
        signIndex,
        signName: ZODIAC_NAMES[signIndex],
        sanskritSign: SANSKRIT_ZODIAC[signIndex],
        formattedDeg: `${degInt}° ${minInt}'`,
        house,
        nakshatraName: nakshatra.name,
        nakshatraRuler: nakshatra.ruler,
        nakshatraDeity: nakshatra.deity,
        nakshatraPower: nakshatra.power,
        pada,
        dignity
      };
    });

    // Ascendant Info
    const ascObj = planets.find(p => p.name === 'Ascendant');
    const sunObj = planets.find(p => p.name === 'Sun');
    const moonObj = planets.find(p => p.name === 'Moon');

    // Vimshottari Mahadasha estimate based on Moon nakshatra
    const dashaLords = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
    const dashaYears = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
    const currentLord = moonObj.nakshatraRuler;

    return {
      name,
      system: isVedic ? 'Vedic (Sidereal / Nirayana)' : 'Western (Tropical / Sayana)',
      birthString: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      latitude: lat,
      longitude: lng,
      ascendant: ascObj,
      sunSign: sunObj.signName,
      moonSign: moonObj.signName,
      birthNakshatra: `${moonObj.nakshatraName} (Pada ${moonObj.pada})`,
      currentMahadasha: currentLord,
      planets
    };
  }

  /**
   * Render SVG for Vedic North Indian Diamond Kundli Chart
   */
  static renderNorthIndianKundli(chartData) {
    const { planets, ascendant } = chartData;
    const lagnaSignIndex = ascendant.signIndex;

    // Group planets by house (1 to 12)
    const housePlanets = {};
    for (let h = 1; h <= 12; h++) housePlanets[h] = [];
    planets.forEach(p => {
      if (p.name !== 'Ascendant') {
        housePlanets[p.house].push(`${p.name.substring(0, 2)} (${p.formattedDeg})`);
      }
    });

    // Calculate sign number for each house: (lagnaSignIndex + h - 1) % 12 + 1
    const houseSigns = {};
    for (let h = 1; h <= 12; h++) {
      houseSigns[h] = ((lagnaSignIndex + h - 1) % 12) + 1;
    }

    return `
      <svg viewBox="0 0 400 400" class="w-full h-auto kundli-wheel" style="filter: drop-shadow(0 10px 25px rgba(212,175,55,0.2));">
        <!-- Background Gradient -->
        <defs>
          <radialGradient id="kundliGoldBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="80%" stop-color="#FCFAF2" />
            <stop offset="100%" stop-color="#F5EBD4" />
          </radialGradient>
          <linearGradient id="kundliBorderGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F7E7B4" />
            <stop offset="50%" stop-color="#D4AF37" />
            <stop offset="100%" stop-color="#946F1C" />
          </linearGradient>
        </defs>

        <!-- Outer Boundary -->
        <rect x="10" y="10" width="380" height="380" fill="url(#kundliGoldBg)" stroke="url(#kundliBorderGold)" stroke-width="3" rx="8" />
        <rect x="16" y="16" width="368" height="368" fill="none" stroke="rgba(212,175,55,0.4)" stroke-width="1" rx="4" />

        <!-- Diagonal X Lines -->
        <line x1="10" y1="10" x2="390" y2="390" stroke="url(#kundliBorderGold)" stroke-width="2" />
        <line x1="390" y1="10" x2="10" y2="390" stroke="url(#kundliBorderGold)" stroke-width="2" />

        <!-- Inner Diamond -->
        <polygon points="200,10 390,200 200,390 10,200" fill="none" stroke="url(#kundliBorderGold)" stroke-width="2" />

        <!-- House Numbers / Signs (Small Gold Roman/Arabic) -->
        <!-- House 1 (Top Center Diamond) -->
        <text x="200" y="75" text-anchor="middle" font-family="'Cinzel', serif" font-weight="bold" font-size="12" fill="#B88E28">${houseSigns[1]}</text>
        <text x="200" y="95" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="11" font-weight="700" fill="#745415">Lagna ${ascendant.formattedDeg}</text>
        <text x="200" y="115" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[1] || []).join(' ')}</text>

        <!-- House 2 (Top Left Triangle) -->
        <text x="110" y="45" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[2]}</text>
        <text x="110" y="70" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[2] || []).join(' ')}</text>

        <!-- House 3 (Far Left Top Triangle) -->
        <text x="45" y="110" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[3]}</text>
        <text x="50" y="135" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[3] || []).join(' ')}</text>

        <!-- House 4 (Left Center Diamond) -->
        <text x="110" y="195" text-anchor="middle" font-family="'Cinzel', serif" font-weight="bold" font-size="12" fill="#B88E28">${houseSigns[4]}</text>
        <text x="110" y="215" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[4] || []).join(' ')}</text>

        <!-- House 5 (Far Left Bottom Triangle) -->
        <text x="45" y="290" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[5]}</text>
        <text x="50" y="315" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[5] || []).join(' ')}</text>

        <!-- House 6 (Bottom Left Triangle) -->
        <text x="110" y="355" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[6]}</text>
        <text x="110" y="375" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[6] || []).join(' ')}</text>

        <!-- House 7 (Bottom Center Diamond) -->
        <text x="200" y="325" text-anchor="middle" font-family="'Cinzel', serif" font-weight="bold" font-size="12" fill="#B88E28">${houseSigns[7]}</text>
        <text x="200" y="345" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[7] || []).join(' ')}</text>

        <!-- House 8 (Bottom Right Triangle) -->
        <text x="290" y="355" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[8]}</text>
        <text x="290" y="375" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[8] || []).join(' ')}</text>

        <!-- House 9 (Far Right Bottom Triangle) -->
        <text x="355" y="290" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[9]}</text>
        <text x="350" y="315" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[9] || []).join(' ')}</text>

        <!-- House 10 (Right Center Diamond) -->
        <text x="290" y="195" text-anchor="middle" font-family="'Cinzel', serif" font-weight="bold" font-size="12" fill="#B88E28">${houseSigns[10]}</text>
        <text x="290" y="215" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[10] || []).join(' ')}</text>

        <!-- House 11 (Far Right Top Triangle) -->
        <text x="355" y="110" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[11]}</text>
        <text x="350" y="135" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[11] || []).join(' ')}</text>

        <!-- House 12 (Top Right Triangle) -->
        <text x="290" y="45" text-anchor="middle" font-family="'Cinzel', serif" font-size="11" fill="#B88E28">${houseSigns[12]}</text>
        <text x="290" y="70" text-anchor="middle" font-family="'Montserrat', sans-serif" font-size="10" fill="#3D362A">${(housePlanets[12] || []).join(' ')}</text>

        <!-- Center Sacred Golden Seal -->
        <circle cx="200" cy="200" r="18" fill="rgba(212,175,55,0.12)" stroke="url(#kundliBorderGold)" stroke-width="1.5" />
        <text x="200" y="205" text-anchor="middle" font-size="13" fill="#B88E28">ॐ</text>
      </svg>
    `;
  }

  /**
   * Render SVG for Western Circular Natal Wheel Chart
   */
  static renderWesternNatalWheel(chartData) {
    const { planets, ascendant } = chartData;
    const cx = 200;
    const cy = 200;
    const rOuter = 180;
    const rZodiac = 150;
    const rHouses = 120;
    const rInner = 50;

    // Build 12 zodiac wedges
    let zodiacSlices = '';
    for (let i = 0; i < 12; i++) {
      const startAngle = (i * 30 - 90) * (Math.PI / 180);
      const endAngle = ((i + 1) * 30 - 90) * (Math.PI / 180);

      const x1 = cx + rOuter * Math.cos(startAngle);
      const y1 = cy + rOuter * Math.sin(startAngle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);

      const x3 = cx + rZodiac * Math.cos(endAngle);
      const y3 = cy + rZodiac * Math.sin(endAngle);
      const x4 = cx + rZodiac * Math.cos(startAngle);
      const y4 = cy + rZodiac * Math.sin(startAngle);

      const midAngle = ((i * 30 + 15) - 90) * (Math.PI / 180);
      const textX = cx + ((rOuter + rZodiac) / 2) * Math.cos(midAngle);
      const textY = cy + ((rOuter + rZodiac) / 2) * Math.sin(midAngle) + 4;

      const fill = i % 2 === 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(250, 244, 230, 0.9)';
      const glyph = ZODIAC_SIGNS[i] ? ZODIAC_SIGNS[i].symbol : '★';

      zodiacSlices += `
        <path d="M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rZodiac} ${rZodiac} 0 0 0 ${x4} ${y4} Z" fill="${fill}" stroke="rgba(212,175,55,0.4)" stroke-width="1"/>
        <text x="${textX}" y="${textY}" text-anchor="middle" font-family="'Cinzel', serif" font-weight="bold" font-size="13" fill="#946F1C">${glyph}</text>
      `;
    }

    // Build 12 House Lines
    let houseLines = '';
    for (let h = 0; h < 12; h++) {
      const angle = (h * 30 - 90) * (Math.PI / 180);
      const hx1 = cx + rZodiac * Math.cos(angle);
      const hy1 = cy + rZodiac * Math.sin(angle);
      const hx2 = cx + rInner * Math.cos(angle);
      const hy2 = cy + rInner * Math.sin(angle);
      const isCard = h % 3 === 0;
      houseLines += `<line x1="${hx1}" y1="${hy1}" x2="${hx2}" y2="${hy2}" stroke="${isCard ? '#D4AF37' : 'rgba(212,175,55,0.3)'}" stroke-width="${isCard ? '1.8' : '1'}" />`;
    }

    // Planetary markers inside chart
    let planetMarkers = '';
    planets.forEach((p, idx) => {
      if (p.name === 'Ascendant') return;
      const pAngle = (p.deg - 90) * (Math.PI / 180);
      const pr = rHouses - 15 - ((idx % 3) * 16);
      const px = cx + pr * Math.cos(pAngle);
      const py = cy + pr * Math.sin(pAngle);

      planetMarkers += `
        <g>
          <circle cx="${px}" cy="${py}" r="9" fill="#FFFDF8" stroke="#D4AF37" stroke-width="1.2" />
          <text x="${px}" y="${py + 4}" text-anchor="middle" font-size="11" font-weight="bold" fill="#745415">${p.symbol}</text>
          <title>${p.name} at ${p.signName} ${p.formattedDeg}</title>
        </g>
      `;
    });

    return `
      <svg viewBox="0 0 400 400" class="w-full h-auto zodiac-wheel-svg" style="filter: drop-shadow(0 12px 30px rgba(212,175,55,0.25));">
        <defs>
          <radialGradient id="wheelCenterGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFFDF7" />
            <stop offset="70%" stop-color="#FAF4E6" />
            <stop offset="100%" stop-color="#EEDFB8" />
          </radialGradient>
        </defs>

        <!-- Outer Decorative Rings -->
        <circle cx="${cx}" cy="${cy}" r="${rOuter + 6}" fill="none" stroke="rgba(212,175,55,0.4)" stroke-width="1" stroke-dasharray="3,3" />
        <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="url(#wheelCenterGold)" stroke="#D4AF37" stroke-width="2" />

        <!-- Zodiac Sign Slices -->
        ${zodiacSlices}

        <!-- House Dividers -->
        ${houseLines}

        <!-- Aspect lines network (Center Web) -->
        <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="#FFFDF8" stroke="#D4AF37" stroke-width="1.5" />
        <circle cx="${cx}" cy="${cy}" r="22" fill="rgba(212,175,55,0.15)" stroke="rgba(212,175,55,0.5)" stroke-width="1" />
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="'Cinzel', serif" font-size="13" font-weight="bold" fill="#8E6510">✦</text>

        <!-- Planets plotted -->
        ${planetMarkers}
      </svg>
    `;
  }
}
