/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * Lunar Phase Calculator & Ephemeris Transit Almanac
 */

class MoonTransitEngine {
  static getMoonPhaseDetails(date = new Date()) {
    // Known reference New Moon: Jan 6, 2000, 18:14 UTC
    const refNewMoon = new Date(Date.UTC(2000, 0, 6, 18, 14, 0));
    const synodicMonth = 29.530588853; // days
    const diffMs = date.getTime() - refNewMoon.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    const cycles = diffDays / synodicMonth;
    const currentCycleFraction = cycles - Math.floor(cycles);
    const moonAge = currentCycleFraction * synodicMonth;

    // Illumination percentage (0 to 100)
    // At fraction 0.5 (Full Moon), illumination is 100%
    const illumination = Math.round((1 - Math.cos(currentCycleFraction * 2 * Math.PI)) / 2 * 100);

    let phaseName = 'New Moon';
    let phaseCode = 'new';
    let phaseDescription = 'A potent void of quiet potential. Set intentions in stillness.';
    let spiritualAction = 'Seed new aspirations, consecrate sacred goals, and practice silent meditation.';

    if (moonAge < 1.84566) {
      phaseName = 'New Moon (Amavasya)';
      phaseCode = 'new';
    } else if (moonAge < 5.53699) {
      phaseName = 'Waxing Crescent';
      phaseCode = 'waxing-crescent';
      phaseDescription = 'The slender golden sliver begins to illuminate the night sky.';
      spiritualAction = 'Clarify plans, take preliminary steps, nurture the tender saplings of desire.';
    } else if (moonAge < 9.22831) {
      phaseName = 'First Quarter';
      phaseCode = 'first-quarter';
      phaseDescription = 'Half-light and half-shadow; a cosmic threshold of deliberate action.';
      spiritualAction = 'Overcome hesitations, make firm commitments, and exercise resolve.';
    } else if (moonAge < 12.91963) {
      phaseName = 'Waxing Gibbous';
      phaseCode = 'waxing-gibbous';
      phaseDescription = 'The moon swells with luminous gold energy, refining all works.';
      spiritualAction = 'Fine-tune creative endeavors, practice patience, and cultivate gratitude.';
    } else if (moonAge < 16.61096) {
      phaseName = 'Full Moon (Purnima)';
      phaseCode = 'full';
      phaseDescription = 'Peak radiance. The full disc casts sovereign light over all creation.';
      spiritualAction = 'Celebrate culminations, charge crystals under lunar beams, and radiate magnanimity.';
    } else if (moonAge < 20.30228) {
      phaseName = 'Waning Gibbous (Disseminating)';
      phaseCode = 'waning-gibbous';
      phaseDescription = 'Harvest time. Distribute the fruits of your labor with grace.';
      spiritualAction = 'Teach, mentor, share wisdom, and bestow generous gifts upon others.';
    } else if (moonAge < 23.99361) {
      phaseName = 'Third Quarter';
      phaseCode = 'third-quarter';
      phaseDescription = 'Release and reorganization. Pruning that which no longer serves.';
      spiritualAction = 'Clear debts, declutter physical and mental sanctuaries, forgive past grievances.';
    } else if (moonAge < 27.68493) {
      phaseName = 'Waning Crescent (Balsamic)';
      phaseCode = 'waning-crescent';
      phaseDescription = 'The gentle surrender before the cosmic rebirth.';
      spiritualAction = 'Deep restorative rest, dreamwork, surrender to divine order, and spiritual bathing.';
    } else {
      phaseName = 'New Moon (Amavasya)';
      phaseCode = 'new';
    }

    // Determine current estimated Zodiac Moon sign based on 27.32 day sidereal month
    const siderealMonth = 27.321661;
    const siderealCycles = (diffDays / siderealMonth) % 1;
    const signIndex = Math.floor(siderealCycles * 12);
    const moonSign = ZODIAC_SIGNS[signIndex] || ZODIAC_SIGNS[0];

    return {
      dateFormatted: date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      phaseName,
      phaseCode,
      moonAgeDays: moonAge.toFixed(1),
      illumination,
      moonSign: moonSign.name,
      moonSignSanskrit: moonSign.sanskrit,
      phaseDescription,
      spiritualAction
    };
  }

  static getMajorTransits() {
    return [
      {
        planet: 'Jupiter (Guru)',
        status: 'Exalted Momentum',
        badge: 'Benefic Ray',
        zodiacPlacement: 'Gemini entering Cancer',
        significance: 'The Great Benefic moves into its exaltation sphere. Unprecedented blessings in home prosperity, wisdom expansion, higher philosophy, and domestic peace.',
        icon: '♃'
      },
      {
        planet: 'Saturn (Shani)',
        status: 'Karmic Crucible',
        badge: 'Major Transit',
        zodiacPlacement: 'Pisces (Meena Rashi)',
        significance: 'Spiritual restructuring of the collective psyche. Dissolves illusions and anchors genuine contemplative mastery and compassionate service into tangible reality.',
        icon: '♄'
      },
      {
        planet: 'Rahu & Ketu',
        status: 'Nodal Axis Shift',
        badge: 'Karmic Axis',
        zodiacPlacement: 'Aquarius (Rahu) & Leo (Ketu)',
        significance: 'Shifts collective obsession toward decentralized network intelligence, ethical humanitarian sciences, and releasing ego-driven vanity.',
        icon: '☊'
      },
      {
        planet: 'Mercury (Budha)',
        status: 'Upcoming Retrograde',
        badge: 'Introspection Window',
        zodiacPlacement: 'Air & Earth Sign Cycles',
        significance: 'An invitation to pause, review contractual blueprints, refine communication, and recover forgotten creative gems.',
        icon: '☿'
      }
    ];
  }
}
