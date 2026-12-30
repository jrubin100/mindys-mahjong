import React, { useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { makeHandFromCodes, TableDrill } from '../engine/lessons';
import { sound } from '../engine/sound';
import { makeTileFromCode } from '../engine/tiles';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';

interface Level6ClubDrillsProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

const CLUB_DRILLS: TableDrill[] = [
  {
    id: 'club-1',
    tag: 'Holding Exposures',
    difficulty: 'Club Sharp',
    title: 'Don\'t Expose Too Early!',
    situation:
      'It\'s only Turn 2! You are 5 tiles away from winning 2468 in Dots (still missing a pair of 2 Dots and three 8 Dots). Bea just threw a 4 Dot. Should you call it to expose 4444 right now?',
    handCodes: [
      'dot-2', 'dot-4', 'dot-4', 'dot-4', 'dot-6', 'dot-6', 'dot-8',
      'bam-3', 'bam-5', 'crak-2', 'crak-7', 'wind-N', 'joker',
    ],
    focusDiscard: 'dot-4',
    options: [
      { id: 'a', label: 'Wait! Pass for now — stay flexible until you\'re closer!' },
      { id: 'b', label: 'Call immediately and put four 4 Dots on top of your rack!' },
    ],
    correctId: 'a',
    coachAnswer:
      'Savvy restraint! Exposing 4444 on Turn 2 locks you into one narrow path while you still have 5 tiles to go—AND warns Bea, Ruth, and Evelyn to stop throwing Dots! Stay quiet until you have your pairs or are 2–3 tiles away.',
    takeaway: 'Early exposures advertise your hand and kill your ability to pivot. Keep your cards close early!',
  },
  {
    id: 'club-2',
    tag: 'Wall Game Defense',
    difficulty: 'Club Sharp',
    title: 'Time to Play Pure Defense!',
    situation:
      'Only 14 tiles are left in the Wall! You are still 4 tiles away from Mah Jongg. Meanwhile, Evelyn has TWO exposures in Craks (333 Craks & 666 Craks) and Bea has THREE exposures in Bams! You just drew a 9 Crak.',
    handCodes: [
      'flower', 'flower', 'dot-2', 'dot-2', 'dot-5', 'dot-7', 'dot-8',
      'bam-2', 'bam-6', 'crak-9', 'wind-E', 'wind-W', 'dragon-soap', 'joker',
    ],
    exposedOnTable: [
      { player: 'Evelyn', codes: ['crak-3', 'crak-3', 'crak-3'] },
      { player: 'Evelyn', codes: ['crak-6', 'crak-6', 'crak-6'] },
    ],
    deadNote: 'Three East Winds are already sitting in the discard pile. Zero 9 Craks have been thrown.',
    options: [
      { id: 'a', label: 'Discard the 9 Crak — it doesn\'t fit your Dots hand' },
      { id: 'b', label: 'HOLD the 9 Crak! Throw the dead East Wind and play for a Wall Game!' },
    ],
    correctId: 'b',
    coachAnswer:
      'Club champion defense! Evelyn has 333 and 666 Craks exposed — she is almost certainly screaming for 9 Craks (and Red Dragons) to win 369! Throwing 9 Crak hands her the game. Throwing the dead East Wind keeps everyone safe and pushes for a draw!',
    takeaway: 'When you\'re far behind late in the hand, stop chasing your own win—throw dead tiles and protect the table!',
  },
  {
    id: 'club-3',
    tag: 'Two-Way Wait',
    difficulty: 'Club Sharp',
    title: 'Double Your Winning Chances!',
    situation:
      'You are ONE tile away from winning Consecutive Run (FF 1111 2222 3333 in Bams: FF + 4444 + 5555 + 6666)! You hold 3 Flowers, four 4 Bams, three 5 Bams, and three 6 Bams (plus 1 Joker). Which tile should you discard?',
    handCodes: [
      'flower', 'flower', 'flower',
      'bam-4', 'bam-4', 'bam-4', 'bam-4',
      'bam-5', 'bam-5', 'bam-5',
      'bam-6', 'bam-6', 'bam-6', 'joker',
    ],
    options: [
      { id: 'a', label: 'Discard the extra 3rd Flower — now BOTH 5 Bam AND 6 Bam win Mah Jongg!' },
      { id: 'b', label: 'Discard a 5 Bam and keep all 3 Flowers' },
    ],
    correctId: 'a',
    explanation: '',
    coachAnswer:
      'Textbook shark math! With FF + 4444 + 555 + 666 + 1 Joker, tossing the extra Flower means your Joker fills WHICHEVER Kong you don\'t draw — so drawing OR calling a 5 Bam, 6 Bam, or another Joker ALL give you instant Mah Jongg!',
    takeaway: 'A single Joker paired with two 3-tile sets creates a lethal 2-way wait (twice as many winning tiles!).',
  } as TableDrill,
  {
    id: 'club-4',
    tag: 'Joker Protection',
    difficulty: 'Club Sharp',
    title: 'Don\'t Give Away a Free Joker!',
    situation:
      'You\'re playing 2468 (FF 2222 4444 6666 in 3 suits). You hold THREE natural 4 Bams + a Joker, and Ruth just threw the 4th 4 Bam! How should you expose your Kong of 4 Bams?',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-2', 'dot-2',
      'bam-4', 'bam-4', 'bam-4',
      'crak-6', 'crak-6', 'crak-6', 'joker',
    ],
    focusDiscard: 'bam-4',
    options: [
      { id: 'a', label: 'Expose all FOUR natural 4 Bams — keep your Joker safely hidden for 6 Craks!' },
      { id: 'b', label: 'Expose three 4 Bams + your Joker and keep one 4 Bam in your rack' },
    ],
    correctId: 'a',
    coachAnswer:
      'Clean & sharp! Putting all 4 natural 4 Bams on the rack gives opponents ZERO Jokers to steal, AND your hidden Joker instantly finishes your 6 Crak Kong for Mah Jongg!',
    takeaway: 'Always expose natural tiles before Jokers whenever possible — never donate a free Joker exchange!',
  },
  {
    id: 'club-5',
    tag: 'The Pivot Lab',
    difficulty: 'Club Sharp',
    title: 'Mid-Game Escape Hatch!',
    situation:
      'You started going for 2026 (FF 2026 2222 6666), but all FOUR Soaps (0s) have already been discarded on the table! Look closely at your rack—what is your cleanest 1-step pivot?',
    handCodes: [
      'flower', 'flower',
      'dot-2', 'dot-2', 'dot-6', 'dot-6',
      'bam-2', 'bam-2', 'bam-2',
      'crak-6', 'crak-6', 'crak-6', 'joker',
    ],
    deadNote: 'All 4 Soaps (White Dragons) are dead in the discard pile!',
    options: [
      { id: 'a', label: 'Pivot to 2468: FF 2222 (Bams) + 4444 (Dots) + 6666 (Craks) — keeps 10 tiles!' },
      { id: 'b', label: 'Keep waiting for a Soap — maybe someone has one hidden' },
      { id: 'c', label: 'Throw everything away and start Winds-Dragons from scratch' },
    ],
    correctId: 'a',
    coachAnswer:
      'Smooth pivot! Since 4 Soaps are visible in the discard pile, 2026 is 100% impossible. Pivoting to 2468 (FF + 2222 Bams + 4444 Dots + 6666 Craks) saves your Flowers, your 2 Bams, your 6 Craks, and your Joker — keeping you right in the race!',
    takeaway: '2026 hands share DNA with 2468 — if Soap dies, 2468 is your best built-in escape hatch!',
  },
  {
    id: 'club-6',
    tag: 'Multi-Rack Defense',
    difficulty: 'Club Sharp',
    title: 'Reading Two Exposed Racks at Once',
    situation:
      'Late in the game, you need to pick the SAFEST single discard among: 7 Bam, North Wind, or 1 Dot. Look closely at what Bea AND Ruth have exposed!',
    handCodes: [
      'flower', 'flower',
      'crak-2', 'crak-2', 'crak-4', 'crak-4', 'crak-4',
      'crak-6', 'crak-6', 'crak-8', 'crak-8',
      'bam-7', 'wind-N', 'dot-1',
    ],
    exposedOnTable: [
      { player: 'Bea', codes: ['bam-5', 'bam-5', 'bam-5', 'joker'] },
      { player: 'Ruth', codes: ['wind-S', 'wind-S', 'wind-S', 'wind-S'] },
    ],
    deadNote: 'Two 1 Dots are already in the discard pile. Zero 7 Bams or North Winds have been thrown.',
    options: [
      { id: 'a', label: 'Discard 7 Bam' },
      { id: 'b', label: 'Discard North Wind' },
      { id: 'c', label: 'Discard 1 Dot' },
    ],
    correctId: 'c',
    coachAnswer:
      'Ice-cold table reading! Bea exposed 5 Bams (could be playing 13579 Bams or Consecutive Run 5-6-7!), and Ruth exposed South Winds (almost certainly wants North Winds!). Meanwhile, two 1 Dots are already dead and fit neither rack.',
    takeaway: 'Scan ALL exposed racks before throwing — the safest tile is one that fits no one\'s pattern AND is already appearing in the discards.',
  },
];

export const Level6ClubDrills: React.FC<Level6ClubDrillsProps> = ({
  onComplete,
  onNextLevel,
}) => {
  const { profile } = useProfile();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const drill = CLUB_DRILLS[idx];
  const rackTiles = makeHandFromCodes(drill.handCodes);

  const handleChoose = (optId: string) => {
    if (picked) return;
    setPicked(optId);
    if (optId === drill.correctId) {
      sound.success();
      setScore((s) => s + 1);
    } else {
      sound.nudge();
    }
  };

  const handleNext = () => {
    sound.select();
    if (idx + 1 < CLUB_DRILLS.length) {
      setIdx((i) => i + 1);
      setPicked(null);
    } else {
      setDone(true);
      onComplete();
      sound.mahJongg();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={done} />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            Level 6 · Club Shark Strategy
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Advanced Club Tactics</h1>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
          Try Pattern Arcade <ArrowRight size={16} />
        </button>
      </div>

      {/* Progress Pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {CLUB_DRILLS.map((d, i) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              sound.select();
              setDone(false);
              setIdx(i);
              setPicked(null);
            }}
            style={{
              height: 10,
              flex: '1 1 28px',
              maxWidth: 74,
              borderRadius: 999,
              background:
                i < idx || done
                  ? '#36c27c'
                  : i === idx
                  ? 'var(--gold-bright)'
                  : 'rgba(255,255,255,0.2)',
            }}
            aria-label={`Jump to tactic ${i + 1}: ${d.title}`}
          />
        ))}
      </div>

      {done ? (
        <div className="paper-card" style={{ padding: 28, textAlign: 'center' }}>
          <CheckCircle2 size={56} color="var(--ok)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.7rem', marginBottom: 6 }}>
            Table Shark Status, {profile.name}! ({score} / {CLUB_DRILLS.length})
          </h2>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 520, margin: '0 auto 20px' }}>
            You just mastered Wall Game defense, 2-way waits, holding early exposures, Joker protection, and mid-game pivots. Ready to test your speed in the Pattern Arcade?
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                setIdx(0);
                setPicked(null);
                setScore(0);
                setDone(false);
              }}
            >
              Replay Club Tactics
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              Enter Level 7: Quick-Fire Pattern Arcade →
            </button>
          </div>
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="pill-tag pill-c">{drill.tag}</span>
              <span className="pill-tag pill-pts">{drill.difficulty}</span>
            </div>
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Tactic {idx + 1} of {CLUB_DRILLS.length}
            </span>
          </div>

          <div>
            <h2 style={{ fontSize: '1.38rem', marginBottom: 6 }}>{drill.title}</h2>
            <p style={{ margin: 0, fontSize: '1rem' }}>{drill.situation}</p>
          </div>

          {(drill.exposedOnTable || drill.focusDiscard || drill.deadNote) && (
            <div style={{ background: '#164435', color: 'var(--cream)', borderRadius: 16, padding: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: 14 }}>
              {drill.exposedOnTable && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {drill.exposedOnTable.map((exp, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '0.88rem' }}>
                        {exp.player}'s Exposed Rack:
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {exp.codes.map((c, j) => (
                          <MahjongTile key={j} tile={makeTileFromCode(c, String(j))} size="sm" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {drill.focusDiscard && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '0.9rem' }}>Just Discarded:</div>
                  <MahjongTile tile={makeTileFromCode(drill.focusDiscard, 'club-focus')} size="md" suggested />
                </div>
              )}

              {drill.deadNote && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: 10, fontSize: '0.86rem' }}>
                  <ShieldAlert size={18} color="#f5cf7b" />
                  <span>{drill.deadNote}</span>
                </div>
              )}
            </div>
          )}

          <div className="wood-rack">
            <div className="tile-rack-grid">
              {rackTiles.map((t) => (
                <MahjongTile key={t.id} tile={t} size="sm" />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {drill.options.map((opt) => {
              const isCorrect = opt.id === drill.correctId;
              const isPicked = picked === opt.id;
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
                  key={opt.id}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => handleChoose(opt.id)}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 14,
                    background: bg,
                    border: `2px solid ${border}`,
                    textAlign: 'left',
                    fontWeight: 600,
                    fontSize: '0.98rem',
                    color: 'var(--ink)',
                    opacity: 1,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {picked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-in">
              <div className={`coach-whisper ${picked === drill.correctId ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 3 }}>
                    {picked === drill.correctId ? `Masterful read, ${profile.name}!` : 'Pro strategy insight:'}
                  </div>
                  <div style={{ marginBottom: 8 }}>{drill.coachAnswer}</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1b6340', background: 'rgba(38, 145, 94, 0.1)', padding: '6px 10px', borderRadius: 8 }}>
                    ★ Takeaway: {drill.takeaway}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-emerald" onClick={handleNext}>
                  {idx + 1 < CLUB_DRILLS.length ? 'Next Tactic →' : 'Finish Level 6 →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
