/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Vedic Vastu Shastra 16-Zone Energy Engine & Remedial Directory
 */

const VASTU_ZONES = [
  {
    id: 'north-east',
    name: 'North-East (Ishan Kon - ईशान्य)',
    deity: 'Lord Shiva & Brihaspati',
    element: 'Water / Pure Ether',
    energyColor: '#E2EEFF',
    idealFor: 'Puja Room, Meditation Hall, Underground Water Tank, Open Porch',
    strictlyAvoid: 'Toilets, Kitchen, Heavy Staircase, Master Bedroom, Overhead Tank',
    significance: 'The supreme spiritual corner of the premises. Governs mental clarity, spiritual awakening, children\'s success, and divine prosperity.',
    doshaEffect: 'Blockages here cause severe mental confusion, neurological strain, and heavy medical expenses.',
    remedy: 'Place a consecrated Parad (Mercury) Shivling or Brass Ishan Pyramid; keep strictly clutter-free and well-lit with golden lamps.'
  },
  {
    id: 'east',
    name: 'East (Purva - पूर्व)',
    deity: 'Lord Indra & Surya Dev',
    element: 'Air / Light Fire',
    energyColor: '#FFF8E1',
    idealFor: 'Main Entrance, Living Room, Study Desk, Large Windows',
    strictlyAvoid: 'Toilets, High Wall Enclosures, Heavy Storage Warehousing',
    significance: 'Governs public prestige, governmental favors, influential social networks, and vitality.',
    doshaEffect: 'Disputes with authorities, lack of social respect, heart ailments, and lethargy.',
    remedy: 'Install a 24K Gold-plated Surya Yantra on the eastern wall and ensure early morning solar rays enter unhindered.'
  },
  {
    id: 'south-east',
    name: 'South-East (Agneya Kon - आग्नेय)',
    deity: 'Lord Agni & Shukra (Venus)',
    element: 'Fire (Agni Tatva)',
    energyColor: '#FFE0B2',
    idealFor: 'Main Kitchen (Burner facing East), Electrical Inverters, Boiler, Generator',
    strictlyAvoid: 'Water tanks, Underground Sump, Bedrooms, Heavy Mirrors',
    significance: 'Controls liquidity of cash flow, digestive health of family, culinary harmony, and female well-being.',
    doshaEffect: 'Sudden cash burn, unexpected hospital bills, domestic acrimony, and reproductive issues.',
    remedy: 'Install a consecrated Copper Agni Helix or Red Coral Lamp in the South-East corner to re-ignite financial stability.'
  },
  {
    id: 'south',
    name: 'South (Dakshin - दक्षिण)',
    deity: 'Lord Yama & Mangala (Mars)',
    element: 'Earth / Fire',
    energyColor: '#FFCDD2',
    idealFor: 'Bedrooms, High Walls, Office Cabin, Storage',
    strictlyAvoid: 'Main Underground Borewell, Main Open Balcony',
    significance: 'Governs public reputation, legal stability, relaxation, and sound sleep.',
    doshaEffect: 'Restless insomnia, loss of brand recognition, and unexpected legal scrutiny.',
    remedy: 'Paint accents in warm terracotta and anchor the wall with heavy earth stones or Lead Pyramids.'
  },
  {
    id: 'south-west',
    name: 'South-West (Nairruti Kon - नैऋत्य)',
    deity: 'Nirriti & Rahu',
    element: 'Pure Earth (Prithvi Tatva)',
    energyColor: '#D7CCC8',
    idealFor: 'Master Bedroom for Head of Family, Heavy Safe / Wealth Locker, Tallest Elevation',
    strictlyAvoid: 'Toilets, Under-floor Water Sump, Main Entrance, Large Openings',
    significance: 'The anchor of life. Governs longevity, relationship stability, skill mastery, and continuous generational empire.',
    doshaEffect: 'Instability in business, divorce or severe marital discord, and sudden bankruptcy.',
    remedy: 'Place a heavy Brass Earth Pyramid and keep the floor elevated; sleep with head toward South.'
  },
  {
    id: 'west',
    name: 'West (Pashchim - पश्चिम)',
    deity: 'Lord Varuna & Shani (Saturn)',
    element: 'Space / Metal',
    energyColor: '#CFD8DC',
    idealFor: 'Children\'s Study Room, Dining Room, Profit Realization Safe, Overhead Water Tank',
    strictlyAvoid: 'Main Entrance in negative padas, Low Depression ground',
    significance: 'The zone of gains, commercial profits, fruition of labor, and persistent endurance.',
    doshaEffect: 'Hard labor yields zero dividends, academic stagnation, and delayed customer payments.',
    remedy: 'Install a Brass Varuna Yantra and white/grey metallic decor accents.'
  },
  {
    id: 'north-west',
    name: 'North-West (Vayavya Kon - वायव्य)',
    deity: 'Lord Vayu & Chandra (Moon)',
    element: 'Air (Vayu Tatva)',
    energyColor: '#ECEFF1',
    idealFor: 'Guest Bedroom, Finished Goods Inventory ready for dispatch, Banking Documents, Garage',
    strictlyAvoid: 'Master Bedroom for Family Elder, Heavy Fixtures',
    significance: 'Governs external support, swift sales turnover, banking liquidity, and travel approvals.',
    doshaEffect: 'Inventories stuck for months, friends turning hostile, and mental restlessness.',
    remedy: 'Hang a 6-pipe brass wind chime and illuminate with warm ambient pearl lighting.'
  },
  {
    id: 'north',
    name: 'North (Uttar - उत्तर)',
    deity: 'Lord Kuber & Budha (Mercury)',
    element: 'Water (Jal Tatva)',
    energyColor: '#E0F2F1',
    idealFor: 'Cash Locker, Customer Facing Desks, Green Plants, Water Fountains',
    strictlyAvoid: 'Toilets, Heavy Overhead Storage, Red/Orange paint walls',
    significance: 'The realm of Kuber (Treasurer of Gods). Governs career promotions, new business leads, and cash inflow.',
    doshaEffect: 'Stagnant career leads, dried up cash pipeline, and unreturned loans.',
    remedy: 'Place a consecrated Kuber Yantra with green aventurine crystal and ensure smooth green accents.'
  },
  {
    id: 'brahmasthan',
    name: 'Center / Brahmasthan (ब्रह्मस्थान)',
    deity: 'Lord Brahma (Creator)',
    element: 'Pure Ether / Cosmic Consciousness',
    energyColor: '#FFFDE7',
    idealFor: 'Open Courtyard, Meditation, Light Illumination, Atrium',
    strictlyAvoid: 'Pillars, Toilets, Staircase, Heavy Machinery, Fireplace',
    significance: 'The sacred umbilical cord of the property that channels cosmic prana across all 16 cardinal zones.',
    doshaEffect: 'Crushing burden on all inhabitants, chronic diseases, and systemic breakdown.',
    remedy: 'Keep completely open, pure, and clean. Consecrate with a crystal lotus pyramid in the geometric center.'
  }
];

class VastuAnalyzer {
  static auditRoom(roomType, directionId) {
    const zone = VASTU_ZONES.find(z => z.id === directionId) || VASTU_ZONES[0];
    
    // Matrix of room vs zone compatibility
    const auditMap = {
      'master-bedroom': {
        favorable: ['south-west', 'south'],
        neutral: ['west'],
        unfavorable: ['north-east', 'south-east'],
        guidance: 'Master Bedroom requires heavy, unshakeable earth energy to foster leadership authority and marital loyalty.'
      },
      'kitchen': {
        favorable: ['south-east', 'north-west'],
        neutral: ['east'],
        unfavorable: ['north-east', 'south-west', 'north'],
        guidance: 'Kitchen represents the sacred Agni Tatva. Cooking facing East in the South-East brings abundance and health.'
      },
      'puja-room': {
        favorable: ['north-east', 'east', 'north'],
        neutral: ['west'],
        unfavorable: ['south-west', 'south', 'south-east'],
        guidance: 'The divine sanctum thrives in the Ishan Kon (North-East) where cosmic magnetic energy enters.'
      },
      'cash-locker': {
        favorable: ['north', 'south-west'],
        neutral: ['west'],
        unfavorable: ['south-east', 'north-west'],
        guidance: 'Place the wealth safe facing North (Kuber\'s direction) or anchored in South-West opening toward North.'
      },
      'entrance': {
        favorable: ['north-east', 'north', 'east'],
        neutral: ['west'],
        unfavorable: ['south-west', 'south-east'],
        guidance: 'The main threshold (Simha Dwara) welcomes Lakshmi when placed in auspicious northern or eastern padas.'
      }
    };

    const roomRules = auditMap[roomType] || auditMap['master-bedroom'];
    let compatibility = 'Favorable';
    let score = 92;
    let badgeClass = 'bg-emerald-100 text-emerald-900 border-emerald-300';

    if (roomRules.favorable.includes(directionId)) {
      compatibility = 'Supreme Vastu Alignment';
      score = 96;
      badgeClass = 'bg-yellow-100 text-yellow-900 border-yellow-400 font-bold';
    } else if (roomRules.neutral.includes(directionId)) {
      compatibility = 'Moderately Balanced (Remedy Suggested)';
      score = 75;
      badgeClass = 'bg-amber-50 text-amber-900 border-amber-300';
    } else {
      compatibility = 'Vastu Dosha Detected';
      score = 42;
      badgeClass = 'bg-rose-100 text-rose-900 border-rose-300 font-semibold';
    }

    return {
      zone,
      roomType,
      compatibility,
      score,
      badgeClass,
      rulesGuidance: roomRules.guidance,
      shreeKarthikAudit: score >= 90 
        ? `This placement harmonizes directly with ${zone.deity}'s energy. Auspicious vibrations multiply your family\'s peace and material gains.`
        : `This placement disturbs the ${zone.element} element of ${zone.name}. Acharya Shree Karthik prescribes non-demolition energy correction using ${zone.remedy}.`
    };
  }
}
