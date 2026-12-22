import {
  CardHand,
  COMPILED_CARD,
  ConcreteGroup,
  ConcreteTarget,
  formatHandTokensText,
} from './card';
import {
  Tile,
  TileCode,
  tileCountInDeck,
  tileDisplayName,
  tileShortName,
} from './tiles';

export interface ExposedMeld {
  id: string;
  code: TileCode; // The natural tile this meld represents (e.g. 'dot-4')
  tiles: Tile[];  // Actual tiles (natural + optional Jokers), length 3..6
}

export interface HandMatch {
  hand: CardHand;
  target: ConcreteTarget;
  matchedCount: number;     // 0..14
  tilesNeeded: number;      // 14 - matchedCount
  jokersUsed: number;
  isDead: boolean;          // True if a required no-joker tile is impossible given visible discards
  deadReason?: string;
  neededCodes: TileCode[];  // Specific tiles still needed (may repeat if multiple needed)
  keptTileIds: Set<string>; // Which concealed tiles belong to this hand
  surplusTileIds: string[]; // Which concealed tiles do NOT belong to this hand
  score: number;            // Higher = closer & more viable
}

export interface CharlestonAdvice {
  passTileIds: string[];
  headline: string;
  explanation: string;
  topMatch: HandMatch | null;
}

export interface DiscardAdvice {
  recommendedTileId: string;
  recommendedCode: TileCode;
  headline: string;
  explanation: string;
  topMatch: HandMatch | null;
  dangerMap: Record<string, DiscardDanger>; // keyed by tile.code
}

export interface DiscardDanger {
  level: 'safe' | 'caution' | 'risky';
  reason: string;
}

export interface CallOption {
  kind: 'mahjongg' | 'exposure';
  hand: CardHand;
  target: ConcreteTarget;
  groupCode: TileCode;
  groupCount: number;
  tilesFromHand: Tile[]; // Tiles from player's concealed rack to pair with the discard
  resultingTilesNeeded: number;
  description: string;
}

export interface JokerExchangeOption {
  ownerSeatIndex: number;
  ownerName: string;
  meldId: string;
  naturalTile: Tile;
  jokerTile: Tile;
  meldCode: TileCode;
}

/** Count occurrences of each TileCode in a list of tiles */
export function countCodes(tiles: Tile[]): Record<TileCode, number> {
  const map: Record<TileCode, number> = {};
  for (const t of tiles) {
    map[t.code] = (map[t.code] || 0) + 1;
  }
  return map;
}

/** Evaluate a single ConcreteTarget against concealed tiles, exposures, and visible dead tiles */
export function evaluateTarget(
  hand: CardHand,
  target: ConcreteTarget,
  concealed: Tile[],
  exposures: ExposedMeld[],
  deadCounts: Record<TileCode, number> = {}
): HandMatch | null {
  // Rule 1: Concealed hands cannot have any exposures
  if (hand.concealed && exposures.length > 0) {
    return null;
  }

  // Rule 2: Every exposed meld must match an available group in the target
  const remainingGroups: ConcreteGroup[] = [...target.groups];
  let exposedMatched = 0;

  for (const meld of exposures) {
    const idx = remainingGroups.findIndex(
      (g) => g.code === meld.code && g.count === meld.tiles.length && g.allowJokers
    );
    if (idx === -1) return null; // Exposure incompatible with this target!
    remainingGroups.splice(idx, 1);
    exposedMatched += meld.tiles.length;
  }

  // Partition concealed tiles by code
  const tilesByCode: Record<TileCode, Tile[]> = {};
  const jokers: Tile[] = [];
  for (const t of concealed) {
    if (t.code === 'joker') {
      jokers.push(t);
    } else {
      if (!tilesByCode[t.code]) tilesByCode[t.code] = [];
      tilesByCode[t.code].push(t);
    }
  }

  const keptTileIds = new Set<string>();
  const neededCodes: TileCode[] = [];
  let naturalMatched = 0;
  let jokersUsed = 0;
  let isDead = false;
  let deadReason: string | undefined;

  // First pass: assign natural tiles to all remaining groups
  // (Process no-joker groups first so naturals aren't accidentally stolen)
  const sortedGroups = [...remainingGroups].sort(
    (a, b) => Number(a.allowJokers) - Number(b.allowJokers)
  );

  const groupDeficits: { group: ConcreteGroup; missing: number }[] = [];

  for (const group of sortedGroups) {
    const pool = tilesByCode[group.code] || [];
    const take = Math.min(pool.length, group.count);
    for (let i = 0; i < take; i++) {
      keptTileIds.add(pool[i].id);
    }
    // Remove taken tiles from pool so duplicate codes (if any) don't double-count
    tilesByCode[group.code] = pool.slice(take);
    naturalMatched += take;
    const missing = group.count - take;
    if (missing > 0) {
      groupDeficits.push({ group, missing });
    }
  }

  // Second pass: assign Jokers ONLY to groups where allowJokers === true (count >= 3)
  let jokerIdx = 0;
  for (const item of groupDeficits) {
    let stillMissing = item.missing;
    if (item.group.allowJokers && jokerIdx < jokers.length) {
      const useJokers = Math.min(stillMissing, jokers.length - jokerIdx);
      for (let i = 0; i < useJokers; i++) {
        keptTileIds.add(jokers[jokerIdx++].id);
      }
      jokersUsed += useJokers;
      stillMissing -= useJokers;
    }

    if (stillMissing > 0) {
      for (let i = 0; i < stillMissing; i++) {
        neededCodes.push(item.group.code);
      }
      // Check if impossible because too many copies are already dead on table
      const totalInDeck = tileCountInDeck(item.group.code);
      const visibleDead = deadCounts[item.group.code] || 0;
      const alreadyHeld = item.group.count - item.missing;
      const maxRemainingLive = Math.max(0, totalInDeck - visibleDead - alreadyHeld);
      if (!item.group.allowJokers && stillMissing > maxRemainingLive) {
        isDead = true;
        deadReason = `${tileDisplayName(item.group.code)} is dead on the table`;
      }
    }
  }

  const matchedCount = exposedMatched + naturalMatched + jokersUsed;
  const tilesNeeded = 14 - matchedCount;
  const surplusTileIds = concealed
    .filter((t) => !keptTileIds.has(t.id))
    .map((t) => t.id);

  // Viability score for ranking hands
  // Prioritize: fewest tilesNeeded, not dead, natural matches over pure joker reliance, exposed flexibility
  let score = matchedCount * 100 - tilesNeeded * 45;
  if (isDead) score -= 500;
  if (!hand.concealed) score += 12; // Slightly easier for learners than concealed hands
  if (hand.section === 'Quints' && jokers.length < 2 && exposures.length === 0) {
    score -= 60; // Don't steer beginners into Quints without Jokers
  }
  // Small tie-breaker for higher natural count
  score += naturalMatched * 3;
  // Slightly penalize needing rare singles/pairs that are mostly dead
  for (const code of neededCodes) {
    const dead = deadCounts[code] || 0;
    if (dead >= 3) score -= 28;
    else if (dead === 2) score -= 10;
  }

  return {
    hand,
    target,
    matchedCount,
    tilesNeeded,
    jokersUsed,
    isDead,
    deadReason,
    neededCodes,
    keptTileIds,
    surplusTileIds,
    score,
  };
}

/** Find the best matching hands across the entire Practice Card (one best target per CardHand) */
export function evaluateAllHands(
  concealed: Tile[],
  exposures: ExposedMeld[] = [],
  deadCounts: Record<TileCode, number> = {},
  limit = 10
): HandMatch[] {
  const bestPerHand: HandMatch[] = [];

  for (const compiled of COMPILED_CARD) {
    let best: HandMatch | null = null;
    for (const target of compiled.targets) {
      const m = evaluateTarget(compiled.hand, target, concealed, exposures, deadCounts);
      if (!m) continue;
      if (!best || m.score > best.score) {
        best = m;
      }
    }
    if (best) bestPerHand.push(best);
  }

  bestPerHand.sort((a, b) => {
    if (a.isDead !== b.isDead) return a.isDead ? 1 : -1;
    if (a.tilesNeeded !== b.tilesNeeded) return a.tilesNeeded - b.tilesNeeded;
    return b.score - a.score;
  });

  return bestPerHand.slice(0, limit);
}

/** Check if the player's current 14-tile hand is a valid Mah Jongg! */
export function checkMahJongg(
  concealed: Tile[],
  exposures: ExposedMeld[] = []
): HandMatch | null {
  const total = concealed.length + exposures.reduce((s, m) => s + m.tiles.length, 0);
  if (total !== 14) return null;

  for (const compiled of COMPILED_CARD) {
    for (const target of compiled.targets) {
      const m = evaluateTarget(compiled.hand, target, concealed, exposures);
      if (m && m.tilesNeeded === 0) {
        return m;
      }
    }
  }
  return null;
}

/** Recommend 3 tiles to pass in the Charleston (NEVER passes Jokers!) */
export function recommendCharlestonPass(
  hand: Tile[],
  countToPass = 3
): CharlestonAdvice {
  const topMatches = evaluateAllHands(hand, [], {}, 5);
  const top = topMatches[0] || null;
  const codeFreq = countCodes(hand);

  // Score each non-joker tile by how valuable it is across our top 4 hands
  const scored = hand
    .filter((t) => t.code !== 'joker') // GOLDEN RULE: Never pass a Joker!
    .map((tile) => {
      let keepScore = 0;

      topMatches.slice(0, 4).forEach((m, idx) => {
        const weight = idx === 0 ? 50 : idx === 1 ? 26 : idx === 2 ? 14 : 8;
        if (m.keptTileIds.has(tile.id)) {
          keepScore += weight;
        }
      });

      // Flowers are super versatile across almost half the Card
      if (tile.code === 'flower') keepScore += 18;
      // Pairs and Pungs are gold during Charleston
      const freq = codeFreq[tile.code] || 1;
      if (freq >= 3) keepScore += 35;
      else if (freq === 2) keepScore += 16;

      // Single lonely Winds (when not playing Winds) are classic safe passes
      if (tile.kind === 'wind' && freq === 1) keepScore -= 8;

      return { tile, keepScore };
    });

  scored.sort((a, b) => a.keepScore - b.keepScore);
  const chosen = scored.slice(0, countToPass).map((s) => s.tile);

  const chosenNames = chosen.map((t) => tileShortName(t.code)).join(', ');
  let headline = `Consider passing ${chosenNames}`;
  let explanation = top
    ? `Your strongest start is ${top.hand.section} (${formatHandTokensText(top.hand)} — ${top.matchedCount}/14 matched). Passing ${chosenNames} keeps your core tiles intact while protecting any Jokers and pairs.`
    : `Passing ${chosenNames} clears out isolated singles so you can build stronger clusters.`;

  if (hand.some((t) => t.code === 'joker')) {
    explanation += ' Remember: never pass a Joker!';
  }

  return {
    passTileIds: chosen.map((t) => t.id),
    headline,
    explanation,
    topMatch: top,
  };
}

/** Evaluate how risky each tile code is to discard based on opponents' exposures & dead pool */
export function buildDangerMap(
  discardPool: Tile[],
  opponentExposures: { name: string; exposures: ExposedMeld[] }[]
): Record<TileCode, DiscardDanger> {
  const map: Record<TileCode, DiscardDanger> = {};
  const dead = countCodes(discardPool);

  // Track suits and numbers opponents have exposed
  const exposedSuits = new Map<string, string[]>(); // suit -> opponent names
  const exposedNumbers = new Map<number, string[]>();
  const exposedWinds: string[] = [];
  const exposedDragons: string[] = [];

  for (const opp of opponentExposures) {
    for (const meld of opp.exposures) {
      if (meld.code.startsWith('wind-')) {
        exposedWinds.push(opp.name);
      } else if (meld.code.startsWith('dragon-')) {
        exposedDragons.push(opp.name);
      } else if (meld.code.includes('-')) {
        const [suit, numStr] = meld.code.split('-');
        const num = parseInt(numStr, 10);
        exposedSuits.set(suit, [...(exposedSuits.get(suit) || []), opp.name]);
        exposedNumbers.set(num, [...(exposedNumbers.get(num) || []), opp.name]);
      }
    }
  }

  const allCodes: TileCode[] = [
    'flower',
    'joker',
    'wind-N',
    'wind-E',
    'wind-W',
    'wind-S',
    'dragon-red',
    'dragon-green',
    'dragon-soap',
  ];
  for (const s of ['dot', 'bam', 'crak']) {
    for (let n = 1; n <= 9; n++) allCodes.push(`${s}-${n}`);
  }

  for (const code of allCodes) {
    if (code === 'joker') {
      map[code] = {
        level: 'risky',
        reason: 'Never discard a Joker — it is your most powerful wildcard!',
      };
      continue;
    }

    const deadCount = dead[code] || 0;
    if (deadCount >= 2) {
      map[code] = {
        level: 'safe',
        reason: `${deadCount} already discarded — very unlikely to help an opponent.`,
      };
      continue;
    }

    if (code.startsWith('wind-') && exposedWinds.length > 0) {
      map[code] = {
        level: 'risky',
        reason: `${exposedWinds[0]} has exposed Winds — throwing another Wind could feed them!`,
      };
      continue;
    }

    if (code.startsWith('dragon-') && exposedDragons.length > 0) {
      map[code] = {
        level: 'caution',
        reason: `${exposedDragons[0]} has exposed Dragons — watch out!`,
      };
      continue;
    }

    if (code.includes('-')) {
      const [suit, numStr] = code.split('-');
      const num = parseInt(numStr, 10);
      const suitOpps = exposedSuits.get(suit) || [];
      const numOpps = exposedNumbers.get(num) || [];

      if (suitOpps.length > 0 && numOpps.length > 0) {
        map[code] = {
          level: 'risky',
          reason: `${suitOpps[0]} has exposed tiles in this exact suit/number neighborhood.`,
        };
        continue;
      }
      if (suitOpps.length > 0 && opponentExposures.some((o) => o.exposures.length >= 2)) {
        map[code] = {
          level: 'caution',
          reason: `${suitOpps[0]} already has multiple exposures and is collecting ${suit.toUpperCase()}s.`,
        };
        continue;
      }
    }

    map[code] = {
      level: 'safe',
      reason: 'Looks reasonably safe based on the table.',
    };
  }

  return map;
}

/** Recommend the best single tile to discard from a 14-tile (or concealed) rack */
export function recommendDiscard(
  concealed: Tile[],
  exposures: ExposedMeld[],
  discardPool: Tile[],
  opponentExposures: { name: string; exposures: ExposedMeld[] }[],
  pinnedHandId?: string | null
): DiscardAdvice {
  const allDead = countCodes([
    ...discardPool,
    ...opponentExposures.flatMap((o) => o.exposures.flatMap((m) => m.tiles)),
  ]);
  const topMatches = evaluateAllHands(concealed, exposures, allDead, 5);
  const pinned = pinnedHandId
    ? topMatches.find((m) => m.hand.id === pinnedHandId)
    : undefined;
  const primary = pinned || topMatches[0] || null;
  const dangerMap = buildDangerMap(discardPool, opponentExposures);

  // Score each candidate discard (lower keepValue = better to discard)
  let bestTile = concealed[0];
  let lowestKeepValue = Infinity;

  for (const tile of concealed) {
    let keepValue = 0;

    if (tile.code === 'joker') {
      keepValue += 10000; // NEVER discard a Joker
    }

    // Check contribution to primary hand & backup hands
    if (primary && primary.keptTileIds.has(tile.id)) {
      keepValue += 120;
    }
    topMatches.slice(0, 3).forEach((m, i) => {
      if (m.keptTileIds.has(tile.id)) {
        keepValue += i === 0 ? 60 : i === 1 ? 25 : 12;
      }
    });

    // Prefer discarding tiles that are already safer on the table
    const danger = dangerMap[tile.code];
    if (danger?.level === 'risky') keepValue += 32;
    else if (danger?.level === 'caution') keepValue += 12;
    else if ((allDead[tile.code] || 0) >= 2) keepValue -= 10;

    if (tile.code === 'flower') keepValue += 8;

    if (keepValue < lowestKeepValue) {
      lowestKeepValue = keepValue;
      bestTile = tile;
    }
  }

  const name = tileDisplayName(bestTile.code);
  const danger = dangerMap[bestTile.code];
  let headline = `Discard ${name}`;
  let explanation = '';

  if (primary) {
    const tokens = formatHandTokensText(primary.hand);
    if (!primary.keptTileIds.has(bestTile.id)) {
      explanation = `${name} doesn't fit your top hand (${primary.hand.section}: ${tokens}, ${primary.matchedCount}/14 matched).`;
    } else {
      explanation = `Tough call — ${name} is your most expendable tile while keeping ${primary.hand.section} (${tokens}) alive.`;
    }
    if (danger?.level === 'safe' && (allDead[bestTile.code] || 0) >= 1) {
      explanation += ` Bonus: ${tileShortName(bestTile.code)} has already appeared in the discards, so it's safer to let go.`;
    }
  } else {
    explanation = `${name} is the least connected tile on your rack right now.`;
  }

  return {
    recommendedTileId: bestTile.id,
    recommendedCode: bestTile.code,
    headline,
    explanation,
    topMatch: primary,
    dangerMap,
  };
}

/** Check if the user's chosen discard looks like a classic blunder (for Gentle Nudge mode) */
export function checkDiscardNudge(
  chosenTile: Tile,
  concealed: Tile[],
  exposures: ExposedMeld[],
  discardPool: Tile[],
  opponentExposures: { name: string; exposures: ExposedMeld[] }[],
  pinnedHandId?: string | null
): { shouldNudge: boolean; message: string } {
  if (chosenTile.code === 'joker') {
    return {
      shouldNudge: true,
      message:
        'Hold on! That is a Joker — your golden wildcard. Players almost never discard a Joker unless they have zero choice. Sure you want to throw it?',
    };
  }

  const advice = recommendDiscard(
    concealed,
    exposures,
    discardPool,
    opponentExposures,
    pinnedHandId
  );

  // If the chosen tile IS part of their #1 hand while they have surplus tiles to throw instead
  if (
    advice.topMatch &&
    advice.topMatch.matchedCount >= 8 &&
    advice.topMatch.keptTileIds.has(chosenTile.id) &&
    advice.topMatch.surplusTileIds.length > 0
  ) {
    return {
      shouldNudge: true,
      message: `Wait a second — ${tileDisplayName(chosenTile.code)} is part of your closest hand (${advice.topMatch.hand.section}: ${formatHandTokensText(advice.topMatch.hand)}). You have ${tileDisplayName(advice.recommendedCode)} available to discard instead!`,
    };
  }

  // If throwing a risky tile late when an opponent has 2+ exposures
  const danger = advice.dangerMap[chosenTile.code];
  if (
    danger?.level === 'risky' &&
    chosenTile.id !== advice.recommendedTileId &&
    opponentExposures.some((o) => o.exposures.length >= 2)
  ) {
    return {
      shouldNudge: true,
      message: `Careful with ${tileDisplayName(chosenTile.code)} — ${danger.reason} Consider ${tileDisplayName(advice.recommendedCode)} instead.`,
    };
  }

  return { shouldNudge: false, message: '' };
}

/** Find legal Call options (Mah Jongg or Exposure) when another player discards `discarded` */
export function getCallOptions(
  discarded: Tile,
  concealed: Tile[],
  exposures: ExposedMeld[],
  deadCounts: Record<TileCode, number> = {}
): CallOption[] {
  if (discarded.code === 'joker') return []; // Jokers can never be called!

  const options: CallOption[] = [];

  // 1. Check for MAH JONGG! (Can call on ANY tile — even a pair/single or Concealed hand!)
  const withDiscard = [...concealed, discarded];
  const mjWin = checkMahJongg(withDiscard, exposures);
  if (mjWin) {
    options.push({
      kind: 'mahjongg',
      hand: mjWin.hand,
      target: mjWin.target,
      groupCode: discarded.code,
      groupCount: 1,
      tilesFromHand: [],
      resultingTilesNeeded: 0,
      description: `Call ${tileDisplayName(discarded.code)} for MAH JONGG! (${mjWin.hand.section})`,
    });
    return options; // Mah Jongg always wins priority!
  }

  // 2. Check for Exposure (Pung=3, Kong=4, Quint=5) on non-concealed hands
  // Must have at least 1 natural tile + enough naturals/jokers to form a meld of 3..5
  const naturalsInHand = concealed.filter((t) => t.code === discarded.code);
  const jokersInHand = concealed.filter((t) => t.code === 'joker');
  const maxFormable = 1 + naturalsInHand.length + jokersInHand.length;
  if (maxFormable < 3) return [];

  // Evaluate current best distance so we only suggest calls that actually advance a real hand
  const currentBest = evaluateAllHands(concealed, exposures, deadCounts, 1)[0];
  const currentNeeded = currentBest ? currentBest.tilesNeeded : 14;

  const seenKey = new Set<string>();

  for (const compiled of COMPILED_CARD) {
    if (compiled.hand.concealed) continue; // Cannot call for exposure on Concealed (C) hands!

    for (const target of compiled.targets) {
      // Does target have an unexposed group matching discarded.code of size 3..5?
      const matchingGroup = target.groups.find(
        (g) =>
          g.code === discarded.code &&
          g.count >= 3 &&
          g.allowJokers &&
          g.count <= maxFormable &&
          !exposures.some((e) => e.code === g.code && e.tiles.length === g.count)
      );
      if (!matchingGroup) continue;

      const neededFromHand = matchingGroup.count - 1;
      const useNaturals = naturalsInHand.slice(0, neededFromHand);
      const jokersNeeded = neededFromHand - useNaturals.length;
      if (jokersNeeded > jokersInHand.length) continue;
      // Don't suggest exposing a meld made purely of 2+ jokers unless player is close to winning
      if (useNaturals.length === 0 && jokersNeeded >= 2) continue;

      const tilesFromHand = [...useNaturals, ...jokersInHand.slice(0, jokersNeeded)];
      const usedIds = new Set(tilesFromHand.map((t) => t.id));
      const newConcealed = concealed.filter((t) => !usedIds.has(t.id));
      const newExposures: ExposedMeld[] = [
        ...exposures,
        {
          id: `preview-${matchingGroup.code}-${matchingGroup.count}`,
          code: matchingGroup.code,
          tiles: [discarded, ...tilesFromHand],
        },
      ];

      const postMatch = evaluateTarget(
        compiled.hand,
        target,
        newConcealed,
        newExposures,
        deadCounts
      );
      if (!postMatch || postMatch.isDead) continue;

      // Only offer exposures that get the player within 6 tiles of winning (or improve their best hand)
      if (postMatch.tilesNeeded <= Math.min(6, currentNeeded)) {
        const key = `${matchingGroup.code}-${matchingGroup.count}`;
        if (!seenKey.has(key)) {
          seenKey.add(key);
          const meldWord =
            matchingGroup.count === 3
              ? 'Pung (3)'
              : matchingGroup.count === 4
              ? 'Kong (4)'
              : 'Quint (5)';
          options.push({
            kind: 'exposure',
            hand: compiled.hand,
            target,
            groupCode: matchingGroup.code,
            groupCount: matchingGroup.count,
            tilesFromHand,
            resultingTilesNeeded: postMatch.tilesNeeded,
            description: `Call ${tileShortName(discarded.code)} for a ${meldWord} → ${compiled.hand.section}`,
          });
        }
      }
    }
  }

  options.sort((a, b) => a.resultingTilesNeeded - b.resultingTilesNeeded);
  return options.slice(0, 2);
}

/** Find any legal Joker Exchanges on the table for the active player's turn */
export function getJokerExchangeOptions(
  concealed: Tile[],
  allSeats: { seatIndex: number; name: string; exposures: ExposedMeld[] }[]
): JokerExchangeOption[] {
  const options: JokerExchangeOption[] = [];

  for (const seat of allSeats) {
    for (const meld of seat.exposures) {
      const jokerTile = meld.tiles.find((t) => t.code === 'joker');
      if (!jokerTile) continue;
      const naturalTile = concealed.find((t) => t.code === meld.code);
      if (!naturalTile) continue;

      options.push({
        ownerSeatIndex: seat.seatIndex,
        ownerName: seat.name,
        meldId: meld.id,
        naturalTile,
        jokerTile,
        meldCode: meld.code,
      });
    }
  }

  return options;
}
