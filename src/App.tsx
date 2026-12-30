import React, { useEffect, useState } from 'react';
import { MobileGuideModal } from './components/MobileGuideModal';
import { SettingsModal } from './components/SettingsModal';
import { SyncDevicesModal } from './components/SyncDevicesModal';
import { WelcomeModal } from './components/WelcomeModal';
import { WHATS_NEW_V2_KEY, WhatsNewModal } from './components/WhatsNewModal';
import { GuideModeProvider, SmartHint } from './context/GuideModeContext';
import { ProfileProvider, useProfile } from './context/ProfileContext';
import { sound } from './engine/sound';
import { DailyDealView } from './views/DailyDealView';
import { HandHelperView } from './views/HandHelperView';
import { AppRoute, HomeView } from './views/HomeView';
import { Level1Tiles } from './views/Level1Tiles';
import { Level2Card } from './views/Level2Card';
import { Level3Charleston } from './views/Level3Charleston';
import { Level4Drills } from './views/Level4Drills';
import { Level5CharlestonPro } from './views/Level5CharlestonPro';
import { Level6ClubDrills } from './views/Level6ClubDrills';
import { Level7Arcade } from './views/Level7Arcade';
import { LiveTableView } from './views/LiveTableView';
import { PassportView } from './views/PassportView';
import { Cloud, HelpCircle, Home, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';

const AppShell: React.FC = () => {
  const {
    profile,
    needsWelcome,
    syncStatus,
    syncBanner,
    dismissSyncBanner,
    updatePrefs,
    markLevelComplete,
  } = useProfile();

  const [route, setRoute] = useState<AppRoute>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WHATS_NEW_V2_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  const prefs = profile.prefs;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    document.documentElement.setAttribute('data-text-size', prefs.largeText ? 'large' : 'normal');
    document.title = `${profile.name}'s Mah Jongg Table`;
    sound.enabled = prefs.soundOn;
  }, [prefs.theme, prefs.largeText, prefs.soundOn, profile.name]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <GuideModeProvider
      value={prefs.hintsEnabled}
      onToggle={() => updatePrefs({ hintsEnabled: !prefs.hintsEnabled })}
    >
      <header className="app-header">
        <div className="app-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              sound.select();
              navigate('home');
            }}
          >
            <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
              <rect x="8" y="4" width="48" height="56" rx="10" fill="#215c48" />
              <rect x="8" y="4" width="48" height="50" rx="9" fill="#fdfaf2" stroke="#d8cbb2" strokeWidth="2" />
              <circle cx="32" cy="29" r="14" fill="none" stroke="#1d5fa7" strokeWidth="3.5" />
              <circle cx="32" cy="29" r="8" fill="#c9362b" />
              <circle cx="32" cy="29" r="3.5" fill="#fdfaf2" />
            </svg>
            <div>
              <div className="brand-title">{profile.name}'s Mah Jongg</div>
              <div className="brand-sub">American Mah Jongg Table</div>
            </div>
          </button>

          <div className="header-controls">
            {route !== 'home' && (
              <button
                type="button"
                className="icon-pill"
                aria-label="Home"
                onClick={() => {
                  sound.select();
                  navigate('home');
                }}
              >
                <Home size={16} />
                <span className="hide-mobile">Home</span>
              </button>
            )}

            <SmartHint
              title="Sync & Switch Player"
              text="View your 2-word Sync Code & QR to sync phone and computer, edit your name, or Sign Out / Switch Player."
            >
              <button
                type="button"
                className={`icon-pill ${syncStatus === 'synced' ? 'active' : ''}`}
                aria-label="Sync Phone and Computer"
                onClick={() => {
                  sound.select();
                  setSyncOpen(true);
                }}
              >
                <Cloud size={15} />
                <span className="hide-mobile">Sync</span>
              </button>
            </SmartHint>

            <SmartHint
              title="Plain-English Guide & Hints"
              text="Tap for a quick guide to every button and rule, or toggle tap/hover tile hints on or off!"
            >
              <button
                type="button"
                className={`icon-pill ${prefs.hintsEnabled ? 'active' : ''}`}
                onClick={() => {
                  sound.select();
                  setGuideOpen(true);
                }}
                aria-label="Plain-English Guide and Hints"
              >
                <HelpCircle size={16} />
                <span className="hide-mobile">Guide</span>
              </button>
            </SmartHint>

            <span className="hide-narrow-phone">
              <SmartHint
                title="Text Size"
                text="Switch between Standard and Large text for comfortable reading."
              >
                <button
                  type="button"
                  className={`icon-pill ${prefs.largeText ? 'active' : ''}`}
                  onClick={() => {
                    sound.select();
                    updatePrefs({ largeText: !prefs.largeText });
                  }}
                  aria-label="Toggle larger text size"
                >
                  {prefs.largeText ? 'A+' : 'A'}
                </button>
              </SmartHint>
            </span>

            <SmartHint
              title="Tile Clack Sounds"
              text="Turn gentle Bakelite tile clicks and chimes on or off."
            >
              <button
                type="button"
                className="icon-pill"
                onClick={() => {
                  const next = !prefs.soundOn;
                  sound.enabled = next;
                  if (next) sound.clack(1.1);
                  updatePrefs({ soundOn: next });
                }}
                aria-label={prefs.soundOn ? 'Mute tile sounds' : 'Turn tile sounds on'}
              >
                {prefs.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
            </SmartHint>

            <SmartHint
              title="Table Settings"
              text="Change tabletop color, opponent difficulty, and comfort options."
            >
              <button
                type="button"
                className="icon-pill"
                onClick={() => {
                  sound.select();
                  setSettingsOpen(true);
                }}
                aria-label="Table theme and settings"
              >
                <SlidersHorizontal size={15} />
                <span className="hide-mobile">Table</span>
              </button>
            </SmartHint>
          </div>
        </div>
      </header>

      {syncBanner && (
        <div
          style={{
            background: '#1e7a4e',
            color: '#fff',
            padding: '8px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          <span>✓ {syncBanner}</span>
          <button type="button" onClick={dismissSyncBanner} aria-label="Dismiss notice">
            <X size={16} />
          </button>
        </div>
      )}

      <main className="page-wrap">
        {route === 'home' && (
          <HomeView onNavigate={navigate} onOpenSync={() => setSyncOpen(true)} />
        )}
        {route === 'level1' && (
          <Level1Tiles
            onComplete={() => markLevelComplete('level1')}
            onNextLevel={() => navigate('level2')}
          />
        )}
        {route === 'level2' && (
          <Level2Card
            onComplete={() => markLevelComplete('level2')}
            onNextLevel={() => navigate('level3')}
          />
        )}
        {route === 'level3' && (
          <Level3Charleston
            onComplete={() => markLevelComplete('level3')}
            onNextLevel={() => navigate('level4')}
          />
        )}
        {route === 'level4' && (
          <Level4Drills
            onComplete={() => markLevelComplete('level4')}
            onNextLevel={() => navigate('level5')}
          />
        )}
        {route === 'level5' && (
          <Level5CharlestonPro
            onComplete={() => markLevelComplete('level5')}
            onNextLevel={() => navigate('level6')}
          />
        )}
        {route === 'level6' && (
          <Level6ClubDrills
            onComplete={() => markLevelComplete('level6')}
            onNextLevel={() => navigate('level7')}
          />
        )}
        {route === 'level7' && (
          <Level7Arcade
            onComplete={() => markLevelComplete('level7')}
            onPlayTable={() => navigate('table')}
          />
        )}
        {route === 'table' && (
          <LiveTableView onComplete={() => markLevelComplete('table')} />
        )}
        {route === 'daily' && (
          <DailyDealView
            onGoHome={() => navigate('home')}
            onPlayTable={() => navigate('table')}
          />
        )}
        {route === 'passport' && (
          <PassportView onPlayTable={() => navigate('table')} />
        )}
        {route === 'helper' && <HandHelperView />}
      </main>

      {needsWelcome && <WelcomeModal />}

      {!needsWelcome && whatsNewOpen && (
        <WhatsNewModal
          onClose={() => setWhatsNewOpen(false)}
          onOpenSync={() => setSyncOpen(true)}
        />
      )}

      {syncOpen && <SyncDevicesModal onClose={() => setSyncOpen(false)} />}

      {guideOpen && <MobileGuideModal onClose={() => setGuideOpen(false)} />}

      {settingsOpen && (
        <SettingsModal
          theme={prefs.theme}
          onChangeTheme={(theme) => updatePrefs({ theme })}
          largeText={prefs.largeText}
          onToggleLargeText={() => updatePrefs({ largeText: !prefs.largeText })}
          soundOn={prefs.soundOn}
          onToggleSound={() => updatePrefs({ soundOn: !prefs.soundOn })}
          onOpenSync={() => setSyncOpen(true)}
          onOpenWhatsNew={() => setWhatsNewOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </GuideModeProvider>
  );
};

export const App: React.FC = () => (
  <ProfileProvider>
    <AppShell />
  </ProfileProvider>
);

export default App;
