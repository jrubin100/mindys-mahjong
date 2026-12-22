import {
  createFullDeck,
  createSeededRng,
  makeTilesFromCodes,
  shuffleTiles,
  sortTilesBySuit,
  Tile,
  TileCode,
} from './tiles';

// ===================== LEVEL 1: TILE MUSEUM & QUIZ DATA =====================

export interface TileFamilyInfo {
  id: string;
  name: string;
  subtitle: string;
  countNote: string;
  color: string;
  summary: string;
  proTip: string;
  sampleCodes: TileCode[];
}

export const TILE_FAMILIES: TileFamilyInfo[] = [
  {
    id: 'dots',
    name: 'Dots (Circles)',
    subtitle: 'Numbers 1 through 9',
    countNote: '4 of each tile (36 total)',
    color: 'var(--suit-dot)',
    summary:
      'Dots are round coin medallions numbered 1 to 9. Every tile has a crisp corner number so you never have to count circles under pressure.',
    proTip:
      'Dots pair with the White Dragon ("Soap")! On the Card, blue tokens often remind players of Dots.',
    sampleCodes: ['dot-1', 'dot-2', 'dot-3', 'dot-4', 'dot-5', 'dot-6', 'dot-7', 'dot-8', 'dot-9'],
  },
  {
    id: 'bams',
    name: 'Bams (Bamboos)',
    subtitle: 'Numbers 1 through 9',
    countNote: '4 of each tile (36 total)',
    color: 'var(--suit-bam)',
    summary:
      'Bams show bamboo sticks — except the 1 Bam, which is traditionally drawn as a little Bird! Don\'t let the bird fool you: it\'s simply the 1 of Bams.',
    proTip:
      'Bams pair with the Green Dragon! Think "Green Bamboo = Green Dragon."',
    sampleCodes: ['bam-1', 'bam-2', 'bam-3', 'bam-4', 'bam-5', 'bam-6', 'bam-7', 'bam-8', 'bam-9'],
  },
  {
    id: 'craks',
    name: 'Craks (Characters)',
    subtitle: 'Numbers 1 through 9',
    countNote: '4 of each tile (36 total)',
    color: 'var(--suit-crak)',
    summary:
      'Craks display a bold red Chinese character ("Wan", meaning 10,000) with a clear dark numeral right on top.',
    proTip:
      'Craks pair with the Red Dragon! Think "Red Crak character = Red Dragon."',
    sampleCodes: ['crak-1', 'crak-2', 'crak-3', 'crak-4', 'crak-5', 'crak-6', 'crak-7', 'crak-8', 'crak-9'],
  },
  {
    id: 'winds',
    name: 'Winds',
    subtitle: 'North, East, West, South',
    countNote: '4 of each Wind (16 total)',
    color: 'var(--suit-wind)',
    summary:
      'The four compass directions: N, E, W, S. In American Mah Jongg they often appear together as "NEWS" (one of each) or in matching sets.',
    proTip:
      'Notice the Card spells them N-E-W-S (North, East, West, South) — easy to remember!',
    sampleCodes: ['wind-N', 'wind-E', 'wind-W', 'wind-S'],
  },
  {
    id: 'dragons',
    name: 'Dragons',
    subtitle: 'Red, Green & Soap (White)',
    countNote: '4 of each Dragon (12 total)',
    color: 'var(--suit-crak)',
    summary:
      'Each of the three Dragons is a partner to one suit: Red goes with Craks, Green goes with Bams, and White ("Soap") goes with Dots.',
    proTip:
      'Secret superpower: Soap (White Dragon) also doubles as the number ZERO ("0") in Year hands like 2026!',
    sampleCodes: ['dragon-red', 'dragon-green', 'dragon-soap'],
  },
  {
    id: 'flowers-jokers',
    name: 'Flowers & Jokers',
    subtitle: 'The American Mah Jongg Stars',
    countNote: '8 Flowers + 8 Jokers (16 total)',
    color: 'var(--suit-joker)',
    summary:
      'All 8 Flowers are identical in value ("F" on the Card). The 8 Jokers are precious wildcards that can stand in for any tile inside a group of 3 or more!',
    proTip:
      'Two Golden Rules of Jokers: (1) NEVER use a Joker in a Single or a Pair. (2) NEVER pass a Joker during the Charleston!',
    sampleCodes: ['flower', 'flower', 'joker', 'joker'],
  },
];

export interface TileQuizQuestion {
  id: string;
  prompt: string;
  showCodes: TileCode[];
  choices: { id: string; label: string; tileCode?: TileCode }[];
  correctId: string;
  explanation: string;
}

export const TILE_QUIZ: TileQuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'Which tile is famously drawn as a little Bird?',
    showCodes: [],
    choices: [
      { id: 'a', label: '1 Bam', tileCode: 'bam-1' },
      { id: 'b', label: '1 Dot', tileCode: 'dot-1' },
      { id: 'c', label: '1 Crak', tileCode: 'crak-1' },
      { id: 'd', label: 'Flower', tileCode: 'flower' },
    ],
    correctId: 'a',
    explanation:
      'Spot on! The 1 Bam is always drawn as a little sparrow/bird — it counts as the number 1 in the Bamboo suit.',
  },
  {
    id: 'q2',
    prompt: 'Which Dragon is the natural partner to Bams (Bamboos)?',
    showCodes: ['bam-4', 'bam-5', 'bam-6'],
    choices: [
      { id: 'a', label: 'Red Dragon', tileCode: 'dragon-red' },
      { id: 'b', label: 'Green Dragon', tileCode: 'dragon-green' },
      { id: 'c', label: 'Soap (White Dragon)', tileCode: 'dragon-soap' },
    ],
    correctId: 'b',
    explanation:
      'Green Bamboo = Green Dragon! And remember: Red goes with Craks, and Soap (White) goes with Dots.',
  },
  {
    id: 'q3',
    prompt: 'Which tile plays double-duty as the number ZERO ("0") in 2026 hands?',
    showCodes: ['dot-2', 'dot-2', 'dot-6'],
    choices: [
      { id: 'a', label: 'Flower', tileCode: 'flower' },
      { id: 'b', label: 'Joker', tileCode: 'joker' },
      { id: 'c', label: 'Soap (White Dragon)', tileCode: 'dragon-soap' },
      { id: 'd', label: 'North Wind', tileCode: 'wind-N' },
    ],
    correctId: 'c',
    explanation:
      'Yes! Because the White Dragon looks like a neat empty frame (like a bar of soap or a big zero), it always plays as "0" in Year hands!',
  },
  {
    id: 'q4',
    prompt: 'True or False: All 8 Flower tiles count as identical matches for "FF" on the Card.',
    showCodes: ['flower', 'flower'],
    choices: [
      { id: 'a', label: 'True — any Flower matches any other Flower' },
      { id: 'b', label: 'False — the pictures have to match exactly' },
    ],
    correctId: 'a',
    explanation:
      'True! In American Mah Jongg, all 8 Flowers (including Seasons) are completely interchangeable.',
  },
  {
    id: 'q5',
    prompt: 'Which Dragon is the natural partner to Craks?',
    showCodes: ['crak-2', 'crak-4', 'crak-6'],
    choices: [
      { id: 'a', label: 'Red Dragon', tileCode: 'dragon-red' },
      { id: 'b', label: 'Green Dragon', tileCode: 'dragon-green' },
      { id: 'c', label: 'Soap (White Dragon)', tileCode: 'dragon-soap' },
    ],
    correctId: 'a',
    explanation:
      'Red Crak character = Red Dragon! When a Card hand shows Craks + matching Dragon ("DDDD" in the same color), that means Red Dragons.',
  },
  {
    id: 'q6',
    prompt: 'Can you use a Joker to complete a PAIR of Flowers ("FF")?',
    showCodes: ['flower', 'joker'],
    choices: [
      { id: 'a', label: 'Yes — Jokers work anywhere' },
      { id: 'b', label: 'No — Jokers are ONLY allowed in groups of 3 or more!' },
    ],
    correctId: 'b',
    explanation:
      'Golden Rule mastered! Jokers can only go into Pungs (3), Kongs (4), Quints (5), or Sextets (6) — NEVER into Singles or Pairs!',
  },
];

// ===================== LEVEL 2: CRACK THE CARD CHECKS =====================

export interface CardCheckQuestion {
  id: string;
  cardTokens: { text: string; color: 'blue' | 'green' | 'red' | 'ink' | 'rose' }[];
  badge: '(X)' | '(C)';
  question: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string;
}

export const CARD_CHECKS: CardCheckQuestion[] = [
  {
    id: 'cc1',
    cardTokens: [
      { text: '222', color: 'blue' },
      { text: '4444', color: 'blue' },
      { text: '666', color: 'green' },
      { text: '8888', color: 'green' },
    ],
    badge: '(X)',
    question: 'This line uses TWO colors (blue and green). Does blue HAVE to be Dots?',
    options: [
      { id: 'a', text: 'Yes — blue is always Dots and green is always Bams' },
      { id: 'b', text: 'No — the colors just mean "use any 2 DIFFERENT suits"!' },
    ],
    correctId: 'b',
    explanation:
      'Huge "aha!" moment: Card colors simply show how many DIFFERENT suits to use! Blue + Green could be Craks + Dots, Bams + Craks, or Dots + Bams — your choice!',
  },
  {
    id: 'cc2',
    cardTokens: [
      { text: 'FF', color: 'rose' },
      { text: '22', color: 'blue' },
      { text: '44', color: 'blue' },
      { text: '66', color: 'blue' },
      { text: '88', color: 'blue' },
      { text: 'NN', color: 'ink' },
      { text: 'SS', color: 'ink' },
    ],
    badge: '(C)',
    question: 'What does the (C) next to this hand mean?',
    options: [
      { id: 'a', text: 'Concealed — you cannot call discards for exposures (only to win Mah Jongg!)' },
      { id: 'b', text: 'Craks only — you must play this hand in Craks' },
      { id: 'c', text: 'Charleston — you must finish it during the Charleston' },
    ],
    correctId: 'a',
    explanation:
      'Exactly! (C) stands for Concealed: you must pick tiles yourself and keep them hidden on your rack, calling a discard ONLY if it is the final 14th tile for Mah Jongg!',
  },
  {
    id: 'cc3',
    cardTokens: [
      { text: 'FF', color: 'rose' },
      { text: 'NEWS', color: 'ink' },
      { text: 'DDDD', color: 'green' },
      { text: 'DDDD', color: 'red' },
    ],
    badge: '(X)',
    question: 'In this hand, which group(s) are ALLOWED to use Jokers?',
    options: [
      { id: 'a', text: 'Only the two Dragon Kongs (DDDD and DDDD)' },
      { id: 'b', text: 'NEWS and the two Dragon Kongs' },
      { id: 'c', text: 'All groups including FF' },
    ],
    correctId: 'a',
    explanation:
      'Sharp eye! FF is a Pair (2) and NEWS is four Singles (1 each), so neither can take a Joker. Only groups of 3 or more (like DDDD) can use Jokers!',
  },
  {
    id: 'cc4',
    cardTokens: [
      { text: '111', color: 'blue' },
      { text: '222', color: 'blue' },
      { text: '3333', color: 'blue' },
      { text: 'DDDD', color: 'blue' },
    ],
    badge: '(X)',
    question: 'If you play this hand in Craks (say 5-6-7 Craks), which Dragon must DDDD be?',
    options: [
      { id: 'a', text: 'Any Dragon I want' },
      { id: 'b', text: 'Red Dragons (matching Craks!)' },
      { id: 'c', text: 'Green Dragons' },
    ],
    correctId: 'b',
    explanation:
      'Yes! Because DDDD is printed in the SAME color as 111 222 3333, it must be the matching Dragon for that suit — Red Dragons for Craks!',
  },
];

// ===================== LEVEL 4: 30-SECOND TABLE MOMENTS (MICRO-DRILLS) =====================

export interface TableDrill {
  id: string;
  tag: string;
  difficulty: 'Novice' | 'Intermediate' | 'Club Sharp';
  title: string;
  situation: string;
  handCodes: TileCode[];
  exposedOnTable?: { player: string; codes: TileCode[] }[];
  focusDiscard?: TileCode;
  deadNote?: string;
  options: { id: string; label: string }[];
  correctId: string;
  coachAnswer: string;
  takeaway: string;
}

export const TABLE_DRILLS: TableDrill[] = [
  {
    id: 'drill-1',
    tag: 'Charleston Golden Rule',
    difficulty: 'Novice',
    title: 'First Charleston Pass',
    situation:
      'You have a great start for a 2468 hand in Dots (2-4-6-8 Dots + Flowers). You need to pass 3 tiles right. Which trio should you pass?',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-4', 'dot-4', 'dot-6', 'dot-8', 'dot-8',
      'bam-3', 'crak-7', 'wind-W', 'joker',
    ],
    options: [
      { id: 'a', label: 'Pass 3 Bam, 7 Crak, West Wind' },
      { id: 'b', label: 'Pass 3 Bam, 7 Crak, Joker' },
      { id: 'c', label: 'Pass both Flowers and West Wind' },
    ],
    correctId: 'a',
    coachAnswer:
      'Spot on! 3 Bam, 7 Crak, and West Wind are isolated oddballs that do nothing for your 2468 Dots hand. Keeping your Joker and Flowers gives you huge flexibility.',
    takeaway: 'Never pass a Joker — and protect your Flowers and pairs during the Charleston!',
  },
  {
    id: 'drill-2',
    tag: 'Calling Discards',
    difficulty: 'Novice',
    title: 'Should You Call This Tile?',
    situation:
      'Bea just discarded a 6 Crak. You are playing the 2468 hand (222 4444 in Dots + 666 8888 in Craks), and you already hold two 6 Craks in your rack!',
    handCodes: [
      'dot-2', 'dot-2', 'dot-4', 'dot-4', 'dot-4',
      'crak-6', 'crak-6', 'crak-8', 'crak-8', 'crak-8',
      'bam-1', 'wind-N', 'joker',
    ],
    focusDiscard: 'crak-6',
    options: [
      { id: 'a', label: 'Call it! Expose a Pung of three 6 Craks' },
      { id: 'b', label: 'Pass — you are never allowed to call a Pung' },
      { id: 'c', label: 'Call it, and use your Joker in a Pair of 2 Dots' },
    ],
    correctId: 'a',
    coachAnswer:
      'Call it with confidence! You are playing an Exposed (X) hand and you\'re already super close (needing only 2 more tiles after calling!). Exposing three 6 Craks locks in that set immediately.',
    takeaway: 'When you\'re close on an (X) hand and hold the matching pair, calling for a Pung or Kong accelerates your win.',
  },
  {
    id: 'drill-3',
    tag: 'Concealed Hands',
    difficulty: 'Novice',
    title: 'The Concealed Trap',
    situation:
      'You\'re going for Singles & Pairs: FF 22 44 66 88 NN SS (C) in Bams! You have one 8 Bam and Ruth just discarded an 8 Bam. You still need a South Wind too.',
    handCodes: [
      'flower', 'flower',
      'bam-2', 'bam-2', 'bam-4', 'bam-4', 'bam-6', 'bam-6', 'bam-8',
      'wind-N', 'wind-N', 'wind-S', 'dot-9',
    ],
    focusDiscard: 'bam-8',
    options: [
      { id: 'a', label: 'Call the 8 Bam and put the pair on top of your rack!' },
      { id: 'b', label: 'Let it go! You cannot call for a pair OR expose on a (C) hand' },
    ],
    correctId: 'b',
    coachAnswer:
      'Brilliant catch! That\'s a double rule: (1) You can NEVER call a discard just to expose a pair, and (2) Concealed (C) hands can ONLY call the very last tile that gives you Mah Jongg!',
    takeaway: 'Never call a discard for an intermediate pair — and stay 100% hidden on (C) hands until the winning tile!',
  },
  {
    id: 'drill-4',
    tag: 'Joker Exchange!',
    difficulty: 'Intermediate',
    title: 'Spot the Free Joker!',
    situation:
      'It is your turn! You just drew a 4 Bam from the wall. Take a close look at Evelyn\'s exposed rack across the table...',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-2', 'dot-6', 'dot-6', 'dot-6',
      'crak-8', 'crak-8', 'crak-8', 'crak-8', 'bam-4', 'wind-E',
    ],
    exposedOnTable: [
      { player: 'Evelyn', codes: ['bam-4', 'bam-4', 'bam-4', 'joker'] },
    ],
    options: [
      { id: 'a', label: 'Discard the 4 Bam — it doesn\'t fit your hand' },
      { id: 'b', label: 'Swap your 4 Bam for Evelyn\'s exposed Joker!' },
      { id: 'c', label: 'Keep the 4 Bam so Evelyn can\'t have it' },
    ],
    correctId: 'b',
    coachAnswer:
      'JACKPOT! Because Evelyn exposed a Kong of 4 Bams containing a Joker, on your turn you can hand her your 4 Bam and take her Joker right onto your rack! That free Joker can complete a Kong for you!',
    takeaway: 'Always scan opponents\' exposed racks before discarding — an "useless" tile in your hand might be a ticket to a free Joker!',
  },
  {
    id: 'drill-5',
    tag: '2026 Year Hand',
    difficulty: 'Intermediate',
    title: 'Soap to the Rescue',
    situation:
      'You\'re building FF 2026 2222 6666 (2026 in Dots, 2s in Bams, 6s in Craks). You\'re holding a Joker and wondering if you can use it for the "0" in 2026.',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-6',
      'bam-2', 'bam-2', 'bam-2', 'joker',
      'crak-6', 'crak-6', 'crak-6', 'crak-6',
    ],
    options: [
      { id: 'a', label: 'Yes — put the Joker in as the 0 for 2026!' },
      { id: 'b', label: 'No — "0" in 2026 is a single tile! You MUST draw a real Soap (White Dragon)' },
    ],
    correctId: 'b',
    coachAnswer:
      'You nailed one of the trickiest rules in American Mah Jongg! In "2026", the 0 (Soap) is a single tile, so Jokers cannot replace it. Keep your Joker safely in your 2 Bams Kong (2222) and wait for a real Soap!',
    takeaway: 'In 2026 hands, Soap (0) is a single — no Jokers allowed! (Only in "000" Pungs can Jokers substitute for Soap.)',
  },
  {
    id: 'drill-6',
    tag: 'Defensive Play',
    difficulty: 'Club Sharp',
    title: 'Read the Table Before Throwing!',
    situation:
      'Late in the game, you need to discard either a South Wind or a 9 Dot. Look closely at what Ruth has exposed on her rack!',
    handCodes: [
      'flower', 'flower',
      'crak-3', 'crak-3', 'crak-3', 'crak-6', 'crak-6', 'crak-6',
      'bam-9', 'bam-9', 'bam-9', 'joker', 'wind-S', 'dot-9',
    ],
    exposedOnTable: [
      { player: 'Ruth', codes: ['wind-N', 'wind-N', 'wind-N', 'wind-N'] },
      { player: 'Ruth', codes: ['dragon-red', 'dragon-red', 'dragon-red', 'joker'] },
    ],
    deadNote: 'Two 9 Dots are already sitting in the discard pile.',
    options: [
      { id: 'a', label: 'Discard the South Wind' },
      { id: 'b', label: 'Discard the 9 Dot' },
    ],
    correctId: 'b',
    coachAnswer:
      'Pro-level defense! Ruth has exposed North Winds and Red Dragons — she is almost certainly playing FF NNNN SSSS DDDD and waiting for South Winds! Meanwhile, two 9 Dots are already dead in the discard pool, making 9 Dot super safe.',
    takeaway: 'Before discarding late in a hand, glance at opponents\' exposures AND check which tiles are already dead in the middle.',
  },
  {
    id: 'drill-7',
    tag: 'Dead Tile Pivot',
    difficulty: 'Club Sharp',
    title: 'Time to Pivot!',
    situation:
      'You were hoping for FF 22 44 66 88 NN SS in Dots, needing one more 4 Dot. You glance at the table and notice THREE 4 Dots are already in the discard pile!',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-4', 'dot-6', 'dot-6', 'dot-8', 'dot-8',
      'wind-N', 'wind-N', 'wind-S', 'joker',
    ],
    deadNote: '3 of the 4 total "4 Dots" are already discarded on the table!',
    options: [
      { id: 'a', label: 'Keep waiting for a 4 Dot — maybe it\'s still in the wall' },
      { id: 'b', label: 'Pivot! Every other 4 Dot is dead — switch to a flexible exposed 2468 hand!' },
    ],
    correctId: 'b',
    coachAnswer:
      'Smart pivot! There are only FOUR 4 Dots in the whole 152-tile set. You hold 1 and 3 are discarded — that means ZERO 4 Dots remain! Since pairs can\'t use Jokers, your Singles & Pairs hand is mathematically dead. Pivoting to 2468 (using your Joker!) saves your game!',
    takeaway: 'Count to four! If you hold 1 and see 3 in the discards, that tile is 100% gone — pivot right away.',
  },
];

// ===================== CHARLESTON CURATED SCENARIOS (LEVEL 3) =====================

export interface CharlestonLessonDeal {
  id: string;
  title: string;
  hint: string;
  handCodes: TileCode[];
}

export const CHARLESTON_DEALS: CharlestonLessonDeal[] = [
  {
    id: 'ch-1',
    title: 'Spotting Your Strongest Suit',
    hint: 'Look for which numbers cluster together — and protect your Flowers and Jokers!',
    handCodes: [
      'flower', 'flower',
      'bam-2', 'bam-2', 'bam-4', 'bam-4', 'bam-6', 'bam-8', 'bam-8',
      'joker',
      'crak-1', 'dot-9', 'wind-W',
    ],
  },
  {
    id: 'ch-2',
    title: 'The Like-Numbers Bonanza',
    hint: 'Don\'t just look at suits — scan across suits for the SAME number!',
    handCodes: [
      'flower',
      'dot-5', 'dot-5', 'dot-5',
      'bam-5', 'bam-5',
      'crak-5', 'crak-5', 'crak-5',
      'joker',
      'dot-1', 'bam-8', 'wind-E',
    ],
  },
  {
    id: 'ch-3',
    title: 'Building a 2026 Year Hand',
    hint: 'Notice the 2s, 6s, and Soap (0)! What are the 3 odd tiles out?',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dragon-soap', 'dot-6',
      'bam-2', 'bam-2',
      'crak-6', 'crak-6',
      'bam-9', 'dot-4', 'wind-S',
    ],
  },
];

// ===================== MINDY'S DAILY DEAL (WORDLE-STYLE DAILY PUZZLE) =====================

export interface DailyDealPuzzle {
  dateKey: string;       // YYYY-MM-DD
  dayNumber: number;     // Friendly puzzle #
  mode: 'charleston' | 'discard';
  title: string;
  prompt: string;
  hand: Tile[];
  discardPool: Tile[];
}

export function getTodayDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateDailyDeal(dateKey: string): DailyDealPuzzle {
  // Hash YYYY-MM-DD into a clean deterministic integer seed
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rng = createSeededRng(hash >>> 0);
  const deck = shuffleTiles(createFullDeck(), rng);

  // Compute friendly puzzle number since 2026-01-01
  const base = new Date('2026-01-01T00:00:00').getTime();
  const cur = new Date(`${dateKey}T00:00:00`).getTime();
  const dayNumber = Math.max(1, Math.floor((cur - base) / 86400000) + 1);

  const isCharleston = dayNumber % 2 === 1;

  if (isCharleston) {
    const hand = sortTilesBySuit(deck.slice(0, 13));
    return {
      dateKey,
      dayNumber,
      mode: 'charleston',
      title: `Daily Deal #${dayNumber} · First Charleston`,
      prompt:
        'Pick the 3 best tiles to pass right! Protect your strongest pattern, Flowers, and any Jokers.',
      hand,
      discardPool: [],
    };
  } else {
    const hand = sortTilesBySuit(deck.slice(0, 14));
    const discardPool = deck.slice(14, 24);
    return {
      dateKey,
      dayNumber,
      mode: 'discard',
      title: `Daily Deal #${dayNumber} · Smartest Discard`,
      prompt:
        'You just picked your 14th tile. Which single tile should you discard to stay on the strongest path to Mah Jongg?',
      hand,
      discardPool,
    };
  }
}

export function makeHandFromCodes(codes: TileCode[]): Tile[] {
  return sortTilesBySuit(makeTilesFromCodes(codes));
}
