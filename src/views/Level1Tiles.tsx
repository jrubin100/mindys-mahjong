import React, { useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { TILE_FAMILIES, TILE_QUIZ } from '../engine/lessons';
import { sound } from '../engine/sound';
import { makeTileFromCode, tileDisplayName } from '../engine/tiles';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

interface Level1TilesProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

export const Level1Tiles: React.FC<Level1TilesProps> = ({ onComplete, onNextLevel }) => {
  const { profile } = useProfile();
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [familyIdx, setFamilyIdx] = useState(0);
  const [inspectedTile, setInspectedTile] = useState<string | null>(null);

  // Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const family = TILE_FAMILIES[familyIdx];
  const currentQ = TILE_QUIZ[qIdx];

  const handlePickChoice = (choiceId: string) => {
    if (pickedId) return;
    setPickedId(choiceId);
    if (choiceId === currentQ.correctId) {
      sound.success();
      setScore((s) => s + 1);
    } else {
      sound.nudge();
    }
  };

  const handleNextQuestion = () => {
    sound.select();
    if (qIdx + 1 < TILE_QUIZ.length) {
      setQIdx((i) => i + 1);
      setPickedId(null);
    } else {
      setQuizDone(true);
      onComplete();
      sound.mahJongg();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={quizDone} />
      {/* Header Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            Level 1 · The 152 Tiles
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Meet the Tiles</h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'explore' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              sound.select();
              setMode('explore');
            }}
          >
            1. Tile Gallery
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'quiz' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              sound.select();
              setMode('quiz');
            }}
          >
            2. Quick Check ({TILE_QUIZ.length})
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
            Skip to Level 2 <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {mode === 'explore' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Family Tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {TILE_FAMILIES.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                className={`btn btn-sm ${idx === familyIdx ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  sound.clack(1.05 + idx * 0.05);
                  setFamilyIdx(idx);
                  setInspectedTile(null);
                }}
              >
                {f.name}
              </button>
            ))}
          </div>

          {/* Showcase Paper Card */}
          <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.45rem', color: family.color }}>{family.name}</h2>
                <p style={{ margin: '2px 0 0', color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                  {family.subtitle} · <strong>{family.countNote}</strong>
                </p>
              </div>
              {inspectedTile && (
                <span className="pill-tag pill-match" style={{ alignSelf: 'center', fontSize: '0.88rem', padding: '6px 14px' }}>
                  Tapped: {tileDisplayName(inspectedTile)}
                </span>
              )}
            </div>

            {/* Interactive Wooden Tile Tray */}
            <div className="wood-rack" style={{ marginBottom: 18 }}>
              <div className="tile-rack-grid">
                {family.sampleCodes.map((code, i) => {
                  const tile = makeTileFromCode(code, String(i));
                  return (
                    <MahjongTile
                      key={`${code}-${i}`}
                      tile={tile}
                      size="lg"
                      selected={inspectedTile === code && i === family.sampleCodes.indexOf(code)}
                      onClick={() => {
                        sound.clack(1.1);
                        setInspectedTile(code);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <p style={{ fontSize: '1.02rem', margin: '0 0 14px', color: 'var(--ink)' }}>
              {family.summary}
            </p>

            {/* Coach Tip */}
            <div className="coach-whisper" style={{ background: '#f7f1e1', boxShadow: 'none' }}>
              <div className="coach-avatar">M</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#8a6016', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Table Secret
                </div>
                <div style={{ marginTop: 2 }}>{family.proTip}</div>
              </div>
            </div>

            {/* Bottom Nav */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-paper"
                disabled={familyIdx === 0}
                onClick={() => {
                  sound.select();
                  setFamilyIdx((i) => i - 1);
                  setInspectedTile(null);
                }}
              >
                ← Previous Suit
              </button>

              {familyIdx < TILE_FAMILIES.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-emerald"
                  onClick={() => {
                    sound.select();
                    setFamilyIdx((i) => i + 1);
                    setInspectedTile(null);
                  }}
                >
                  Next: {TILE_FAMILIES[familyIdx + 1].name} →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    sound.success();
                    setMode('quiz');
                  }}
                >
                  <Sparkles size={18} /> Ready for the 1-Minute Quick Check →
                </button>
              )}
            </div>
          </div>
        </div>
      ) : quizDone ? (
        <div className="paper-card" style={{ padding: 28, textAlign: 'center' }}>
          <CheckCircle2 size={54} color="var(--ok)" style={{ marginBottom: 10 }} />
          <h2 style={{ fontSize: '1.7rem', marginBottom: 6 }}>
            Nicely done, {profile.name}! ({score} / {TILE_QUIZ.length})
          </h2>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 500, margin: '0 auto 20px' }}>
            You know the suits, the 1-Bam Bird, the suit-Dragon partners, Soap as zero, and the Golden Rule of Jokers. You are ready to decode the Card!
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                setQIdx(0);
                setPickedId(null);
                setScore(0);
                setQuizDone(false);
              }}
            >
              Play Check Again
            </button>
            <button type="button" className="btn btn-primary btn-lg" onClick={onNextLevel}>
              Continue to Level 2: Crack the Card →
            </button>
          </div>
        </div>
      ) : (
        <div className="paper-card" style={{ padding: 'clamp(18px, 3vw, 28px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="pill-tag pill-pts">
              Question {qIdx + 1} of {TILE_QUIZ.length}
            </span>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Score: {score}
            </span>
          </div>

          <h2 style={{ fontSize: '1.35rem', marginBottom: 16 }}>{currentQ.prompt}</h2>

          {currentQ.showCodes.length > 0 && (
            <div className="wood-rack" style={{ marginBottom: 18 }}>
              <div className="tile-rack-grid">
                {currentQ.showCodes.map((code, i) => (
                  <MahjongTile key={i} tile={makeTileFromCode(code, String(i))} size="md" />
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {currentQ.choices.map((ch) => {
              const isPicked = pickedId === ch.id;
              const isCorrect = ch.id === currentQ.correctId;
              let bg = 'var(--cream-warm)';
              let border = '#d8cab0';
              if (pickedId) {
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
                  key={ch.id}
                  type="button"
                  disabled={Boolean(pickedId)}
                  onClick={() => handlePickChoice(ch.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: bg,
                    border: `2px solid ${border}`,
                    textAlign: 'left',
                    fontWeight: 600,
                    color: 'var(--ink)',
                    opacity: 1,
                  }}
                >
                  {ch.tileCode && (
                    <MahjongTile tile={makeTileFromCode(ch.tileCode, '0')} size="sm" />
                  )}
                  <span style={{ fontSize: '0.98rem' }}>{ch.label}</span>
                </button>
              );
            })}
          </div>

          {pickedId && (
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }} className="animate-in">
              <div className={`coach-whisper ${pickedId === currentQ.correctId ? 'success' : 'warning'}`} style={{ boxShadow: 'none' }}>
                <div className="coach-avatar">M</div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 2 }}>
                    {pickedId === currentQ.correctId ? 'Spot on!' : 'Good try — here is the trick:'}
                  </div>
                  <div>{currentQ.explanation}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-emerald" onClick={handleNextQuestion}>
                  {qIdx + 1 < TILE_QUIZ.length ? 'Next Question →' : 'Finish Level 1 →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
