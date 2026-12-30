import { describe, expect, it } from 'vitest';
import { COMPILED_CARD, PRACTICE_CARD } from './card';
import {
  buildDangerMap,
  checkDiscardNudge,
  checkMahJongg,
  countCodes,
  evaluateAllHands,
  getCallOptions,
  getJokerExchangeOptions,
  recommendCharlestonPass,
} from './evaluator';
import { generateDailyDeal } from './lessons';
import {
  formatSyncCodeDisplay,
  generateFriendlyCode,
  normalizeSyncCode,
} from './sync';
import { createFullDeck, makeTilesFromCodes } from './tiles';

describe('American Mah Jongg Engine', () => {
  it('creates an exact 152-tile American Mah Jongg deck', () => {
    const deck = createFullDeck();
    expect(deck.length).toBe(152);
    expect(deck.filter((t) => t.kind === 'flower').length).toBe(8);
    expect(deck.filter((t) => t.kind === 'joker').length).toBe(8);
    expect(deck.filter((t) => t.kind === 'wind').length).toBe(16);
    expect(deck.filter((t) => t.kind === 'dragon').length).toBe(12);
  });

  it('ensures every concrete target on the Practice Card sums to exactly 14 tiles', () => {
    expect(PRACTICE_CARD.length).toBeGreaterThanOrEqual(28);
    for (const compiled of COMPILED_CARD) {
      expect(compiled.targets.length).toBeGreaterThan(0);
      for (const target of compiled.targets) {
        const total = target.groups.reduce((s, g) => s + g.count, 0);
        expect(total, `Hand ${compiled.hand.id} (${target.label})`).toBe(14);
        for (const g of target.groups) {
          if (g.count <= 2) {
            expect(g.allowJokers, `Pairs/Singles must never allow Jokers in ${compiled.hand.id}`).toBe(false);
          }
        }
      }
    }
  });

  it('detects a valid Mah Jongg with Jokers in Kongs, and rejects Jokers in Pairs', () => {
    // Valid 2468-1 in Dots using 2 Jokers inside the 4444 and 8888 Kongs
    const validHand = makeTilesFromCodes([
      'dot-2', 'dot-2', 'dot-2',
      'dot-4', 'dot-4', 'dot-4', 'joker',
      'dot-6', 'dot-6', 'dot-6',
      'dot-8', 'dot-8', 'dot-8', 'joker',
    ]);
    const win = checkMahJongg(validHand, []);
    expect(win).not.toBeNull();
    expect(win?.hand.id).toBe('2468-1');

    // Invalid Singles & Pairs hand attempting to use a Joker for a pair
    const illegalPairJoker = makeTilesFromCodes([
      'flower', 'joker', // Illegal! Joker in FF pair
      'dot-2', 'dot-2', 'dot-4', 'dot-4', 'dot-6', 'dot-6', 'dot-8', 'dot-8',
      'wind-N', 'wind-N', 'wind-S', 'wind-S',
    ]);
    const winIllegal = checkMahJongg(illegalPairJoker, []);
    expect(winIllegal).toBeNull();
  });

  it('never recommends passing a Joker in the Charleston', () => {
    const hand = makeTilesFromCodes([
      'joker', 'joker', 'dot-1', 'dot-5', 'dot-9',
      'bam-2', 'bam-7', 'crak-3', 'crak-8',
      'wind-N', 'wind-E', 'wind-W', 'dragon-red',
    ]);
    const advice = recommendCharlestonPass(hand, 3);
    expect(advice.passTileIds.length).toBe(3);
    const passed = hand.filter((t) => advice.passTileIds.includes(t.id));
    expect(passed.some((t) => t.code === 'joker')).toBe(false);
  });

  it('detects legal Joker Exchange options', () => {
    const myHand = makeTilesFromCodes(['bam-4', 'dot-2', 'dot-2']);
    const oppMeld = {
      id: 'm1',
      code: 'bam-4',
      tiles: makeTilesFromCodes(['bam-4', 'bam-4', 'bam-4', 'joker']),
    };
    const swaps = getJokerExchangeOptions(myHand, [
      { seatIndex: 1, name: 'Bea', exposures: [oppMeld] },
    ]);
    expect(swaps.length).toBe(1);
    expect(swaps[0].ownerName).toBe('Bea');
    expect(swaps[0].naturalTile.code).toBe('bam-4');
  });

  it('offers Call for Mah Jongg on a winning discard', () => {
    const hand13 = makeTilesFromCodes([
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-4', 'dot-4', 'dot-6', 'dot-6', 'dot-8', 'dot-8',
      'wind-N', 'wind-N', 'wind-S',
    ]);
    const discard = makeTilesFromCodes(['wind-S'])[0];
    const opts = getCallOptions(discard, hand13, []);
    expect(opts.length).toBe(1);
    expect(opts[0].kind).toBe('mahjongg');
  });

  it('ranks closest Card hands accurately', () => {
    const hand13 = makeTilesFromCodes([
      'flower', 'flower',
      'dot-2', 'dot-2', 'dragon-soap', 'dot-6',
      'bam-2', 'bam-2', 'bam-2',
      'crak-6', 'crak-6', 'crak-6',
      'wind-W',
    ]);
    const matches = evaluateAllHands(hand13);
    expect(matches[0].hand.section).toBe('2026');
    expect(matches[0].tilesNeeded).toBe(2);
  });

  it('invalidates concealed hands when player has exposures', () => {
    const exposedMeld = {
      id: 'exp-1',
      code: 'dot-2',
      tiles: makeTilesFromCodes(['dot-2', 'dot-2', 'dot-2']),
    };
    const rest = makeTilesFromCodes([
      'flower', 'flower', 'dot-4', 'dot-4', 'dot-6', 'dot-6', 'dot-8', 'dot-8',
      'wind-N', 'wind-N', 'wind-S',
    ]);
    const matches = evaluateAllHands(rest, [exposedMeld]);
    expect(matches.every((m) => !m.hand.concealed)).toBe(true);
  });

  it('detects dead hands when required non-joker tiles are exhausted on table', () => {
    const hand = makeTilesFromCodes([
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-4', 'dot-6', 'dot-6', 'dot-8', 'dot-8',
      'wind-N', 'wind-N', 'wind-S', 'wind-S',
    ]);
    const dead = countCodes(makeTilesFromCodes(['dot-4', 'dot-4', 'dot-4']));
    const matches = evaluateAllHands(hand, [], dead, 30);
    const sp1 = matches.find((m) => m.hand.id === 'sp-1');
    expect(sp1?.isDead).toBe(true);
  });

  it('nudges Mindy if she tries to discard a Joker and flags risky Wind discards', () => {
    const hand = makeTilesFromCodes([
      'joker', 'dot-2', 'dot-2', 'dot-4', 'dot-4', 'dot-6', 'dot-8',
      'bam-1', 'bam-3', 'crak-7', 'wind-S', 'wind-W', 'flower', 'flower',
    ]);
    const jokerTile = hand.find((t) => t.code === 'joker')!;
    const nudge = checkDiscardNudge(jokerTile, hand, [], [], []);
    expect(nudge.shouldNudge).toBe(true);

    const danger = buildDangerMap([], [
      {
        name: 'Ruth',
        exposures: [
          {
            id: 'r1',
            code: 'wind-N',
            tiles: makeTilesFromCodes(['wind-N', 'wind-N', 'wind-N', 'wind-N']),
          },
        ],
      },
    ]);
    expect(danger['wind-S'].level).toBe('risky');
  });

  it('generates deterministic Daily Deals per calendar date', () => {
    const d1a = generateDailyDeal('2026-12-22');
    const d1b = generateDailyDeal('2026-12-22');
    const d2 = generateDailyDeal('2026-12-23');
    expect(d1a.hand.map((t) => t.code)).toEqual(d1b.hand.map((t) => t.code));
    expect(d1a.hand.map((t) => t.code)).not.toEqual(d2.hand.map((t) => t.code));
  });

  it('generates and normalizes friendly 2-word sync codes cleanly', () => {
    const code = generateFriendlyCode();
    expect(code).toMatch(/^[a-z]{3,12}-[a-z]{3,12}$/);
    expect(normalizeSyncCode('  SUNNY   PEAR  ')).toBe('sunny-pear');
    expect(normalizeSyncCode('mint-leaf')).toBe('mint-leaf');
    expect(normalizeSyncCode('bad')).toBe('');
    expect(formatSyncCodeDisplay('sunny-pear')).toBe('SUNNY PEAR');
  });
});
