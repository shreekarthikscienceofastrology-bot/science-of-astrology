/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * Golden Oracle & Tarot Deck Engine
 */

const ORACLE_CARDS = [
  {
    id: 'sun',
    number: 'XIX',
    name: 'The Golden Sun (Surya)',
    ruler: 'The Sun (Leo)',
    symbol: '☉',
    element: 'Fire',
    imageBg: 'linear-gradient(135deg, #FFF6D1 0%, #F5CE62 50%, #B88E28 100%)',
    summary: 'Sovereign vitality, divine clarity, joy, and unobstructed triumph.',
    guidance: 'Step without hesitation into your fullest radiance. All obscuring clouds dissolve before your inner sovereign dignity.',
    affirmation: 'I am radiant, prosperous, and illuminated by divine light.'
  },
  {
    id: 'star',
    number: 'XVII',
    name: 'The Astral Star (Tara)',
    ruler: 'Uranus & Venus (Aquarius)',
    symbol: '★',
    element: 'Air / Ether',
    imageBg: 'linear-gradient(135deg, #F0F7FF 0%, #D4E3FC 50%, #D4AF37 100%)',
    summary: 'Divine inspiration, spiritual hope, renewal of faith, and celestial guidance.',
    guidance: 'Drink deeply from the fountain of cosmic faith. Your highest aspirations are blessed by the overarching heavens.',
    affirmation: 'My heart trusts the guiding light of the infinite cosmos.'
  },
  {
    id: 'magician',
    number: 'I',
    name: 'The Alchemist (Budha)',
    ruler: 'Mercury (Gemini / Virgo)',
    symbol: '☿',
    element: 'Air / Earth',
    imageBg: 'linear-gradient(135deg, #FFFEE6 0%, #FDE482 50%, #997B28 100%)',
    summary: 'Mastery of elements, conscious manifestation, skill, and focused willpower.',
    guidance: 'As above, so below. You possess every tool required to transmute your vision into physical form right now.',
    affirmation: 'I consciously direct universal life force into beautiful reality.'
  },
  {
    id: 'high-priestess',
    number: 'II',
    name: 'The High Priestess (Chandra)',
    ruler: 'The Moon (Cancer)',
    symbol: '☽',
    element: 'Water',
    imageBg: 'linear-gradient(135deg, #F8F9FA 0%, #E9ECEF 50%, #ECC863 100%)',
    summary: 'Esoteric intuition, sacred stillness, veiled wisdom, and divine receptive grace.',
    guidance: 'Silence the chatter of the mundane world. The temple veil parts when you sit in unhurried devotion to inner silence.',
    affirmation: 'My intuition whispers the timeless truths of the cosmos.'
  },
  {
    id: 'wheel-fortune',
    number: 'X',
    name: 'The Wheel of Karma (Kala Chakra)',
    ruler: 'Jupiter (Brihaspati)',
    symbol: '♃',
    element: 'Fire / Ether',
    imageBg: 'linear-gradient(135deg, #FFF8E1 0%, #FFE082 50%, #B88E28 100%)',
    summary: 'Auspicious turning point, divine timing, karmic reward, and expansion.',
    guidance: 'A favorable celestial cycle turns in your favor. Align with the upswing by maintaining humility and open generosity.',
    affirmation: 'I flow gracefully with the sacred cycles of destiny.'
  },
  {
    id: 'empress',
    number: 'III',
    name: 'The Empress (Shukra)',
    ruler: 'Venus (Taurus / Libra)',
    symbol: '♀',
    element: 'Earth',
    imageBg: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 50%, #C49A32 100%)',
    summary: 'Boundless fertility, sensory beauty, creative abundance, and unconditional love.',
    guidance: 'Allow your creative seeds to mature in their own sacred rhythm. Nourish yourself with beauty and noble company.',
    affirmation: 'Abundance flows effortlessly through every facet of my life.'
  },
  {
    id: 'hierophant',
    number: 'V',
    name: 'The Cosmic Sage (Guru)',
    ruler: 'Jupiter & Taurus',
    symbol: '♃',
    element: 'Earth',
    imageBg: 'linear-gradient(135deg, #FAF3E0 0%, #EED9A2 50%, #A87D20 100%)',
    summary: 'Ancestral lineages, sacred initiation, spiritual ethics, and timeless doctrine.',
    guidance: 'Seek the proven paths carved by enlightened teachers. Traditional wisdom holds the antidote to modern confusion.',
    affirmation: 'I walk with reverence on the golden path of ancient truth.'
  },
  {
    id: 'world',
    number: 'XXI',
    name: 'The Cosmic Sphere (Moksha)',
    ruler: 'Saturn & The Universe',
    symbol: '🪐',
    element: 'Earth / Ether',
    imageBg: 'linear-gradient(135deg, #FFFDF5 0%, #F5E8C7 50%, #8C6A18 100%)',
    summary: 'Triumphant completion, spiritual wholeness, cosmic celebration, and liberation.',
    guidance: 'A major cycle reaches completion. Stand in awe of your own evolution; the entire universe applauds your journey.',
    affirmation: 'I am whole, free, and unified with universal harmony.'
  }
];

function drawOracleSpread(count = 3) {
  // Shuffle cards
  const shuffled = [...ORACLE_CARDS].sort(() => Math.random() - 0.5);
  const positions = count === 1 ? ['Daily Cosmic Guidance'] : ['Past / Root Foundation', 'Present / Active Celestial Current', 'Future / Evolving Destiny'];
  
  return shuffled.slice(0, count).map((card, index) => ({
    ...card,
    positionTitle: positions[index] || `Card ${index + 1}`
  }));
}
