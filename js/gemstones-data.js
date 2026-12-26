const SACRED_GEMSTONES = [];
let SERVER_GEMSTONE_CATALOG = null;

const RASI_GEMSTONES = [
  {
    rasi: 'Mesha (Aries)',
    rasiEnglish: 'Aries',
    rasiTamil: 'மேஷம்',
    symbol: '♈',
    planet: 'Mars (Mangala)',
    gemstone: 'Red Coral (Moonga)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264104/gemstones/guide-red-coral.jpg',
    benefit: 'Strengthens courage, vitality, leadership, and protection from Martian obstacles.'
  },
  {
    rasi: 'Vrishabha (Taurus)',
    rasiEnglish: 'Taurus',
    rasiTamil: 'ரிஷபம்',
    symbol: '♉',
    planet: 'Venus (Shukra)',
    gemstone: 'Diamond / White Sapphire (Heera)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264114/gemstones/guide-white-sapphire.jpg',
    benefit: 'Attracts harmony, luxury, artistic brilliance, and stable financial prosperity.'
  },
  {
    rasi: 'Mithuna (Gemini)',
    rasiEnglish: 'Gemini',
    rasiTamil: 'மிதுனம்',
    symbol: '♊',
    planet: 'Mercury (Budha)',
    gemstone: 'Emerald (Panna)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264136/gemstones/guide-emerald.jpg',
    benefit: 'Enhances intellect, eloquence, business acumen, and calm mental clarity.'
  },
  {
    rasi: 'Karka (Cancer)',
    rasiEnglish: 'Cancer',
    rasiTamil: 'கடகம்',
    symbol: '♋',
    planet: 'Moon (Chandra)',
    gemstone: 'Natural Pearl (Moti)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264142/gemstones/guide-pearl.svg',
    benefit: 'Brings emotional balance, inner peace, intuition, and domestic serenity.'
  },
  {
    rasi: 'Simha (Leo)',
    rasiEnglish: 'Leo',
    rasiTamil: 'சிம்மம்',
    symbol: '♌',
    planet: 'Sun (Surya)',
    gemstone: 'Ruby (Manik)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264156/gemstones/guide-ruby.jpg',
    benefit: 'Awakens royal authority, confidence, health, and career recognition.'
  },
  {
    rasi: 'Kanya (Virgo)',
    rasiEnglish: 'Virgo',
    rasiTamil: 'கன்னி',
    symbol: '♍',
    planet: 'Mercury (Budha)',
    gemstone: 'Emerald (Panna)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264136/gemstones/guide-emerald.jpg',
    benefit: 'Sharpens analytical focus, communication mastery, and steady career growth.'
  },
  {
    rasi: 'Tula (Libra)',
    rasiEnglish: 'Libra',
    rasiTamil: 'துலாம்',
    symbol: '♎',
    planet: 'Venus (Shukra)',
    gemstone: 'Diamond / White Sapphire (Heera)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264114/gemstones/guide-white-sapphire.jpg',
    benefit: 'Supports relationship harmony, refined grace, and balanced abundance.'
  },
  {
    rasi: 'Vrishchika (Scorpio)',
    rasiEnglish: 'Scorpio',
    rasiTamil: 'விருச்சிகம்',
    symbol: '♏',
    planet: 'Mars (Mangala)',
    gemstone: 'Red Coral (Moonga)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264104/gemstones/guide-red-coral.jpg',
    benefit: 'Builds resilience, decisive willpower, and spiritual protection.'
  },
  {
    rasi: 'Dhanu (Sagittarius)',
    rasiEnglish: 'Sagittarius',
    rasiTamil: 'தனுசு',
    symbol: '♐',
    planet: 'Jupiter (Guru)',
    gemstone: 'Yellow Sapphire (Pukhraj)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264171/gemstones/guide-yellow-sapphire.jpg',
    benefit: 'Blesses with wisdom, fortune, righteous growth, and family auspiciousness.'
  },
  {
    rasi: 'Makara (Capricorn)',
    rasiEnglish: 'Capricorn',
    rasiTamil: 'மகரம்',
    symbol: '♑',
    planet: 'Saturn (Shani)',
    gemstone: 'Blue Sapphire (Neelam)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264179/gemstones/guide-blue-sapphire.jpg',
    benefit: 'Accelerates disciplined success, focus, and protection from Saturnine delays.'
  },
  {
    rasi: 'Kumbha (Aquarius)',
    rasiEnglish: 'Aquarius',
    rasiTamil: 'கும்பம்',
    symbol: '♒',
    planet: 'Saturn (Shani)',
    gemstone: 'Blue Sapphire (Neelam)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264179/gemstones/guide-blue-sapphire.jpg',
    benefit: 'Elevates clarity of vision, stability, and long-term material breakthroughs.'
  },
  {
    rasi: 'Meena (Pisces)',
    rasiEnglish: 'Pisces',
    rasiTamil: 'மீனம்',
    symbol: '♓',
    planet: 'Jupiter (Guru)',
    gemstone: 'Yellow Sapphire (Pukhraj)',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264171/gemstones/guide-yellow-sapphire.jpg',
    benefit: 'Nurtures spiritual wisdom, prosperity, peace of mind, and divine grace.'
  }
];

const NON_PRECIOUS_GEMSTONES = [
  {
    name: 'Amethyst',
    description: 'A purple quartz variety prized for its rich color.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264106/gemstones/guide-non-precious-amethyst.jpg',
    imageCredit: 'Gonzalo Devia',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Amatista_Laye_2.jpg',
    imageLicense: 'CC BY-SA 4.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
  },
  {
    name: 'Rose Quartz',
    description: 'A soft pink quartz with a gentle translucent glow.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264117/gemstones/guide-non-precious-rose-quartz.jpg',
    imageCredit: 'James St. John',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Rose_quartz_12.jpg',
    imageLicense: 'CC BY 2.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
  },
  {
    name: 'Citrine',
    description: 'A golden-yellow quartz with warm sunny tones.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264124/gemstones/guide-non-precious-citrine.jpg',
    imageCredit: 'Didier Descouens',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Citrine_taillee.jpg',
    imageLicense: 'CC BY-SA 4.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
  },
  {
    name: 'Garnet',
    description: 'A deep red gemstone known for its bold, glassy luster.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264141/gemstones/guide-non-precious-garnet.jpg',
    imageCredit: 'Moha112100',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Garnet_Andradite20.jpg',
    imageLicense: 'CC BY-SA 3.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  },
  {
    name: 'Peridot',
    description: 'A bright olive-green gemstone with lively sparkle.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264158/gemstones/guide-non-precious-peridot.jpg',
    imageCredit: 'Robert M. Lavinsky',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Forsterite-Olivine-tmu14a.jpg',
    imageLicense: 'CC BY-SA 3.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  },
  {
    name: 'Turquoise',
    description: 'A blue-green stone with distinctive natural character.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264160/gemstones/guide-non-precious-turquoise.jpg',
    imageCredit: 'Robert M. Lavinsky',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Turquoise-40031.jpg',
    imageLicense: 'CC BY-SA 3.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  },
  {
    name: 'Lapis Lazuli',
    description: 'A vivid blue stone with a timeless, celestial look.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264162/gemstones/guide-non-precious-lapis-lazuli.jpg',
    imageCredit: 'Hannes Grobe',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Lapis-lazuli_hg.jpg',
    imageLicense: 'CC BY-SA 2.5',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/2.5/'
  },
  {
    name: 'Labradorite',
    description: 'A grey stone known for flashes of iridescent color.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264163/gemstones/guide-non-precious-labradorite.jpg',
    imageCredit: 'Parent Géry',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Labradorite_polie_3(Madagascar).jpg',
    imageLicense: 'Public domain',
    imageLicenseUrl: ''
  },
  {
    name: 'Moonstone',
    description: 'A pale gemstone with a cool, luminous sheen.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264164/gemstones/guide-non-precious-moonstone.jpg',
    imageCredit: 'Didier Descouens',
    imageSource: 'https://commons.wikimedia.org/wiki/File:AdulaireSuisse2.jpg',
    imageLicense: 'CC BY-SA 3.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  },
  {
    name: 'Onyx',
    description: 'A smooth black gemstone with a sleek, polished finish.',
    image: 'https://res.cloudinary.com/byessntf/image/upload/v1798264173/gemstones/guide-non-precious-onyx.jpg',
    imageCredit: 'Robert M. Lavinsky',
    imageSource: 'https://commons.wikimedia.org/wiki/File:Agate-Quartz-49959.jpg',
    imageLicense: 'CC BY-SA 3.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  }
];

function escapeGemstoneHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadServerGemstoneCatalog() {
  const response = await fetch('/api/gemstones', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load the current gemstone catalog (${response.status}).`);
  }
  const catalog = await response.json();
  if (!Array.isArray(catalog)) {
    throw new Error('The server gemstone catalog is not a valid list.');
  }
  SERVER_GEMSTONE_CATALOG = catalog;
  return getActiveGemstones();
}

function getActiveGemstones() {
  if (!Array.isArray(SERVER_GEMSTONE_CATALOG)) return [];

  let gems = SERVER_GEMSTONE_CATALOG.map(gem => ({
    ...gem,
    outOfStock: gem.inStock === false
  }));
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('shree_karthik_gemstones');
      if (saved) {
        const overrides = JSON.parse(saved);
        if (!Array.isArray(overrides)) {
          throw new Error('Saved gemstone image data must be an array.');
        }
        const overridesById = new Map(overrides.map(item => [item.id, item]));
        gems = gems.map(gem => {
          const override = overridesById.get(gem.id);
          return override
            ? { ...gem, imageUrl: gem.imageUrl || override.imageUrl || '' }
            : gem;
        });
      }
    }
  } catch (error) {
    console.error('Error reading saved gemstone images:', error);
  }
  return gems;
}

function calculateGemstonePrice(gemId) {
  const gem = getActiveGemstones().find(item => item.id === gemId);
  if (!gem || gem.inStock === false) {
    throw new Error('This gemstone is not available in the current catalog.');
  }
  const price = Number(gem.priceINR);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('The gemstone price is invalid.');
  }
  const gemTotal = price;
  return {
    currency: 'INR',
    symbol: '₹',
    gemSubtotal: gemTotal,
    grandTotal: gemTotal
  };
}
