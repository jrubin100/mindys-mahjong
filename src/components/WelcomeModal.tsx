import React, { useState } from 'react';
import { useProfile } from '../context/ProfileContext';
import { sound } from '../engine/sound';
import { Link2, Sparkles } from 'lucide-react';

export const WelcomeModal: React.FC = () => {
  const { finishWelcome, linkWithSyncCode } = useProfile();
  const [nameInput, setNameInput] = useState('');
  const [showCodeEntry, setShowCodeEntry] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleStart = (chosenName?: string) => {
    sound.success();
    finishWelcome((chosenName ?? nameInput).trim() || 'Mindy');
  };

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    const res = await linkWithSyncCode(codeInput);
    setBusy(false);
    if (res.ok) {
      sound.mahJongg();
    } else {
      sound.nudge();
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="modal-backdrop">
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to the Mah Jongg Table"
        style={{ maxWidth: 460 }}
      >
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <span className="pill-tag pill-x" style={{ marginBottom: 8 }}>
            American Mah Jongg Table
          </span>
          <h2 style={{ fontSize: '1.65rem', marginBottom: 6 }}>
            Welcome to the Table!
          </h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.96rem' }}>
            Everything saves automatically—and syncs between your phone and computer with a simple 2-word code.
          </p>
        </div>

        {!showCodeEntry ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label
                htmlFor="welcome-name-input"
                style={{ display: 'block', fontWeight: 700, marginBottom: 6, fontSize: '0.95rem' }}
              >
                What's your first name?
              </label>
              <input
                id="welcome-name-input"
                type="text"
                maxLength={28}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && nameInput.trim()) handleStart();
                }}
                placeholder="Type your name (e.g., Mindy, Sima...)"
                style={{
                  width: '100%',
                  padding: '13px 15px',
                  borderRadius: 14,
                  border: '2px solid #cbbca0',
                  fontSize: '1.05rem',
                  fontFamily: 'inherit',
                  background: '#fff',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                Quick pick:
              </span>
              {['Mindy', 'Sima'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="btn btn-paper btn-sm"
                  onClick={() => {
                    sound.select();
                    setNameInput(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => handleStart()}
              style={{ width: '100%' }}
            >
              <Sparkles size={18} /> Pull Up a Chair →
            </button>

            <button
              type="button"
              onClick={() => {
                sound.select();
                setShowCodeEntry(true);
              }}
              style={{
                marginTop: 4,
                fontSize: '0.88rem',
                fontWeight: 600,
                color: '#1b6340',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: 8,
              }}
            >
              <Link2 size={15} /> Already playing on another device? Enter your 2-word code
            </button>
          </div>
        ) : (
          <form onSubmit={handleLink} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label
                htmlFor="welcome-code-input"
                style={{ display: 'block', fontWeight: 700, marginBottom: 6 }}
              >
                Enter your 2-word Sync Code
              </label>
              <input
                id="welcome-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Example: SUNNY PEAR"
                autoCapitalize="characters"
                style={{
                  width: '100%',
                  padding: '13px 15px',
                  borderRadius: 14,
                  border: '2px solid #cbbca0',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  fontFamily: 'inherit',
                  background: '#fff',
                }}
              />
            </div>

            {errorMsg && (
              <div style={{ color: 'var(--danger)', fontSize: '0.88rem', fontWeight: 600 }}>
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-emerald btn-lg"
              disabled={busy || !codeInput.trim()}
              style={{ width: '100%' }}
            >
              {busy ? 'Syncing...' : 'Connect My Progress →'}
            </button>

            <button
              type="button"
              className="btn btn-paper"
              onClick={() => {
                sound.select();
                setShowCodeEntry(false);
                setErrorMsg('');
              }}
            >
              ← Back to New Player
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
