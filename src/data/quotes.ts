import { format } from 'date-fns';
import type { QuoteTheme, TransmissionQuote } from '../types/axion';

export const QUOTE_THEME_LABELS: Record<QuoteTheme, string> = {
  discipline: 'Discipline',
  courage: 'Courage',
  love: 'Love',
  'moving-on': 'Moving On',
  ambition: 'Ambition',
  comeback: 'Comeback',
};

/**
 * Modular daily transmission catalog designed to scale cleanly to hundreds of entries.
 * Combines user-provided lines, verified public-domain classical quotations, and
 * original AXION reflections. Balanced evenly: 7 entries per theme (42 total).
 */
export const TRANSMISSION_QUOTES: TransmissionQuote[] = [
  // Discipline & resilience (7)
  {
    id: 'q-kratos',
    text: "Don't be sorry. Be better.",
    attribution: 'Kratos',
    source: 'God of War',
    theme: 'discipline',
  },
  {
    id: 'q-marcus-1',
    text: 'You have power over your mind—not outside events. Realize this, and you will find strength.',
    attribution: 'Marcus Aurelius',
    source: 'Meditations',
    theme: 'discipline',
  },
  {
    id: 'q-seneca-2',
    text: 'Difficulties strengthen the mind, as labor does the body.',
    attribution: 'Seneca',
    source: 'Moral Letters',
    theme: 'discipline',
  },
  {
    id: 'q-marcus-3',
    text: 'Waste no more time arguing about what a good person should be. Be one.',
    attribution: 'Marcus Aurelius',
    source: 'Meditations',
    theme: 'discipline',
  },
  {
    id: 'q-axion-1',
    text: 'Quiet consistency outlasts loud bursts of effort. Show up for the ordinary hour.',
    source: 'AXION Field Notes',
    theme: 'discipline',
  },
  {
    id: 'q-epictetus-3',
    text: 'How long are you going to wait before you demand the best for yourself?',
    attribution: 'Epictetus',
    source: 'Enchiridion',
    theme: 'discipline',
  },
  {
    id: 'q-axion-8',
    text: 'Standards are kept in private when nobody is checking the clock or keeping score.',
    source: 'AXION Field Notes',
    theme: 'discipline',
  },

  // Courage & determination (7)
  {
    id: 'q-seneca-1',
    text: 'We suffer more often in imagination than in reality.',
    attribution: 'Seneca',
    source: 'Letters from a Stoic',
    theme: 'courage',
  },
  {
    id: 'q-emerson-1',
    text: 'What lies behind us and what lies before us are tiny matters compared to what lies within us.',
    attribution: 'Ralph Waldo Emerson',
    theme: 'courage',
  },
  {
    id: 'q-axion-6',
    text: 'Do not wait for fear to vanish before moving; clarity usually arrives after the first deliberate step.',
    source: 'AXION Field Notes',
    theme: 'courage',
  },
  {
    id: 'q-seneca-3',
    text: 'It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.',
    attribution: 'Seneca',
    source: 'Moral Letters',
    theme: 'courage',
  },
  {
    id: 'q-twain-1',
    text: 'Courage is resistance to fear, mastery of fear—not absence of fear.',
    attribution: 'Mark Twain',
    source: 'Pudd’nhead Wilson',
    theme: 'courage',
  },
  {
    id: 'q-axion-9',
    text: 'Choose the honest conversation and the hard draft today so tomorrow does not inherit the weight.',
    source: 'AXION Field Notes',
    theme: 'courage',
  },
  {
    id: 'q-axion-10',
    text: 'Steady hands are built by entering uncertain rooms and finishing what you started there.',
    source: 'AXION Field Notes',
    theme: 'courage',
  },

  // Love & relationships (7)
  {
    id: 'q-lao-1',
    text: 'Being deeply loved by someone gives you strength, while loving someone deeply gives you courage.',
    attribution: 'Lao Tzu',
    theme: 'love',
  },
  {
    id: 'q-gibran-1',
    text: 'Love one another, but make not a bond of love: let it rather be a moving sea between the shores of your souls.',
    attribution: 'Kahlil Gibran',
    source: 'The Prophet',
    theme: 'love',
  },
  {
    id: 'q-axion-4',
    text: 'Real care is measured in steadiness—showing up clearly on the days when it is easiest to drift.',
    source: 'AXION Field Notes',
    theme: 'love',
  },
  {
    id: 'q-emerson-2',
    text: 'The only way to have a friend is to be one.',
    attribution: 'Ralph Waldo Emerson',
    source: 'Essays: First Series',
    theme: 'love',
  },
  {
    id: 'q-exupery-1',
    text: 'Love does not consist in gazing at each other, but in looking outward together in the same direction.',
    attribution: 'Antoine de Saint-Exupéry',
    source: 'Wind, Sand and Stars',
    theme: 'love',
  },
  {
    id: 'q-axion-11',
    text: 'Give the people you value your undivided hour, not the leftover fragments after work runs dry.',
    source: 'AXION Field Notes',
    theme: 'love',
  },
  {
    id: 'q-axion-12',
    text: 'Patience is love under pressure; listening without rushing to fix is often the clearest kind of respect.',
    source: 'AXION Field Notes',
    theme: 'love',
  },

  // Moving on & emotional strength (7)
  {
    id: 'q-axion-2',
    text: 'Letting go is not erasing what mattered; it is freeing your hands for what comes next.',
    source: 'AXION Field Notes',
    theme: 'moving-on',
  },
  {
    id: 'q-axion-7',
    text: 'Outgrowing an old chapter is quiet work. Respect what it taught you, then close the tab cleanly.',
    source: 'AXION Field Notes',
    theme: 'moving-on',
  },
  {
    id: 'q-marcus-4',
    text: 'Loss is nothing else but change, and change is Nature’s delight.',
    attribution: 'Marcus Aurelius',
    source: 'Meditations',
    theme: 'moving-on',
  },
  {
    id: 'q-emerson-3',
    text: 'Finish each day and be done with it. You have done what you could.',
    attribution: 'Ralph Waldo Emerson',
    theme: 'moving-on',
  },
  {
    id: 'q-axion-19',
    text: 'Nothing is more honorable than a grateful heart that still knows when to move forward.',
    source: 'AXION Field Notes',
    theme: 'moving-on',
  },
  {
    id: 'q-axion-13',
    text: 'You do not owe yesterday another replay. Extract the lesson once and return your focus to today.',
    source: 'AXION Field Notes',
    theme: 'moving-on',
  },
  {
    id: 'q-axion-14',
    text: 'Peace grows the moment you stop rehearsing endings you cannot rewrite.',
    source: 'AXION Field Notes',
    theme: 'moving-on',
  },

  // Ambition & competition (7)
  {
    id: 'q-epictetus-1',
    text: 'First say to yourself what you would be; and then do what you have to do.',
    attribution: 'Epictetus',
    source: 'Discourses',
    theme: 'ambition',
  },
  {
    id: 'q-thoreau-1',
    text: 'Go confidently in the direction of your dreams. Live the life you have imagined.',
    attribution: 'Henry David Thoreau',
    source: 'Walden',
    theme: 'ambition',
  },
  {
    id: 'q-epictetus-2',
    text: 'No great thing is created suddenly, any more than a bunch of grapes or a fig.',
    attribution: 'Epictetus',
    source: 'Discourses',
    theme: 'ambition',
  },
  {
    id: 'q-axion-5',
    text: 'Rivalry is clearest when it pushes your own ceiling upward without poisoning your calm.',
    source: 'AXION Field Notes',
    theme: 'ambition',
  },
  {
    id: 'q-axion-20',
    text: 'Excellence is never an accident; it is always the result of high intention and sincere effort.',
    source: 'AXION Field Notes',
    theme: 'ambition',
  },
  {
    id: 'q-axion-15',
    text: 'Keep your goals measurable, your ego light, and your preparation thorough enough to speak for itself.',
    source: 'AXION Field Notes',
    theme: 'ambition',
  },
  {
    id: 'q-axion-16',
    text: 'Outwork distraction before you try to outrun everyone else on the track.',
    source: 'AXION Field Notes',
    theme: 'ambition',
  },

  // Failure & comeback (7)
  {
    id: 'q-verstappen',
    text: 'If you lose / failed, lose like Max Verstappen 2025/2026.',
    theme: 'comeback',
  },
  {
    id: 'q-marcus-2',
    text: 'The impediment to action advances action. What stands in the way becomes the way.',
    attribution: 'Marcus Aurelius',
    source: 'Meditations',
    theme: 'comeback',
  },
  {
    id: 'q-axion-3',
    text: 'A setback audits your method, not your worth. Keep the lesson, adjust the pace, return sharper.',
    source: 'AXION Field Notes',
    theme: 'comeback',
  },
  {
    id: 'q-epictetus-4',
    text: 'It is not what happens to you, but how you react to it that matters.',
    attribution: 'Epictetus',
    source: 'Enchiridion',
    theme: 'comeback',
  },
  {
    id: 'q-axion-17',
    text: 'Every strong comeback begins with one unglamorous session done immediately after a bad result.',
    source: 'AXION Field Notes',
    theme: 'comeback',
  },
  {
    id: 'q-axion-18',
    text: 'Lose the battle with composure, study the telemetry honestly, and come back with zero excuses.',
    source: 'AXION Field Notes',
    theme: 'comeback',
  },
  {
    id: 'q-seneca-5',
    text: 'A gem cannot be polished without friction, nor a person perfected without trials.',
    attribution: 'Seneca',
    source: 'On Providence',
    theme: 'comeback',
  },
];

export interface QuoteCatalogValidation {
  total: number;
  duplicateIds: string[];
  duplicateTexts: string[];
  countsByTheme: Record<QuoteTheme, number>;
  hasVerstappen: boolean;
  hasKratos: boolean;
  valid: boolean;
}

export function validateQuoteCatalog(
  quotes: TransmissionQuote[] = TRANSMISSION_QUOTES
): QuoteCatalogValidation {
  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  const seenTexts = new Set<string>();
  const duplicateTexts: string[] = [];
  const countsByTheme: Record<QuoteTheme, number> = {
    discipline: 0,
    courage: 0,
    love: 0,
    'moving-on': 0,
    ambition: 0,
    comeback: 0,
  };

  for (const q of quotes) {
    if (seenIds.has(q.id)) duplicateIds.push(q.id);
    seenIds.add(q.id);
    const normalized = q.text.trim().toLowerCase();
    if (seenTexts.has(normalized)) duplicateTexts.push(q.id);
    seenTexts.add(normalized);
    countsByTheme[q.theme] += 1;
  }

  const hasVerstappen = quotes.some(
    (q) => q.text === 'If you lose / failed, lose like Max Verstappen 2025/2026.'
  );
  const hasKratos = quotes.some(
    (q) => q.text === "Don't be sorry. Be better." && q.attribution === 'Kratos'
  );

  return {
    total: quotes.length,
    duplicateIds,
    duplicateTexts,
    countsByTheme,
    hasVerstappen,
    hasKratos,
    valid:
      duplicateIds.length === 0 &&
      duplicateTexts.length === 0 &&
      hasVerstappen &&
      hasKratos,
  };
}

/**
 * Deterministic daily quote selection via FNV-1a hash of the calendar date (yyyy-MM-dd).
 * Reloading or navigating never changes the quote for the day.
 */
export function getDailyQuoteIndex(
  date = new Date(),
  count = TRANSMISSION_QUOTES.length
): number {
  if (count <= 0) return 0;
  const key = format(date, 'yyyy-MM-dd');
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % count;
}
