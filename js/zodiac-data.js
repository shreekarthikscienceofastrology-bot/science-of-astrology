/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * Zodiac Signs Knowledge Base & Forecast Repository
 */

const ZODIAC_SIGNS = [
  {
    id: 'aries',
    name: 'Aries',
    sanskrit: 'Aries',
    dates: 'March 21 - April 19',
    element: 'Fire',
    modality: 'Cardinal',
    ruler: 'Mars',
    symbol: '♈',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a7 7 0 0 0-7 7c0 4 3 6 7 11 4-5 7-7 7-11a7 7 0 0 0-7-7z"/><path d="M5 10c0-2.8 2.2-5 5-5s5 2.2 5 5"/></svg>`,
    quality: 'Initiator & Pioneer',
    luckyGem: 'Red Coral & Diamond',
    luckyColor: 'Solar Crimson & Burnished Gold',
    luckyNumbers: [1, 9, 18],
    harmonySign: 'Leo & Sagittarius',
    traits: ['Courageous', 'Pioneering', 'Passionate', 'Direct', 'Vibrant'],
    quote: 'The primordial spark of creation that ignites destiny.',
    horoscope: {
      today: {
        text: 'Mars aligns harmoniously with your solar house of enterprise. Today presents an auspicious window to launch ventures requiring resolute conviction. Trust your instinctual flash of clarity before noon.',
        love: 88,
        career: 95,
        wealth: 84,
        vitality: 92,
        mantra: 'I act with courage and clear purpose.'
      },
      tomorrow: {
        text: 'The lunar transit shifts focus toward your material foundation. Channel your dynamic momentum into securing contracts and grounding creative breakthroughs.',
        love: 82,
        career: 90,
        wealth: 91,
        vitality: 86,
        mantra: 'I meet each challenge with steady confidence.'
      },
      weekly: {
        text: 'A profound cosmic surge of Martian resolve empowers you this week. Planetary aspects favor courageous diplomacy and resolving ancestral or long-standing negotiations.',
        love: 85,
        career: 94,
        wealth: 88,
        vitality: 90,
        mantra: 'Lead with grace; strength without balance is mere force.'
      },
      monthly: {
        text: 'This solar cycle awakens your highest leadership potential. A rare trine across cardinal signs amplifies your influence in community, commerce, and creative pursuits.',
        love: 89,
        career: 96,
        wealth: 90,
        vitality: 93,
        mantra: 'Divine will moves through my purposeful action.'
      }
    }
  },
  {
    id: 'taurus',
    name: 'Taurus',
    sanskrit: 'Taurus',
    dates: 'April 20 - May 20',
    element: 'Earth',
    modality: 'Fixed',
    ruler: 'Venus',
    symbol: '♉',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="6"/><path d="M6 4a6 6 0 0 0 12 0"/></svg>`,
    quality: 'Sovereign Builder',
    luckyGem: 'White Sapphire & Emerald',
    luckyColor: 'Emerald Green & Pale Gold',
    luckyNumbers: [2, 6, 15],
    harmonySign: 'Virgo & Capricorn',
    traits: ['Grounded', 'Sensual', 'Patient', 'Resolute', 'Aesthetic'],
    quote: 'The fertile sanctuary where ideas solidify into enduring beauty.',
    horoscope: {
      today: {
        text: 'Venus graces your ascendant sector with radiant magnetism. Financial negotiations, acquisitions of fine art, and heartfelt reunions are heavily sanctified by current planetary rays.',
        love: 94,
        career: 86,
        wealth: 96,
        vitality: 88,
        mantra: 'I welcome balance, beauty, and stability.'
      },
      tomorrow: {
        text: 'A day to savor the fruits of deliberate labor. Reconnect with tactile earth energies and enjoy restorative luxury with those who honor your peace.',
        love: 91,
        career: 84,
        wealth: 92,
        vitality: 90,
        mantra: 'I value patience and lasting abundance.'
      },
      weekly: {
        text: 'Venusian grace elevates your communication channels. Expect unexpected dividends from past sound investments and peaceful resolutions in domestic matters.',
        love: 93,
        career: 89,
        wealth: 95,
        vitality: 89,
        mantra: 'True wealth is tranquility in purpose.'
      },
      monthly: {
        text: 'A sanctuary period for your finances and aesthetic evolution. You are solidifying long-term foundations that will support generations to come.',
        love: 92,
        career: 91,
        wealth: 97,
        vitality: 91,
        mantra: 'I am rooted in cosmic abundance.'
      }
    }
  },
  {
    id: 'gemini',
    name: 'Gemini',
    sanskrit: 'Gemini',
    dates: 'May 21 - June 20',
    element: 'Air',
    modality: 'Mutable',
    ruler: 'Mercury',
    symbol: '♊',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4c8 2 8 2 16 0"/><path d="M4 20c8-2 8-2 16 0"/><line x1="8" y1="4" x2="8" y2="20"/><line x1="16" y1="4" x2="16" y2="20"/></svg>`,
    quality: 'Cosmic Weaver of Intellect',
    luckyGem: 'Emerald & Green Tourmaline',
    luckyColor: 'Champagne Yellow & Bright Gold',
    luckyNumbers: [5, 14, 23],
    harmonySign: 'Libra & Aquarius',
    traits: ['Articulate', 'Inquisitive', 'Versatile', 'Witty', 'Ingenious'],
    quote: 'The sacred bridge between mortal thought and universal wisdom.',
    horoscope: {
      today: {
        text: 'Mercury activates your neural sector with luminous synchronicities. An unexpected phone call or written correspondence contains the missing link to a lingering puzzle.',
        love: 85,
        career: 96,
        wealth: 88,
        vitality: 90,
        mantra: 'I communicate with clarity and curiosity.'
      },
      tomorrow: {
        text: 'Your communicative charm peaks as the Moon casts golden light on your conversational sphere. Speak your deepest truths with confidence.',
        love: 89,
        career: 94,
        wealth: 86,
        vitality: 88,
        mantra: 'I learn with an open and focused mind.'
      },
      weekly: {
        text: 'A brilliant week for publishing, networking, and synthesising diverse streams of information. Your wit captures the ear of influential patrons.',
        love: 87,
        career: 95,
        wealth: 89,
        vitality: 89,
        mantra: 'My mind reflects the boundless wisdom of the stars.'
      },
      monthly: {
        text: 'Intellectual breakthrough month. Ideas conceived under this configuration possess commercial viability and enduring philosophical beauty.',
        love: 86,
        career: 97,
        wealth: 91,
        vitality: 91,
        mantra: 'Words are sacred incantations; I speak with intentional grace.'
      }
    }
  },
  {
    id: 'cancer',
    name: 'Cancer',
    sanskrit: 'Cancer',
    dates: 'June 21 - July 22',
    element: 'Water',
    modality: 'Cardinal',
    ruler: 'Moon',
    symbol: '♋',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="9" r="4"/><circle cx="17" cy="15" r="4"/><path d="M7 5a9 9 0 0 1 9 9"/><path d="M17 19a9 9 0 0 1-9-9"/></svg>`,
    quality: 'Intuitive Guardian of Soul',
    luckyGem: 'Natural Pearl & Moonstone',
    luckyColor: 'Luminous Pearl & Alabaster Gold',
    luckyNumbers: [2, 7, 11, 20],
    harmonySign: 'Scorpio & Pisces',
    traits: ['Empathetic', 'Protective', 'Profound', 'Intuitive', 'Loyal'],
    quote: 'The ocean of memory that cradles the sacred light of devotion.',
    horoscope: {
      today: {
        text: 'Your ruling luminary, the Moon, dances in sacred alignment with benevolent Jupiter. Your psychic antennas are extraordinarily receptive; heed your quietest whispers.',
        love: 98,
        career: 84,
        wealth: 89,
        vitality: 87,
        mantra: 'I trust my intuition and honor my feelings.'
      },
      tomorrow: {
        text: 'Sanctify your home environment with aromatic essences and golden candlelight. Healing generational emotional currents brings immense serenity.',
        love: 96,
        career: 82,
        wealth: 87,
        vitality: 89,
        mantra: 'I create a calm and caring space.'
      },
      weekly: {
        text: 'Intuition guides your professional decisions with laser accuracy. A family legacy matter or property investment receives favorable celestial benedictions.',
        love: 95,
        career: 88,
        wealth: 91,
        vitality: 90,
        mantra: 'I trust the ebb and flow of cosmic tides.'
      },
      monthly: {
        text: 'A restorative cycle that purifies past grief and replaces it with golden emotional sovereignty. You are stepping into the fullness of your nurturing power.',
        love: 97,
        career: 87,
        wealth: 90,
        vitality: 92,
        mantra: 'My heart is a temple of unconditional love.'
      }
    }
  },
  {
    id: 'leo',
    name: 'Leo',
    sanskrit: 'Leo',
    dates: 'July 23 - August 22',
    element: 'Fire',
    modality: 'Fixed',
    ruler: 'Sun',
    symbol: '♌',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16" r="3"/><path d="M9 16c2.5 0 4.5-2 4.5-5 0-3.5 2-6 5.5-6s5 2 5 5-2 6-4 8"/></svg>`,
    quality: 'Solar Monarch of Light',
    luckyGem: 'Burmese Ruby & Yellow Topaz',
    luckyColor: 'Imperial 24K Gold & Saffron',
    luckyNumbers: [1, 4, 10, 19],
    harmonySign: 'Aries & Sagittarius',
    traits: ['Magnanimous', 'Radiant', 'Regal', 'Inspiring', 'Creative'],
    quote: 'The radiant heart whose warmth sustains life and inspires nobility.',
    horoscope: {
      today: {
        text: 'Your ruler the Sun radiates supreme sovereign authority into your zenith. Step forward boldly into the spotlight; leadership roles gravitate naturally toward your field.',
        love: 93,
        career: 99,
        wealth: 94,
        vitality: 98,
        mantra: 'I lead with warmth, courage, and generosity.'
      },
      tomorrow: {
        text: 'A golden opportunity to bestow generosity upon those around you. Magnanimity multiplies your celestial fortune tenfold under this planetary transit.',
        love: 95,
        career: 97,
        wealth: 92,
        vitality: 96,
        mantra: 'I express my strengths with confidence.'
      },
      weekly: {
        text: 'Your creative projects catch fire with brilliance. VIPs, executives, and mentors recognize your undeniable merit and offer strategic alliances.',
        love: 94,
        career: 98,
        wealth: 95,
        vitality: 97,
        mantra: 'I illuminate every space I enter with noble kindness.'
      },
      monthly: {
        text: 'A coronation month for your public legacy. The Sun’s transit through key harmonic gates bestows prestige, prosperity, and profound artistic vitality.',
        love: 95,
        career: 99,
        wealth: 96,
        vitality: 98,
        mantra: 'I am the sovereign architect of my destined legacy.'
      }
    }
  },
  {
    id: 'virgo',
    name: 'Virgo',
    sanskrit: 'Virgo',
    dates: 'August 23 - September 22',
    element: 'Earth',
    modality: 'Mutable',
    ruler: 'Mercury',
    symbol: '♍',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5v14"/><path d="M8 5v14"/><path d="M12 5v14c0 3 2 4 4 4s4-1 4-4v-7c0-2-1-3-3-3s-3 1-3 3"/><path d="M4 5c0 3 2 4 4 4s4-1 4-4"/></svg>`,
    quality: 'Sacred Alchemist of Precision',
    luckyGem: 'Emerald & Jade',
    luckyColor: 'Ivory White & Warm Olive Gold',
    luckyNumbers: [3, 5, 12, 21],
    harmonySign: 'Taurus & Capricorn',
    traits: ['Discerning', 'Methodical', 'Devoted', 'Refined', 'Analytical'],
    quote: 'The alchemical mastery that transforms chaos into divine order.',
    horoscope: {
      today: {
        text: 'Mercury bestows surgical clarity upon your analytical faculties. Perfect for optimizing workflows, financial audits, or perfecting intricate design prototypes.',
        love: 84,
        career: 97,
        wealth: 93,
        vitality: 90,
        mantra: 'I bring care and clarity to each task.'
      },
      tomorrow: {
        text: 'Harmonize the physical vessel through wholesome Ayurvedic nourishment and mind-quieting contemplation. Your body signals its precise wellness needs.',
        love: 86,
        career: 94,
        wealth: 91,
        vitality: 92,
        mantra: 'I support my well-being through thoughtful choices.'
      },
      weekly: {
        text: 'Flawless execution is your hallmark this week. Colleagues look to your discernment for strategic direction; your solutions prevent costly missteps.',
        love: 87,
        career: 96,
        wealth: 94,
        vitality: 91,
        mantra: 'Perfection is devotion expressed in the details.'
      },
      monthly: {
        text: 'A profound cycle of health optimization and career consolidation. What you structure now will run smoothly and generate substantial abundance.',
        love: 88,
        career: 97,
        wealth: 95,
        vitality: 93,
        mantra: 'Divine order governs my mind, body, and work.'
      }
    }
  },
  {
    id: 'libra',
    name: 'Libra',
    sanskrit: 'Libra',
    dates: 'September 23 - October 22',
    element: 'Air',
    modality: 'Cardinal',
    ruler: 'Venus',
    symbol: '♎',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16"/><path d="M4 21h16"/><path d="M6 17a6 6 0 0 1 12 0"/></svg>`,
    quality: 'Harmonizer of Sacred Balance',
    luckyGem: 'White Diamond & Blue Sapphire',
    luckyColor: 'Champagne Rose & Polished Gold',
    luckyNumbers: [6, 15, 24],
    harmonySign: 'Gemini & Aquarius',
    traits: ['Diplomatic', 'Graceful', 'Fair', 'Charming', 'Aesthetic'],
    quote: 'The golden balance where justice and transcendent beauty meet.',
    horoscope: {
      today: {
        text: 'Venus activates your relational quadrant with dazzling celestial charm. A high-stakes partnership or romantic understanding reaches golden equilibrium.',
        love: 99,
        career: 89,
        wealth: 91,
        vitality: 89,
        mantra: 'I choose fairness, harmony, and honest connection.'
      },
      tomorrow: {
        text: 'Surround yourself with harmonious environments, sacred geometry, and soothing music. Your aesthetic decisions today will bring enduring admiration.',
        love: 97,
        career: 90,
        wealth: 92,
        vitality: 91,
        mantra: 'I bring peace to my thoughts and relationships.'
      },
      weekly: {
        text: 'Contracts signed and alliances forged this week possess exceptional longevity. Your natural diplomacy dissolves long-standing friction effortlessly.',
        love: 98,
        career: 92,
        wealth: 93,
        vitality: 90,
        mantra: 'I reflect divine harmony in every interaction.'
      },
      monthly: {
        text: 'Venus elevates both your social status and personal relationship joy. A deeply fulfilling milestone in romance or creative collaboration arrives.',
        love: 99,
        career: 93,
        wealth: 94,
        vitality: 92,
        mantra: 'Beauty and truth are the sacred compass of my life.'
      }
    }
  },
  {
    id: 'scorpio',
    name: 'Scorpio',
    sanskrit: 'Scorpio',
    dates: 'October 23 - November 21',
    element: 'Water',
    modality: 'Fixed',
    ruler: 'Mars & Ketu',
    symbol: '♏',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5v14"/><path d="M8 5v14"/><path d="M12 5v14c0 3 2 4 4 4s4-1 4-4v-7c0-2-1-3-3-3s-3 1-3 3"/><path d="M19 15l3 3-3 3"/></svg>`,
    quality: 'Mystic Master of Transmutation',
    luckyGem: 'Red Coral & Yellow Sapphire',
    luckyColor: 'Royal Burgundy & Antique Gold',
    luckyNumbers: [9, 18, 27],
    harmonySign: 'Cancer & Pisces',
    traits: ['Transformative', 'Intuitive', 'Magnetic', 'Unyielding', 'Mystic'],
    quote: 'The phoenix fire that purifies illusion into diamond spiritual power.',
    horoscope: {
      today: {
        text: 'Plutonic and Martian depths reveal hidden truths previously obscured. Financial dividends from joint ventures or intuitive market insights deliver victory.',
        love: 92,
        career: 96,
        wealth: 98,
        vitality: 94,
        mantra: 'I transform challenges into purposeful growth.'
      },
      tomorrow: {
        text: 'A profound spiritual renewal calls you into introspective meditation. Release past energetic attachments into the purifying fire of awareness.',
        love: 90,
        career: 94,
        wealth: 96,
        vitality: 93,
        mantra: 'I release what no longer serves me.'
      },
      weekly: {
        text: 'Your magnetic presence is irresistible. Secrets come to light that work distinctly in your favor; handle this power with nobility and silence.',
        love: 93,
        career: 97,
        wealth: 97,
        vitality: 94,
        mantra: 'I transform every challenge into transcendent power.'
      },
      monthly: {
        text: 'A powerhouse month for wealth generation, psychological rebirth, and mastering occult or esoteric wisdom. You emerge untouchable and renewed.',
        love: 94,
        career: 98,
        wealth: 99,
        vitality: 95,
        mantra: 'I rise like the golden phoenix from all impermanence.'
      }
    }
  },
  {
    id: 'sagittarius',
    name: 'Sagittarius',
    sanskrit: 'Sagittarius',
    dates: 'November 22 - December 21',
    element: 'Fire',
    modality: 'Mutable',
    ruler: 'Jupiter',
    symbol: '♐',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/><line x1="9" y1="15" x2="15" y2="9"/></svg>`,
    quality: 'Philosopher of Infinite Horizons',
    luckyGem: 'Yellow Sapphire & Golden Topaz',
    luckyColor: 'Deep Saffron & Radiant Gold',
    luckyNumbers: [3, 9, 12, 30],
    harmonySign: 'Aries & Leo',
    traits: ['Expansive', 'Visionary', 'Philosophical', 'Generous', 'Truth-Seeker'],
    quote: 'The golden arrow aimed unswervingly toward ultimate truth.',
    horoscope: {
      today: {
        text: 'Your ruling planet Jupiter casts a shower of fortune upon your vision sector. Long-distance travels, higher educational pursuits, and spiritual quests receive auspicious blessing.',
        love: 90,
        career: 95,
        wealth: 94,
        vitality: 96,
        mantra: 'I expand my understanding with wisdom and optimism.'
      },
      tomorrow: {
        text: 'An expansive mind sees opportunities where others see obstacles. Share your cosmic optimism with a weary soul who seeks your guidance.',
        love: 92,
        career: 93,
        wealth: 95,
        vitality: 95,
        mantra: 'I pursue knowledge with an open heart.'
      },
      weekly: {
        text: 'Jupiterian abundance flows unimpeded. Academic, legal, or publishing ventures cross the threshold into glorious success.',
        love: 91,
        career: 96,
        wealth: 96,
        vitality: 97,
        mantra: 'My consciousness expands to touch the infinite.'
      },
      monthly: {
        text: 'The grandest cycle for philosophical enlightenment and international expansion. Fortune favors your audacious boldness in all endeavors.',
        love: 93,
        career: 97,
        wealth: 97,
        vitality: 98,
        mantra: 'I walk the sacred path of wisdom and auspicious fortune.'
      }
    }
  },
  {
    id: 'capricorn',
    name: 'Capricorn',
    sanskrit: 'Capricorn',
    dates: 'December 22 - January 19',
    element: 'Earth',
    modality: 'Cardinal',
    ruler: 'Saturn',
    symbol: '♑',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14l6-6 4 4 6-6"/><circle cx="18" cy="18" r="3"/><path d="M20 15v3"/></svg>`,
    quality: 'Master of Time & Empire',
    luckyGem: 'Blue Sapphire & Lapislazuli',
    luckyColor: 'Midnight Slate & Burnished White Gold',
    luckyNumbers: [8, 17, 26],
    harmonySign: 'Taurus & Virgo',
    traits: ['Disciplined', 'Strategic', 'Architectural', 'Perseverant', 'Stoic'],
    quote: 'The patient mountain that withstands all storms to touch the sky.',
    horoscope: {
      today: {
        text: 'Saturnian discipline crystallizes your long-term ambitions into tangible reality. An authority figure recognizes your steadfast integrity with earned authority.',
        love: 85,
        career: 99,
        wealth: 96,
        vitality: 92,
        mantra: 'I build lasting results through patience and discipline.'
      },
      tomorrow: {
        text: 'Focus on building sustainable systems. The architecture of your routine today guarantees financial and structural freedom tomorrow.',
        love: 86,
        career: 97,
        wealth: 95,
        vitality: 91,
        mantra: 'I make steady progress toward meaningful goals.'
      },
      weekly: {
        text: 'Your patience yields monumental dividends. A milestone project reaches fruition, cementing your reputation as an undeniable authority.',
        love: 88,
        career: 98,
        wealth: 97,
        vitality: 93,
        mantra: 'Time is the sacred sculptor of enduring mastery.'
      },
      monthly: {
        text: 'A legacy-defining period. Financial stability reaches an all-time peak through methodical discipline and karmic maturity.',
        love: 89,
        career: 99,
        wealth: 98,
        vitality: 94,
        mantra: 'I build kingdoms that withstand the test of epochs.'
      }
    }
  },
  {
    id: 'aquarius',
    name: 'Aquarius',
    sanskrit: 'Aquarius',
    dates: 'January 20 - February 18',
    element: 'Air',
    modality: 'Fixed',
    ruler: 'Saturn & Rahu',
    symbol: '♒',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l3-3 3 3 3-3 3 3 3-3 3 3"/><path d="M3 15l3-3 3 3 3-3 3 3 3-3 3 3"/></svg>`,
    quality: 'Visionary Herald of the New Age',
    luckyGem: 'Blue Sapphire & Amethyst',
    luckyColor: 'Electric Cyan & Shimmering Gold',
    luckyNumbers: [4, 8, 13, 22],
    harmonySign: 'Gemini & Libra',
    traits: ['Revolutionary', 'Altruistic', 'Eccentric', 'Brilliant', 'Egalitarian'],
    quote: 'The cosmic water-bearer who pours forth the waters of higher consciousness.',
    horoscope: {
      today: {
        text: 'A lightning strike of inventive genius disrupts an outdated paradigm. Collaborative syndicates and technological ventures prosper under your visionary guidance.',
        love: 88,
        career: 96,
        wealth: 92,
        vitality: 91,
        mantra: 'I welcome new ideas that benefit the wider community.'
      },
      tomorrow: {
        text: 'Bring your humanitarian ethos into practical action. Connecting disparate groups creates an empowering collective resonance.',
        love: 90,
        career: 95,
        wealth: 91,
        vitality: 90,
        mantra: 'I turn original thinking into thoughtful action.'
      },
      weekly: {
        text: 'Uranian flashes of insight illuminate innovative revenue streams. Breakthroughs in digital realms, science, or progressive philanthropy.',
        love: 89,
        career: 97,
        wealth: 93,
        vitality: 92,
        mantra: 'I channel the future to elevate humanity today.'
      },
      monthly: {
        text: 'The Age of Aquarius accelerates your personal paradigm. Expect radical liberation from outdated constraints and a sudden leap in social influence.',
        love: 91,
        career: 98,
        wealth: 94,
        vitality: 93,
        mantra: 'I am the cosmic vessel through which evolution flows.'
      }
    }
  },
  {
    id: 'pisces',
    name: 'Pisces',
    sanskrit: 'Pisces',
    dates: 'February 19 - March 20',
    element: 'Water',
    modality: 'Mutable',
    ruler: 'Jupiter & Neptune',
    symbol: '♓',
    glyph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4c4 4 4 12 0 16"/><path d="M19 4c-4 4-4 12 0 16"/><line x1="3" y1="12" x2="21" y2="12"/></svg>`,
    quality: 'Mystic Dreamer of Cosmic Unity',
    luckyGem: 'Yellow Sapphire & Natural Pearl',
    luckyColor: 'Seafoam Pearl & Celestial Gold',
    luckyNumbers: [3, 7, 12, 21],
    harmonySign: 'Cancer & Scorpio',
    traits: ['Mystical', 'Compassionate', 'Boundless', 'Artistic', 'Transcendent'],
    quote: 'The ocean of boundless oneness where all souls return home.',
    horoscope: {
      today: {
        text: 'Neptunian grace opens the gates of spiritual epiphany and artistic transcendence. Dreams carry prophetic codes; record them upon awakening and surrender to divine flow.',
        love: 97,
        career: 89,
        wealth: 90,
        vitality: 92,
        mantra: 'I meet each day with compassion and imagination.'
      },
      tomorrow: {
        text: 'Immerse your spirit in sacred sound baths or peaceful water sanctuaries. Compassion softens all boundaries and heals karmic knots.',
        love: 98,
        career: 88,
        wealth: 89,
        vitality: 94,
        mantra: 'I find strength in kindness and connection.'
      },
      weekly: {
        text: 'Creative and mystical inspirations reach an exquisite crescendo. Your artistic creations touch the hearts of many with divine grace.',
        love: 96,
        career: 91,
        wealth: 92,
        vitality: 93,
        mantra: 'I dissolve separation in the golden ocean of universal love.'
      },
      monthly: {
        text: 'A profound cycle of karmic completion and spiritual awakening. You are dissolving old cycles to receive an elevated state of bliss and creative abundance.',
        love: 98,
        career: 92,
        wealth: 93,
        vitality: 95,
        mantra: 'All is one; I am held in infinite grace.'
      }
    }
  }
];
