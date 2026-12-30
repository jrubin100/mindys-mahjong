import React, { useMemo, useState } from 'react';
import { MahjongTile } from '../components/MahjongTile';
import { formatHandTokensText } from '../engine/card';
import { evaluateAllHands, recommendCharlestonPass, recommendDiscard } from '../engine/evaluator';
import { sound } from '../engine/sound';
import {
  createFullDeck,
  makeTileFromCode,
  shuffleTiles,
  sortTilesBySuit,
  Tile,
  TileCode,
  tileCountInDeck,
  tileDisplayName,
} from '../engine/tiles';
import { RefreshCw, Sparkles, Trash2, Wand2 } from 'lucide-react';

const PICKER_GROUPS: { label: string; codes: TileCode[] }[] = [
  { label: 'Dots', codes: ['dot-1', 'dot-2', 'dot-3', 'dot-4', 'dot-5', 'dot-6', 'dot-7', 'dot-8', 'dot-9'] },
  { label: 'Bams', codes: ['bam-1', 'bam-2', 'bam-3', 'bam-4', 'bam-5', 'bam-6', 'bam-7', 'bam-8', 'bam-9'] },
  { label: 'Craks', codes: ['crak-1', 'crak-2', 'crak-3', 'crak-4', 'crak-5', 'crak-6', 'crak-7', 'crak-8', 'crak-9'] },
  {
    label: 'Winds, Dragons, Flowers & Jokers',
    codes: ['wind-N', 'wind-E', 'wind-W', 'wind-S', 'dragon-red', 'dragon-green', 'dragon-soap', 'flower', 'joker'],
  },
];

export const HandHelperView: React.FC = () => {
  const [rack, setRack] = useState<Tile[]>([]);
  const [activeTab, setActiveTab] = useState(0);

  const sortedRack = useMemo(() => sortTilesBySuit(rack), [rack]);
  const matches = useMemo(
    () => (rack.length >= 6 ? evaluateAllHands(rack, [], {}, 5) : []),
    [rack]
  );

  const charlestonAdvice = useMemo(
    () => (rack.length === 13 ? recommendCharlestonPass(rack, 3) : null),
    [rack]
  );

  const discardAdvice = useMemo(
    () => (rack.length === 14 ? recommendDiscard(rack, [], [], []) : null),
    [rack]
  );

  const addTile = (code: TileCode) => {
    if (rack.length >= 14) {
      sound.nudge();
      return;
    }
    const existingCount = rack.filter((t) => t.code === code).length;
    if (existingCount >= tileCountInDeck(code)) {
      sound.nudge();
      return;
    }
    sound.clack(1.12);
    setRack((prev) => [...prev, makeTileFromCode(code, `hh-${Date.now()}-${prev.length}`)]);
  };

  const removeTile = (id: string) => {
    sound.select();
    setRack((prev) => prev.filter((t) => t.id !== id));
  };

  const dealSample = () => {
    sound.shuffle();
    const sample = sortTilesBySuit(shuffleTiles(createFullDeck()).slice(0, 13));
    setRack(sample);
  };

  const suggestedIds = new Set<string>(
    charlestonAdvice
      ? charlestonAdvice.passTileIds
      : discardAdvice
      ? [discardAdvice.recommendedTileId]
      : []
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            <Wand2 size={13} /> Real-Table Tool
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>Hand Helper Sandbox</h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={dealSample}>
            <RefreshCw size={15} /> Deal Random 13 Tiles
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={rack.length === 0}
            onClick={() => {
              sound.select();
              setRack([]);
            }}
          >
            <Trash2 size={15} /> Clear Rack
          </button>
        </div>
      </div>

      <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.94rem' }}>
            Tap tiles below to build <strong>any real-life hand</strong> (from your book or a real game) — tap a tile on your rack to remove it!
          </p>
          <span className="pill-tag pill-match">{rack.length} / 14 tiles</span>
        </div>

        {/* Wooden Rack Preview */}
        <div className="wood-rack" style={{ minHeight: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {sortedRack.length === 0 ? (
            <div style={{ color: '#e6d7be', fontWeight: 600, fontSize: '0.94rem', textAlign: 'center', padding: 12 }}>
              Tap tiles below to build a rack (13 tiles for Charleston advice, 14 tiles for Discard advice!)
            </div>
          ) : (
            <div className="tile-rack-grid">
              {sortedRack.map((t) => (
                <MahjongTile
                  key={t.id}
                  tile={t}
                  size="md"
                  suggested={suggestedIds.has(t.id)}
                  badge={
                    suggestedIds.has(t.id)
                      ? rack.length === 13
                        ? 'Pass'
                        : 'Throw'
                      : undefined
                  }
                  badgeTone="good"
                  onClick={() => removeTile(t.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Coach Instant Recommendation for 13 or 14 tiles */}
        {(charlestonAdvice || discardAdvice) && (
          <div className="coach-whisper success animate-in" style={{ boxShadow: 'none' }}>
            <div className="coach-avatar">M</div>
            <div>
              <div style={{ fontWeight: 800, marginBottom: 3 }}>
                <Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {charlestonAdvice ? `Charleston Advice: ${charlestonAdvice.headline}` : `Discard Advice: ${discardAdvice?.headline}`}
              </div>
              <div>{charlestonAdvice ? charlestonAdvice.explanation : discardAdvice?.explanation}</div>
            </div>
          </div>
        )}

        {/* Top Closest Hands */}
        {matches.length > 0 && (
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)', marginBottom: 8 }}>
              Closest Practice Card Hands
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {matches.slice(0, 4).map((m, i) => (
                <div
                  key={m.hand.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: i === 0 ? '#eef9f2' : 'var(--cream-warm)',
                    border: i === 0 ? '1.5px solid #7ecaa0' : '1px solid #dfd2b8',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                      {m.hand.section}: {formatHandTokensText(m.hand)}{' '}
                      <span className={`pill-tag ${m.hand.concealed ? 'pill-c' : 'pill-x'}`}>
                        {m.hand.concealed ? '(C)' : '(X)'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{m.target.label}</div>
                  </div>
                  <span className={`pill-tag ${m.tilesNeeded <= 1 ? 'pill-ready' : 'pill-match'}`}>
                    {m.tilesNeeded === 0 ? 'MAH JONGG!' : `${m.matchedCount}/14`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tile Picker */}
        <div style={{ borderTop: '1px solid #e2d5bc', paddingTop: 14 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {PICKER_GROUPS.map((g, idx) => (
              <button
                key={g.label}
                type="button"
                className={`btn btn-sm ${activeTab === idx ? 'btn-emerald' : 'btn-paper'}`}
                onClick={() => {
                  sound.select();
                  setActiveTab(idx);
                }}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center', padding: '8px 0' }}>
            {PICKER_GROUPS[activeTab].codes.map((code) => {
              const used = rack.filter((t) => t.code === code).length;
              const max = tileCountInDeck(code);
              return (
                <MahjongTile
                  key={code}
                  tile={makeTileFromCode(code, 'pick')}
                  size="sm"
                  disabled={rack.length >= 14 || used >= max}
                  badge={used > 0 ? `×${used}` : undefined}
                  onClick={() => addTile(code)}
                />
              );
            })}
          </div>
          {rack.length > 0 && (
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
              Last added: <strong>{tileDisplayName(rack[rack.length - 1].code)}</strong> · Tap any tile on the wooden rack above to remove it.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
