import React, { useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { makeHandFromCodes } from '../engine/lessons';
import { sound } from '../engine/sound';
import { TileCode } from '../engine/tiles';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

interface Level5CharlestonProProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

interface CharlestonDecision {
  id: string;
  tag: string;
  title: string;
  situation: string;
  handCodes: TileCode[];
  options: { id: string; label: string }[];
  correctId: string;
  explanation: string;
  takeaway: string;
}

const CHARLESTON_PRO_CASES: CharlestonDecision[] = [
  {
    id: 'cp-1',
    tag: 'Stop or Continue?',
    title: 'Should You Call "Stop!" After Round 1?',
    situation:
      'You just finished the First Charleston (Right → Across → Left). Look at your rack: you already hold 10 tiles toward 2468 in Dots (222 4444 666 8888) plus a Joker! Only 3 tiles don\'t fit.',
    handCodes: [
      'dot-2', 'dot-2', 'dot-2',
      'dot-4', 'dot-4', 'dot-4',
      'dot-6', 'dot-6',
      'dot-8', 'dot-8', 'joker',
      'bam-9', 'wind-W',
    ],
    options: [
      { id: 'a', label: 'Call "STOP!" — Skip the 2nd Charleston and protect this monster hand!' },
      { id: 'b', label: 'Continue into the 2nd Charleston (3 more passes of 3 tiles)' },
    ],
    correctId: 'a',
    explanation:
      'Call STOP immediately! With 11 of 14 tiles already working for you (only 2 junk tiles left!), continuing into 3 more passes would force you to break up pairs or feed opponents helpful tiles.',
    takeaway: 'Rule of thumb: If you have 2 or fewer bad tiles left after the 1st Charleston, call STOP!',
  },
  {
    id: 'cp-2',
    tag: 'Stop or Continue?',
    title: 'When Should You Continue to the 2nd Charleston?',
    situation:
      'After the 1st Charleston, you have a nice cluster of 5s (Dots & Bams) and 2 Flowers — but you still have 6 scattered singles doing nothing for your hand.',
    handCodes: [
      'flower', 'flower',
      'dot-5', 'dot-5', 'bam-5', 'bam-5', 'crak-5',
      'dot-1', 'dot-9', 'bam-2', 'crak-8', 'wind-N', 'wind-E',
    ],
    options: [
      { id: 'a', label: 'Call "STOP!" — Play with what you have' },
      { id: 'b', label: 'Continue to the 2nd Charleston (Left → Across → Right)!' },
    ],
    correctId: 'b',
    explanation:
      'Definitely continue! With 6 throwaway tiles still sitting on your rack, the 2nd Charleston gives you 9 fresh tiles to find more 5s, Jokers, or Dragons without costing a single turn from the Wall.',
    takeaway: 'If you still have 4+ unwanted tiles after the 1st Charleston, keep passing!',
  },
  {
    id: 'cp-3',
    tag: 'The Blind Pass',
    title: 'Using a Blind Pass on the 3rd Pass',
    situation:
      'It is the 3rd pass (Last Left of the 1st Charleston). You LOVE 12 of your 13 tiles — you only have ONE unwanted tile (9 Crak), and you do NOT want to break up any pairs!',
    handCodes: [
      'flower', 'flower',
      'bam-1', 'bam-1', 'bam-2', 'bam-2', 'bam-2',
      'bam-3', 'bam-3', 'bam-3',
      'dragon-green', 'dragon-green',
      'crak-9',
    ],
    options: [
      { id: 'a', label: 'Pass 9 Crak + steal 2 unseen tiles blindly from the pass coming to you (Blind Pass!)' },
      { id: 'b', label: 'Break up your Green Dragon pair so you can pass 3 tiles from your rack' },
    ],
    correctId: 'a',
    explanation:
      'Master move! On the 3rd pass of the 1st Charleston (Last Left) and the 3rd pass of the 2nd Charleston (Last Right), you are allowed a Blind Pass: put 1 (or 2) of your own tiles down and pass 2 (or 1) incoming tiles straight across without looking!',
    takeaway: 'Never break a strong hand on the 3rd pass — use a Blind Pass (1, 2, or even all 3 unseen)!',
  },
  {
    id: 'cp-4',
    tag: 'Courtesy Pass',
    title: 'The Final Courtesy Pass Across',
    situation:
      'After the Charleston ends, Ruth (sitting across from you) asks: "Would you like a Courtesy Pass?" You have 2 stray tiles left on your rack, and Ruth wants to trade 3.',
    handCodes: [
      'flower', 'flower',
      'crak-3', 'crak-3', 'crak-3',
      'crak-6', 'crak-6', 'crak-6',
      'crak-9', 'crak-9', 'joker',
      'dot-1', 'wind-S',
    ],
    options: [
      { id: 'a', label: 'Trade 2 tiles (whichever player wants FEWER sets the number!)' },
      { id: 'b', label: 'You must trade 3 tiles because Ruth asked for 3' },
    ],
    correctId: 'a',
    explanation:
      'Exactly right! In the optional Courtesy Pass (0–3 tiles directly across), the player who wants the FEWER number of tiles decides! Since you want 2 and Ruth wants 3, you trade 2 tiles each—keeping your 369 Craks hand intact.',
    takeaway: 'Courtesy Pass is 0–3 tiles across, and the smaller number always wins (0 means no pass).',
  },
];

export const Level5CharlestonPro: React.FC<Level5CharlestonProProps> = ({
  onComplete,
  onNextLevel,
}) => {
  const { profile } = useProfile();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const item = CHARLESTON_PRO_CASES[idx];
  const rackTiles = makeHandFromCodes(item.handCodes);

  const handleChoose = (optId: string) => {
    if (picked) return;
    setPicked(optId);
    if (optId === item.correctId) {
      sound.success();
      setScore((s) => s + 1);
    } else {
      sound.nudge();
    }
  };

  const handleNext = () => {
    sound.select();
    if (idx + 1 < CHARLESTON_PRO_CASES.length) {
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
            Level 5 · Intermediate Charleston
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Full Charleston Masterclass</h1>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
          Skip to Level 6 <ArrowRight size={16} />
        </button>
      </div>

      {/* Full Charleston Cheat Strip */}
      <div className="felt-panel" style={{ padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        <div>
          <div style={{ fontSize: '0.76rem', color: 'var(--gold-bright)', fontWeight: 800, textTransform: 'uppercase' }}>1st Charleston (Required)</div>
          <div style={{ fontSize: '0.88rem' }}>Right → Across → <strong>Left (Blind OK)</strong></div>
        </div>
        <div>
          <div style={{ fontSize: '0.76rem', color: 'var(--gold-bright)', fontWeight: 800, textTransform: 'uppercase' }}>2nd Charleston (Optional)</div>
          <div style={{ fontSize: '0.88rem' }}>Left → Across → <strong>Right (Blind OK)</strong></div>
        </div>
        <div>
          <div style={{ fontSize: '0.76rem', color: 'var(--gold-bright)', fontWeight: 800, textTransform: 'uppercase' }}>Courtesy Pass (Optional)</div>
          <div style={{ fontSize: '0.88rem' }}>0–3 tiles straight <strong>Across</strong></div>
        </div>
      </div>

      {done ? (
        <div className="paper-card" style={{ padding: 28, textAlign: 'center' }}>
          <CheckCircle2 size={54} color="var(--ok)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.7rem', marginBottom: 6 }}>
            Charleston Pro, {profile.name}! ({score} / {CHARLESTON_PRO_CASES.length})
          </h2>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 520, margin: '0 auto 20px' }}>
            You now know when to call Stop, how to pull off a Blind Pass without breaking your rack, and how the Courtesy Pass works—and you can use all of them on the Live Table now!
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
              Replay Masterclass
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              <Sparkles size={18} /> Continue to Level 6: Club Strategy →
            </button>
          </div>
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="pill-tag pill-x">{item.tag}</span>
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Lesson {idx + 1} of {CHARLESTON_PRO_CASES.length}
            </span>
          </div>

          <div>
            <h2 style={{ fontSize: '1.38rem', marginBottom: 6 }}>{item.title}</h2>
            <p style={{ margin: 0, fontSize: '1rem' }}>{item.situation}</p>
          </div>

          <div className="wood-rack">
            <div className="tile-rack-grid">
              {rackTiles.map((t) => (
                <MahjongTile key={t.id} tile={t} size="sm" />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {item.options.map((opt) => {
              const isCorrect = opt.id === item.correctId;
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
              <div className={`coach-whisper ${picked === item.correctId ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 3 }}>
                    {picked === item.correctId ? `Brilliant call, ${profile.name}!` : 'Great club secret to learn:'}
                  </div>
                  <div style={{ marginBottom: 8 }}>{item.explanation}</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1b6340', background: 'rgba(38, 145, 94, 0.1)', padding: '6px 10px', borderRadius: 8 }}>
                    ★ Takeaway: {item.takeaway}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-emerald" onClick={handleNext}>
                  {idx + 1 < CHARLESTON_PRO_CASES.length ? 'Next Lesson →' : 'Finish Level 5 →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
