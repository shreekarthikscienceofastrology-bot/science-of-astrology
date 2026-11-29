/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Vedic & Chaldean Numerology Engine
 */

class NumerologyEngine {
  // Chaldean Letter Values
  static CHALDEAN_MAP = {
    A: 1, I: 1, J: 1, Q: 1, Y: 1,
    B: 2, K: 2, R: 2,
    C: 3, G: 3, L: 3, S: 3,
    D: 4, M: 4, T: 4,
    E: 5, H: 5, N: 5, X: 5,
    U: 6, V: 6, W: 6,
    O: 7, Z: 7,
    F: 8, P: 8
  };

  static PLANETARY_NUMBERS = {
    1: { ruler: 'Sun (Surya)', element: 'Fire', quality: 'Executive Leadership, Sovereignty, Innovation', luckyDays: 'Sunday', luckyColor: 'Gold & Solar Orange', gem: 'Ruby' },
    2: { ruler: 'Moon (Chandra)', element: 'Water', quality: 'Empathy, Diplomatic Grace, Creative Intuition', luckyDays: 'Monday', luckyColor: 'White & Cream', gem: 'Natural Pearl' },
    3: { ruler: 'Jupiter (Brihaspati)', element: 'Ether', quality: 'Wisdom, Expansion, Teaching, Generosity', luckyDays: 'Thursday', luckyColor: 'Yellow & Saffron', gem: 'Yellow Sapphire' },
    4: { ruler: 'Rahu (Uranus)', element: 'Air', quality: 'Breakthrough Innovation, Strategy, Unconventional Path', luckyDays: 'Saturday', luckyColor: 'Electric Blue & Slate', gem: 'Hessonite' },
    5: { ruler: 'Mercury (Budha)', element: 'Earth', quality: 'Commerce, Rapid Intellect, Eloquence, Versatility', luckyDays: 'Wednesday', luckyColor: 'Emerald Green', gem: 'Emerald' },
    6: { ruler: 'Venus (Shukra)', element: 'Water', quality: 'Luxury, Harmony, Aesthetic Magnetism, Romance', luckyDays: 'Friday', luckyColor: 'Champagne & White', gem: 'Diamond' },
    7: { ruler: 'Ketu (Neptune)', element: 'Ether', quality: 'Deep Mysticism, Occult Research, Spiritual Insight', luckyDays: 'Monday & Thursday', luckyColor: 'Light Green & Gold', gem: 'Cat\'s Eye' },
    8: { ruler: 'Saturn (Shani)', element: 'Earth', quality: 'Enduring Empires, Karma, Mastery of Time, Real Estate', luckyDays: 'Saturday', luckyColor: 'Deep Blue & Dark Slate', gem: 'Blue Sapphire' },
    9: { ruler: 'Mars (Mangala)', element: 'Fire', quality: 'Courage, Universal Humanitarianism, Valor, Stamina', luckyDays: 'Tuesday', luckyColor: 'Crimson & Coral Red', gem: 'Red Coral' }
  };

  static reduceToSingleDigit(num) {
    while (num > 9 && num !== 11 && num !== 22 && num !== 33) {
      num = num.toString().split('').reduce((acc, digit) => acc + parseInt(digit, 10), 0);
    }
    return num;
  }

  static calculateNameNumber(fullName) {
    const clean = fullName.toUpperCase().replace(/[^A-Z]/g, '');
    let total = 0;
    for (let char of clean) {
      total += this.CHALDEAN_MAP[char] || 0;
    }
    const compound = total;
    const reduced = this.reduceToSingleDigit(total);
    return { compound, reduced: reduced > 9 ? (reduced % 9 || 9) : reduced };
  }

  static analyze(name, dobString) {
    // dobString: 'YYYY-MM-DD'
    const parts = dobString.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // 1. Mulank (Psychic / Radical Number = Day of birth)
    let daySum = day.toString().split('').reduce((acc, d) => acc + parseInt(d, 10), 0);
    const mulank = daySum > 9 ? daySum.toString().split('').reduce((acc, d) => acc + parseInt(d, 10), 0) : daySum;

    // 2. Bhagyank (Destiny / Life Path Number = Total sum of Date of Birth)
    const totalDigits = (day.toString() + month.toString() + year.toString()).split('');
    let dateSum = totalDigits.reduce((acc, d) => acc + parseInt(d, 10), 0);
    const bhagyank = this.reduceToSingleDigit(dateSum);
    const finalBhagyank = bhagyank > 9 ? (bhagyank % 9 || 9) : bhagyank;

    // 3. Namank (Name Vibration)
    const nameData = this.calculateNameNumber(name);

    // Planetary Profiles
    const mulankProfile = this.PLANETARY_NUMBERS[mulank] || this.PLANETARY_NUMBERS[1];
    const bhagyankProfile = this.PLANETARY_NUMBERS[finalBhagyank] || this.PLANETARY_NUMBERS[1];
    const namankProfile = this.PLANETARY_NUMBERS[nameData.reduced] || this.PLANETARY_NUMBERS[1];

    // Harmony Matrix
    const isHarmonious = (nameData.reduced === mulank || nameData.reduced === finalBhagyank || (nameData.reduced + mulank) % 2 === 0);
    let harmonyStatus = isHarmonious ? 'Highly Synchronized (94% Resonance)' : 'Moderate (Name Tuning Recommended)';

    return {
      name,
      dobFormatted: `${day}-${month}-${year}`,
      mulank,
      mulankRuler: mulankProfile.ruler,
      mulankQualities: mulankProfile.quality,
      bhagyank: finalBhagyank,
      bhagyankRuler: bhagyankProfile.ruler,
      bhagyankQualities: bhagyankProfile.quality,
      namankCompound: nameData.compound,
      namankReduced: nameData.reduced,
      namankRuler: namankProfile.ruler,
      harmonyStatus,
      luckyDays: mulankProfile.luckyDays,
      luckyColors: mulankProfile.luckyColor,
      recommendedGem: mulankProfile.gem,
      shreeKarthikGuidance: isHarmonious 
        ? `Your current name vibration (${nameData.reduced}) aligns gracefully with your birth destiny (${finalBhagyank}). Maintain this signature spelling to attract abundance and social prestige.`
        : `Your name vibration (${nameData.reduced}) holds minor tension with your Destiny Number (${finalBhagyank}). Acharya Shree Karthik can provide a subtle phonetic letter tuning to accelerate wealth inflow without legal name change.`
    };
  }
}
