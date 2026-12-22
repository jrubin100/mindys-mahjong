import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { PracticeCardPanel } from '../components/PracticeCardPanel';
import {
  describeTilePlainEnglish,
  SmartHint,
  useGuideMode,
} from '../context/GuideModeContext';
import { formatHandTokensText } from '../engine/card';
import {
  CallOption,
  checkDiscardNudge,
  checkMahJongg,
  countCodes,
  evaluateAllHands,
  ExposedMeld,
  getCallOptions,
  getJokerExchangeOptions,
  HandMatch,
  JokerExchangeOption,
  recommendCharlestonPass,
  recommendDiscard,
} from '../engine/evaluator';
import { askGeminiCoach, getSavedGeminiKey } from '../engine/geminiCoach';
import { sound } from '../engine/sound';
import {
  createFullDeck,
  shuffleTiles,
  sortTilesByNumber,
  sortTilesBySuit,
  Tile,
  tileDisplayName,
  tileShortName,
} from '../engine/tiles';
import {
  BookOpen,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';

export type CoachMode = 'guided' | 'nudge' | 'club';

interface SeatState {
  seatIndex: number;
  name: string;
  windLabel: string;
  concealed: Tile[];
  exposures: ExposedMeld[];
}

interface ReviewNote {
  id: string;
  turn: number;
  title: string;
  detail: string;
  tone: 'good' | 'tip';
}

interface GameState {
  phase: 'charleston' | 'playing' | 'finished';
  charlestonStep: 0 | 1 | 2; // 0 = Right, 1 = Across, 2 = Left
  seats: SeatState[];
  wall: Tile[];
  discardPool: Tile[];
  activeSeat: number;
  turnStep: 'need_draw' | 'need_discard' | 'call_window';
  lastDiscard: { tile: Tile; fromSeat: number } | null;
  lastDrawnTileId: string | null;
  turnCount: number;
  tableNote: string;
  winner: { seatIndex: number; match: HandMatch } | null;
  wallGame: boolean;
  reviewNotes: ReviewNote[];
}

const CHARLESTON_STEPS = [
  { label: 'Pass Right (to Bea)', offset: 1 },
  { label: 'Pass Across (to Ruth)', offset: 2 },
  { label: 'Pass Left (to Evelyn)', offset: 3 },
];

function createFreshGame(): GameState {
  const deck = shuffleTiles(createFullDeck());
  const seats: SeatState[] = [
    {
      seatIndex: 0,
      name: 'Mindy',
      windLabel: 'East (Dealer)',
      concealed: sortTilesBySuit(deck.slice(0, 14)),
      exposures: [],
    },
    {
      seatIndex: 1,
      name: 'Bea',
      windLabel: 'South',
      concealed: sortTilesBySuit(deck.slice(14, 27)),
      exposures: [],
    },
    {
      seatIndex: 2,
      name: 'Ruth',
      windLabel: 'West',
      concealed: sortTilesBySuit(deck.slice(27, 40)),
      exposures: [],
    },
    {
      seatIndex: 3,
      name: 'Evelyn',
      windLabel: 'North',
      concealed: sortTilesBySuit(deck.slice(40, 53)),
      exposures: [],
    },
  ];

  return {
    phase: 'charleston',
    charlestonStep: 0,
    seats,
    wall: deck.slice(53),
    discardPool: [],
    activeSeat: 0,
    turnStep: 'need_discard',
    lastDiscard: null,
    lastDrawnTileId: null,
    turnCount: 1,
    tableNote: 'Charleston Round 1 of 3 — Pick 3 tiles to pass Right to Bea (never a Joker!).',
    winner: null,
    wallGame: false,
    reviewNotes: [],
  };
}

function getAllVisibleDeadCounts(state: GameState) {
  return countCodes([
    ...state.discardPool,
    ...state.seats.flatMap((s) => s.exposures.flatMap((m) => m.tiles)),
  ]);
}

interface LiveTableViewProps {
  onComplete: () => void;
}

export const LiveTableView: React.FC<LiveTableViewProps> = ({ onComplete }) => {
  const { hintsEnabled } = useGuideMode();
  const [game, setGame] = useState<GameState>(() => createFreshGame());
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const [coachMode, setCoachMode] = useState<CoachMode>('guided');
  const [sortMode, setSortMode] = useState<'suit' | 'number'>('suit');
  const [xrayMode, setXrayMode] = useState(false);
  const [pinnedHandId, setPinnedHandId] = useState<string | null>(null);

  // Selection & UI overlays
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [coachPeekOpen, setCoachPeekOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [askModalOpen, setAskModalOpen] = useState(false);
  const [jokerToast, setJokerToast] = useState(false);
  const [pendingNudge, setPendingNudge] = useState<{
    tile: Tile;
    message: string;
  } | null>(null);

  // Ask Coach state (built-in deterministic + optional Gemini)
  const [coachAnswer, setCoachAnswer] = useState<string>('');
  const [customQ, setCustomQ] = useState('');
  const [geminiBusy, setGeminiBusy] = useState(false);
  const hasGeminiKey = Boolean(getSavedGeminiKey());

  const timerRef = useRef<number | null>(null);

  const mindy = game.seats[0];
  const deadCounts = useMemo(() => getAllVisibleDeadCounts(game), [game]);

  const opponentExposures = useMemo(
    () =>
      game.seats.slice(1).map((s) => ({
        name: s.name,
        exposures: s.exposures,
      })),
    [game.seats]
  );

  const mindyMatches = useMemo(
    () => evaluateAllHands(mindy.concealed, mindy.exposures, deadCounts, 8),
    [mindy.concealed, mindy.exposures, deadCounts]
  );

  const sortedMindyTiles = useMemo(
    () =>
      sortMode === 'suit'
        ? sortTilesBySuit(mindy.concealed)
        : sortTilesByNumber(mindy.concealed),
    [mindy.concealed, sortMode]
  );

  const mindySelfMahJongg = useMemo(() => {
    if (game.phase !== 'playing' || game.activeSeat !== 0 || game.turnStep !== 'need_discard') {
      return null;
    }
    return checkMahJongg(mindy.concealed, mindy.exposures);
  }, [game.phase, game.activeSeat, game.turnStep, mindy.concealed, mindy.exposures]);

  const mindyJokerSwaps = useMemo(() => {
    if (game.phase !== 'playing' || game.activeSeat !== 0 || game.turnStep !== 'need_discard') {
      return [];
    }
    return getJokerExchangeOptions(
      mindy.concealed,
      game.seats.map((s) => ({ seatIndex: s.seatIndex, name: s.name, exposures: s.exposures }))
    );
  }, [game.phase, game.activeSeat, game.turnStep, mindy.concealed, game.seats]);

  const mindyCallOptions = useMemo(() => {
    if (
      game.phase !== 'playing' ||
      game.turnStep !== 'call_window' ||
      !game.lastDiscard ||
      game.lastDiscard.fromSeat === 0
    ) {
      return [];
    }
    return getCallOptions(game.lastDiscard.tile, mindy.concealed, mindy.exposures, deadCounts);
  }, [game.phase, game.turnStep, game.lastDiscard, mindy.concealed, mindy.exposures, deadCounts]);

  const charlestonAdvice = useMemo(
    () => (game.phase === 'charleston' ? recommendCharlestonPass(mindy.concealed, 3) : null),
    [game.phase, mindy.concealed]
  );

  const discardAdvice = useMemo(() => {
    if (game.phase !== 'playing' || game.activeSeat !== 0 || game.turnStep !== 'need_discard') {
      return null;
    }
    return recommendDiscard(
      mindy.concealed,
      mindy.exposures,
      game.discardPool,
      opponentExposures,
      pinnedHandId
    );
  }, [
    game.phase,
    game.activeSeat,
    game.turnStep,
    mindy.concealed,
    mindy.exposures,
    game.discardPool,
    opponentExposures,
    pinnedHandId,
  ]);

  // X-Ray: compute each opponent's top target hand when X-Ray is on
  const opponentTopTargets = useMemo(() => {
    if (!xrayMode) return {};
    const map: Record<number, HandMatch | null> = {};
    for (const s of game.seats.slice(1)) {
      map[s.seatIndex] = evaluateAllHands(s.concealed, s.exposures, deadCounts, 1)[0] || null;
    }
    return map;
  }, [xrayMode, game.seats, deadCounts]);

  // ============== AUTOMATED TURN LOOP (DRAWING & AI TURNS) ==============
  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (game.phase !== 'playing') return;

    // Case 1: Active player needs to draw a tile from the wall
    if (game.turnStep === 'need_draw') {
      const delay = game.activeSeat === 0 ? 380 : 650;
      timerRef.current = window.setTimeout(() => {
        setGame((prev) => {
          if (prev.phase !== 'playing' || prev.turnStep !== 'need_draw') return prev;
          if (prev.wall.length === 0) {
            return {
              ...prev,
              phase: 'finished',
              wallGame: true,
              tableNote: 'Wall Game! All tiles were drawn with no Mah Jongg — great defensive round!',
            };
          }
          const drawn = prev.wall[0];
          const nextWall = prev.wall.slice(1);
          const seat = prev.seats[prev.activeSeat];
          const nextSeats = prev.seats.map((s, idx) =>
            idx === prev.activeSeat ? { ...s, concealed: [...s.concealed, drawn] } : s
          );

          if (prev.activeSeat === 0) {
            sound.draw();
            return {
              ...prev,
              seats: nextSeats,
              wall: nextWall,
              turnStep: 'need_discard',
              lastDrawnTileId: drawn.id,
              tableNote: `Your turn — you drew ${tileDisplayName(drawn.code)}. Pick a tile to discard!`,
            };
          }

          return {
            ...prev,
            seats: nextSeats,
            wall: nextWall,
            turnStep: 'need_discard',
            lastDrawnTileId: null,
            tableNote: `${seat.name} drew from the wall...`,
          };
        });
      }, delay);
      return;
    }

    // Case 2: AI player needs to discard (or declare Mah Jongg / Joker swap!)
    if (game.turnStep === 'need_discard' && game.activeSeat !== 0) {
      timerRef.current = window.setTimeout(() => {
        setGame((prev) => {
          if (prev.phase !== 'playing' || prev.turnStep !== 'need_discard' || prev.activeSeat === 0) {
            return prev;
          }
          const ai = prev.seats[prev.activeSeat];

          // 2a. Check if AI won Mah Jongg!
          const aiWin = checkMahJongg(ai.concealed, ai.exposures);
          if (aiWin) {
            sound.nudge();
            return {
              ...prev,
              phase: 'finished',
              winner: { seatIndex: ai.seatIndex, match: aiWin },
              tableNote: `${ai.name} declared MAH JONGG! (${aiWin.hand.section})`,
            };
          }

          // 2b. Check if AI can do a Joker Exchange
          let updatedSeats = [...prev.seats];
          let workingConcealed = [...ai.concealed];
          let swapNote = '';
          const swaps = getJokerExchangeOptions(
            workingConcealed,
            updatedSeats.map((s) => ({ seatIndex: s.seatIndex, name: s.name, exposures: s.exposures }))
          );
          if (swaps.length > 0) {
            const sw = swaps[0];
            workingConcealed = workingConcealed
              .filter((t) => t.id !== sw.naturalTile.id)
              .concat(sw.jokerTile);
            updatedSeats = updatedSeats.map((s) => {
              if (s.seatIndex === sw.ownerSeatIndex) {
                return {
                  ...s,
                  exposures: s.exposures.map((m) =>
                    m.id === sw.meldId
                      ? {
                          ...m,
                          tiles: m.tiles.map((t) =>
                            t.id === sw.jokerTile.id ? sw.naturalTile : t
                          ),
                        }
                      : m
                  ),
                };
              }
              return s;
            });
            swapNote = `${ai.name} swapped a ${tileShortName(sw.naturalTile.code)} for ${sw.ownerName}'s Joker! `;
          }

          // 2c. Pick AI discard
          const otherOpps = updatedSeats
            .filter((s) => s.seatIndex !== ai.seatIndex)
            .map((s) => ({ name: s.name, exposures: s.exposures }));
          const rec = recommendDiscard(workingConcealed, ai.exposures, prev.discardPool, otherOpps);
          const discarded = workingConcealed.find((t) => t.id === rec.recommendedTileId) || workingConcealed[0];
          const remaining = workingConcealed.filter((t) => t.id !== discarded.id);

          updatedSeats = updatedSeats.map((s) =>
            s.seatIndex === ai.seatIndex ? { ...s, concealed: remaining } : s
          );

          sound.discard();
          return {
            ...prev,
            seats: updatedSeats,
            discardPool: [...prev.discardPool, discarded],
            lastDiscard: { tile: discarded, fromSeat: ai.seatIndex },
            turnStep: 'call_window',
            tableNote: `${swapNote}${ai.name} discarded ${tileDisplayName(discarded.code)}.`,
          };
        });
      }, 780);
      return;
    }

    // Case 3: Call Window — pause if Mindy has legal call options; otherwise let AIs check & advance!
    if (game.turnStep === 'call_window' && game.lastDiscard) {
      if (mindyCallOptions.length > 0) {
        // Pause! Wait for Mindy to click Call or Pass
        return;
      }

      timerRef.current = window.setTimeout(() => {
        resolveCallWindowAfterMindyPass();
      }, 450);
    }

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [game.phase, game.turnStep, game.activeSeat, game.lastDiscard, mindyCallOptions.length]);

  const resolveCallWindowAfterMindyPass = () => {
    setGame((prev) => {
      if (prev.phase !== 'playing' || prev.turnStep !== 'call_window' || !prev.lastDiscard) {
        return prev;
      }
      const { tile: disc, fromSeat } = prev.lastDiscard;
      const dead = getAllVisibleDeadCounts(prev);

      // Let AIs check for Mah Jongg first, then strong exposures
      // In Guided mode, make AIs slightly less aggressive on exposures so Mindy gets more turns
      const maxExposureThreshold = coachMode === 'guided' ? 2 : 3;

      let chosenAI: { seatIdx: number; opt: CallOption } | null = null;
      for (let offset = 1; offset <= 3; offset++) {
        const seatIdx = (fromSeat + offset) % 4;
        if (seatIdx === 0) continue;
        const ai = prev.seats[seatIdx];
        const opts = getCallOptions(disc, ai.concealed, ai.exposures, dead);
        const mj = opts.find((o) => o.kind === 'mahjongg');
        if (mj) {
          chosenAI = { seatIdx, opt: mj };
          break;
        }
        const exp = opts.find(
          (o) => o.kind === 'exposure' && o.resultingTilesNeeded <= maxExposureThreshold
        );
        if (exp && !chosenAI) {
          chosenAI = { seatIdx, opt: exp };
        }
      }

      if (chosenAI) {
        const ai = prev.seats[chosenAI.seatIdx];
        const nextPool = prev.discardPool.slice(0, -1);

        if (chosenAI.opt.kind === 'mahjongg') {
          const finalHand = [...ai.concealed, disc];
          const winMatch = checkMahJongg(finalHand, ai.exposures);
          sound.nudge();
          return {
            ...prev,
            phase: 'finished',
            discardPool: nextPool,
            seats: prev.seats.map((s) =>
              s.seatIndex === ai.seatIndex ? { ...s, concealed: finalHand } : s
            ),
            winner: winMatch ? { seatIndex: ai.seatIndex, match: winMatch } : null,
            tableNote: `${ai.name} called ${tileDisplayName(disc.code)} for MAH JONGG!`,
          };
        }

        // AI Exposure!
        const usedIds = new Set(chosenAI.opt.tilesFromHand.map((t) => t.id));
        const newMeld: ExposedMeld = {
          id: `meld-${Date.now()}-${ai.seatIndex}`,
          code: chosenAI.opt.groupCode,
          tiles: [disc, ...chosenAI.opt.tilesFromHand],
        };
        sound.clack(0.92);
        return {
          ...prev,
          discardPool: nextPool,
          seats: prev.seats.map((s) =>
            s.seatIndex === ai.seatIndex
              ? {
                  ...s,
                  concealed: s.concealed.filter((t) => !usedIds.has(t.id)),
                  exposures: [...s.exposures, newMeld],
                }
              : s
          ),
          activeSeat: ai.seatIndex,
          turnStep: 'need_discard',
          lastDiscard: null,
          tableNote: `${ai.name} called ${tileDisplayName(disc.code)} and exposed a ${
            newMeld.tiles.length === 3 ? 'Pung' : newMeld.tiles.length === 4 ? 'Kong' : 'Quint'
          }!`,
        };
      }

      // Nobody called — advance cleanly to next seat clockwise
      const nextSeat = (fromSeat + 1) % 4;
      return {
        ...prev,
        activeSeat: nextSeat,
        turnStep: 'need_draw',
        lastDiscard: null,
        turnCount: nextSeat === 0 ? prev.turnCount + 1 : prev.turnCount,
      };
    });
  };

  // ============== MINDY'S INTERACTIONS ==============

  const handleTileClick = (tile: Tile) => {
    setPendingNudge(null);
    setJokerToast(false);

    if (game.phase === 'charleston') {
      if (tile.code === 'joker') {
        sound.nudge();
        setJokerToast(true);
        return;
      }
      sound.select();
      setSelectedIds((prev) => {
        if (prev.includes(tile.id)) return prev.filter((id) => id !== tile.id);
        if (prev.length >= 3) return prev;
        return [...prev, tile.id];
      });
      return;
    }

    if (game.phase === 'playing' && game.activeSeat === 0 && game.turnStep === 'need_discard') {
      sound.select();
      setSelectedIds((prev) => (prev[0] === tile.id ? [] : [tile.id]));
    }
  };

  const handleConfirmCharlestonPass = () => {
    if (game.phase !== 'charleston' || selectedIds.length !== 3) return;
    sound.shuffle();
    setCoachPeekOpen(false);
    setJokerToast(false);

    const stepInfo = CHARLESTON_STEPS[game.charlestonStep];
    const passes: Tile[][] = game.seats.map((s, idx) => {
      if (idx === 0) {
        return s.concealed.filter((t) => selectedIds.includes(t.id));
      }
      const aiAdv = recommendCharlestonPass(s.concealed, 3);
      return s.concealed.filter((t) => aiAdv.passTileIds.includes(t.id));
    });

    const nextSeats = game.seats.map((s, idx) => {
      const passedOutIds = new Set(passes[idx].map((t) => t.id));
      // Who passed TO idx? The seat where (sender + offset) % 4 === idx
      const senderIdx = (idx - stepInfo.offset + 4) % 4;
      const incoming = passes[senderIdx];
      return {
        ...s,
        concealed: sortTilesBySuit([
          ...s.concealed.filter((t) => !passedOutIds.has(t.id)),
          ...incoming,
        ]),
      };
    });

    // Save a quick Charleston review note on step 0
    const nextNotes = [...game.reviewNotes];
    if (game.charlestonStep === 0 && charlestonAdvice) {
      const matchCount = selectedIds.filter((id) =>
        charlestonAdvice.passTileIds.includes(id)
      ).length;
      if (matchCount >= 2) {
        nextNotes.push({
          id: `ch-${Date.now()}`,
          turn: 0,
          title: 'Strong Charleston Start',
          detail: `You protected your best clusters during the first pass — great foundation!`,
          tone: 'good',
        });
      }
    }

    setSelectedIds([]);
    if (game.charlestonStep < 2) {
      const nextStep = (game.charlestonStep + 1) as 1 | 2;
      setGame((prev) => ({
        ...prev,
        seats: nextSeats,
        charlestonStep: nextStep,
        reviewNotes: nextNotes,
        tableNote: `Charleston Round ${nextStep + 1} of 3 — Pick 3 tiles to ${CHARLESTON_STEPS[nextStep].label}.`,
      }));
    } else {
      setGame((prev) => ({
        ...prev,
        phase: 'playing',
        seats: nextSeats,
        activeSeat: 0,
        turnStep: 'need_discard',
        reviewNotes: nextNotes,
        tableNote:
          'Charleston complete! As East (Dealer) with 14 tiles, choose your first discard to start the hand.',
      }));
    }
  };

  const handleSkipCharleston = () => {
    sound.clack(1.05);
    setSelectedIds([]);
    setCoachPeekOpen(false);
    setJokerToast(false);
    setPendingNudge(null);
    setGame((prev) => ({
      ...prev,
      phase: 'playing',
      activeSeat: 0,
      turnStep: 'need_discard',
      tableNote: 'Jumped right to main play! Choose your first tile to discard.',
    }));
  };

  const executeMindyDiscard = (tile: Tile, bypassNudge = false) => {
    if (!bypassNudge && (coachMode === 'nudge' || coachMode === 'guided')) {
      const nudge = checkDiscardNudge(
        tile,
        mindy.concealed,
        mindy.exposures,
        game.discardPool,
        opponentExposures,
        pinnedHandId
      );
      if (nudge.shouldNudge) {
        sound.nudge();
        setPendingNudge({ tile, message: nudge.message });
        return;
      }
    }

    // Track turning points for Coffee Break Review (especially valuable in Club Mode!)
    const nextNotes = [...game.reviewNotes];
    if (mindyJokerSwaps.length > 0 && nextNotes.length < 4) {
      nextNotes.push({
        id: `miss-joker-${game.turnCount}`,
        turn: game.turnCount,
        title: `Missed a Free Joker Swap (Turn ${game.turnCount})`,
        detail: `You held a ${tileDisplayName(mindyJokerSwaps[0].naturalTile.code)} that could have swapped for ${mindyJokerSwaps[0].ownerName}'s exposed Joker!`,
        tone: 'tip',
      });
    } else if (discardAdvice && tile.id !== discardAdvice.recommendedTileId) {
      const nudgeCheck = checkDiscardNudge(
        tile,
        mindy.concealed,
        mindy.exposures,
        game.discardPool,
        opponentExposures,
        pinnedHandId
      );
      if (nudgeCheck.shouldNudge && nextNotes.length < 4) {
        nextNotes.push({
          id: `disc-${game.turnCount}`,
          turn: game.turnCount,
          title: `Turning Point on Turn ${game.turnCount}`,
          detail: nudgeCheck.message,
          tone: 'tip',
        });
      }
    }

    // Save undo snapshot before Mindy's move
    setUndoStack((prev) => [...prev.slice(-6), game]);
    setPendingNudge(null);
    setSelectedIds([]);
    setCoachPeekOpen(false);
    sound.discard();

    setGame((prev) => ({
      ...prev,
      seats: prev.seats.map((s) =>
        s.seatIndex === 0
          ? { ...s, concealed: s.concealed.filter((t) => t.id !== tile.id) }
          : s
      ),
      discardPool: [...prev.discardPool, tile],
      lastDiscard: { tile, fromSeat: 0 },
      lastDrawnTileId: null,
      turnStep: 'call_window',
      reviewNotes: nextNotes,
      tableNote: `You discarded ${tileDisplayName(tile.code)}.`,
    }));
  };

  const handleMindyJokerExchange = (swap: JokerExchangeOption) => {
    sound.jokerSwap();
    setUndoStack((prev) => [...prev.slice(-6), game]);
    setSelectedIds([]);

    setGame((prev) => {
      const nextSeats = prev.seats.map((s) => {
        if (s.seatIndex === 0) {
          const nextConcealed = s.concealed
            .filter((t) => t.id !== swap.naturalTile.id)
            .concat(swap.jokerTile);
          return { ...s, concealed: sortTilesBySuit(nextConcealed) };
        }
        if (s.seatIndex === swap.ownerSeatIndex) {
          return {
            ...s,
            exposures: s.exposures.map((m) =>
              m.id === swap.meldId
                ? {
                    ...m,
                    tiles: m.tiles.map((t) =>
                      t.id === swap.jokerTile.id ? swap.naturalTile : t
                    ),
                  }
                : m
            ),
          };
        }
        return s;
      });

      const nextNotes = [
        ...prev.reviewNotes,
        {
          id: `swap-${Date.now()}`,
          turn: prev.turnCount,
          title: 'Brilliant Joker Exchange!',
          detail: `Swapping your ${tileDisplayName(swap.naturalTile.code)} for ${swap.ownerName}'s Joker is textbook club-level play!`,
          tone: 'good' as const,
        },
      ];

      return {
        ...prev,
        seats: nextSeats,
        reviewNotes: nextNotes,
        tableNote: `Awesome! You traded your ${tileShortName(swap.naturalTile.code)} for ${swap.ownerName}'s Joker! Now choose a discard.`,
      };
    });
  };

  const handleMindyCall = (opt: CallOption) => {
    if (!game.lastDiscard) return;
    const disc = game.lastDiscard.tile;

    if (opt.kind === 'mahjongg') {
      sound.mahJongg();
      onComplete();
      const finalConcealed = [...mindy.concealed, disc];
      const winMatch = checkMahJongg(finalConcealed, mindy.exposures) || {
        hand: opt.hand,
        target: opt.target,
        matchedCount: 14,
        tilesNeeded: 0,
        jokersUsed: 0,
        isDead: false,
        neededCodes: [],
        keptTileIds: new Set<string>(),
        surplusTileIds: [],
        score: 9999,
      };
      setGame((prev) => ({
        ...prev,
        phase: 'finished',
        discardPool: prev.discardPool.slice(0, -1),
        seats: prev.seats.map((s) =>
          s.seatIndex === 0 ? { ...s, concealed: sortTilesBySuit(finalConcealed) } : s
        ),
        winner: { seatIndex: 0, match: winMatch },
        tableNote: `MAH JONGG, MINDY!! You called ${tileDisplayName(disc.code)} to win ${opt.hand.section}!`,
      }));
      return;
    }

    // Call for Exposure!
    sound.success();
    setUndoStack((prev) => [...prev.slice(-6), game]);
    const usedIds = new Set(opt.tilesFromHand.map((t) => t.id));
    const newMeld: ExposedMeld = {
      id: `mindy-meld-${Date.now()}`,
      code: opt.groupCode,
      tiles: [disc, ...opt.tilesFromHand],
    };

    setGame((prev) => ({
      ...prev,
      discardPool: prev.discardPool.slice(0, -1),
      seats: prev.seats.map((s) =>
        s.seatIndex === 0
          ? {
              ...s,
              concealed: s.concealed.filter((t) => !usedIds.has(t.id)),
              exposures: [...s.exposures, newMeld],
            }
          : s
      ),
      activeSeat: 0,
      turnStep: 'need_discard',
      lastDiscard: null,
      tableNote: `Nice call! You exposed ${tileShortName(disc.code)} (${newMeld.tiles.length} tiles). Now select 1 tile to discard.`,
    }));
  };

  const handleMindySelfMahJongg = () => {
    if (!mindySelfMahJongg) return;
    sound.mahJongg();
    onComplete();
    setGame((prev) => ({
      ...prev,
      phase: 'finished',
      winner: { seatIndex: 0, match: mindySelfMahJongg },
      tableNote: `MAH JONGG, MINDY!! You drew your own winning tile for ${mindySelfMahJongg.hand.section}!`,
    }));
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    sound.select();
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setGame(prevSnapshot);
    setSelectedIds([]);
    setPendingNudge(null);
  };

  const handleNewGame = () => {
    sound.shuffle();
    setGame(createFreshGame());
    setUndoStack([]);
    setSelectedIds([]);
    setPendingNudge(null);
    setCoachPeekOpen(false);
    setPinnedHandId(null);
  };

  // ============== ASK COACH HANDLERS ==============
  const buildBoardSummary = () => {
    const handList = mindy.concealed.map((t) => tileShortName(t.code)).join(', ');
    const topStr = mindyMatches
      .slice(0, 2)
      .map((m) => `${m.hand.section} (${formatHandTokensText(m.hand)}, ${m.matchedCount}/14 matched)`)
      .join(' | ');
    const rec =
      game.phase === 'charleston' && charlestonAdvice
        ? charlestonAdvice.headline
        : discardAdvice
        ? `${discardAdvice.headline} — ${discardAdvice.explanation}`
        : 'Waiting for turn';
    return `Phase: ${game.phase}. Mindy's concealed tiles: [${handList}]. Top Card matches: ${topStr}. Engine suggestion: ${rec}.`;
  };

  const handleBuiltInCoachQ = (kind: 'move' | 'hands' | 'safe' | 'rules') => {
    sound.select();
    if (kind === 'move') {
      if (game.phase === 'charleston' && charlestonAdvice) {
        setCoachAnswer(`${charlestonAdvice.headline}. ${charlestonAdvice.explanation}`);
      } else if (mindySelfMahJongg) {
        setCoachAnswer(`You have MAH JONGG right now! Tap the golden "Declare Mah Jongg!" button!`);
      } else if (mindyJokerSwaps.length > 0) {
        setCoachAnswer(
          `Don't miss this! You can swap your ${tileDisplayName(mindyJokerSwaps[0].naturalTile.code)} for ${mindyJokerSwaps[0].ownerName}'s exposed Joker before discarding!`
        );
      } else if (discardAdvice) {
        setCoachAnswer(`${discardAdvice.headline}. ${discardAdvice.explanation}`);
      } else {
        setCoachAnswer('Wait a moment while the other tablemates take their turns.');
      }
    } else if (kind === 'hands') {
      const top = mindyMatches.slice(0, 3);
      setCoachAnswer(
        top
          .map(
            (m, i) =>
              `${i + 1}. ${m.hand.section}: ${formatHandTokensText(m.hand)} (${m.matchedCount}/14 matched — ${m.target.label})`
          )
          .join('\n')
      );
    } else if (kind === 'safe') {
      const sel = mindy.concealed.find((t) => t.id === selectedIds[0]);
      if (!sel) {
        setCoachAnswer('Tap any tile on your rack first, then ask me if it is safe to discard!');
      } else if (discardAdvice) {
        const d = discardAdvice.dangerMap[sel.code];
        setCoachAnswer(
          `${tileDisplayName(sel.code)} looks ${d?.level.toUpperCase() || 'SAFE'}: ${d?.reason || ''}`
        );
      }
    } else {
      setCoachAnswer(
        'Quick American Mah Jongg Cheat Sheet:\n• 14 tiles wins Mah Jongg.\n• Jokers ONLY go in sets of 3+ (never Pairs or Singles, and never pass in Charleston!).\n• You can only call a discard to expose a Pung/Kong/Quint on an (X) hand — or to win Mah Jongg!\n• Soap (White Dragon) also counts as "0" in 2026 hands.'
      );
    }
  };

  const handleAskGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = getSavedGeminiKey();
    if (!customQ.trim() || !key) return;
    setGeminiBusy(true);
    try {
      const reply = await askGeminiCoach(customQ, buildBoardSummary(), key);
      setCoachAnswer(reply);
      setCustomQ('');
    } catch (err) {
      setCoachAnswer(
        err instanceof Error ? err.message : 'Could not reach Gemini — check your key in Settings.'
      );
    } finally {
      setGeminiBusy(false);
    }
  };

  const selectedTile =
    selectedIds.length === 1
      ? mindy.concealed.find((t) => t.id === selectedIds[0]) || null
      : null;

  // For the plain-English Whisper Bar, always show the most recently tapped tile (even during Charleston!)
  const inspectedTile =
    selectedIds.length > 0
      ? mindy.concealed.find((t) => t.id === selectedIds[selectedIds.length - 1]) || null
      : null;

  // Ensure a pinned hand always shows first in the Guided Top-2 cards!
  const guidedTopTwo = useMemo(() => {
    if (!pinnedHandId) return mindyMatches.slice(0, 2);
    const pinned = mindyMatches.find((m) => m.hand.id === pinnedHandId);
    if (!pinned) return mindyMatches.slice(0, 2);
    const others = mindyMatches.filter((m) => m.hand.id !== pinnedHandId);
    return [pinned, ...others.slice(0, 1)];
  }, [mindyMatches, pinnedHandId]);

  const isMindyDiscardTurn =
    game.phase === 'playing' && game.activeSeat === 0 && game.turnStep === 'need_discard';

  const coachHighlightIds = useMemo(() => {
    if (!coachPeekOpen) return new Set<string>();
    if (game.phase === 'charleston' && charlestonAdvice) {
      return new Set(charlestonAdvice.passTileIds);
    }
    if (discardAdvice) {
      return new Set([discardAdvice.recommendedTileId]);
    }
    return new Set<string>();
  }, [coachPeekOpen, game.phase, charlestonAdvice, discardAdvice]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} className="animate-in">
      <ConfettiBurst active={game.phase === 'finished' && game.winner?.seatIndex === 0} />
      {/* Top Table Control Strip */}
      <div className="felt-panel table-controls-bar">
        {/* Graduated Coach Mode Selector */}
        <div className="coach-mode-row" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span className="hide-mobile" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#c4ddd0', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 2 }}>
            Coach:
          </span>
          {(
            [
              {
                id: 'guided',
                label: 'Guided',
                shortLabel: 'Guided',
                hint: 'Novice-friendly: shows your top 2 closest Card hands, Coach Peek, Undo, and helpful nudges.',
              },
              {
                id: 'nudge',
                label: 'Gentle Nudge',
                shortLabel: 'Nudge',
                hint: 'Intermediate: keeps the screen clean and only speaks up if you are about to make a big blunder.',
              },
              {
                id: 'club',
                label: 'Club Mode',
                shortLabel: 'Club',
                hint: 'Advanced: training wheels off! Play like a real club game, then review key turning points after the hand.',
              },
            ] as { id: CoachMode; label: string; shortLabel: string; hint: string }[]
          ).map((m) => (
            <SmartHint key={m.id} title={`${m.label} Mode`} text={m.hint}>
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  setCoachMode(m.id);
                  setCoachPeekOpen(false);
                }}
                className={`btn btn-sm ${coachMode === m.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minHeight: 32, padding: '4px 11px', fontSize: '0.8rem' }}
              >
                <span className="hide-mobile">{m.label}</span>
                <span className="show-mobile-only">{m.shortLabel}</span>
              </button>
            </SmartHint>
          ))}
        </div>

        {/* Table Tools: X-Ray, Card, Ask Coach, New Hand */}
        <div className="table-tools-row" style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <SmartHint
            title="X-Ray Mode"
            text="Peek at Bea, Ruth, and Evelyn's hidden racks to see what hands they are building — the fastest way to learn defensive discarding!"
          >
            <button
              type="button"
              className={`icon-pill ${xrayMode ? 'active' : ''}`}
              onClick={() => {
                sound.select();
                setXrayMode((x) => !x);
              }}
            >
              {xrayMode ? <Eye size={15} /> : <EyeOff size={15} />}
              <span className="hide-mobile">X-Ray {xrayMode ? 'On' : 'Off'}</span>
              <span className="show-mobile-only">X-Ray</span>
            </button>
          </SmartHint>

          <SmartHint
            title="The Practice Card"
            text="Open all 30 winning hands, see which ones match your rack best, and tap ★ to pin your favorite target hand."
          >
            <button
              type="button"
              className="icon-pill"
              onClick={() => {
                sound.select();
                setCardModalOpen(true);
              }}
            >
              <BookOpen size={15} />
              <span className="hide-mobile">The Card</span>
              <span className="show-mobile-only">Card</span>
            </button>
          </SmartHint>

          <SmartHint
            title="Ask Coach"
            text="Get instant plain-English answers about your current hand, safest discards, and Mah Jongg rules."
          >
            <button
              type="button"
              className="icon-pill"
              onClick={() => {
                sound.select();
                setCoachAnswer('');
                setAskModalOpen(true);
              }}
            >
              <HelpCircle size={15} />
              <span className="hide-mobile">Ask Coach</span>
              <span className="show-mobile-only">Coach</span>
            </button>
          </SmartHint>

          <SmartHint title="New Deal" text="Shuffle all 152 tiles and start a brand-new hand from the Charleston.">
            <button
              type="button"
              className="icon-pill"
              onClick={handleNewGame}
              aria-label="New Deal"
            >
              <RefreshCw size={15} />
              <span className="hide-mobile">New Deal</span>
            </button>
          </SmartHint>
        </div>
      </div>

      {/* Opponents Row: Bea, Ruth, Evelyn — sleek 3-column row on BOTH desktop and phone! */}
      <div className={`opponents-grid ${xrayMode ? 'xray-expanded' : ''}`}>
        {game.seats.slice(1).map((opp) => {
          const isTurn = game.phase === 'playing' && game.activeSeat === opp.seatIndex;
          const oppTarget = opponentTopTargets[opp.seatIndex];
          return (
            <div
              key={opp.seatIndex}
              className={`felt-panel opponent-card-pad ${isTurn ? 'turn-active-glow' : ''}`}
              style={{
                padding: '10px 12px',
                borderColor: isTurn ? 'var(--gold-bright)' : 'var(--felt-border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, marginBottom: opp.exposures.length > 0 || xrayMode ? 6 : 2 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                  <strong style={{ fontSize: '0.92rem', color: isTurn ? 'var(--gold-bright)' : 'var(--cream)' }}>
                    {opp.name}
                  </strong>
                  <span className="opponent-wind-label" style={{ fontSize: '0.74rem', color: '#b5d1c3' }}>({opp.windLabel})</span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#cde2d8', fontWeight: 600, flexShrink: 0 }}>
                  {opp.concealed.length}
                </span>
              </div>

              {/* Opponent Exposed Melds (Always Visible!) */}
              {opp.exposures.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: xrayMode ? 8 : 0 }}>
                  {opp.exposures.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        gap: 2,
                        background: 'rgba(0,0,0,0.22)',
                        padding: 3,
                        borderRadius: 8,
                      }}
                    >
                      {m.tiles.map((t) => (
                        <MahjongTile key={t.id} tile={t} size="xs" />
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                !xrayMode && (
                  <div style={{ fontSize: '0.78rem', color: '#9abdb0', fontStyle: 'italic' }}>
                    No exposures yet
                  </div>
                )
              )}

              {/* X-Ray View of Opponent's Hidden Rack */}
              {xrayMode && (
                <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px dashed rgba(255,255,255,0.18)' }}>
                  {oppTarget && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--gold-bright)', fontWeight: 700, marginBottom: 4 }}>
                      X-Ray: Chasing {oppTarget.hand.section} ({oppTarget.matchedCount}/14)
                    </div>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    {sortTilesBySuit(opp.concealed).map((t) => (
                      <MahjongTile key={t.id} tile={t} size="xs" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Center Table: Status Banner + Wall Counter + Discard Pool */}
      <div className="felt-panel table-status-panel" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div className="table-note-text" style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--cream)', lineHeight: 1.32 }}>
            {game.tableNote}
          </div>
          <SmartHint
            title="The Wall"
            text="The stack of face-down tiles still left to draw. If it reaches 0 before anyone wins, the round ends in a friendly draw (a Wall Game)."
          >
            <span className="pill-tag" style={{ background: 'rgba(255,255,255,0.12)', color: '#e6f3ec', flexShrink: 0 }}>
              Wall: {game.wall.length}
            </span>
          </SmartHint>
        </div>

        {/* Discard Pool */}
        {game.discardPool.length > 0 && (
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#a8cab9', fontWeight: 700, marginBottom: 6 }}>
              Discarded Tiles ({game.discardPool.length})
            </div>
            <div className="discard-pool-strip">
              {game.discardPool.map((t, idx) => (
                <MahjongTile
                  key={`${t.id}-${idx}`}
                  tile={t}
                  size="xs"
                  suggested={idx === game.discardPool.length - 1 && Boolean(game.lastDiscard)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ========== FINISHED HAND BANNER + COFFEE BREAK REVIEW ========== */}
      {game.phase === 'finished' && (
        <div className="paper-card animate-in" style={{ padding: 'clamp(18px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Trophy size={40} color="#d4941e" />
            <div>
              <h2 style={{ fontSize: '1.6rem' }}>
                {game.winner
                  ? game.winner.seatIndex === 0
                    ? 'MAH JONGG, MINDY! You Won!'
                    : `${game.seats[game.winner.seatIndex].name} Won This Hand`
                  : 'Wall Game — Friendly Draw!'}
              </h2>
              {game.winner && (
                <p style={{ margin: '2px 0 0', color: 'var(--ink-muted)' }}>
                  Winning Hand: <strong>{game.winner.match.hand.section}</strong> —{' '}
                  {formatHandTokensText(game.winner.match.hand)} ({game.winner.match.hand.points} pts)
                </p>
              )}
            </div>
          </div>

          {game.winner && (
            <div className="wood-rack">
              <div className="tile-rack-grid">
                {[
                  ...game.seats[game.winner.seatIndex].exposures.flatMap((m) => m.tiles),
                  ...sortTilesBySuit(game.seats[game.winner.seatIndex].concealed),
                ].map((t) => (
                  <MahjongTile key={t.id} tile={t} size="sm" />
                ))}
              </div>
            </div>
          )}

          {/* Coffee Break Review */}
          <div style={{ background: '#f6efe0', borderRadius: 16, padding: 16 }}>
            <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>☕ Coffee Break Review</h3>
            {game.reviewNotes.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {game.reviewNotes.slice(0, 3).map((note) => (
                  <div
                    key={note.id}
                    style={{
                      background: '#fff',
                      borderRadius: 12,
                      padding: '10px 12px',
                      borderLeft: `4px solid ${note.tone === 'good' ? 'var(--ok)' : 'var(--gold)'}`,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{note.title}</div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>{note.detail}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
                Clean, steady hand, Mindy! Zero major blunders spotted — you kept your Jokers safe and played with poise.
              </p>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-primary btn-lg" onClick={handleNewGame}>
              <RefreshCw size={18} /> Deal Next Hand
            </button>
          </div>
        </div>
      )}

      {/* ========== CALL OPPORTUNITY BANNER ========== */}
      {mindyCallOptions.length > 0 && game.lastDiscard && (
        <div className="paper-card animate-in" style={{ padding: 16, border: '3px solid var(--gold)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <MahjongTile tile={game.lastDiscard.tile} size="sm" suggested />
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--ink)' }}>
                  {mindyCallOptions[0].kind === 'mahjongg'
                    ? '🎉 YOU CAN CALL FOR MAH JONGG!'
                    : `Call ${tileDisplayName(game.lastDiscard.tile.code)}?`}
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                  {game.seats[game.lastDiscard.fromSeat].name} just threw this tile — it fits your hand!
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {mindyCallOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`btn ${opt.kind === 'mahjongg' ? 'btn-primary btn-lg' : 'btn-emerald'}`}
                  onClick={() => handleMindyCall(opt)}
                >
                  {opt.kind === 'mahjongg' ? '🎉 CALL MAH JONGG!' : opt.description}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-paper"
                onClick={() => {
                  sound.select();
                  resolveCallWindowAfterMindyPass();
                }}
              >
                Pass
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== SELF-PICK MAH JONGG / JOKER EXCHANGE BANNERS ========== */}
      {mindySelfMahJongg && (
        <div className="paper-card animate-in" style={{ padding: 16, border: '3px solid var(--gold)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#145a38' }}>
              🎉 You completed {mindySelfMahJongg.hand.section}!
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
              {formatHandTokensText(mindySelfMahJongg.hand)} ({mindySelfMahJongg.target.label})
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-lg" onClick={handleMindySelfMahJongg}>
            🎉 DECLARE MAH JONGG!
          </button>
        </div>
      )}

      {mindyJokerSwaps.length > 0 && !mindySelfMahJongg && (
        <div className="coach-whisper success animate-in">
          <div className="coach-avatar">★</div>
          <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <strong>Free Joker Available!</strong> You hold a{' '}
              <strong>{tileDisplayName(mindyJokerSwaps[0].naturalTile.code)}</strong> that swaps directly for{' '}
              <strong>{mindyJokerSwaps[0].ownerName}'s</strong> exposed Joker!
            </div>
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={() => handleMindyJokerExchange(mindyJokerSwaps[0])}
            >
              ★ Swap for Joker!
            </button>
          </div>
        </div>
      )}

      {/* ========== GENTLE NUDGE CONFIRMATION ========== */}
      {pendingNudge && (
        <div className="coach-whisper warning animate-in">
          <div className="coach-avatar">M</div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <strong>Gentle Coach Nudge:</strong> {pendingNudge.message}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-emerald btn-sm"
                onClick={() => {
                  sound.select();
                  setPendingNudge(null);
                  setSelectedIds([]);
                }}
              >
                Good Catch — Keep It
              </button>
              <button
                type="button"
                className="btn btn-paper btn-sm"
                onClick={() => executeMindyDiscard(pendingNudge.tile, true)}
              >
                Discard {tileShortName(pendingNudge.tile.code)} Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {jokerToast && (
        <div className="coach-whisper warning animate-in">
          <div className="coach-avatar">M</div>
          <div>
            <strong>Keep your Joker!</strong> Never pass a Joker during the Charleston — pick 3 regular tiles instead.
          </div>
        </div>
      )}

      {/* ========== COACH PEEK WHISPER (ON-DEMAND) ========== */}
      {coachPeekOpen && (charlestonAdvice || discardAdvice) && (
        <div className="coach-whisper animate-in">
          <div className="coach-avatar">M</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>
              Coach Peek: {game.phase === 'charleston' ? charlestonAdvice?.headline : discardAdvice?.headline}
            </div>
            <div style={{ fontSize: '0.94rem' }}>
              {game.phase === 'charleston'
                ? charlestonAdvice?.explanation
                : discardAdvice?.explanation}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCoachPeekOpen(false)}
            aria-label="Dismiss hint"
            style={{ color: 'var(--ink-muted)', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ========== MINDY'S GUIDED TOP-2 CARD TRACKER ========== */}
      {coachMode === 'guided' && game.phase !== 'finished' && guidedTopTwo.length > 0 && (
        <div className="guided-cards-grid">
          {guidedTopTwo.map((m, i) => {
            const isPinned = pinnedHandId === m.hand.id;
            return (
              <button
                key={m.hand.id}
                type="button"
                className={i === 1 ? 'guided-backup-card' : undefined}
                onClick={() => {
                  sound.select();
                  setCardModalOpen(true);
                }}
                style={{
                  background: isPinned ? '#fff9e6' : 'rgba(252, 248, 238, 0.94)',
                  color: 'var(--ink)',
                  borderRadius: 13,
                  padding: '8px 12px',
                  textAlign: 'left',
                  border: isPinned ? '2px solid var(--gold)' : '1px solid rgba(255,255,255,0.4)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1b6340' }}>
                    {isPinned ? '★ PINNED:' : i === 0 ? 'CLOSEST HAND:' : 'BACKUP:'} {m.hand.section}
                  </span>
                  <span className={`pill-tag ${m.tilesNeeded <= 1 ? 'pill-ready' : 'pill-match'}`}>
                    {m.tilesNeeded === 0
                      ? 'MAH JONGG!'
                      : m.tilesNeeded === 1
                      ? '1 away!'
                      : `${m.matchedCount}/14`}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', marginTop: 2 }}>
                  {formatHandTokensText(m.hand)}{' '}
                  <span style={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {m.hand.concealed ? '(C)' : '(X)'}
                  </span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{m.target.label}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* ========== PLAIN-ENGLISH TILE WHISPER BAR (GREAT ON PHONE & DESKTOP) ========== */}
      {hintsEnabled && inspectedTile && game.phase !== 'finished' && (() => {
        const info = describeTilePlainEnglish(
          inspectedTile,
          coachMode !== 'club' ? (discardAdvice?.topMatch || guidedTopTwo[0] || mindyMatches[0]) : null,
          coachMode !== 'club' ? discardAdvice?.dangerMap[inspectedTile.code] : undefined
        );
        return (
          <div className="tile-whisper-bar animate-in">
            <div className="whisper-body">
              <strong style={{ color: '#154532' }}>{info.title}:</strong>{' '}
              <span className="hide-mobile">{info.body}</span>
              <span className="show-mobile-only">{info.status || info.body}</span>
            </div>
            {info.status && (
              <span className={`smart-hint-status tone-${info.statusTone || 'neutral'} hide-mobile`} style={{ marginTop: 0 }}>
                {info.status}
              </span>
            )}
          </div>
        );
      })()}

      {/* ========== MINDY'S WOODEN RACK & EXPOSURES ========== */}
      <div className="wood-rack">
        {/* Mindy's Exposed Melds sitting neatly atop her rack */}
        {mindy.exposures.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid rgba(255,224,178,0.22)' }}>
            {mindy.exposures.map((meld) => (
              <div
                key={meld.id}
                style={{
                  display: 'flex',
                  gap: 3,
                  background: 'rgba(0,0,0,0.24)',
                  padding: '4px 6px',
                  borderRadius: 10,
                }}
              >
                {meld.tiles.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="sm" />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Mindy's Concealed Tiles (clean wrapping 2-row grid on mobile, sleek row on desktop!) */}
        <div className="tile-rack-grid">
          {sortedMindyTiles.map((tile) => {
            const isSelected = selectedIds.includes(tile.id);
            const isCoachPick = coachHighlightIds.has(tile.id);
            const isNew = tile.id === game.lastDrawnTileId;
            return (
              <MahjongTile
                key={tile.id}
                tile={tile}
                size="md"
                selected={isSelected}
                suggested={isCoachPick}
                freshDraw={isNew}
                badge={isCoachPick ? 'Coach' : isNew ? 'New' : undefined}
                badgeTone={isCoachPick ? 'good' : 'gold'}
                hintMatch={coachMode !== 'club' ? (discardAdvice?.topMatch || mindyMatches[0]) : null}
                hintDanger={coachMode !== 'club' ? discardAdvice?.dangerMap[tile.code] : undefined}
                onClick={() => handleTileClick(tile)}
              />
            );
          })}
        </div>
      </div>

      {/* ========== PRIMARY ACTION BAR BELOW RACK ========== */}
      {game.phase !== 'finished' && (
        <div className="table-action-bar">
          {/* Left utility buttons: Sort, Undo, Coach Peek */}
          <div className="table-action-utils" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <SmartHint
              title="Sort Your Rack"
              text="Rearrange your tiles by Suit (Dots, Bams, Craks) or by Number (all 2s together, all 4s together) to spot Like-Number hands!"
            >
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  sound.sortRiffle();
                  setSortMode((m) => (m === 'suit' ? 'number' : 'suit'));
                }}
              >
                Sort: {sortMode === 'suit' ? 'Suit' : 'Number'}
              </button>
            </SmartHint>

            {coachMode !== 'club' && undoStack.length > 0 && (
              <SmartHint
                title="Undo Last Turn"
                text="Step back to your previous turn so you can try a different choice with zero stress."
              >
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleUndo}>
                  <RotateCcw size={15} /> Undo
                </button>
              </SmartHint>
            )}

            {coachMode !== 'club' && (game.phase === 'charleston' || isMindyDiscardTurn) && (
              <SmartHint
                title="Coach Peek"
                text="Highlights Coach's top suggested tile(s) in green right on your rack and explains why!"
              >
                <button
                  type="button"
                  className={`btn btn-sm ${coachPeekOpen ? 'btn-emerald' : 'btn-secondary'}`}
                  onClick={() => {
                    sound.select();
                    setCoachPeekOpen((v) => !v);
                  }}
                >
                  <Lightbulb size={15} /> Coach Peek
                </button>
              </SmartHint>
            )}
          </div>

          {/* Right primary action button (2-step safe confirm!) */}
          <div className="table-action-primary" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {game.phase === 'charleston' ? (
              <>
                <SmartHint
                  title="Skip the Charleston"
                  text="Jump straight into drawing and discarding if you just want to practice main play."
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleSkipCharleston}
                  >
                    Skip Charleston
                  </button>
                </SmartHint>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={selectedIds.length !== 3}
                  onClick={handleConfirmCharlestonPass}
                >
                  <Sparkles size={17} /> Pass 3 Tiles ({selectedIds.length}/3)
                </button>
              </>
            ) : isMindyDiscardTurn ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={!selectedTile}
                onClick={() => selectedTile && executeMindyDiscard(selectedTile)}
              >
                {selectedTile
                  ? `Discard ${tileDisplayName(selectedTile.code)}`
                  : 'Tap a Tile to Discard'}
              </button>
            ) : (
              <span style={{ fontSize: '0.9rem', color: '#cde2d8', fontWeight: 600 }}>
                {mindyCallOptions.length > 0
                  ? 'Choose Call or Pass above ↑'
                  : 'Tablemates playing...'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ========== PRACTICE CARD MODAL ========== */}
      {cardModalOpen && (
        <div className="modal-backdrop" onClick={() => setCardModalOpen(false)}>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Practice Card" onClick={(e) => e.stopPropagation()}>
            <PracticeCardPanel
              matches={mindyMatches}
              pinnedHandId={pinnedHandId}
              onPinHand={(id) => {
                sound.select();
                setPinnedHandId(id);
              }}
              onClose={() => setCardModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* ========== ASK COACH MODAL (100% DETERMINISTIC + OPTIONAL GEMINI) ========== */}
      {askModalOpen && (
        <div className="modal-backdrop" onClick={() => setAskModalOpen(false)}>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Ask Coach" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.4rem' }}>Ask Coach</h2>
              <button type="button" className="btn btn-paper btn-sm" onClick={() => setAskModalOpen(false)}>
                <X size={18} /> Close
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <button type="button" className="btn btn-paper btn-sm" onClick={() => handleBuiltInCoachQ('move')}>
                What should I do now?
              </button>
              <button type="button" className="btn btn-paper btn-sm" onClick={() => handleBuiltInCoachQ('hands')}>
                Which hands am I closest to?
              </button>
              <button type="button" className="btn btn-paper btn-sm" onClick={() => handleBuiltInCoachQ('safe')}>
                Is my selected tile safe?
              </button>
              <button type="button" className="btn btn-paper btn-sm" onClick={() => handleBuiltInCoachQ('rules')}>
                Quick Rules Reminder
              </button>
            </div>

            {coachAnswer ? (
              <div className="coach-whisper" style={{ whiteSpace: 'pre-line', boxShadow: 'none', background: '#f6efe0' }}>
                <div className="coach-avatar">M</div>
                <div style={{ fontSize: '0.96rem' }}>{coachAnswer}</div>
              </div>
            ) : (
              <p style={{ color: 'var(--ink-muted)', margin: '4px 0 8px' }}>
                Tap any question above for instant advice tailored to your exact rack!
              </p>
            )}

            {hasGeminiKey && (
              <form onSubmit={handleAskGemini} style={{ marginTop: 14, display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={customQ}
                  onChange={(e) => setCustomQ(e.target.value)}
                  placeholder="Ask Coach any question about this hand..."
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1.5px solid #cbbca0',
                    fontFamily: 'inherit',
                    fontSize: '0.94rem',
                  }}
                />
                <button type="submit" className="btn btn-emerald btn-sm" disabled={geminiBusy || !customQ.trim()}>
                  <Send size={15} /> {geminiBusy ? '...' : 'Ask'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
