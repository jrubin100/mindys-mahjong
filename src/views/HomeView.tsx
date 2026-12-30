import React from 'react';
import { MahjongTile } from '../components/MahjongTile';
import { useProfile } from '../context/ProfileContext';
import { CARD_SECTIONS } from '../engine/card';
import { formatSyncCodeDisplay } from '../engine/sync';
import { makeTileFromCode } from '../engine/tiles';
import { sound } from '../engine/sound';
import { Award, Calendar, CheckCircle2, Cloud, Play, Sparkles, Wand2 } from 'lucide-react';

export type AppRoute =
  | 'home'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'level4'
  | 'level5'
  | 'level6'
  | 'level7'
  | 'table'
  | 'daily'
  | 'passport'
  | 'helper';

interface HomeViewProps {
  onNavigate: (route: AppRoute) => void;
  onOpenSync: () => void;
}

const FOUNDATIONS: {
  id: string;
  route: AppRoute;
  step: string;
  title: string;
  desc: string;
  sampleCode: string;
}[] = [
  {
    id: 'level1',
    route: 'level1',
    step: 'Level 1',
    title: 'Meet the Tiles',
    desc: 'Dots, Bams (and the 1-Bam Bird!), Craks, Winds, Dragons, Flowers & Jokers.',
    sampleCode: 'bam-1',
  },
  {
    id: 'level2',
    route: 'level2',
    step: 'Level 2',
    title: 'Crack the Card',
    desc: 'Decode color-coded hands, Exposed (X) vs. Concealed (C), and the Joker Rule.',
    sampleCode: 'dragon-soap',
  },
  {
    id: 'level3',
    route: 'level3',
    step: 'Level 3',
    title: 'Master the Charleston',
    desc: 'Practice the Right–Across–Left pass and spot winning clusters fast.',
    sampleCode: 'flower',
  },
  {
    id: 'level4',
    route: 'level4',
    step: 'Level 4',
    title: '30-Second Table Moments',
    desc: 'Calling discards, free Joker Exchanges, reading racks & dead-tile pivots.',
    sampleCode: 'joker',
  },
];

const CLUB_MASTERY: {
  id: string;
  route: AppRoute;
  step: string;
  title: string;
  desc: string;
  sampleCode: string;
}[] = [
  {
    id: 'level5',
    route: 'level5',
    step: 'Level 5 · New',
    title: 'Full Charleston Masterclass',
    desc: '2nd Charleston, Blind Pass, Courtesy Pass & knowing when to call "Stop!"',
    sampleCode: 'dot-2',
  },
  {
    id: 'level6',
    route: 'level6',
    step: 'Level 6 · New',
    title: 'Advanced Club Tactics',
    desc: 'Wall Game defense, 2-way waits, holding exposures & mid-game escape pivots.',
    sampleCode: 'dragon-red',
  },
  {
    id: 'level7',
    route: 'level7',
    step: 'Level 7 · New',
    title: 'Quick-Fire Pattern Arcade',
    desc: 'Endless "Spot the Winning Tile" & "Pattern Sprint" speed games!',
    sampleCode: 'crak-6',
  },
  {
    id: 'table',
    route: 'table',
    step: 'Live Table',
    title: 'Live 4-Player Table',
    desc: 'Full Charleston, 4-Hand Match scoring & Friendly → Club → Sharks play!',
    sampleCode: 'dot-1',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onOpenSync }) => {
  const { profile, syncStatus } = useProfile();
  const completedLevels = profile.completedLevels;
  const hasSavedGame = Boolean(profile.savedGameJson);

  const allLevels = [...FOUNDATIONS, ...CLUB_MASTERY];
  const finishedFoundations = FOUNDATIONS.every((f) => completedLevels.includes(f.id));
  const nextRecommended =
    allLevels.find((p) => !completedLevels.includes(p.id)) || CLUB_MASTERY[3];

  const go = (route: AppRoute) => {
    sound.clack(1.1);
    onNavigate(route);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} className="animate-in">
      {/* Hero Greeting Card */}
      <div
        className="felt-panel"
        style={{
          padding: 'clamp(18px, 4vw, 32px)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          background:
            'linear-gradient(135deg, rgba(16, 48, 37, 0.78) 0%, rgba(10, 31, 24, 0.88) 100%)',
          border: '1px solid rgba(230, 184, 92, 0.28)',
        }}
      >
        <div style={{ flex: '1 1 320px', maxWidth: 640 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)' }}>
              American Mah Jongg · {profile.name}'s Table
            </span>
            <button
              type="button"
              onClick={() => {
                sound.select();
                onOpenSync();
              }}
              className="pill-tag"
              style={{
                background: 'rgba(54, 194, 124, 0.16)',
                color: '#9cf0c3',
                border: '1px solid rgba(54, 194, 124, 0.35)',
              }}
            >
              <Cloud size={12} /> Sync Code: {formatSyncCodeDisplay(profile.syncCode)}
              {syncStatus === 'synced' ? ' ✓' : ''}
            </button>
          </div>

          <h1 style={{ fontSize: 'clamp(1.75rem, 4.4vw, 2.6rem)', lineHeight: 1.14, marginBottom: 10 }}>
            Welcome to the table, {profile.name}.
          </h1>
          <p style={{ margin: '0 0 10px', color: '#d7e8df', fontSize: '1rem', maxWidth: 550 }}>
            Everything auto-saves across your phone and computer. Pick up right where you left off, try the new Club Mastery levels, or play a live hand!
          </p>
          <p style={{ margin: '0 0 16px', color: '#f3d796', fontSize: '0.86rem', fontWeight: 600 }}>
            <span className="show-mobile-only">💡 Tap any tile for instant plain-English help, or tap <strong>?</strong> up top for the Button Guide!</span>
            <span className="hide-mobile">💡 Hover over any tile or button for a plain-English explanation (or click <strong>Guide</strong> up top).</span>
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {hasSavedGame ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => go('table')}
              >
                <Play size={18} fill="currentColor" /> Resume Your Hand in Progress →
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => go(nextRecommended.route)}
              >
                <Play size={18} fill="currentColor" />{' '}
                {completedLevels.length === 0
                  ? 'Start Level 1: Meet the Tiles'
                  : `Next Up: ${nextRecommended.title}`}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => go('table')}
            >
              {hasSavedGame ? 'Live 4-Player Table' : 'Jump to Live Table'}
            </button>
          </div>
        </div>

        <div className="home-hero-tiles">
          <div style={{ transform: 'rotate(-6deg)' }}>
            <MahjongTile tile={makeTileFromCode('bam-1', 'h1')} size="md" />
          </div>
          <div style={{ transform: 'translateY(-8px)' }}>
            <MahjongTile tile={makeTileFromCode('joker', 'h2')} size="md" />
          </div>
          <div style={{ transform: 'rotate(6deg)' }}>
            <MahjongTile tile={makeTileFromCode('dragon-soap', 'h3')} size="md" />
          </div>
        </div>
      </div>

      {/* 3 Quick-Access Everyday Cards: Daily Deal, Card Passport, Hand Helper */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
        <button
          type="button"
          onClick={() => go('daily')}
          className="paper-card"
          style={{
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            textAlign: 'left',
            background: 'linear-gradient(135deg, #fffdf7 0%, #f6edd8 100%)',
            border: '2px solid rgba(230, 184, 92, 0.55)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="pill-tag" style={{ background: '#f5dfaa', color: '#6b4709' }}>
              <Calendar size={12} /> Daily Puzzle
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#8d6214' }}>
              {profile.dailySolved.length} solved
            </span>
          </div>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--ink)' }}>{profile.name}'s Daily Deal</h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            One fresh 2-minute Charleston or Discard puzzle every day!
          </p>
        </button>

        <button
          type="button"
          onClick={() => go('passport')}
          className="paper-card"
          style={{
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="pill-tag pill-x">
              <Award size={12} /> Stamp Book
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1a7a4c' }}>
              {profile.passportSections.length} / {CARD_SECTIONS.length} stamps
            </span>
          </div>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--ink)' }}>Card Mastery Passport</h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            Collect gold stamps for winning all 9 Card sections & track your stats!
          </p>
        </button>

        <button
          type="button"
          onClick={() => go('helper')}
          className="paper-card"
          style={{
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="pill-tag pill-c">
              <Wand2 size={12} /> Real-Table Tool
            </span>
            <Sparkles size={16} color="#7c3aed" />
          </div>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--ink)' }}>Hand Helper Sandbox</h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            Tap in any real-life hand from your table or book to get instant Coach advice!
          </p>
        </button>
      </div>

      {/* Smart Ordering: Novices see Foundations (Levels 1-4) first; graduates see Club & Mastery first! */}
      {(() => {
        const foundationsSection = (
          <div key="foundations">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.4rem' }}>Foundations (Day One)</h2>
              <span style={{ fontSize: '0.85rem', color: '#cde2d8' }}>
                Start here or skip ahead anytime
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 12 }}>
              {FOUNDATIONS.map((item) => {
                const done = completedLevels.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.route)}
                    className="paper-card"
                    style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}
                  >
                    <MahjongTile tile={makeTileFromCode(item.sampleCode, item.id)} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span className="pill-tag pill-pts">{item.step}</span>
                        {done && (
                          <span className="pill-tag pill-x">
                            <CheckCircle2 size={12} /> Done
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.12rem', color: 'var(--ink)', marginBottom: 3 }}>{item.title}</h3>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.38 }}>
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

        const masterySection = (
          <div key="mastery">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.4rem' }}>Club &amp; Mastery Track</h2>
              <span style={{ fontSize: '0.85rem', color: '#f3d796', fontWeight: 600 }}>
                New intermediate &amp; shark modes!
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 12 }}>
              {CLUB_MASTERY.map((item) => {
                const done = completedLevels.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.route)}
                    className="paper-card"
                    style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}
                  >
                    <MahjongTile tile={makeTileFromCode(item.sampleCode, item.id)} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span className="pill-tag pill-c">{item.step}</span>
                        {done && (
                          <span className="pill-tag pill-x">
                            <CheckCircle2 size={12} /> Done
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.12rem', color: 'var(--ink)', marginBottom: 3 }}>{item.title}</h3>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.38 }}>
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

        return finishedFoundations
          ? [masterySection, foundationsSection]
          : [foundationsSection, masterySection];
      })()}
    </div>
  );
};
