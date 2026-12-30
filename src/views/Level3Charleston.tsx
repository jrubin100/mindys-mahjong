import React, { useMemo, useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { describeTilePlainEnglish, useGuideMode } from '../context/GuideModeContext';
import { formatHandTokensText } from '../engine/card';
import { evaluateAllHands, recommendCharlestonPass } from '../engine/evaluator';
import { CHARLESTON_DEALS, makeHandFromCodes } from '../engine/lessons';
import { sound } from '../engine/sound';
import { createFullDeck, shuffleTiles, sortTilesByNumber, sortTilesBySuit, Tile, tileShortName } from '../engine/tiles';
import { ArrowRight, RefreshCw, Sparkles } from 'lucide-react';

interface Level3CharlestonProps {
  onComplete: () => void;
  onNextLevel: () => void;
}

export const Level3Charleston: React.FC<Level3CharlestonProps> = ({
  onComplete,
  onNextLevel,
}) => {
  const { hintsEnabled } = useGuideMode();
  const [dealIdx, setDealIdx] = useState(0);
  const [hand, setHand] = useState<Tile[]>(() => makeHandFromCodes(CHARLESTON_DEALS[0].handCodes));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<'suit' | 'number'>('suit');
  const [checked, setChecked] = useState(false);
  const [jokerWarning, setJokerWarning] = useState(false);
  const [completedRounds, setCompletedRounds] = useState(0);

  const sortedHand = useMemo(
    () => (sortMode === 'suit' ? sortTilesBySuit(hand) : sortTilesByNumber(hand)),
    [hand, sortMode]
  );

  const advice = useMemo(() => recommendCharlestonPass(hand, 3), [hand]);
  const topHands = useMemo(() => evaluateAllHands(hand, [], {}, 3), [hand]);

  const currentLesson = dealIdx < CHARLESTON_DEALS.length ? CHARLESTON_DEALS[dealIdx] : null;

  const toggleTile = (tile: Tile) => {
    if (checked) return;
    if (tile.code === 'joker') {
      sound.nudge();
      setJokerWarning(true);
      return;
    }
    setJokerWarning(false);
    sound.select();
    setSelectedIds((prev) => {
      if (prev.includes(tile.id)) return prev.filter((id) => id !== tile.id);
      if (prev.length >= 3) return prev;
      return [...prev, tile.id];
    });
  };

  const handleCheckPass = () => {
    if (selectedIds.length !== 3) return;
    setChecked(true);
    const nextDone = completedRounds + 1;
    setCompletedRounds(nextDone);
    if (nextDone >= 2) onComplete();
    const overlap = selectedIds.filter((id) => advice.passTileIds.includes(id)).length;
    if (overlap >= 2) sound.success();
    else sound.clack(0.95);
  };

  const loadDeal = (nextIdx: number) => {
    sound.shuffle();
    setChecked(false);
    setSelectedIds([]);
    setJokerWarning(false);
    setDealIdx(nextIdx);
    if (nextIdx < CHARLESTON_DEALS.length) {
      setHand(makeHandFromCodes(CHARLESTON_DEALS[nextIdx].handCodes));
    } else {
      const fresh = shuffleTiles(createFullDeck()).slice(0, 13);
      setHand(sortTilesBySuit(fresh));
    }
  };

  const overlapCount = selectedIds.filter((id) => advice.passTileIds.includes(id)).length;
  const coachCodes = hand
    .filter((t) => advice.passTileIds.includes(t.id))
    .map((t) => tileShortName(t.code))
    .join(', ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={checked && overlapCount >= 2} />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            Level 3 · The Charleston Pass
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Master the Charleston</h1>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={onNextLevel}>
          Skip to Level 4 <ArrowRight size={16} />
        </button>
      </div>

      {/* Quick Visual Rhythm Strip */}
      <div className="felt-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ fontSize: '0.92rem' }}>
          <strong style={{ color: 'var(--gold-bright)' }}>The Dance:</strong> Pass 3 tiles{' '}
          <strong>Right → Across → Left</strong> before play begins. (Never pass a Joker!)
        </div>
        <div style={{ fontSize: '0.82rem', color: '#cde2d8' }}>
          {currentLesson ? `Lesson ${dealIdx + 1} of ${CHARLESTON_DEALS.length}` : 'Bonus Random Deal'}
        </div>
      </div>

      <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: '1.32rem' }}>
              {currentLesson ? currentLesson.title : 'Fresh Charleston Practice Deal'}
            </h2>
            <p style={{ margin: '3px 0 0', color: 'var(--ink-muted)', fontSize: '0.93rem' }}>
              {currentLesson
                ? currentLesson.hint
                : 'Scan your 13 tiles, spot your strongest clusters, and tap 3 tiles to pass away!'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-paper btn-sm"
            onClick={() => {
              sound.sortRiffle();
              setSortMode((m) => (m === 'suit' ? 'number' : 'suit'));
            }}
          >
            Sort: {sortMode === 'suit' ? 'By Suit' : 'By Number'}
          </button>
        </div>

        {/* Closest Card Hands Preview (Helps Mindy See Patterns!) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {topHands.slice(0, 2).map((m, i) => (
            <div
              key={m.hand.id}
              style={{
                flex: '1 1 250px',
                background: i === 0 ? '#eef9f2' : '#f7f2e6',
                border: `1.5px solid ${i === 0 ? '#7ecaa0' : '#dfd2b8'}`,
                borderRadius: 12,
                padding: '9px 12px',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginBottom: 3 }}>
                <strong style={{ color: 'var(--ink)' }}>{i === 0 ? '★ Top Pattern:' : 'Backup:'} {m.hand.section}</strong>
                <span className="pill-tag pill-match">{m.matchedCount}/14</span>
              </div>
              <div style={{ fontWeight: 700, letterSpacing: '0.03em' }}>{formatHandTokensText(m.hand)}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>{m.target.label}</div>
            </div>
          ))}
        </div>

        {/* Joker Guard Whisper */}
        {jokerWarning && (
          <div className="coach-whisper warning animate-in" style={{ boxShadow: 'none' }}>
            <div className="coach-avatar">M</div>
            <div>
              <strong>Golden Rule Alert!</strong> Never pass a Joker in the Charleston — it is illegal in American Mah Jongg, and you always want to keep your wildcards! Pick 3 non-Joker tiles instead.
            </div>
          </div>
        )}

        {/* Plain-English Tile Whisper Bar (always visible on phones when Hints On!) */}
        {hintsEnabled && (() => {
          const lastTile =
            selectedIds.length > 0
              ? hand.find((t) => t.id === selectedIds[selectedIds.length - 1])
              : null;
          if (!lastTile) {
            return (
              <div className="tile-whisper-bar" style={{ boxShadow: 'none', background: '#f7f2e5', fontSize: '0.84rem' }}>
                <div>
                  💡 <strong>Tap any tile</strong> below to see what it is and whether it helps your top pattern!
                </div>
              </div>
            );
          }
          const info = describeTilePlainEnglish(lastTile, topHands[0]);
          return (
            <div className="tile-whisper-bar animate-in" style={{ boxShadow: 'none', background: '#f7f2e5' }}>
              <div>
                <strong style={{ color: '#154532' }}>{info.title}:</strong> {info.status || info.body}
              </div>
            </div>
          );
        })()}

        {/* Mindy's 13-Tile Wooden Rack */}
        <div className="wood-rack">
          <div className="tile-rack-grid">
            {sortedHand.map((tile) => {
              const isSelected = selectedIds.includes(tile.id);
              const isCoachPick = checked && advice.passTileIds.includes(tile.id);
              return (
                <MahjongTile
                  key={tile.id}
                  tile={tile}
                  size="md"
                  selected={isSelected}
                  suggested={isCoachPick}
                  badge={isCoachPick ? 'Pass' : undefined}
                  badgeTone="good"
                  hintMatch={topHands[0]}
                  onClick={() => toggleTile(tile)}
                />
              );
            })}
          </div>
        </div>

        {/* Action Row */}
        {!checked ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ fontWeight: 600, color: 'var(--ink-muted)' }}>
              Selected to pass: <strong style={{ color: 'var(--ink)' }}>{selectedIds.length} / 3 tiles</strong>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={selectedIds.length !== 3}
              onClick={handleCheckPass}
            >
              <Sparkles size={18} /> Check My 3-Tile Pass
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} className="animate-in">
            <div
              className={`coach-whisper ${overlapCount >= 2 ? 'success' : 'warning'}`}
              style={{ boxShadow: 'none' }}
            >
              <div className="coach-avatar">M</div>
              <div>
                <div style={{ fontWeight: 700, marginBottom: 3 }}>
                  {overlapCount === 3
                    ? 'Bullseye! Exact match with Coach!'
                    : overlapCount === 2
                    ? `Great instinct! (${overlapCount} of 3 match Coach's top picks)`
                    : `Good thinking — Coach recommends passing ${coachCodes}`}
                </div>
                <div>{advice.explanation}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              <button
                type="button"
                className="btn btn-paper"
                onClick={() => loadDeal(dealIdx + 1)}
              >
                <RefreshCw size={16} />{' '}
                {dealIdx + 1 < CHARLESTON_DEALS.length
                  ? `Next Lesson Hand (${dealIdx + 2}/${CHARLESTON_DEALS.length})`
                  : 'Deal Another Random Hand'}
              </button>

              <button type="button" className="btn btn-emerald" onClick={onNextLevel}>
                Continue to Level 4: Table Moments →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
