import React from 'react';

interface ConfettiBurstProps {
  active: boolean;
}

const COLORS = ['#f3cb74', '#36c27c', '#e6b85c', '#c53028', '#1c5ea8', '#fcf8ee'];

const PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${4 + ((i * 37) % 92)}%`,
  delay: `${(i % 7) * 0.08}s`,
  duration: `${1.8 + (i % 5) * 0.25}s`,
  color: COLORS[i % COLORS.length],
  size: 8 + (i % 4) * 3,
  rotate: (i * 47) % 360,
}));

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="confetti-layer" aria-hidden="true">
      {PIECES.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.55,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
};
