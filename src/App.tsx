import React, { useEffect, useState } from 'react';
import { SettingsModal, TableTheme } from './components/SettingsModal';
import { GuideModeProvider, SmartHint, useGuideMode } from './context/GuideModeContext';
import { sound } from './engine/sound';
import { DailyDealView } from './views/DailyDealView';
import { AppRoute, HomeView } from './views/HomeView';
import { Level1Tiles } from './views/Level1Tiles';
import { Level2Card } from './views/Level2Card';
import { Level3Charleston } from './views/Level3Charleston';
import { Level4Drills } from './views/Level4Drills';
import { LiveTableView } from './views/LiveTableView';
import { HelpCircle, Home, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';

const PROGRESS_KEY = 'mindy_mj_completed';
const PREFS_KEY = 'mindy_mj_prefs';

function loadCompleted(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
  } catch {
    return [];
  }
}

function loadPrefs(): { theme: TableTheme; largeText: boolean; soundOn: boolean } {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return {
      theme: raw.theme || 'emerald',
      largeText: Boolean(raw.largeText),
      soundOn: raw.soundOn !== undefined ? Boolean(raw.soundOn) : true,
    };
  } catch {
    return { theme: 'emerald', largeText: false, soundOn: true };
  }
}

const AppShell: React.FC = () => {
  const { hintsEnabled, toggleHints } = useGuideMode();
  const [route, setRoute] = useState<AppRoute>('home');
  const [completed, setCompleted] = useState<string[]>(() => loadCompleted());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    document.documentElement.setAttribute('data-text-size', prefs.largeText ? 'large' : 'normal');
    sound.enabled = prefs.soundOn;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const markComplete = (levelId: string) => {
    setCompleted((prev) => {
      if (prev.includes(levelId)) return prev;
      const next = [...prev, levelId];
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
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
              <div className="brand-title">Mindy's Mah Jongg</div>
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
              title="Plain-English Hover Hints"
              text={
                hintsEnabled
                  ? 'Hints are ON! Hover over any tile, Card badge, or button to see what it means in plain English. Click to turn off.'
                  : 'Click to turn Plain-English Hover Hints back on.'
              }
            >
              <button
                type="button"
                className={`icon-pill ${hintsEnabled ? 'active' : ''}`}
                onClick={() => {
                  sound.select();
                  toggleHints();
                }}
                aria-pressed={hintsEnabled}
                aria-label={`Plain-English Hints ${hintsEnabled ? 'On' : 'Off'}`}
              >
                <HelpCircle size={16} />
                <span className="hide-mobile">Hints {hintsEnabled ? 'On' : 'Off'}</span>
              </button>
            </SmartHint>

            <SmartHint
              title="Text Size"
              text="Switch between Standard and Large text for comfortable reading."
            >
              <button
                type="button"
                className={`icon-pill ${prefs.largeText ? 'active' : ''}`}
                onClick={() => {
                  sound.select();
                  setPrefs((p) => ({ ...p, largeText: !p.largeText }));
                }}
                aria-label="Toggle larger text size"
              >
                {prefs.largeText ? 'A+' : 'A'}
              </button>
            </SmartHint>

            <SmartHint
              title="Tile Clack Sounds"
              text="Turn gentle wooden tile clicks and chimes on or off."
            >
              <button
                type="button"
                className="icon-pill"
                onClick={() => {
                  const next = !prefs.soundOn;
                  sound.enabled = next;
                  if (next) sound.clack(1.1);
                  setPrefs((p) => ({ ...p, soundOn: next }));
                }}
                aria-label={prefs.soundOn ? 'Mute tile sounds' : 'Turn tile sounds on'}
              >
                {prefs.soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </button>
            </SmartHint>

            <SmartHint
              title="Table Settings"
              text="Change the tabletop color (Emerald, Walnut, or Navy) and comfort options."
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
                <SlidersHorizontal size={16} />
                <span className="hide-mobile">Table</span>
              </button>
            </SmartHint>
          </div>
        </div>
      </header>

      <main className="page-wrap">
        {route === 'home' && (
          <HomeView completedLevels={completed} onNavigate={navigate} />
        )}
        {route === 'level1' && (
          <Level1Tiles
            onComplete={() => markComplete('level1')}
            onNextLevel={() => navigate('level2')}
          />
        )}
        {route === 'level2' && (
          <Level2Card
            onComplete={() => markComplete('level2')}
            onNextLevel={() => navigate('level3')}
          />
        )}
        {route === 'level3' && (
          <Level3Charleston
            onComplete={() => markComplete('level3')}
            onNextLevel={() => navigate('level4')}
          />
        )}
        {route === 'level4' && (
          <Level4Drills
            onComplete={() => markComplete('level4')}
            onNextLevel={() => navigate('table')}
          />
        )}
        {route === 'table' && (
          <LiveTableView onComplete={() => markComplete('table')} />
        )}
        {route === 'daily' && (
          <DailyDealView
            onGoHome={() => navigate('home')}
            onPlayTable={() => navigate('table')}
          />
        )}
      </main>

      {settingsOpen && (
        <SettingsModal
          theme={prefs.theme}
          onChangeTheme={(theme) => setPrefs((p) => ({ ...p, theme }))}
          largeText={prefs.largeText}
          onToggleLargeText={() => setPrefs((p) => ({ ...p, largeText: !p.largeText }))}
          soundOn={prefs.soundOn}
          onToggleSound={() => setPrefs((p) => ({ ...p, soundOn: !p.soundOn }))}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
};

export const App: React.FC = () => (
  <GuideModeProvider>
    <AppShell />
  </GuideModeProvider>
);

export default App;
