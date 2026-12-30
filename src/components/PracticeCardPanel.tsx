import React, { useState } from 'react';
import { SmartHint } from '../context/GuideModeContext';
import { useProfile } from '../context/ProfileContext';
import { CARD_SECTIONS, CardSection, PRACTICE_CARD } from '../engine/card';
import { HandMatch } from '../engine/evaluator';
import { Star, X } from 'lucide-react';

interface PracticeCardPanelProps {
  matches?: HandMatch[];
  pinnedHandId?: string | null;
  onPinHand?: (handId: string | null) => void;
  onClose?: () => void;
  compact?: boolean;
}

export const PracticeCardPanel: React.FC<PracticeCardPanelProps> = ({
  matches = [],
  pinnedHandId,
  onPinHand,
  onClose,
  compact = false,
}) => {
  const { profile } = useProfile();
  const [selectedSection, setSelectedSection] = useState<'Best' | CardSection>(
    matches.length > 0 ? 'Best' : '2026'
  );

  const matchById = new Map(matches.map((m) => [m.hand.id, m]));

  const visibleHands =
    selectedSection === 'Best' && matches.length > 0
      ? matches.map((m) => m.hand)
      : PRACTICE_CARD.filter((h) => h.section === selectedSection);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <h3 style={{ fontSize: compact ? '1.15rem' : '1.35rem', color: 'var(--ink)' }}>
            {profile.name}'s 2026 Practice Card
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
            Colors = different suits · <strong>(X)</strong> Exposed · <strong>(C)</strong> Concealed
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="btn btn-paper btn-sm"
            onClick={onClose}
            aria-label="Close card"
          >
            <X size={18} /> Close
          </button>
        )}
      </div>

      {/* Section Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {matches.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedSection('Best')}
            className={`btn btn-sm ${selectedSection === 'Best' ? 'btn-emerald' : 'btn-paper'}`}
            style={{ minHeight: 34, padding: '4px 12px' }}
          >
            ★ Closest to Your Rack
          </button>
        )}
        {CARD_SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSelectedSection(sec)}
            className={`btn btn-sm ${selectedSection === sec ? 'btn-emerald' : 'btn-paper'}`}
            style={{ minHeight: 34, padding: '4px 11px', fontSize: '0.8rem' }}
          >
            {sec}
          </button>
        ))}
      </div>

      {/* Hand List */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          maxHeight: compact ? '52vh' : '62vh',
          overflowY: 'auto',
          paddingRight: 2,
        }}
      >
        {visibleHands.map((hand) => {
          const m = matchById.get(hand.id);
          const isPinned = pinnedHandId === hand.id;
          const isHot = m && m.matchedCount >= 9 && !m.isDead;

          return (
            <button
              key={hand.id}
              type="button"
              className={`card-line-row ${isPinned ? 'pinned' : isHot ? 'hot' : ''}`}
              onClick={() => onPinHand?.(isPinned ? null : hand.id)}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>
                  {hand.tokens.map((tok, i) => (
                    <span key={i} className={`card-token color-${tok.color}`}>
                      {tok.text}
                    </span>
                  ))}
                  <SmartHint
                    title={hand.concealed ? '(C) Concealed Hand' : '(X) Exposed Hand'}
                    text={
                      hand.concealed
                        ? 'Concealed: You must draw your own tiles and keep them hidden — you can only call a discard if it is your very last winning tile for Mah Jongg!'
                        : 'Exposed: You are allowed to call discards from opponents to build Pungs (3), Kongs (4), or Quints (5) on top of your rack.'
                    }
                    tapToExplain
                  >
                    <span className={`pill-tag ${hand.concealed ? 'pill-c' : 'pill-x'}`}>
                      {hand.concealed ? '(C)' : '(X)'}
                    </span>
                  </SmartHint>
                  <SmartHint
                    title={`${hand.points} Points`}
                    text="Standard hands pay 25 points. Harder concealed or Quint hands pay 30 to 50 points!"
                    tapToExplain
                  >
                    <span className="pill-tag pill-pts">{hand.points}</span>
                  </SmartHint>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                  {selectedSection === 'Best' && (
                    <strong style={{ color: 'var(--ink)', marginRight: 6 }}>{hand.section}:</strong>
                  )}
                  {m ? m.target.label : hand.note}
                </div>
                {m?.isDead && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: 700, marginTop: 2 }}>
                    ⚠ Dead: {m.deadReason}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {m && (
                  <span
                    className={`pill-tag ${
                      m.tilesNeeded <= 1 ? 'pill-ready' : 'pill-match'
                    }`}
                  >
                    {m.tilesNeeded === 0
                      ? 'MAH JONGG!'
                      : m.tilesNeeded === 1
                      ? '1 away!'
                      : `${m.matchedCount}/14`}
                  </span>
                )}
                {onPinHand && (
                  <Star
                    size={18}
                    fill={isPinned ? '#e6b85c' : 'none'}
                    color={isPinned ? '#b8821c' : '#9aa39d'}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {onPinHand && (
        <div
          style={{
            margin: 0,
            fontSize: '0.82rem',
            color: pinnedHandId ? '#145c38' : 'var(--ink-muted)',
            background: pinnedHandId ? '#e7f6ee' : 'transparent',
            padding: pinnedHandId ? '8px 12px' : 0,
            borderRadius: 10,
            fontWeight: pinnedHandId ? 600 : 400,
          }}
        >
          {pinnedHandId
            ? '★ Hand pinned! Coach will prioritize this line for your hints (tap it again to unpin).'
            : 'Tap any line to pin it with a ★ so Coach tailors hints directly to that hand.'}
        </div>
      )}
    </div>
  );
};
