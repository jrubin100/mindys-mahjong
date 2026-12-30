import React from 'react';
import { useGuideMode } from '../context/GuideModeContext';
import { sound } from '../engine/sound';
import { HelpCircle, X } from 'lucide-react';

interface MobileGuideModalProps {
  onClose: () => void;
}

const GUIDE_ITEMS = [
  {
    term: 'Sync & Sign Out (Cloud Icon)',
    desc: 'Tap the Cloud icon at the top to see your 2-word Sync Code & QR code to link your phone and computer, edit your name, or Sign Out / Switch Player.',
  },
  {
    term: 'Tile Hints (Whisper Bar)',
    desc: 'Tap any tile on your rack (or hover on a computer) to see what suit it belongs to, its partner Dragon, and whether it fits your closest Card hand!',
  },
  {
    term: 'Guided · Nudge · Club',
    desc: 'Guided shows your closest Card hands and Coach Peek. Nudge stays quiet unless you are about to make a big blunder. Club turns all training wheels off!',
  },
  {
    term: 'X-Ray Mode',
    desc: 'Lets you peek at Bea, Ruth, and Evelyn\'s hidden tiles so you can see what they are building and practice defensive discarding.',
  },
  {
    term: 'The Card & ★ Pin',
    desc: 'Opens all 30 winning hands ranked by how close your rack is. Tap any line to Pin it with a ★ so Coach tailors hints to that exact hand.',
  },
  {
    term: '(X) vs. (C)',
    desc: '(X) Exposed = you may call discards to build sets of 3+. (C) Concealed = pick your own tiles until the final winning tile for Mah Jongg!',
  },
  {
    term: 'The Charleston & Blind Pass',
    desc: 'Pass 3 unwanted tiles Right → Across → Left before play begins (never pass a Joker!). On the 3rd pass, a Blind Pass lets you pass 1–3 incoming tiles unseen without breaking up your hand.',
  },
  {
    term: 'Joker Exchange',
    desc: 'If another player exposed a set with a Joker, and you hold the real matching tile, tap "Swap for Joker!" on your turn to trade and claim their Joker!',
  },
  {
    term: 'The Wall',
    desc: 'The remaining face-down tiles to draw. If the Wall reaches 0 before anyone wins, the hand ends in a friendly Wall Game draw.',
  },
];

export const MobileGuideModal: React.FC<MobileGuideModalProps> = ({ onClose }) => {
  const { hintsEnabled, toggleHints } = useGuideMode();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Plain-English Guide and Button Glossary"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HelpCircle size={22} color="#1a7a4c" />
            <h2 style={{ fontSize: '1.38rem' }}>Plain-English Guide</h2>
          </div>
          <button type="button" className="btn btn-paper btn-sm" onClick={onClose}>
            <X size={18} /> Close
          </button>
        </div>

        {/* Toggle Hints On / Off */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 14,
            background: hintsEnabled ? '#e7f6ee' : 'var(--cream-warm)',
            border: `1.5px solid ${hintsEnabled ? '#7ecaa0' : '#d8cab0'}`,
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontWeight: 700 }}>Tap & Hover Tile Hints</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {hintsEnabled
                ? 'ON — Shows plain-English explanations when you tap or hover tiles.'
                : 'OFF — Clean tabletop with no tile explanations.'}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${hintsEnabled ? 'btn-emerald' : 'btn-paper'}`}
            onClick={() => {
              sound.select();
              toggleHints();
            }}
          >
            {hintsEnabled ? 'Hints On' : 'Hints Off'}
          </button>
        </div>

        <div style={{ fontWeight: 700, fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-muted)', marginBottom: 8 }}>
          What Do All The Buttons Mean?
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GUIDE_ITEMS.map((item) => (
            <div
              key={item.term}
              style={{
                background: '#fff',
                border: '1px solid #e3d6be',
                borderRadius: 12,
                padding: '10px 12px',
              }}
            >
              <div style={{ fontWeight: 800, color: '#154532', fontSize: '0.93rem' }}>{item.term}</div>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', marginTop: 2, lineHeight: 1.4 }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
