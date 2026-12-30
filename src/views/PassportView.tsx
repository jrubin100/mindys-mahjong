import React from 'react';
import { useProfile } from '../context/ProfileContext';
import { CARD_SECTIONS } from '../engine/card';
import { Award, CheckCircle2, Flame, Play, Sparkles, Trophy } from 'lucide-react';

interface PassportViewProps {
  onPlayTable: () => void;
}

const SECTION_FLAVOR: Record<string, string> = {
  '2026': 'Master Soap as Zero (0)',
  '2468': 'Even-Number Classic',
  'Any Like Numbers': 'Same Number Across Suits',
  'Quints': '5-of-a-Kind Wildcard Power',
  'Consecutive Run': 'Connected Number Chains',
  '13579': 'Odd-Number Precision',
  'Winds - Dragons': 'Compass & Honor Mastery',
  '369': 'Multiples of Three',
  'Singles and Pairs': 'Concealed High-Stakes (No Jokers!)',
};

export const PassportView: React.FC<PassportViewProps> = ({ onPlayTable }) => {
  const { profile } = useProfile();
  const stampedCount = profile.passportSections.length;
  const winRate =
    profile.stats.handsPlayed > 0
      ? Math.round((profile.stats.handsWon / profile.stats.handsPlayed) * 100)
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="animate-in">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="pill-tag" style={{ background: 'var(--gold-soft)', color: 'var(--gold-bright)', marginBottom: 6 }}>
            <Award size={13} /> Card Mastery Passport
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)' }}>
            {profile.name}'s Mah Jongg Passport
          </h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={onPlayTable}>
          <Play size={16} fill="currentColor" /> Play a Hand to Earn Stamps
        </button>
      </div>

      {/* Career Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        {[
          { label: 'Card Stamps', value: `${stampedCount} / ${CARD_SECTIONS.length}`, icon: <Award size={18} color="#d4941e" /> },
          { label: 'Hands Won', value: `${profile.stats.handsWon}`, sub: profile.stats.handsPlayed ? `${winRate}% win rate` : 'Play your first!', icon: <Trophy size={18} color="#1a7a4c" /> },
          { label: 'Daily Deals', value: `${profile.dailySolved.length}`, sub: 'puzzles solved', icon: <Flame size={18} color="#c53028" /> },
          { label: 'Joker Swaps', value: `${profile.stats.jokerSwaps}`, sub: 'free Jokers claimed', icon: <Sparkles size={18} color="#6d28d9" /> },
          { label: 'Arcade Best', value: `${profile.stats.arcadeBest}`, sub: 'Pattern Sprint pts', icon: <CheckCircle2 size={18} color="#1c5ea8" /> },
        ].map((stat) => (
          <div key={stat.label} className="paper-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                {stat.label}
              </span>
              {stat.icon}
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 700, color: 'var(--ink)', lineHeight: 1.1 }}>
              {stat.value}
            </div>
            {stat.sub && (
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 3 }}>{stat.sub}</div>
            )}
          </div>
        ))}
      </div>

      {/* The 9 Card Section Stamp Book */}
      <div className="paper-card" style={{ padding: 'clamp(16px, 3vw, 26px)' }}>
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>The 9-Section Stamp Book</h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
            Win a live hand in each section of the Practice Card to earn its official gold stamp!
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {CARD_SECTIONS.map((sec) => {
            const stamped = profile.passportSections.includes(sec);
            return (
              <div
                key={sec}
                style={{
                  borderRadius: 16,
                  padding: 15,
                  border: stamped ? '2px solid var(--gold)' : '2px dashed #d6c8ad',
                  background: stamped
                    ? 'linear-gradient(135deg, #fffdf5 0%, #eef9f2 100%)'
                    : 'var(--cream-warm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: '1.02rem', color: 'var(--ink)' }}>{sec}</strong>
                  {stamped ? (
                    <span className="pill-tag pill-match">★ Stamped!</span>
                  ) : (
                    <span className="pill-tag pill-pts">Unstamped</span>
                  )}
                </div>
                <div style={{ fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
                  {SECTION_FLAVOR[sec] || 'American Mah Jongg Classic'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
