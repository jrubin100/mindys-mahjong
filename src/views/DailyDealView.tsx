import React, { useMemo, useState } from 'react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { MahjongTile } from '../components/MahjongTile';
import { describeTilePlainEnglish, useGuideMode } from '../context/GuideModeContext';
import { useProfile } from '../context/ProfileContext';
import { formatHandTokensText } from '../engine/card';
import { evaluateAllHands, recommendCharlestonPass, recommendDiscard } from '../engine/evaluator';
import { generateDailyDeal, getTodayDateKey } from '../engine/lessons';
import { sound } from '../engine/sound';
import { sortTilesByNumber, sortTilesBySuit, Tile, tileDisplayName, tileShortName } from '../engine/tiles';
import { Calendar, ChevronLeft, ChevronRight, Flame, Sparkles } from 'lucide-react';

interface DailyDealViewProps {
  onGoHome: () => void;
  onPlayTable: () => void;
}

export const DailyDealView: React.FC<DailyDealViewProps> = ({ onGoHome, onPlayTable }) => {
  const { profile, markDailySolved } = useProfile();
  const { hintsEnabled } = useGuideMode();
  const [dayOffset, setDayOffset] = useState(0); // 0 = today, -1 = yesterday, etc.
  const dateKey = useMemo(() => getTodayDateKey(dayOffset), [dayOffset]);
  const puzzle = useMemo(() => generateDailyDeal(dateKey), [dateKey]);

  const [sortMode, setSortMode] = useState<'suit' | 'number'>('suit');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [jokerNote, setJokerNote] = useState(false);
  const solvedDates = profile.dailySolved;

  const sortedHand = useMemo(
    () => (sortMode === 'suit' ? sortTilesBySuit(puzzle.hand) : sortTilesByNumber(puzzle.hand)),
    [puzzle.hand, sortMode]
  );

  const requiredPicks = puzzle.mode === 'charleston' ? 3 : 1;

  const charlestonAdvice = useMemo(
    () => (puzzle.mode === 'charleston' ? recommendCharlestonPass(puzzle.hand, 3) : null),
    [puzzle]
  );

  const discardAdvice = useMemo(
    () =>
      puzzle.mode === 'discard'
        ? recommendDiscard(puzzle.hand, [], puzzle.discardPool, [])
        : null,
    [puzzle]
  );

  const topHands = useMemo(() => evaluateAllHands(puzzle.hand, [], {}, 3), [puzzle.hand]);

  const switchDay = (nextOffset: number) => {
    sound.shuffle();
    setDayOffset(nextOffset);
    setSelectedIds([]);
    setSubmitted(false);
    setJokerNote(false);
  };

  const handleTileTap = (tile: Tile) => {
    if (submitted) return;
    if (tile.code === 'joker') {
      sound.nudge();
      setJokerNote(true);
      return;
    }
    setJokerNote(false);
    sound.select();

    if (requiredPicks === 1) {
      setSelectedIds((prev) => (prev[0] === tile.id ? [] : [tile.id]));
    } else {
      setSelectedIds((prev) => {
        if (prev.includes(tile.id)) return prev.filter((id) => id !== tile.id);
        if (prev.length >= 3) return prev;
        return [...prev, tile.id];
      });
    }
  };

  const handleSubmit = () => {
    if (selectedIds.length !== requiredPicks) return;
    setSubmitted(true);
    markDailySolved(dateKey);

    if (puzzle.mode === 'charleston' && charlestonAdvice) {
      const overlap = selectedIds.filter((id) => charlestonAdvice.passTileIds.includes(id)).length;
      if (overlap >= 2) sound.mahJongg();
      else sound.success();
    } else if (puzzle.mode === 'discard' && discardAdvice) {
      if (selectedIds[0] === discardAdvice.recommendedTileId) sound.mahJongg();
      else sound.success();
    }
  };

  const coachIds =
    puzzle.mode === 'charleston'
      ? charlestonAdvice?.passTileIds || []
      : discardAdvice
      ? [discardAdvice.recommendedTileId]
      : [];

  const isExactMatch =
    submitted &&
    selectedIds.length === coachIds.length &&
    selectedIds.every((id) => coachIds.includes(id));

  const overlapCount = selectedIds.filter((id) => coachIds.includes(id)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <ConfettiBurst active={Boolean(submitted && (isExactMatch || overlapCount >= 2))} />
      {/* Top Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            <Calendar size={13} /> {profile.name}'s Daily Deal
          </span>
          <h1 style={{ fontSize: 'clamp(1.45rem, 3.5vw, 2.05rem)' }}>{puzzle.title}</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="icon-pill active">
            <Flame size={16} /> {solvedDates.length} Solved
          </span>
          <button
            type="button"
            className="icon-pill"
            onClick={() => switchDay(dayOffset - 1)}
            title="Previous day's puzzle"
          >
            <ChevronLeft size={16} /> Earlier
          </button>
          <button
            type="button"
            className="icon-pill"
            disabled={dayOffset >= 0}
            onClick={() => switchDay(dayOffset + 1)}
            title="Next day's puzzle"
          >
            Newer <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <p style={{ margin: 0, fontSize: '1.03rem', fontWeight: 500 }}>{puzzle.prompt}</p>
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

        {/* Closest Patterns Helper */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {topHands.slice(0, 2).map((m, i) => (
            <div
              key={m.hand.id}
              style={{
                flex: '1 1 240px',
                background: i === 0 ? '#eef9f2' : '#f7f2e6',
                border: `1.5px solid ${i === 0 ? '#7ecaa0' : '#dfd2b8'}`,
                borderRadius: 12,
                padding: '9px 12px',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                <strong>{i === 0 ? '★ Closest Line:' : 'Runner-Up:'} {m.hand.section}</strong>
                <span className="pill-tag pill-match">{m.matchedCount}/14</span>
              </div>
              <div style={{ fontWeight: 700 }}>{formatHandTokensText(m.hand)}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{m.target.label}</div>
            </div>
          ))}
        </div>

        {/* Discard Pool (if Discard Day) */}
        {puzzle.discardPool.length > 0 && (
          <div style={{ background: '#164435', borderRadius: 14, padding: '10px 14px', color: 'var(--cream)' }}>
            <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--gold-bright)', fontWeight: 700, marginBottom: 8 }}>
              Already Discarded on Table
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {puzzle.discardPool.map((t) => (
                <MahjongTile key={t.id} tile={t} size="xs" />
              ))}
            </div>
          </div>
        )}

        {jokerNote && (
          <div className="coach-whisper warning animate-in" style={{ boxShadow: 'none' }}>
            <div className="coach-avatar">M</div>
            <div>
              <strong>Keep your Joker!</strong> Never pass or discard a Joker — it's your best friend on the rack.
            </div>
          </div>
        )}

        {/* Tile Whisper Bar for mobile tap hints */}
        {hintsEnabled && (() => {
          const lastTile =
            selectedIds.length > 0
              ? puzzle.hand.find((t) => t.id === selectedIds[selectedIds.length - 1])
              : null;
          if (!lastTile) {
            return (
              <div className="tile-whisper-bar" style={{ boxShadow: 'none', background: '#f7f2e5', fontSize: '0.84rem' }}>
                <div>
                  💡 <strong>Tap any tile</strong> on your rack to see its suit, partner Dragon &amp; plain-English tip!
                </div>
              </div>
            );
          }
          const info = describeTilePlainEnglish(lastTile, submitted ? topHands[0] : null);
          return (
            <div className="tile-whisper-bar animate-in" style={{ boxShadow: 'none', background: '#f7f2e5' }}>
              <div>
                <strong style={{ color: '#154532' }}>{info.title}:</strong> {info.status || info.body}
              </div>
            </div>
          );
        })()}

        {/* Rack */}
        <div className="wood-rack">
          <div className="tile-rack-grid">
            {sortedHand.map((tile) => {
              const isSelected = selectedIds.includes(tile.id);
              const isCoach = submitted && coachIds.includes(tile.id);
              return (
                <MahjongTile
                  key={tile.id}
                  tile={tile}
                  size="md"
                  selected={isSelected}
                  suggested={isCoach}
                  badge={isCoach ? 'Coach' : undefined}
                  badgeTone="good"
                  hintMatch={submitted ? topHands[0] : null}
                  onClick={() => handleTileTap(tile)}
                />
              );
            })}
          </div>
        </div>

        {!submitted ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>
              Selected:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {selectedIds.length} / {requiredPicks} {requiredPicks === 1 ? 'tile' : 'tiles'}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={selectedIds.length !== requiredPicks}
              onClick={handleSubmit}
            >
              <Sparkles size={18} /> Lock In My Answer
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} className="animate-in">
            <div
              className={`coach-whisper ${isExactMatch || overlapCount >= 2 ? 'success' : 'warning'}`}
              style={{ boxShadow: 'none' }}
            >
              <div className="coach-avatar">M</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.03rem', marginBottom: 4 }}>
                  {isExactMatch
                    ? `Perfection, ${profile.name}! Exact match with Coach!`
                    : puzzle.mode === 'charleston' && overlapCount >= 2
                    ? `Terrific read! (${overlapCount} of 3 match Coach's top pass)`
                    : puzzle.mode === 'charleston'
                    ? `Nice try! Coach picked: ${puzzle.hand
                        .filter((t) => coachIds.includes(t.id))
                        .map((t) => tileShortName(t.code))
                        .join(', ')}`
                    : `Good thought — Coach recommended discarding ${tileDisplayName(
                        discardAdvice!.recommendedCode
                      )}`}
                </div>
                <div>
                  {puzzle.mode === 'charleston'
                    ? charlestonAdvice?.explanation
                    : discardAdvice?.explanation}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              <button type="button" className="btn btn-paper" onClick={() => switchDay(dayOffset - 1)}>
                Try Yesterday's Deal
              </button>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-paper" onClick={onGoHome}>
                  Back to Home
                </button>
                <button type="button" className="btn btn-emerald" onClick={onPlayTable}>
                  Play a Full Hand →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
