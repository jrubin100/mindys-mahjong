import React from 'react';
import { MahjongTile } from '../components/MahjongTile';
import { makeTileFromCode } from '../engine/tiles';
import { sound } from '../engine/sound';
import { Calendar, CheckCircle2, Play, Sparkles } from 'lucide-react';

export type AppRoute =
  | 'home'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'level4'
  | 'table'
  | 'daily';

interface HomeViewProps {
  completedLevels: string[];
  onNavigate: (route: AppRoute) => void;
}

const PATH_ITEMS: {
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
    desc: 'Practice the Right–Across–Left pass and learn to spot winning clusters fast.',
    sampleCode: 'flower',
  },
  {
    id: 'level4',
    route: 'level4',
    step: 'Level 4',
    title: '30-Second Table Moments',
    desc: 'Calling discards, free Joker Exchanges, reading opponents & smart pivots.',
    sampleCode: 'joker',
  },
  {
    id: 'table',
    route: 'table',
    step: 'Level 5',
    title: 'Live 4-Player Table',
    desc: 'Play full American Mah Jongg with Bea, Ruth & Evelyn — Guided to Club Mode!',
    sampleCode: 'dot-1',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({ completedLevels, onNavigate }) => {
  const nextRecommended =
    PATH_ITEMS.find((p) => !completedLevels.includes(p.id)) || PATH_ITEMS[4];

  const go = (route: AppRoute) => {
    sound.clack(1.1);
    onNavigate(route);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }} className="animate-in">
      {/* Hero Greeting Card */}
      <div
        className="felt-panel"
        style={{
          padding: 'clamp(20px, 4vw, 34px)',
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
        <div style={{ flex: '1 1 320px', maxWidth: 620 }}>
          <span
            className="pill-tag"
            style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 10 }}
          >
            American Mah Jongg · Built for Mindy
          </span>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4.4vw, 2.7rem)', lineHeight: 1.14, marginBottom: 10 }}>
            Welcome to the table, Mindy.
          </h1>
          <p style={{ margin: '0 0 18px', color: '#d7e8df', fontSize: '1.03rem', maxWidth: 540 }}>
            No timers, no stress, and zero guesswork. Start from Day One or jump straight into any lesson or live game whenever you feel ready.
          </p>
          <p style={{ margin: '0 0 20px', color: '#f3d796', fontSize: '0.88rem', fontWeight: 600 }}>
            💡 Tip: Hover over any tile or button for a plain-English explanation (toggle <strong>Hints</strong> anytime up top).
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => go(nextRecommended.route)}
            >
              <Play size={18} fill="currentColor" />{' '}
              {completedLevels.length === 0
                ? 'Start Level 1: Meet the Tiles'
                : `Continue: ${nextRecommended.title}`}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => go('table')}
            >
              Jump to Live Table
            </button>
          </div>
        </div>

        {/* Decorative Mini Fan of Authentic Tiles (shown on tablet/desktop) */}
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

      {/* Featured Daily Deal Banner */}
      <button
        type="button"
        onClick={() => go('daily')}
        className="paper-card"
        style={{
          padding: '18px 22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          textAlign: 'left',
          background: 'linear-gradient(135deg, #fffdf7 0%, #f6edd8 100%)',
          border: '2px solid rgba(230, 184, 92, 0.55)',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 280px' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #e6b85c 0%, #c88e28 100%)',
              color: '#241a08',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Calendar size={26} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#8d6214', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              2-Minute Daily Puzzle
            </div>
            <h2 style={{ fontSize: '1.3rem', color: 'var(--ink)' }}>Mindy's Daily Deal</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
              One fresh Charleston or Discard puzzle every day — sharpen your eye like a daily crossword!
            </p>
          </div>
        </div>
        <span className="btn btn-emerald btn-sm">
          <Sparkles size={15} /> Play Today's Deal →
        </span>
      </button>

      {/* The 5-Level Graduation Path */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1.45rem' }}>Your Learning Path</h2>
          <span style={{ fontSize: '0.88rem', color: '#cde2d8' }}>
            Every level is open — go in order or skip ahead anytime!
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {PATH_ITEMS.map((item) => {
            const done = completedLevels.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.route)}
                className="paper-card"
                style={{
                  padding: 18,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  textAlign: 'left',
                  position: 'relative',
                }}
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
                  <h3 style={{ fontSize: '1.15rem', color: 'var(--ink)', marginBottom: 3 }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)', lineHeight: 1.4 }}>
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
