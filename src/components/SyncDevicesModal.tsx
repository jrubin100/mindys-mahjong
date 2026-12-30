import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useProfile } from '../context/ProfileContext';
import { buildSyncShareUrl, formatSyncCodeDisplay } from '../engine/sync';
import { sound } from '../engine/sound';
import { Check, Cloud, CloudOff, Copy, Link2, LogOut, Smartphone, UserPlus, X } from 'lucide-react';

interface SyncDevicesModalProps {
  onClose: () => void;
}

export const SyncDevicesModal: React.FC<SyncDevicesModalProps> = ({ onClose }) => {
  const {
    profile,
    syncStatus,
    updateName,
    linkWithSyncCode,
    startFreshProfile,
    signOut,
  } = useProfile();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [nameSaved, setNameSaved] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [linkStatus, setLinkStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [linking, setLinking] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [showNewPlayer, setShowNewPlayer] = useState(false);

  const displayCode = formatSyncCodeDisplay(profile.syncCode);
  const shareUrl = buildSyncShareUrl(profile.syncCode);

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 184,
      margin: 1,
      color: { dark: '#143d30', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  const handleCopy = () => {
    sound.select();
    navigator.clipboard?.writeText(displayCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    sound.success();
    updateName(nameDraft);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1800);
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinking(true);
    setLinkStatus(null);
    const res = await linkWithSyncCode(codeInput);
    setLinking(false);
    setLinkStatus({ ok: res.ok, msg: res.message });
    if (res.ok) {
      sound.mahJongg();
      setCodeInput('');
    } else {
      sound.nudge();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Sync Phone and Computer"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.42rem' }}>Sync Phone & Computer</h2>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: syncStatus === 'offline' ? 'var(--warn)' : '#1a7a4c', fontWeight: 700, marginTop: 2 }}>
              {syncStatus === 'offline' ? <CloudOff size={14} /> : <Cloud size={14} />}
              {syncStatus === 'synced'
                ? 'Auto-sync active — all progress saved'
                : syncStatus === 'saving'
                ? 'Saving to cloud...'
                : syncStatus === 'connecting'
                ? 'Connecting to sync...'
                : 'Saved on this device (cloud offline)'}
            </div>
          </div>
          <button type="button" className="btn btn-paper btn-sm" onClick={onClose}>
            <X size={18} /> Close
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Personal 2-Word Sync Code + QR Card */}
          <div
            style={{
              background: 'linear-gradient(135deg, #164435 0%, #0f3025 100%)',
              color: 'var(--cream)',
              borderRadius: 18,
              padding: 18,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ flex: '1 1 210px' }}>
              <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--gold-bright)', fontWeight: 700 }}>
                {profile.name}'s 2-Word Sync Code
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.85rem',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  color: '#fff',
                  margin: '6px 0 8px',
                }}
              >
                {displayCode}
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: '#cde2d8', lineHeight: 1.4 }}>
                Type these 2 words on your other device—or scan the QR code with your phone camera—to keep both in sync forever!
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            {qrDataUrl && (
              <div style={{ background: '#fff', padding: 8, borderRadius: 14, textAlign: 'center', flexShrink: 0, margin: '0 auto' }}>
                <img
                  src={qrDataUrl}
                  alt={`QR code to sync ${profile.name}'s table`}
                  width={136}
                  height={136}
                  style={{ display: 'block', borderRadius: 6 }}
                />
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#143d30', marginTop: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                  <Smartphone size={11} /> Scan with camera
                </div>
              </div>
            )}
          </div>

          {/* Link from Another Device */}
          <form
            onSubmit={handleLinkSubmit}
            style={{ background: 'var(--cream-warm)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link2 size={16} color="#1a7a4c" /> Load Progress From Your Other Device
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter 2-word code (e.g. SUNNY PEAR)"
                autoCapitalize="characters"
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1.5px solid #cbbca0',
                  fontSize: '0.96rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  fontFamily: 'inherit',
                  background: '#fff',
                }}
              />
              <button type="submit" className="btn btn-emerald btn-sm" disabled={linking || !codeInput.trim()}>
                {linking ? '...' : 'Sync'}
              </button>
            </div>
            {linkStatus && (
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: linkStatus.ok ? '#1a7a4c' : 'var(--danger)' }}>
                {linkStatus.msg}
              </div>
            )}
          </form>

          {/* Edit Your Name */}
          <form
            onSubmit={handleSaveName}
            style={{ background: 'var(--cream-warm)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Your First Name</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                maxLength={28}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '9px 12px',
                  borderRadius: 12,
                  border: '1.5px solid #cbbca0',
                  fontSize: '0.96rem',
                  fontFamily: 'inherit',
                  background: '#fff',
                }}
              />
              <button type="submit" className="btn btn-paper btn-sm">
                {nameSaved ? <Check size={16} /> : 'Update'}
              </button>
            </div>
          </form>

          {/* Sign Out / Switch Player */}
          <div style={{ borderTop: '1px solid #e3d6bc', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                Your progress stays safely saved under <strong>{displayCode}</strong>.
              </div>
              <button
                type="button"
                className="btn btn-paper btn-sm"
                onClick={() => {
                  sound.select();
                  onClose();
                  signOut();
                }}
              >
                <LogOut size={15} /> Sign Out / Switch Player
              </button>
            </div>

            {!showNewPlayer ? (
              <button
                type="button"
                onClick={() => setShowNewPlayer(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-muted)' }}
              >
                <UserPlus size={14} /> Or quickly create a fresh profile for a friend
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  Your current progress stays safely saved under <strong>{displayCode}</strong>. Start a fresh profile with its own code:
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    placeholder="Friend's first name"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #cbbca0',
                      fontFamily: 'inherit',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    disabled={!newPlayerName.trim()}
                    onClick={() => {
                      sound.success();
                      startFreshProfile(newPlayerName);
                      setNameDraft(newPlayerName.trim());
                      setNewPlayerName('');
                      setShowNewPlayer(false);
                    }}
                  >
                    Create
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
