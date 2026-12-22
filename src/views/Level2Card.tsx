import React, { useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { COMPILED_CARD } from '../engine/card';
import { CARD_CHECKS } from '../engine/lessons';
import { sound } from '../engine/sound';
import { makeTileFromCode } from '../engine/tiles';
import { ArrowRight, CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';

interface Level2CardProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

const DEMO_HAND_IDS = ['2026-1', '2468-2', 'wd-3', 'sp-1'];

export const Level2Card: React.FC<Level2CardProps> = ({ onComplete, onNextLevel }) => {
  const [tab, setTab] = useState<'decoder' | 'check'>('decoder');
  const [demoIdx, setDemoIdx] = useState(0);
  const [variantIdx, setVariantIdx] = useState(0);

  // Check quiz state
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const compiled = COMPILED_CARD.find((c) => c.hand.id === DEMO_HAND_IDS[demoIdx]) || COMPILED_CARD[0];
  const target = compiled.targets[variantIdx % compiled.targets.length];
  const q = CARD_CHECKS[qIdx];

  const handleShuffleSuit = () => {
    sound.clack(1.15);
    setVariantIdx((v) => (v + 1) % compiled.targets.length);
  };

  const handlePick = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (id === q.correctId) {
      sound.success();
      setCorrectCount((c) => c + 1);
    } else {
      sound.nudge();
    }
  };

  const handleNextQ = () => {
    sound.select();
    if (qIdx + 1 < CARD_CHECKS.length) {
      setQIdx((i) => i + 1);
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
            Level 2 · Reading the Card
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Crack the Card</h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'decoder' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              sound.select();
              setTab('decoder');
            }}
          >
            1. Live Card Decoder
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'check' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              sound.select();
              setTab('check');
            }}
          >
            2. Card Check ({CARD_CHECKS.length})
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
            Skip to Level 3 <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {tab === 'decoder' ? (
        <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 3 Golden Rules Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <div style={{ background: '#f5efe0', borderRadius: 14, padding: 13 }}>
              <div style={{ fontWeight: 800, color: 'var(--suit-dot)', fontSize: '0.92rem' }}>1. Colors = Different Suits</div>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                One color = 1 suit. Two colors = any 2 suits. Three colors = all 3 suits!
              </div>
            </div>
            <div style={{ background: '#f5efe0', borderRadius: 14, padding: 13 }}>
              <div style={{ fontWeight: 800, color: 'var(--suit-bam)', fontSize: '0.92rem' }}>2. (X) vs. (C)</div>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                <strong>(X)</strong> = you may call discards. <strong>(C)</strong> = Concealed (pick your own until Mah Jongg).
              </div>
            </div>
            <div style={{ background: '#f5efe0', borderRadius: 14, padding: 13 }}>
              <div style={{ fontWeight: 800, color: 'var(--suit-joker)', fontSize: '0.92rem' }}>3. The Joker Rule</div>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                Jokers only go in groups of <strong>3 or more</strong> (Pungs, Kongs, Quints). Never Singles or Pairs!
              </div>
            </div>
          </div>

          {/* Interactive Example Picker */}
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tap a Card line to see the real 14 tiles it represents:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DEMO_HAND_IDS.map((id, idx) => {
                const h = COMPILED_CARD.find((c) => c.hand.id === id)!.hand;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`btn btn-sm ${idx === demoIdx ? 'btn-emerald' : 'btn-paper'}`}
                    onClick={() => {
                      sound.clack(1.08);
                      setDemoIdx(idx);
                      setVariantIdx(0);
                    }}
                  >
                    {h.section}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Highlighted Card Line */}
          <div style={{ background: '#fff', borderRadius: 16, padding: 16, border: '2px solid #e4d6b7' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                {compiled.hand.tokens.map((tok, i) => (
                  <span key={i} className={`card-token color-${tok.color}`} style={{ fontSize: '1.22rem' }}>
                    {tok.text}
                  </span>
                ))}
                <span className={`pill-tag ${compiled.hand.concealed ? 'pill-c' : 'pill-x'}`}>
                  {compiled.hand.concealed ? '(C) Concealed' : '(X) Exposed'}
                </span>
              </div>

              {compiled.targets.length > 1 && (
                <button type="button" className="btn btn-paper btn-sm" onClick={handleShuffleSuit}>
                  <RefreshCw size={15} /> Try Another Suit Combo
                </button>
              )}
            </div>

            <p style={{ margin: '8px 0 0', fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
              <strong>Showing valid combo:</strong> {target.label}
            </p>
          </div>

          {/* Exploded 14 Tiles on Wooden Rack with Joker-Allowed Badges! */}
          <div className="wood-rack">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
              {target.groups.map((grp, gIdx) => (
                <div
                  key={gIdx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(0,0,0,0.2)',
                    padding: '8px 8px 6px',
                    borderRadius: 12,
                  }}
                >
                  <div style={{ display: 'flex', gap: 4 }}>
                    {Array.from({ length: grp.count }).map((_, i) => (
                      <MahjongTile key={i} tile={makeTileFromCode(grp.code, String(i))} size="sm" />
                    ))}
                  </div>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: grp.allowJokers ? '#2d9364' : 'rgba(255,255,255,0.16)',
                      color: '#fff',
                    }}
                  >
                    {grp.allowJokers ? '★ Jokers OK' : 'No Jokers'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sound.select();
                setTab('check');
              }}
            >
              <Sparkles size={18} /> Test My Card Eye →
            </button>
          </div>
        </div>
      ) : done ? (
        <div className="paper-card" style={{ padding: 28, textAlign: 'center' }}>
          <CheckCircle2 size={54} color="var(--ok)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.7rem', marginBottom: 6 }}>
            Card Decoded! ({correctCount} / {CARD_CHECKS.length})
          </h2>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 500, margin: '0 auto 20px' }}>
            You can now read any color-coded line on an American Mah Jongg card like a seasoned player. Next up: the famous Charleston tile pass!
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                setQIdx(0);
                setPicked(null);
                setCorrectCount(0);
                setDone(false);
              }}
            >
              Replay Check
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              Continue to Level 3: Master the Charleston →
            </button>
          </div>
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(18px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="pill-tag pill-pts">Card Check {qIdx + 1} of {CARD_CHECKS.length}</span>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', fontWeight: 600 }}>Score: {correctCount}</span>
          </div>

          {/* Card Line Preview */}
          <div style={{ background: '#fff', border: '2px solid #e3d6b8', borderRadius: 14, padding: '14px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            {q.cardTokens.map((tok, i) => (
              <span key={i} className={`card-token color-${tok.color}`} style={{ fontSize: '1.25rem' }}>
                {tok.text}
              </span>
            ))}
            <span className={`pill-tag ${q.badge === '(C)' ? 'pill-c' : 'pill-x'}`}>{q.badge}</span>
          </div>

          <h2 style={{ fontSize: '1.3rem' }}>{q.question}</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {q.options.map((opt) => {
              const isCorrect = opt.id === q.correctId;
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
                  onClick={() => handlePick(opt.id)}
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
                  {opt.text}
                </button>
              );
            })}
          </div>

          {picked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-in">
              <div className={`coach-whisper ${picked === q.correctId ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 2 }}>
                    {picked === q.correctId ? 'Spot on!' : 'Great question — here is why:'}
                  </div>
                  <div>{q.explanation}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-emerald" onClick={handleNextQ}>
                  {qIdx + 1 < CARD_CHECKS.length ? 'Next Question →' : 'Finish Level 2 →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
