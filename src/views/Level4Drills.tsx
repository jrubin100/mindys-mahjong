import React, { useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { makeHandFromCodes, TABLE_DRILLS } from '../engine/lessons';
import { sound } from '../engine/sound';
import { makeTileFromCode } from '../engine/tiles';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';

interface Level4DrillsProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

export const Level4Drills: React.FC<Level4DrillsProps> = ({ onComplete, onNextLevel }) => {
  const { profile } = useProfile();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const drill = TABLE_DRILLS[idx];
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
    if (idx + 1 < TABLE_DRILLS.length) {
      setIdx((i) => i + 1);
      setPicked(null);
    } else {
      setFinished(true);
      onComplete();
      sound.mahJongg();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={finished} />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            Level 4 · Real Table Smarts
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>30-Second Table Moments</h1>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
          Jump to Live Table <ArrowRight size={16} />
        </button>
      </div>

      {/* Progress Dots */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABLE_DRILLS.map((d, i) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              sound.select();
              setFinished(false);
              setIdx(i);
              setPicked(null);
            }}
            style={{
              height: 10,
              flex: '1 1 28px',
              maxWidth: 68,
              borderRadius: 999,
              background:
                i < idx || finished
                  ? '#36c27c'
                  : i === idx
                  ? 'var(--gold-bright)'
                  : 'rgba(255,255,255,0.2)',
            }}
            aria-label={`Jump to drill ${i + 1}: ${d.title}`}
          />
        ))}
      </div>

      {finished ? (
        <div className="paper-card" style={{ padding: 28, textAlign: 'center' }}>
          <CheckCircle2 size={56} color="var(--ok)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.75rem', marginBottom: 6 }}>
            Club-Ready Instincts! ({score} / {TABLE_DRILLS.length})
          </h2>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 520, margin: '0 auto 20px' }}>
            You just handled Joker swaps, concealed traps, dead-tile pivots, and reading opponents' exposures. Pull up a chair — Bea, Ruth, and Evelyn are waiting at the Live Table!
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                setIdx(0);
                setPicked(null);
                setScore(0);
                setFinished(false);
              }}
            >
              Replay Drills
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              Play at the Live 4-Player Table →
            </button>
          </div>
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="pill-tag pill-x">{drill.tag}</span>
              <span className="pill-tag pill-pts">{drill.difficulty}</span>
            </div>
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Moment {idx + 1} of {TABLE_DRILLS.length}
            </span>
          </div>

          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: 6 }}>{drill.title}</h2>
            <p style={{ margin: 0, fontSize: '1.01rem', color: 'var(--ink)' }}>{drill.situation}</p>
          </div>

          {/* Opponent Exposures or Focus Discard */}
          {(drill.exposedOnTable || drill.focusDiscard || drill.deadNote) && (
            <div style={{ background: '#164435', color: 'var(--cream)', borderRadius: 16, padding: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: 16 }}>
              {drill.exposedOnTable && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {drill.exposedOnTable.map((exp, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
                        {exp.player}'s Exposed Rack:
                      </span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {exp.codes.map((c, j) => (
                          <MahjongTile key={j} tile={makeTileFromCode(c, String(j))} size="sm" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {drill.focusDiscard && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '0.92rem' }}>
                    Just Discarded:
                  </div>
                  <MahjongTile tile={makeTileFromCode(drill.focusDiscard, 'focus')} size="md" suggested />
                </div>
              )}

              {drill.deadNote && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: 10, fontSize: '0.88rem' }}>
                  <ShieldAlert size={18} color="#f5cf7b" />
                  <span>{drill.deadNote}</span>
                </div>
              )}
            </div>
          )}

          {/* Mindy's Rack */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Your Rack
            </div>
            <div className="wood-rack">
              <div className="tile-rack-grid">
                {rackTiles.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="sm" />
                ))}
              </div>
            </div>
          </div>

          {/* Choices */}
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
                    {picked === drill.correctId ? `Sharp call, ${profile.name}!` : 'Great learning moment:'}
                  </div>
                  <div style={{ marginBottom: 8 }}>{drill.coachAnswer}</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1b6340', background: 'rgba(38, 145, 94, 0.1)', padding: '6px 10px', borderRadius: 8 }}>
                    ★ Takeaway: {drill.takeaway}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-emerald" onClick={handleNext}>
                  {idx + 1 < TABLE_DRILLS.length ? 'Next Table Moment →' : 'Finish Level 4 →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
