/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * Celestial Compatibility (Synastry) Algorithm
 */

const ELEMENT_AFFINITY = {
  'Fire-Fire': { score: 92, tone: 'Dynamic Passion & Radiant Vitality', desc: 'A blazing union of inspired ambition and spontaneous enthusiasm.' },
  'Fire-Air': { score: 95, tone: 'Expanding Inspiration & Mutual Elevation', desc: 'Air feeds Fire into brilliant heights of creative adventure and mutual wonder.' },
  'Fire-Earth': { score: 68, tone: 'Harnessing the Spark in Structured Form', desc: 'Earth provides fertile ground for Fire\'s volcanic ideas to manifest sustainably.' },
  'Fire-Water': { score: 64, tone: 'Steam, Intensity & Cathartic Transformation', desc: 'A deeply emotional yet volatile encounter that demands patience and mutual surrender.' },
  'Earth-Earth': { score: 90, tone: 'Enduring Foundation & Sovereign Abundance', desc: 'Unshakeable stability, shared long-term realism, and tangible material triumphs.' },
  'Earth-Air': { score: 70, tone: 'Practical Wisdom Meets Conceptual Brilliance', desc: 'Air conceptualizes while Earth anchors into practical, real-world utility.' },
  'Earth-Water': { score: 96, tone: 'Fertile Sanctuary & Deep Emotional Trust', desc: 'Water nourishes the Earth into blooming life; a classic pairing of tender devotion.' },
  'Air-Air': { score: 88, tone: 'Symphony of Minds & Boundless Dialogue', desc: 'Endless intellectual rapport, shared social ideals, and effortless communication.' },
  'Air-Water': { score: 66, tone: 'Mists of Imagination & Mystic Resonance', desc: 'Requires translating feelings into thoughts and thoughts into empathy.' },
  'Water-Water': { score: 94, tone: 'Oceanic Empathy & Soul Telepathy', desc: 'Unspoken emotional understanding, psychic attunement, and profound spiritual healing.' }
};

function calculateSynastry(sign1Id, sign2Id) {
  const s1 = ZODIAC_SIGNS.find(s => s.id === sign1Id) || ZODIAC_SIGNS[0];
  const s2 = ZODIAC_SIGNS.find(s => s.id === sign2Id) || ZODIAC_SIGNS[1];

  const elements = [s1.element, s2.element].sort();
  const pairKey = `${elements[0]}-${elements[1]}`;
  const elementData = ELEMENT_AFFINITY[pairKey] || { score: 75, tone: 'Balanced Union', desc: 'A harmonious celestial blend.' };

  // Calculate scores
  let baseScore = elementData.score;
  let loveScore = Math.min(99, Math.round(baseScore * 1.02));
  let intellectScore = s1.element === 'Air' || s2.element === 'Air' ? Math.min(98, baseScore + 8) : baseScore;
  let emotionalScore = s1.element === 'Water' || s2.element === 'Water' ? Math.min(97, baseScore + 6) : baseScore - 4;
  let longevityScore = s1.element === 'Earth' || s2.element === 'Earth' ? Math.min(98, baseScore + 7) : baseScore - 3;
  let overallScore = Math.round((loveScore + intellectScore + emotionalScore + longevityScore) / 4);

  // Karmic Lesson & Cosmic Advice
  let karmicLesson = '';
  if (s1.element === s2.element) {
    karmicLesson = `Mirroring the Self: Because you both resonate with the ${s1.element} element, you understand each other naturally. Guard against reinforcing each other's blind spots.`;
  } else if ((s1.element === 'Fire' && s2.element === 'Air') || (s1.element === 'Earth' && s2.element === 'Water')) {
    karmicLesson = 'The Sacred Complement: You generate exponential mutual growth. Celebrate the distinctive gifts the other brings to the sacred hearth.';
  } else {
    karmicLesson = 'The Alchemical Bridge: Your differences are sacred catalysts meant to evolve you past initial comfort zones into mature emotional sovereignty.';
  }

  return {
    sign1: s1,
    sign2: s2,
    overallScore,
    loveScore,
    intellectScore,
    emotionalScore,
    longevityScore,
    tone: elementData.tone,
    elementalDynamic: elementData.desc,
    karmicLesson,
    goldenAdvice: `Honor the golden midpoint between ${s1.name}'s ${s1.quality} and ${s2.name}'s ${s2.quality}. Daily expressions of sincere gratitude transmute minor frictions into golden harmony.`
  };
}
