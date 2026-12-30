import React, { useState } from 'react';
import { useProfile } from '../context/ProfileContext';
import { getSavedGeminiKey, saveGeminiKey } from '../engine/geminiCoach';
import { sound } from '../engine/sound';
import { TableDifficulty, TableTheme } from '../engine/sync';
import { Check, Cloud, KeyRound, LogOut, Sparkles, X } from 'lucide-react';

export type { TableTheme };

interface SettingsModalProps {
  theme: TableTheme;
  onChangeTheme: (t: TableTheme) => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenSync: () => void;
  onOpenWhatsNew?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  theme,
  onChangeTheme,
  largeText,
  onToggleLargeText,
  soundOn,
  onToggleSound,
  onOpenSync,
  onOpenWhatsNew,
  onClose,
}) => {
  const { profile, updatePrefs, signOut } = useProfile();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [apiKey, setApiKey] = useState(() => getSavedGeminiKey());
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveKey = () => {
    saveGeminiKey(apiKey);
    setSavedNotice(true);
    sound.success();
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Table Comfort and Settings" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ fontSize: '1.45rem' }}>Table Comfort & Settings</h2>
          <button type="button" className="btn btn-paper btn-sm" onClick={onClose} aria-label="Close settings">
            <X size={18} /> Close
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Tabletop Felt Color */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Tabletop Surface</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(
                [
                  { id: 'emerald', label: 'Emerald Felt', swatch: '#1a523f' },
                  { id: 'walnut', label: 'Warm Walnut', swatch: '#4f3322' },
                  { id: 'navy', label: 'Coastal Navy', swatch: '#1c3654' },
                ] as { id: TableTheme; label: string; swatch: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    sound.select();
                    onChangeTheme(opt.id);
                  }}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 12,
                    border: theme === opt.id ? '2.5px solid var(--ok)' : '1.5px solid #d6c8ad',
                    background: theme === opt.id ? '#eef9f2' : 'var(--cream-warm)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 700,
                    fontSize: '0.84rem',
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: opt.swatch,
                      border: '2px solid #fff',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table Opponent Strength */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Live Table Opponent Strength</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(
                [
                  { id: 'friendly', label: 'Friendly', sub: 'Relaxed pace' },
                  { id: 'club', label: 'Club', sub: 'Balanced play' },
                  { id: 'sharks', label: 'Sharks', sub: 'Sharp calls!' },
                ] as { id: TableDifficulty; label: string; sub: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    sound.select();
                    updatePrefs({ difficulty: opt.id });
                  }}
                  style={{
                    padding: '9px 6px',
                    borderRadius: 12,
                    border: profile.prefs.difficulty === opt.id ? '2.5px solid var(--ok)' : '1.5px solid #d6c8ad',
                    background: profile.prefs.difficulty === opt.id ? '#eef9f2' : 'var(--cream-warm)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                  }}
                >
                  <div>{opt.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontWeight: 500 }}>{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Sync & Profile Shortcut */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '12px 14px', background: '#eef9f2', border: '1.5px solid #8fd1ae', borderRadius: 14 }}>
            <div>
              <div style={{ fontWeight: 700 }}>Sync Phone & Computer</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                Signed in as <strong>{profile.name}</strong>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-emerald btn-sm"
                onClick={() => {
                  sound.select();
                  onClose();
                  onOpenSync();
                }}
              >
                <Cloud size={15} /> Sync Code
              </button>
              <button
                type="button"
                className="btn btn-paper btn-sm"
                onClick={() => {
                  sound.select();
                  onClose();
                  signOut();
                }}
              >
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          </div>

          {/* Text Size & Sound */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'var(--cream-warm)', borderRadius: 14 }}>
            <div>
              <div style={{ fontWeight: 700 }}>Larger Text Size</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>Easier reading on phones & tablets</div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${largeText ? 'btn-emerald' : 'btn-paper'}`}
              onClick={onToggleLargeText}
            >
              {largeText ? 'Large (A+)' : 'Standard (A)'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'var(--cream-warm)', borderRadius: 14 }}>
            <div>
              <div style={{ fontWeight: 700 }}>Tile Clack Sounds</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>Gentle wooden tile clicks & chimes</div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${soundOn ? 'btn-emerald' : 'btn-paper'}`}
              onClick={onToggleSound}
            >
              {soundOn ? 'Sound On' : 'Muted'}
            </button>
          </div>

          {onOpenWhatsNew && (
            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                sound.select();
                onClose();
                onOpenWhatsNew();
              }}
              style={{ width: '100%' }}
            >
              <Sparkles size={16} color="#b8821c" /> View What's New in Version 2.0
            </button>
          )}

          {/* Optional Gemini Key (tucked neatly out of the way) */}
          <div style={{ borderTop: '1px solid #e3d6bc', paddingTop: 12 }}>
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.84rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
              }}
            >
              <KeyRound size={15} />
              {showAdvanced ? 'Hide' : 'Optional:'} Connect Gemini AI for Freeform Q&A
            </button>

            {showAdvanced && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Not required! The built-in Coach works 100% offline with zero API keys. Adding a Gemini key simply unlocks a freeform question box in "Ask Coach". Stored only in this browser.
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Paste Gemini API key (optional)"
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #cbbca0',
                      fontSize: '0.9rem',
                      fontFamily: 'inherit',
                    }}
                  />
                  <button type="button" className="btn btn-emerald btn-sm" onClick={handleSaveKey}>
                    {savedNotice ? <Check size={16} /> : 'Save'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
