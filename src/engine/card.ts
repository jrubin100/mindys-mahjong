import {
  DragonValue,
  DRAGONS,
  dragonCodeForSuit,
  Suit,
  SUITS,
  suitTileCode,
  TileCode,
  WINDS,
} from './tiles';

/**
 * Mindy's Classic 2026 Practice Card
 * Authentic American Mah Jongg categories, color-coding, Concealed (C) vs Exposed (X),
 * and exact 14-tile hand patterns so skills transfer 1:1 to any real club table.
 */

export type CardSection =
  | '2026'
  | '2468'
  | 'Any Like Numbers'
  | 'Quints'
  | 'Consecutive Run'
  | '13579'
  | 'Winds - Dragons'
  | '369'
  | 'Singles and Pairs';

export const CARD_SECTIONS: CardSection[] = [
  '2026',
  '2468',
  'Any Like Numbers',
  'Quints',
  'Consecutive Run',
  '13579',
  'Winds - Dragons',
  '369',
  'Singles and Pairs',
];

export type TokenColor = 'blue' | 'green' | 'red' | 'ink' | 'rose';

export interface DisplayToken {
  text: string;
  color: TokenColor;
}

/** A single required group inside a concrete 14-tile target hand.
 *  American Mah Jongg golden rule:
 *  - Jokers are ONLY allowed when count >= 3 (Pung, Kong, Quint, Sextet)
 *    AND the hand is not a Singles & Pairs / no-joker line.
 *  - Singles (count === 1) and Pairs (count === 2) NEVER accept Jokers!
 */
export interface ConcreteGroup {
  code: TileCode;
  count: number;
  allowJokers: boolean;
}

export interface ConcreteTarget {
  handId: string;
  label: string;          // Human-friendly description of this specific suit/number realization
  groups: ConcreteGroup[]; // Sum of counts === 14 always
}

export interface CardHand {
  id: string;
  section: CardSection;
  tokens: DisplayToken[]; // Color-coded display just like a real NMJL card
  note: string;           // Short plain-English note (e.g. "Any 2 suits")
  concealed: boolean;     // true = (C), false = (X)
  points: number;         // 25..50
  noJokers?: boolean;     // true for Singles & Pairs
  buildTargets: () => ConcreteTarget[];
}

// Helper: All ordered tuples of k distinct suits
function suitPerms1(): [Suit][] {
  return SUITS.map((s) => [s]);
}

function suitPerms2(): [Suit, Suit][] {
  const res: [Suit, Suit][] = [];
  for (const a of SUITS) {
    for (const b of SUITS) {
      if (a !== b) res.push([a, b]);
    }
  }
  return res;
}

function suitPerms3(): [Suit, Suit, Suit][] {
  const res: [Suit, Suit, Suit][] = [];
  for (const a of SUITS) {
    for (const b of SUITS) {
      if (b === a) continue;
      for (const c of SUITS) {
        if (c === a || c === b) continue;
        res.push([a, b, c]);
      }
    }
  }
  return res;
}

function suitName(s: Suit): string {
  return s === 'dot' ? 'Dots' : s === 'bam' ? 'Bams' : 'Craks';
}

function dragonName(d: DragonValue): string {
  return d === 'red' ? 'Red' : d === 'green' ? 'Green' : 'Soap';
}

function grp(code: TileCode, count: number, noJokers = false): ConcreteGroup {
  return {
    code,
    count,
    allowJokers: !noJokers && count >= 3,
  };
}

export const PRACTICE_CARD: CardHand[] = [
  // ===================== 2026 =====================
  {
    id: '2026-1',
    section: '2026',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '2026', color: 'blue' },
      { text: '2222', color: 'green' },
      { text: '6666', color: 'red' },
    ],
    note: 'Any 3 suits (Soap = 0)',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms3().map(([s1, s2, s3]) => ({
        handId: '2026-1',
        label: `2026 in ${suitName(s1)}, 2s in ${suitName(s2)}, 6s in ${suitName(s3)}`,
        groups: [
          grp('flower', 2),
          grp(suitTileCode(s1, 2), 2), // Two 2s in "2026" — pair/singles, NO Jokers!
          grp('dragon-soap', 1),
          grp(suitTileCode(s1, 6), 1),
          grp(suitTileCode(s2, 2), 4),
          grp(suitTileCode(s3, 6), 4),
        ],
      })),
  },
  {
    id: '2026-2',
    section: '2026',
    tokens: [
      { text: '222', color: 'blue' },
      { text: '000', color: 'ink' },
      { text: '2222', color: 'green' },
      { text: '6666', color: 'red' },
    ],
    note: 'Any 3 suits, 000 = 3 Soaps',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms3().map(([s1, s2, s3]) => ({
        handId: '2026-2',
        label: `222 ${suitName(s1)}, Soaps, 2222 ${suitName(s2)}, 6666 ${suitName(s3)}`,
        groups: [
          grp(suitTileCode(s1, 2), 3),
          grp('dragon-soap', 3),
          grp(suitTileCode(s2, 2), 4),
          grp(suitTileCode(s3, 6), 4),
        ],
      })),
  },
  {
    id: '2026-3',
    section: '2026',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '222', color: 'blue' },
      { text: '000', color: 'ink' },
      { text: '222', color: 'green' },
      { text: '666', color: 'green' },
    ],
    note: 'Any 2 suits, 000 = 3 Soaps',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms2().map(([s1, s2]) => ({
        handId: '2026-3',
        label: `222 ${suitName(s1)}, Soaps, 222 & 666 ${suitName(s2)}`,
        groups: [
          grp('flower', 2),
          grp(suitTileCode(s1, 2), 3),
          grp('dragon-soap', 3),
          grp(suitTileCode(s2, 2), 3),
          grp(suitTileCode(s2, 6), 3),
        ],
      })),
  },
  {
    id: '2026-4',
    section: '2026',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '2026', color: 'blue' },
      { text: '222', color: 'green' },
      { text: '666', color: 'green' },
      { text: 'DD', color: 'green' },
    ],
    note: 'Any 2 suits + matching Dragon pair (Concealed)',
    concealed: true,
    points: 30,
    buildTargets: () =>
      suitPerms2().map(([s1, s2]) => ({
        handId: '2026-4',
        label: `2026 ${suitName(s1)} + 222/666/DD ${suitName(s2)}`,
        groups: [
          grp('flower', 2),
          grp(suitTileCode(s1, 2), 2),
          grp('dragon-soap', 1),
          grp(suitTileCode(s1, 6), 1),
          grp(suitTileCode(s2, 2), 3),
          grp(suitTileCode(s2, 6), 3),
          grp(dragonCodeForSuit(s2), 2),
        ],
      })),
  },

  // ===================== 2468 =====================
  {
    id: '2468-1',
    section: '2468',
    tokens: [
      { text: '222', color: 'blue' },
      { text: '4444', color: 'blue' },
      { text: '666', color: 'blue' },
      { text: '8888', color: 'blue' },
    ],
    note: 'Any 1 suit',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms1().map(([s]) => ({
        handId: '2468-1',
        label: `All ${suitName(s)} (2-4-6-8)`,
        groups: [
          grp(suitTileCode(s, 2), 3),
          grp(suitTileCode(s, 4), 4),
          grp(suitTileCode(s, 6), 3),
          grp(suitTileCode(s, 8), 4),
        ],
      })),
  },
  {
    id: '2468-2',
    section: '2468',
    tokens: [
      { text: '222', color: 'blue' },
      { text: '4444', color: 'blue' },
      { text: '666', color: 'green' },
      { text: '8888', color: 'green' },
    ],
    note: 'Any 2 suits',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms2().map(([s1, s2]) => ({
        handId: '2468-2',
        label: `2-4 in ${suitName(s1)}, 6-8 in ${suitName(s2)}`,
        groups: [
          grp(suitTileCode(s1, 2), 3),
          grp(suitTileCode(s1, 4), 4),
          grp(suitTileCode(s2, 6), 3),
          grp(suitTileCode(s2, 8), 4),
        ],
      })),
  },
  {
    id: '2468-3',
    section: '2468',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '2222', color: 'blue' },
      { text: '4444', color: 'green' },
      { text: '6666', color: 'red' },
    ],
    note: 'Any 3 suits (or 4444 6666 8888)',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [a, b, c] of [
        [2, 4, 6],
        [4, 6, 8],
      ]) {
        for (const [s1, s2, s3] of suitPerms3()) {
          res.push({
            handId: '2468-3',
            label: `${a}s ${suitName(s1)}, ${b}s ${suitName(s2)}, ${c}s ${suitName(s3)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s1, a), 4),
              grp(suitTileCode(s2, b), 4),
              grp(suitTileCode(s3, c), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: '2468-4',
    section: '2468',
    tokens: [
      { text: '22', color: 'blue' },
      { text: '444', color: 'blue' },
      { text: '66', color: 'blue' },
      { text: '888', color: 'blue' },
      { text: 'DDDD', color: 'blue' },
    ],
    note: 'Any 1 suit + matching Dragon',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms1().map(([s]) => ({
        handId: '2468-4',
        label: `All ${suitName(s)} + matching Dragon`,
        groups: [
          grp(suitTileCode(s, 2), 2),
          grp(suitTileCode(s, 4), 3),
          grp(suitTileCode(s, 6), 2),
          grp(suitTileCode(s, 8), 3),
          grp(dragonCodeForSuit(s), 4),
        ],
      })),
  },
  {
    id: '2468-5',
    section: '2468',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '222', color: 'blue' },
      { text: '44', color: 'blue' },
      { text: '666', color: 'green' },
      { text: '8888', color: 'green' },
    ],
    note: 'Any 2 suits',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms2().map(([s1, s2]) => ({
        handId: '2468-5',
        label: `222-44 ${suitName(s1)}, 666-8888 ${suitName(s2)}`,
        groups: [
          grp('flower', 2),
          grp(suitTileCode(s1, 2), 3),
          grp(suitTileCode(s1, 4), 2),
          grp(suitTileCode(s2, 6), 3),
          grp(suitTileCode(s2, 8), 4),
        ],
      })),
  },

  // ===================== ANY LIKE NUMBERS =====================
  {
    id: 'like-1',
    section: 'Any Like Numbers',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '1111', color: 'blue' },
      { text: '1111', color: 'green' },
      { text: '1111', color: 'red' },
    ],
    note: 'Any single number 1–9 across all 3 suits',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 9; n++) {
        res.push({
          handId: 'like-1',
          label: `Like ${n}s in Dots, Bams & Craks`,
          groups: [
            grp('flower', 2),
            grp(suitTileCode('dot', n), 4),
            grp(suitTileCode('bam', n), 4),
            grp(suitTileCode('crak', n), 4),
          ],
        });
      }
      return res;
    },
  },
  {
    id: 'like-2',
    section: 'Any Like Numbers',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '1111', color: 'blue' },
      { text: '1111', color: 'green' },
      { text: 'DDDD', color: 'red' },
    ],
    note: 'Any number in 2 suits + 3rd suit Dragon',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 9; n++) {
        for (const [s1, s2, s3] of suitPerms3()) {
          // Deduplicate unordered {s1, s2}
          if (s1 > s2) continue;
          res.push({
            handId: 'like-2',
            label: `${n}s in ${suitName(s1)} & ${suitName(s2)} + ${suitName(s3)} Dragon`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s1, n), 4),
              grp(suitTileCode(s2, n), 4),
              grp(dragonCodeForSuit(s3), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'like-3',
    section: 'Any Like Numbers',
    tokens: [
      { text: '111', color: 'blue' },
      { text: 'DDD', color: 'blue' },
      { text: '111', color: 'green' },
      { text: 'DDD', color: 'green' },
      { text: '11', color: 'red' },
    ],
    note: 'All 3 suits + matching Dragons (Concealed)',
    concealed: true,
    points: 30,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 9; n++) {
        for (const [s1, s2, s3] of suitPerms3()) {
          if (s1 > s2) continue;
          res.push({
            handId: 'like-3',
            label: `${n}s + Dragons in ${suitName(s1)}/${suitName(s2)}, pair ${suitName(s3)}`,
            groups: [
              grp(suitTileCode(s1, n), 3),
              grp(dragonCodeForSuit(s1), 3),
              grp(suitTileCode(s2, n), 3),
              grp(dragonCodeForSuit(s2), 3),
              grp(suitTileCode(s3, n), 2),
            ],
          });
        }
      }
      return res;
    },
  },

  // ===================== QUINTS =====================
  {
    id: 'quint-1',
    section: 'Quints',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '11111', color: 'blue' },
      { text: '22222', color: 'blue' },
      { text: '33', color: 'blue' },
    ],
    note: 'Any 3 consecutive numbers, 1 suit (needs Jokers!)',
    concealed: false,
    points: 40,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (let n = 1; n <= 7; n++) {
          res.push({
            handId: 'quint-1',
            label: `Quints ${n}-${n + 1}-${n + 2} in ${suitName(s)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s, n), 5),
              grp(suitTileCode(s, n + 1), 5),
              grp(suitTileCode(s, n + 2), 2),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'quint-2',
    section: 'Quints',
    tokens: [
      { text: '11111', color: 'blue' },
      { text: 'NNNN', color: 'ink' },
      { text: '11111', color: 'green' },
    ],
    note: 'Any like number in 2 suits + any Wind Kong',
    concealed: false,
    points: 45,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 9; n++) {
        for (const [s1, s2] of suitPerms2()) {
          if (s1 > s2) continue;
          for (const w of WINDS) {
            res.push({
              handId: 'quint-2',
              label: `Quint ${n}s in ${suitName(s1)} & ${suitName(s2)} + ${w} Winds`,
              groups: [
                grp(suitTileCode(s1, n), 5),
                grp(`wind-${w}`, 4),
                grp(suitTileCode(s2, n), 5),
              ],
            });
          }
        }
      }
      return res;
    },
  },

  // ===================== CONSECUTIVE RUN =====================
  {
    id: 'run-1',
    section: 'Consecutive Run',
    tokens: [
      { text: '11', color: 'blue' },
      { text: '222', color: 'blue' },
      { text: '3333', color: 'blue' },
      { text: '444', color: 'blue' },
      { text: '55', color: 'blue' },
    ],
    note: 'Any 5 consecutive numbers, 1 suit',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (let n = 1; n <= 5; n++) {
          res.push({
            handId: 'run-1',
            label: `Run ${n}–${n + 4} in ${suitName(s)}`,
            groups: [
              grp(suitTileCode(s, n), 2),
              grp(suitTileCode(s, n + 1), 3),
              grp(suitTileCode(s, n + 2), 4),
              grp(suitTileCode(s, n + 3), 3),
              grp(suitTileCode(s, n + 4), 2),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'run-2',
    section: 'Consecutive Run',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '1111', color: 'blue' },
      { text: '2222', color: 'blue' },
      { text: '3333', color: 'blue' },
    ],
    note: 'Any 3 consecutive numbers, 1 suit',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (let n = 1; n <= 7; n++) {
          res.push({
            handId: 'run-2',
            label: `FF + ${n}-${n + 1}-${n + 2} in ${suitName(s)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s, n), 4),
              grp(suitTileCode(s, n + 1), 4),
              grp(suitTileCode(s, n + 2), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'run-3',
    section: 'Consecutive Run',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '1111', color: 'blue' },
      { text: '2222', color: 'green' },
      { text: '3333', color: 'red' },
    ],
    note: 'Any 3 consecutive numbers, 3 suits',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 7; n++) {
        for (const [s1, s2, s3] of suitPerms3()) {
          res.push({
            handId: 'run-3',
            label: `${n} ${suitName(s1)}, ${n + 1} ${suitName(s2)}, ${n + 2} ${suitName(s3)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s1, n), 4),
              grp(suitTileCode(s2, n + 1), 4),
              grp(suitTileCode(s3, n + 2), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'run-4',
    section: 'Consecutive Run',
    tokens: [
      { text: '111', color: 'blue' },
      { text: '222', color: 'blue' },
      { text: '3333', color: 'blue' },
      { text: 'DDDD', color: 'blue' },
    ],
    note: 'Any 3 consecutive numbers + matching Dragon',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (let n = 1; n <= 7; n++) {
          res.push({
            handId: 'run-4',
            label: `${n}-${n + 1}-${n + 2} + Dragon in ${suitName(s)}`,
            groups: [
              grp(suitTileCode(s, n), 3),
              grp(suitTileCode(s, n + 1), 3),
              grp(suitTileCode(s, n + 2), 4),
              grp(dragonCodeForSuit(s), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'run-5',
    section: 'Consecutive Run',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '111', color: 'blue' },
      { text: '222', color: 'blue' },
      { text: '333', color: 'green' },
      { text: '444', color: 'green' },
    ],
    note: 'Any 4 consecutive numbers, 2 suits',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (let n = 1; n <= 6; n++) {
        for (const [s1, s2] of suitPerms2()) {
          res.push({
            handId: 'run-5',
            label: `${n}-${n + 1} ${suitName(s1)}, ${n + 2}-${n + 3} ${suitName(s2)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s1, n), 3),
              grp(suitTileCode(s1, n + 1), 3),
              grp(suitTileCode(s2, n + 2), 3),
              grp(suitTileCode(s2, n + 3), 3),
            ],
          });
        }
      }
      return res;
    },
  },

  // ===================== 13579 =====================
  {
    id: '13579-1',
    section: '13579',
    tokens: [
      { text: '111', color: 'blue' },
      { text: '3333', color: 'blue' },
      { text: '555', color: 'blue' },
      { text: '7777', color: 'blue' },
    ],
    note: 'Any 1 suit (1-3-5-7 or 3-5-7-9)',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (const nums of [
          [1, 3, 5, 7],
          [3, 5, 7, 9],
        ]) {
          res.push({
            handId: '13579-1',
            label: `${nums.join('-')} in ${suitName(s)}`,
            groups: [
              grp(suitTileCode(s, nums[0]), 3),
              grp(suitTileCode(s, nums[1]), 4),
              grp(suitTileCode(s, nums[2]), 3),
              grp(suitTileCode(s, nums[3]), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: '13579-2',
    section: '13579',
    tokens: [
      { text: '11', color: 'blue' },
      { text: '333', color: 'blue' },
      { text: '5555', color: 'blue' },
      { text: '777', color: 'blue' },
      { text: '99', color: 'blue' },
    ],
    note: 'Any 1 suit',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms1().map(([s]) => ({
        handId: '13579-2',
        label: `1-3-5-7-9 in ${suitName(s)}`,
        groups: [
          grp(suitTileCode(s, 1), 2),
          grp(suitTileCode(s, 3), 3),
          grp(suitTileCode(s, 5), 4),
          grp(suitTileCode(s, 7), 3),
          grp(suitTileCode(s, 9), 2),
        ],
      })),
  },
  {
    id: '13579-3',
    section: '13579',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '1111', color: 'blue' },
      { text: '3333', color: 'green' },
      { text: '5555', color: 'red' },
    ],
    note: 'Any 3 suits (1-3-5 or 5-7-9)',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [a, b, c] of [
        [1, 3, 5],
        [5, 7, 9],
      ]) {
        for (const [s1, s2, s3] of suitPerms3()) {
          res.push({
            handId: '13579-3',
            label: `${a} ${suitName(s1)}, ${b} ${suitName(s2)}, ${c} ${suitName(s3)}`,
            groups: [
              grp('flower', 2),
              grp(suitTileCode(s1, a), 4),
              grp(suitTileCode(s2, b), 4),
              grp(suitTileCode(s3, c), 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: '13579-4',
    section: '13579',
    tokens: [
      { text: '111', color: 'blue' },
      { text: '333', color: 'blue' },
      { text: '5555', color: 'blue' },
      { text: 'DDDD', color: 'blue' },
    ],
    note: '1-3-5 or 5-7-9 in 1 suit + matching Dragon',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (const [a, b, c] of [
          [1, 3, 5],
          [5, 7, 9],
        ]) {
          res.push({
            handId: '13579-4',
            label: `${a}-${b}-${c} + Dragon in ${suitName(s)}`,
            groups: [
              grp(suitTileCode(s, a), 3),
              grp(suitTileCode(s, b), 3),
              grp(suitTileCode(s, c), 4),
              grp(dragonCodeForSuit(s), 4),
            ],
          });
        }
      }
      return res;
    },
  },

  // ===================== WINDS - DRAGONS =====================
  {
    id: 'wd-1',
    section: 'Winds - Dragons',
    tokens: [
      { text: 'NNN', color: 'ink' },
      { text: 'EEEE', color: 'ink' },
      { text: 'WWWW', color: 'ink' },
      { text: 'SSS', color: 'ink' },
    ],
    note: 'All 4 Winds (N/S Pungs, E/W Kongs)',
    concealed: false,
    points: 25,
    buildTargets: () => [
      {
        handId: 'wd-1',
        label: 'NNN EEEE WWWW SSS',
        groups: [
          grp('wind-N', 3),
          grp('wind-E', 4),
          grp('wind-W', 4),
          grp('wind-S', 3),
        ],
      },
      {
        handId: 'wd-1',
        label: 'NNNN EEE WWW SSSS',
        groups: [
          grp('wind-N', 4),
          grp('wind-E', 3),
          grp('wind-W', 3),
          grp('wind-S', 4),
        ],
      },
    ],
  },
  {
    id: 'wd-2',
    section: 'Winds - Dragons',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: 'NNNN', color: 'ink' },
      { text: 'SSSS', color: 'ink' },
      { text: 'DDDD', color: 'green' },
    ],
    note: 'N & S (or E & W) + any Dragon Kong',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [w1, w2] of [
        ['N', 'S'],
        ['E', 'W'],
      ]) {
        for (const d of DRAGONS) {
          res.push({
            handId: 'wd-2',
            label: `FF + ${w1}/${w2} Winds + ${dragonName(d)} Dragon`,
            groups: [
              grp('flower', 2),
              grp(`wind-${w1}`, 4),
              grp(`wind-${w2}`, 4),
              grp(`dragon-${d}`, 4),
            ],
          });
        }
      }
      return res;
    },
  },
  {
    id: 'wd-3',
    section: 'Winds - Dragons',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: 'NEWS', color: 'ink' },
      { text: 'DDDD', color: 'green' },
      { text: 'DDDD', color: 'red' },
    ],
    note: '1 of each Wind (no Jokers in NEWS!) + any 2 Dragon Kongs',
    concealed: false,
    points: 25,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      const pairs: [DragonValue, DragonValue][] = [
        ['red', 'green'],
        ['red', 'soap'],
        ['green', 'soap'],
      ];
      for (const [d1, d2] of pairs) {
        res.push({
          handId: 'wd-3',
          label: `FF + NEWS + ${dragonName(d1)} & ${dragonName(d2)} Dragons`,
          groups: [
            grp('flower', 2),
            grp('wind-N', 1),
            grp('wind-E', 1),
            grp('wind-W', 1),
            grp('wind-S', 1),
            grp(`dragon-${d1}`, 4),
            grp(`dragon-${d2}`, 4),
          ],
        });
      }
      return res;
    },
  },

  // ===================== 369 =====================
  {
    id: '369-1',
    section: '369',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '3333', color: 'blue' },
      { text: '6666', color: 'green' },
      { text: '9999', color: 'red' },
    ],
    note: 'Any 3 suits',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms3().map(([s1, s2, s3]) => ({
        handId: '369-1',
        label: `3s ${suitName(s1)}, 6s ${suitName(s2)}, 9s ${suitName(s3)}`,
        groups: [
          grp('flower', 2),
          grp(suitTileCode(s1, 3), 4),
          grp(suitTileCode(s2, 6), 4),
          grp(suitTileCode(s3, 9), 4),
        ],
      })),
  },
  {
    id: '369-2',
    section: '369',
    tokens: [
      { text: '333', color: 'blue' },
      { text: '666', color: 'blue' },
      { text: '9999', color: 'blue' },
      { text: 'DDDD', color: 'blue' },
    ],
    note: 'Any 1 suit + matching Dragon',
    concealed: false,
    points: 25,
    buildTargets: () =>
      suitPerms1().map(([s]) => ({
        handId: '369-2',
        label: `3-6-9 + Dragon in ${suitName(s)}`,
        groups: [
          grp(suitTileCode(s, 3), 3),
          grp(suitTileCode(s, 6), 3),
          grp(suitTileCode(s, 9), 4),
          grp(dragonCodeForSuit(s), 4),
        ],
      })),
  },

  // ===================== SINGLES AND PAIRS =====================
  {
    id: 'sp-1',
    section: 'Singles and Pairs',
    tokens: [
      { text: 'FF', color: 'rose' },
      { text: '22', color: 'blue' },
      { text: '44', color: 'blue' },
      { text: '66', color: 'blue' },
      { text: '88', color: 'blue' },
      { text: 'NN', color: 'ink' },
      { text: 'SS', color: 'ink' },
    ],
    note: 'Concealed — NO Jokers allowed!',
    concealed: true,
    noJokers: true,
    points: 50,
    buildTargets: () =>
      suitPerms1().map(([s]) => ({
        handId: 'sp-1',
        label: `FF + 2-4-6-8 pairs in ${suitName(s)} + NN/SS`,
        groups: [
          grp('flower', 2, true),
          grp(suitTileCode(s, 2), 2, true),
          grp(suitTileCode(s, 4), 2, true),
          grp(suitTileCode(s, 6), 2, true),
          grp(suitTileCode(s, 8), 2, true),
          grp('wind-N', 2, true),
          grp('wind-S', 2, true),
        ],
      })),
  },
  {
    id: 'sp-2',
    section: 'Singles and Pairs',
    tokens: [
      { text: '11', color: 'blue' },
      { text: '22', color: 'blue' },
      { text: '33', color: 'blue' },
      { text: '44', color: 'blue' },
      { text: '55', color: 'blue' },
      { text: '66', color: 'blue' },
      { text: '77', color: 'blue' },
    ],
    note: 'Any 7 consecutive pairs, 1 suit — Concealed, NO Jokers!',
    concealed: true,
    noJokers: true,
    points: 50,
    buildTargets: () => {
      const res: ConcreteTarget[] = [];
      for (const [s] of suitPerms1()) {
        for (let start = 1; start <= 3; start++) {
          res.push({
            handId: 'sp-2',
            label: `7 consecutive pairs (${start}–${start + 6}) in ${suitName(s)}`,
            groups: Array.from({ length: 7 }, (_, i) =>
              grp(suitTileCode(s, start + i), 2, true)
            ),
          });
        }
      }
      return res;
    },
  },
];

// Precompute all concrete targets once for lightning-fast evaluation
export interface CompiledHand {
  hand: CardHand;
  targets: ConcreteTarget[];
}

export const COMPILED_CARD: CompiledHand[] = PRACTICE_CARD.map((hand) => ({
  hand,
  targets: hand.buildTargets(),
}));

export function getCardHandById(id: string): CardHand | undefined {
  return PRACTICE_CARD.find((h) => h.id === id);
}

export function formatHandTokensText(hand: CardHand): string {
  return hand.tokens.map((t) => t.text).join(' ');
}
