/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Sacred Number Prasanam (Horary Divination Engine)
 * Based on KP 1-249 Sub-Lord & Kerala Ashtamangala Horary Systems
 */

class NumberPrasanamEngine {
  static SUB_LORDS = [
    'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'
  ];

  static DOMAINS = {
    career: {
      title: 'Career, Promotion & Business Venture',
      favorableLords: ['Sun', 'Jupiter', 'Mars', 'Mercury'],
      favorableHouses: [2, 6, 10, 11]
    },
    marriage: {
      title: 'Marriage Timing & Relationship Harmony',
      favorableLords: ['Venus', 'Jupiter', 'Moon'],
      favorableHouses: [2, 7, 11]
    },
    wealth: {
      title: 'Wealth Inflow, Investments & Property',
      favorableLords: ['Jupiter', 'Venus', 'Mercury', 'Sun'],
      favorableHouses: [2, 4, 9, 11]
    },
    health: {
      title: 'Health Recovery & Vitality Fortification',
      favorableLords: ['Sun', 'Mars', 'Jupiter'],
      favorableHouses: [1, 5, 9, 11]
    },
    legal: {
      title: 'Legal Victory, Disputes & Competitions',
      favorableLords: ['Mars', 'Saturn', 'Sun'],
      favorableHouses: [6, 10, 11]
    },
    travel: {
      title: 'Foreign Travel, Relocation & Visa Approval',
      favorableLords: ['Moon', 'Rahu', 'Jupiter'],
      favorableHouses: [3, 9, 12]
    }
  };

  static castPrasna(seedNumber, domainKey = 'career', seekerQuestion = '') {
    // Number must be between 1 and 249
    let num = parseInt(seedNumber, 10);
    if (isNaN(num) || num < 1) num = 1;
    if (num > 249) num = ((num - 1) % 249) + 1;

    const domain = this.DOMAINS[domainKey] || this.DOMAINS.career;

    // Sub-lord determination (KP 249 subdivisions)
    const lordIndex = (num - 1) % 9;
    const subLord = this.SUB_LORDS[lordIndex];

    // Star Lord calculation
    const starLordIndex = Math.floor((num - 1) / 9) % 9;
    const starLord = this.SUB_LORDS[starLordIndex];

    // Sign placement calculation (1 to 12)
    const signIndex = Math.floor((num - 1) / 20.75) % 12;
    const signs = [
      'Aries (Mesha)', 'Taurus (Vrishabha)', 'Gemini (Mithuna)', 'Cancer (Karka)',
      'Leo (Simha)', 'Virgo (Kanya)', 'Libra (Tula)', 'Scorpio (Vrischika)',
      'Sagittarius (Dhanu)', 'Capricorn (Makara)', 'Aquarius (Kumbha)', 'Pisces (Meena)'
    ];
    const prasnaLagna = signs[signIndex];

    // House calculation
    const houseInfluenced = ((num * 7) % 12) + 1;

    // Verdict determination
    const isFavorable = domain.favorableLords.includes(subLord) || domain.favorableHouses.includes(houseInfluenced);
    const score = ((num * 37 + 13) % 41) + 60; // 60% to 100%

    let verdictStatus = 'Auspicous & Favorable';
    let verdictTone = 'text-amber-800';
    let timingDays = (num % 28) + 3;

    if (score >= 85) {
      verdictStatus = 'Highly Auspicious — Divine Triumph Assured';
      verdictTone = 'text-yellow-800';
    } else if (score >= 72) {
      verdictStatus = 'Favorable Through Focused Effort';
      verdictTone = 'text-stone-800';
    } else {
      verdictStatus = 'Neutral with Delays — Spiritual Remedy Advised';
      verdictTone = 'text-stone-600';
    }

    return {
      seedNumber: num,
      domainTitle: domain.title,
      question: seekerQuestion || 'General Query for Divine Guidance',
      prasnaLagna,
      subLord,
      starLord,
      houseInfluenced,
      score,
      verdictStatus,
      verdictTone,
      timing: `Auspicious fruition indicated within ${timingDays} days or during the next waxing Moon transit.`,
      prashnaVerdict: `The celestial seed number ${num} links to the Star Lord ${starLord} and Sub-Lord ${subLord} in the realm of ${prasnaLagna}. House ${houseInfluenced} is prominently activated. The divine vibration indicates positive culmination once obstacles of pride or hastiness are surrendered to divine order.`,
      karthikCounsel: `Acharya Shree Karthik advises chanting the sacred Beeja mantra of ${subLord} and offering yellow flowers on your auspicious day to accelerate this outcome.`
    };
  }
}
