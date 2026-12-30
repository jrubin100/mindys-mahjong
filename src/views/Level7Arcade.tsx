import React, { useMemo, useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { CardSection, COMPILED_CARD, formatHandTokensText } from '../engine/card';
import { checkMahJongg, evaluateAllHands } from '../engine/evaluator';
import { sound } from '../engine/sound';
import {
  createFullDeck,
  makeTileFromCode,
  makeTilesFromCodes,
  shuffleTiles,
  sortTilesBySuit,
  Tile,
  TileCode,
  tileDisplayName,
} from '../engine/tiles';
import { Flame, RefreshCw, Sparkles, Trophy, Zap } from 'lucide-react';

interface Level7ArcadeProps {
  onComplete: () => void;
  onPlayTable: () => void;
}

type ArcadeGameMode = 'wait' | 'sprint';

interface WaitPuzzle {
  hand13: Tile[];
  winningCode: TileCode;
  choices: TileCode[];
  handSection: CardSection;
  handPattern: string;
  targetLabel: string;
}

interface SprintPuzzle {
  hand13: Tile[];
  bestSection: CardSection;
  bestPattern: string;
  bestMatched: number;
  choices: CardSection[];
}

function generateWaitPuzzle(): WaitPuzzle {
  // Pick a random non-Quint hand (or Quint with Jokers!) and remove 1 tile to create a 13-tile Ready hand!
  const pool = COMPILED_CARD.filter((c) => c.hand.section !== 'Quints');
  const compiled = pool[Math.floor(Math.random() * pool.length)];
  const target = compiled.targets[Math.floor(Math.random() * compiled.targets.length)];

  const allCodes: TileCode[] = [];
  for (const g of target.groups) {
    for (let i = 0; i < g.count; i++) allCodes.push(g.code);
  }

  // Pick 1 tile to remove as the winning wait tile
  const removeIdx = Math.floor(Math.random() * allCodes.length);
  const winningCode = allCodes[removeIdx];
  const remaining13Codes = allCodes.filter((_, i) => i !== removeIdx);
  const hand13 = sortTilesBySuit(makeTilesFromCodes(remaining13Codes));

  // Build 3 realistic distractor tiles that do NOT win Mah Jongg
  const distractors: TileCode[] = [];
  const candidates: TileCode[] = shuffleTiles(createFullDeck())
    .map((t) => t.code)
    .filter((c) => c !== 'joker' && c !== winningCode);

  for (const cand of candidates) {
    if (distractors.includes(cand)) continue;
    const testHand = [...hand13, makeTileFromCode(cand, 'test')];
    if (!checkMahJongg(testHand, [])) {
      distractors.push(cand);
    }
    if (distractors.length === 3) break;
  }

  const choices = [winningCode, ...distractors].sort(() => Math.random() - 0.5);

  return {
    hand13,
    winningCode,
    choices,
    handSection: compiled.hand.section,
    handPattern: formatHandTokensText(compiled.hand),
    targetLabel: target.label,
  };
}

function generateSprintPuzzle(): SprintPuzzle {
  // Deal a realistic 13-tile rack (boosted slightly so there's a clear winner!)
  const deck = shuffleTiles(createFullDeck());
  const hand13 = sortTilesBySuit(deck.slice(0, 13));
  const matches = evaluateAllHands(hand13, [], {}, 10);
  const best = matches[0];

  const allSections: CardSection[] = [
    '2026',
    '2468',
    'Any Like Numbers',
    'Consecutive Run',
    '13579',
    'Winds - Dragons',
    '369',
    'Singles and Pairs',
  ];
  const others = allSections
    .filter((s) => s !== best.hand.section)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const choices = [best.hand.section, ...others].sort(() => Math.random() - 0.5);

  return {
    hand13,
    bestSection: best.hand.section,
    bestPattern: formatHandTokensText(best.hand),
    bestMatched: best.matchedCount,
    choices,
  };
}

export const Level7Arcade: React.FC<Level7ArcadeProps> = ({ onComplete, onPlayTable }) => {
  const { profile, recordArcadeScore } = useProfile();
  const [gameMode, setGameMode] = useState<ArcadeGameMode>('wait');
  const [waitPuzzle, setWaitPuzzle] = useState<WaitPuzzle>(() => generateWaitPuzzle());
  const [sprintPuzzle, setSprintPuzzle] = useState<SprintPuzzle>(() => generateSprintPuzzle());
  const [picked, setPicked] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  const bestScore = useMemo(
    () => Math.max(profile.stats.arcadeBest, sessionScore),
    [profile.stats.arcadeBest, sessionScore]
  );

  const handlePickWait = (code: TileCode) => {
    if (picked) return;
    setPicked(code);
    if (code === waitPuzzle.winningCode) {
      sound.mahJongg();
      const nextStreak = streak + 1;
      const nextScore = sessionScore + 10 + (nextStreak >= 3 ? 5 : 0);
      setStreak(nextStreak);
      setSessionScore(nextScore);
      recordArcadeScore(nextScore);
      if (nextStreak >= 3) {
        onComplete();
        setShowBurst(true);
        setTimeout(() => setShowBurst(false), 1800);
      }
    } else {
      sound.nudge();
      setStreak(0);
    }
  };

  const handlePickSprint = (sec: CardSection) => {
    if (picked) return;
    setPicked(sec);
    if (sec === sprintPuzzle.bestSection) {
      sound.success();
      const nextStreak = streak + 1;
      const nextScore = sessionScore + 10;
      setStreak(nextStreak);
      setSessionScore(nextScore);
      recordArcadeScore(nextScore);
      if (nextStreak >= 3) {
        onComplete();
        setShowBurst(true);
        setTimeout(() => setShowBurst(false), 1800);
      }
    } else {
      sound.nudge();
      setStreak(0);
    }
  };

  const nextRound = () => {
    sound.shuffle();
    setPicked(null);
    if (gameMode === 'wait') setWaitPuzzle(generateWaitPuzzle());
    else setSprintPuzzle(generateSprintPuzzle());
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={showBurst} />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            <Zap size={13} /> Level 7 · Endless Speed Training
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Quick-Fire Pattern Arcade</h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="icon-pill active">
            <Flame size={15} /> Streak: {streak}
          </span>
          <span className="icon-pill">
            <Trophy size={15} /> Best: {bestScore}
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${gameMode === 'wait' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            sound.select();
            setGameMode('wait');
            setPicked(null);
            setWaitPuzzle(generateWaitPuzzle());
          }}
        >
          1. Spot the Winning Tile ("What's Your Wait?")
        </button>
        <button
          type="button"
          className={`btn btn-sm ${gameMode === 'sprint' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            sound.select();
            setGameMode('sprint');
            setPicked(null);
            setSprintPuzzle(generateSprintPuzzle());
          }}
        >
          2. Pattern Sprint (Spot the Best Section!)
        </button>
      </div>

      {gameMode === 'wait' ? (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span className="pill-tag pill-match" style={{ marginBottom: 6 }}>
              1 Tile Away from Mah Jongg!
            </span>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>
              Which single tile wins Mah Jongg for this rack?
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
              Hint: Look at the pattern on the rack — it belongs to the <strong>{waitPuzzle.handSection}</strong> section!
            </p>
          </div>

          <div className="wood-rack">
            <div className="tile-rack-grid">
              {waitPuzzle.hand13.map((t) => (
                <MahjongTile key={t.id} tile={t} size="md" />
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            {waitPuzzle.choices.map((code) => {
              const isCorrect = code === waitPuzzle.winningCode;
              const isPicked = picked === code;
              let bg = 'var(--cream-warm)';
              let border = '#d8cab0';
              if (picked) {
                if (isCorrect) {
                  bg = 'var(--ok-bg)';
                  border = 'var(--ok)';
                } else if (isPicked) {
                  bg = 'var(--danger-bg)';
                  border = 'var(--danger)';
                }
              }
              return (
                <button
                  key={code}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => handlePickWait(code)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    padding: '12px 10px',
                    borderRadius: 16,
                    background: bg,
                    border: `2px solid ${border}`,
                    fontWeight: 700,
                    color: 'var(--ink)',
                    opacity: 1,
                  }}
                >
                  <MahjongTile tile={makeTileFromCode(code, 'opt')} size="sm" disableHint />
                  <span>{tileDisplayName(code)}</span>
                </button>
              );
            })}
          </div>

          {picked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-in">
              <div className={`coach-whisper ${picked === waitPuzzle.winningCode ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 2 }}>
                    {picked === waitPuzzle.winningCode
                      ? `MAH JONGG EYE, ${profile.name.toUpperCase()}!`
                      : `The winning tile was ${tileDisplayName(waitPuzzle.winningCode)}!`}
                  </div>
                  <div>
                    Completes <strong>{waitPuzzle.handSection}</strong>: <strong>{waitPuzzle.handPattern}</strong> ({waitPuzzle.targetLabel}).
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-paper" onClick={onPlayTable}>
                  Go to Live Table
                </button>
                <button type="button" className="btn btn-primary" onClick={nextRound}>
                  <RefreshCw size={16} /> Next Hand →
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span className="pill-tag pill-x" style={{ marginBottom: 6 }}>
              Fresh 13-Tile Deal
            </span>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>
              Scan fast! Which Card section fits this rack BEST?
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
              Builds lightning-fast opening-hand vision before your very first Charleston pass!
            </p>
          </div>

          <div className="wood-rack">
            <div className="tile-rack-grid">
              {sprintPuzzle.hand13.map((t) => (
                <MahjongTile key={t.id} tile={t} size="md" />
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
            {sprintPuzzle.choices.map((sec) => {
              const isCorrect = sec === sprintPuzzle.bestSection;
              const isPicked = picked === sec;
              let bg = 'var(--cream-warm)';
              let border = '#d8cab0';
              if (picked) {
                if (isCorrect) {
                  bg = 'var(--ok-bg)';
                  border = 'var(--ok)';
                } else if (isPicked) {
                  bg = 'var(--danger-bg)';
                  border = 'var(--danger)';
                }
              }
              return (
                <button
                  key={sec}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => handlePickSprint(sec)}
                  style={{
                    padding: '15px 14px',
                    borderRadius: 14,
                    background: bg,
                    border: `2px solid ${border}`,
                    fontWeight: 700,
                    fontSize: '1rem',
                    color: 'var(--ink)',
                    opacity: 1,
                  }}
                >
                  {sec}
                </button>
              );
            })}
          </div>

          {picked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-in">
              <div className={`coach-whisper ${picked === sprintPuzzle.bestSection ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 2 }}>
                    {picked === sprintPuzzle.bestSection
                      ? `Lightning eye, ${profile.name}!`
                      : `Top section was ${sprintPuzzle.bestSection}!`}
                  </div>
                  <div>
                    Strongest match: <strong>{sprintPuzzle.bestSection}</strong> ({sprintPuzzle.bestPattern}) with{' '}
                    <strong>{sprintPuzzle.bestMatched} / 14 tiles</strong> already matched!
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary" onClick={nextRound}>
                  <Sparkles size={16} /> Deal Next Rack →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
