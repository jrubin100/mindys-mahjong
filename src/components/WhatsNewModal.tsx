import React from 'react';
import { useProfile } from '../context/ProfileContext';
import { formatSyncCodeDisplay } from '../engine/sync';
import { sound } from '../engine/sound';
import { Award, Cloud, Heart, Sparkles, Wand2, X, Zap } from 'lucide-react';

interface WhatsNewModalProps {
  onClose: () => void;
  onOpenSync?: () => void;
}

export const WHATS_NEW_V2_KEY = 'mindy_mj_seen_whats_new_v2';

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ onClose, onOpenSync }) => {
  const { profile } = useProfile();
  const displayCode = formatSyncCodeDisplay(profile.syncCode);

  const handleClose = () => {
    sound.success();
    try {
      localStorage.setItem(WHATS_NEW_V2_KEY, 'true');
    } catch {
      // ignore
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="What's New in Version 2.0"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540 }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
          <div>
            <span className="pill-tag pill-match" style={{ marginBottom: 6 }}>
              <Sparkles size={12} /> Version 2.0 Update
            </span>
            <h2 style={{ fontSize: '1.55rem', lineHeight: 1.15 }}>
              Welcome to Version 2.0, {profile.name}!
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
              Your table just got a big upgrade—here's everything new and everything you already love.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-paper btn-sm"
            onClick={handleClose}
            aria-label="Close update card"
            style={{ flexShrink: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Brand New in V2 */}
        <div style={{ marginBottom: 14 }}>
          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#1a7a4c',
              marginBottom: 8,
            }}
          >
            ✨ Brand New in Version 2.0
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#eef9f2', border: '1.5px solid #8fd1ae', borderRadius: 13, padding: '10px 12px' }}>
              <Cloud size={19} color="#1a7a4c" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.89rem', lineHeight: 1.4 }}>
                <strong>Auto-Save + Phone & Computer Sync:</strong> Closing the app never loses your hand anymore! Link your phone & computer with your simple 2-word code (<strong>{displayCode}</strong>) or a quick QR scan—and every friend gets their own personal name & progress.
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#fff', border: '1px solid #e3d6be', borderRadius: 13, padding: '10px 12px' }}>
              <Zap size={19} color="#c77b18" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.89rem', lineHeight: 1.4 }}>
                <strong>3 New Club-Level Modes (Levels 5–7):</strong> Master the <em>2nd Charleston, Blind Pass & Courtesy Pass</em>, sharpen defense in <em>Advanced Club Tactics</em>, and test your eye in the endless <em>Quick-Fire Pattern Arcade</em>!
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#fff', border: '1px solid #e3d6be', borderRadius: 13, padding: '10px 12px' }}>
              <Award size={19} color="#6d28d9" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.89rem', lineHeight: 1.4 }}>
                <strong>Card Mastery Passport & 4-Hand Matches:</strong> Collect gold stamps for winning all 9 Card sections, track lifetime stats, and pick <em>Friendly, Club, or Sharks</em> tablemates on the Live Table!
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#fff', border: '1px solid #e3d6be', borderRadius: 13, padding: '10px 12px' }}>
              <Wand2 size={19} color="#1c5ea8" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.89rem', lineHeight: 1.4 }}>
                <strong>Real-Table Hand Helper & Mobile Guide:</strong> Tap in any real-life hand from your book or table for instant Card matches & advice—plus tap <strong>?</strong> anytime for a plain-English button guide!
              </div>
            </div>
          </div>
        </div>

        {/* Everything Included from V1 */}
        <div
          style={{
            background: '#f7f1e3',
            borderRadius: 14,
            padding: '11px 14px',
            marginBottom: 16,
            border: '1px solid #e2d4b7',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#8a6016',
              marginBottom: 4,
            }}
          >
            <Heart size={13} fill="#c53028" color="#c53028" /> Everything You Already Love (From V1)
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)', lineHeight: 1.45 }}>
            All <strong>Foundations Lessons (Levels 1–4)</strong>, <strong>{profile.name}'s Daily Deal</strong>, full <strong>Live 4-Player Table</strong> with Bea, Ruth & Evelyn, interactive <strong>Practice Card with ★ Pin</strong>, <strong>X-Ray Mode</strong>, <strong>Coach Peek</strong>, <strong>Undo</strong>, tile clack sounds, and <strong>Tap/Hover Tile Hints</strong> are all still right here!
          </p>
        </div>

        {/* Footer Buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
          {onOpenSync && (
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                handleClose();
                onOpenSync();
              }}
            >
              <Cloud size={16} /> View My Sync Code
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleClose}
            style={{ flex: 1, minWidth: 160 }}
          >
            Let's Play! →
          </button>
        </div>
      </div>
    </div>
  );
};
