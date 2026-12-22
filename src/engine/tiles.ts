// Authentic 152-tile American Mah Jongg tile definitions and helpers

export type Suit = 'dot' | 'bam' | 'crak';
export type WindValue = 'N' | 'E' | 'W' | 'S';
export type DragonValue = 'red' | 'green' | 'soap';

export type TileKind = Suit | 'wind' | 'dragon' | 'flower' | 'joker';

/**
 * Canonical tile code used for matching hands:
 * - Suits: 'dot-1'..'dot-9', 'bam-1'..'bam-9', 'crak-1'..'crak-9'
 * - Winds: 'wind-N', 'wind-E', 'wind-W', 'wind-S'
 * - Dragons: 'dragon-red', 'dragon-green', 'dragon-soap'
 * - Flowers: 'flower' (all 8 interchangeable in American Mah Jongg)
 * - Jokers: 'joker' (all 8 wildcards for melds of 3+ tiles)
 */
export type TileCode = string;

export interface Tile {
  id: string;        // Unique instance id (e.g. 'dot-1#0')
  code: TileCode;    // Canonical code (e.g. 'dot-1')
  kind: TileKind;
  number?: number;   // 1..9 for suits
  wind?: WindValue;
  dragon?: DragonValue;
  flowerVariant?: number; // 1..8 subtle visual charm
}

export const SUITS: Suit[] = ['dot', 'bam', 'crak'];
export const WINDS: WindValue[] = ['N', 'E', 'W', 'S'];
export const DRAGONS: DragonValue[] = ['red', 'green', 'soap'];

/** In American Mah Jongg, each Dragon pairs with one suit:
 *  Red Dragon <-> Craks
 *  Green Dragon <-> Bams
 *  White Dragon (Soap) <-> Dots (and also plays as 0 in Year hands!)
 */
export const SUIT_TO_DRAGON: Record<Suit, DragonValue> = {
  crak: 'red',
  bam: 'green',
  dot: 'soap',
};

export const DRAGON_TO_SUIT: Record<DragonValue, Suit> = {
  red: 'crak',
  green: 'bam',
  soap: 'dot',
};

export function dragonCodeForSuit(suit: Suit): TileCode {
  return `dragon-${SUIT_TO_DRAGON[suit]}`;
}

export function suitTileCode(suit: Suit, num: number): TileCode {
  return `${suit}-${num}`;
}

export function createFullDeck(): Tile[] {
  const deck: Tile[] = [];

  for (const suit of SUITS) {
    for (let num = 1; num <= 9; num++) {
      for (let copy = 0; copy < 4; copy++) {
        const code = `${suit}-${num}`;
        deck.push({
          id: `${code}#${copy}`,
          code,
          kind: suit,
          number: num,
        });
      }
    }
  }

  for (const wind of WINDS) {
    for (let copy = 0; copy < 4; copy++) {
      const code = `wind-${wind}`;
      deck.push({
        id: `${code}#${copy}`,
        code,
        kind: 'wind',
        wind,
      });
    }
  }

  for (const dragon of DRAGONS) {
    for (let copy = 0; copy < 4; copy++) {
      const code = `dragon-${dragon}`;
      deck.push({
        id: `${code}#${copy}`,
        code,
        kind: 'dragon',
        dragon,
      });
    }
  }

  for (let i = 0; i < 8; i++) {
    deck.push({
      id: `flower#${i}`,
      code: 'flower',
      kind: 'flower',
      flowerVariant: (i % 4) + 1,
    });
  }

  for (let i = 0; i < 8; i++) {
    deck.push({
      id: `joker#${i}`,
      code: 'joker',
      kind: 'joker',
    });
  }

  return deck; // Exactly 152 tiles
}

/** Make a standalone display tile from a TileCode (for lessons, puzzles, previews) */
export function makeTileFromCode(code: TileCode, idSuffix = '0'): Tile {
  if (code === 'joker') {
    return { id: `joker#${idSuffix}`, code: 'joker', kind: 'joker' };
  }
  if (code === 'flower') {
    const v = (parseInt(idSuffix, 10) || 0) % 4 + 1;
    return { id: `flower#${idSuffix}`, code: 'flower', kind: 'flower', flowerVariant: v };
  }
  if (code.startsWith('wind-')) {
    const w = code.slice(5) as WindValue;
    return { id: `${code}#${idSuffix}`, code, kind: 'wind', wind: w };
  }
  if (code.startsWith('dragon-')) {
    const d = code.slice(7) as DragonValue;
    return { id: `${code}#${idSuffix}`, code, kind: 'dragon', dragon: d };
  }
  const [suit, numStr] = code.split('-') as [Suit, string];
  return {
    id: `${code}#${idSuffix}`,
    code,
    kind: suit,
    number: parseInt(numStr, 10),
  };
}

export function makeTilesFromCodes(codes: TileCode[]): Tile[] {
  const counts: Record<string, number> = {};
  return codes.map((code) => {
    const idx = counts[code] || 0;
    counts[code] = idx + 1;
    return makeTileFromCode(code, String(idx));
  });
}

/** Deterministic PRNG (Mulberry32) for Daily Deals and reproducible lessons */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleTiles(tiles: Tile[], rng: () => number = Math.random): Tile[] {
  const arr = [...tiles];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const SUIT_ORDER: Record<TileKind, number> = {
  flower: 0,
  dot: 1,
  bam: 2,
  crak: 3,
  wind: 4,
  dragon: 5,
  joker: 6,
};

const WIND_ORDER: Record<WindValue, number> = { N: 1, E: 2, W: 3, S: 4 };
const DRAGON_ORDER: Record<DragonValue, number> = { soap: 1, green: 2, red: 3 };

export function sortTilesBySuit(tiles: Tile[]): Tile[] {
  return [...tiles].sort((a, b) => {
    const ko = SUIT_ORDER[a.kind] - SUIT_ORDER[b.kind];
    if (ko !== 0) return ko;
    if (a.number !== undefined && b.number !== undefined) {
      if (a.number !== b.number) return a.number - b.number;
    }
    if (a.wind && b.wind) return WIND_ORDER[a.wind] - WIND_ORDER[b.wind];
    if (a.dragon && b.dragon) return DRAGON_ORDER[a.dragon] - DRAGON_ORDER[b.dragon];
    return a.id.localeCompare(b.id);
  });
}

export function sortTilesByNumber(tiles: Tile[]): Tile[] {
  return [...tiles].sort((a, b) => {
    const aIsNum = a.number !== undefined;
    const bIsNum = b.number !== undefined;
    if (a.kind === 'flower' && b.kind !== 'flower') return -1;
    if (b.kind === 'flower' && a.kind !== 'flower') return 1;
    if (a.kind === 'joker' && b.kind !== 'joker') return 1;
    if (b.kind === 'joker' && a.kind !== 'joker') return -1;
    if (aIsNum && bIsNum) {
      if (a.number! !== b.number!) return a.number! - b.number!;
      return SUIT_ORDER[a.kind] - SUIT_ORDER[b.kind];
    }
    if (aIsNum && !bIsNum) return -1;
    if (!aIsNum && bIsNum) return 1;
    return sortTilesBySuit([a, b])[0].id === a.id ? -1 : 1;
  });
}

export function tileDisplayName(code: TileCode): string {
  if (code === 'joker') return 'Joker';
  if (code === 'flower') return 'Flower';
  if (code === 'wind-N') return 'North Wind';
  if (code === 'wind-E') return 'East Wind';
  if (code === 'wind-W') return 'West Wind';
  if (code === 'wind-S') return 'South Wind';
  if (code === 'dragon-red') return 'Red Dragon';
  if (code === 'dragon-green') return 'Green Dragon';
  if (code === 'dragon-soap') return 'Soap (White Dragon)';
  const [suit, num] = code.split('-');
  const suitLabel = suit === 'dot' ? 'Dot' : suit === 'bam' ? 'Bam' : 'Crak';
  return `${num} ${suitLabel}`;
}

export function tileShortName(code: TileCode): string {
  if (code === 'joker') return 'Joker';
  if (code === 'flower') return 'Flower';
  if (code.startsWith('wind-')) return code.slice(5);
  if (code === 'dragon-red') return 'Red Dr.';
  if (code === 'dragon-green') return 'Green Dr.';
  if (code === 'dragon-soap') return 'Soap';
  const [suit, num] = code.split('-');
  const suitLabel = suit === 'dot' ? 'Dot' : suit === 'bam' ? 'Bam' : 'Crak';
  return `${num} ${suitLabel}`;
}

export function tileCountInDeck(code: TileCode): number {
  if (code === 'flower' || code === 'joker') return 8;
  return 4;
}
