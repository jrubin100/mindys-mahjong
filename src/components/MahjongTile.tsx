import React from 'react';
import {
  describeTilePlainEnglish,
  SmartHint,
  useGuideMode,
} from '../context/GuideModeContext';
import { DiscardDanger, HandMatch } from '../engine/evaluator';
import { Tile, tileDisplayName } from '../engine/tiles';

export type TileSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<TileSize, { w: number; h: number }> = {
  xs: { w: 34, h: 46 },
  sm: { w: 46, h: 62 },
  md: { w: 58, h: 78 },
  lg: { w: 68, h: 92 },
  xl: { w: 82, h: 110 },
};

interface MahjongTileProps {
  tile: Tile;
  size?: TileSize;
  faceDown?: boolean;
  selected?: boolean;
  suggested?: boolean;
  danger?: boolean;
  dimmed?: boolean;
  badge?: string;
  badgeTone?: 'gold' | 'good';
  freshDraw?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  hintMatch?: HandMatch | null;
  hintDanger?: DiscardDanger;
  disableHint?: boolean;
}

const BLUE = '#1c5ea8';
const GREEN = '#1a7a4c';
const RED = '#c53028';
const INK = '#1e2429';
const ROSE = '#b84a6a';
const VIOLET = '#6d28d9';
const GOLD = '#d49a2a';

function renderDotsArt(n: number) {
  const dot = (cx: number, cy: number, r: number, color: string, key: string) => (
    <g key={key}>
      <circle cx={cx} cy={cy} r={r} fill={color} />
      <circle cx={cx} cy={cy} r={r * 0.56} fill="none" stroke="#fdfaf2" strokeWidth={r * 0.22} />
      <circle cx={cx} cy={cy} r={r * 0.2} fill="#fdfaf2" />
    </g>
  );

  if (n === 1) {
    return (
      <g>
        <circle cx={50} cy={72} r={27} fill={GREEN} opacity={0.14} />
        <circle cx={50} cy={72} r={24} fill="none" stroke={BLUE} strokeWidth={4.5} strokeDasharray="6 3" />
        <circle cx={50} cy={72} r={17} fill={RED} />
        <circle cx={50} cy={72} r={10} fill="none" stroke="#fdfaf2" strokeWidth={2.5} />
        <circle cx={50} cy={72} r={4.5} fill={GOLD} />
      </g>
    );
  }
  if (n === 2) {
    return (
      <g>
        {dot(50, 52, 13, GREEN, 'd1')}
        {dot(50, 92, 13, BLUE, 'd2')}
      </g>
    );
  }
  if (n === 3) {
    return (
      <g>
        {dot(32, 46, 11.5, BLUE, 'd1')}
        {dot(50, 72, 11.5, RED, 'd2')}
        {dot(68, 98, 11.5, GREEN, 'd3')}
      </g>
    );
  }
  if (n === 4) {
    return (
      <g>
        {dot(34, 52, 12, BLUE, 'd1')}
        {dot(66, 52, 12, GREEN, 'd2')}
        {dot(34, 92, 12, GREEN, 'd3')}
        {dot(66, 92, 12, BLUE, 'd4')}
      </g>
    );
  }
  if (n === 5) {
    return (
      <g>
        {dot(31, 48, 10.5, BLUE, 'd1')}
        {dot(69, 48, 10.5, GREEN, 'd2')}
        {dot(50, 72, 11, RED, 'd3')}
        {dot(31, 96, 10.5, GREEN, 'd4')}
        {dot(69, 96, 10.5, BLUE, 'd5')}
      </g>
    );
  }
  if (n === 6) {
    return (
      <g>
        {dot(34, 46, 10, GREEN, 'd1')}
        {dot(66, 46, 10, GREEN, 'd2')}
        {dot(34, 74, 10, RED, 'd3')}
        {dot(66, 74, 10, RED, 'd4')}
        {dot(34, 98, 10, RED, 'd5')}
        {dot(66, 98, 10, RED, 'd6')}
      </g>
    );
  }
  if (n === 7) {
    return (
      <g>
        {dot(30, 42, 8.8, GREEN, 'd1')}
        {dot(50, 49, 8.8, GREEN, 'd2')}
        {dot(70, 56, 8.8, GREEN, 'd3')}
        {dot(34, 79, 9.2, RED, 'd4')}
        {dot(66, 79, 9.2, RED, 'd5')}
        {dot(34, 101, 9.2, RED, 'd6')}
        {dot(66, 101, 9.2, RED, 'd7')}
      </g>
    );
  }
  if (n === 8) {
    return (
      <g>
        {[42, 62, 82, 102].map((y, idx) => (
          <React.Fragment key={y}>
            {dot(34, y, 8.6, BLUE, `l${idx}`)}
            {dot(66, y, 8.6, BLUE, `r${idx}`)}
          </React.Fragment>
        ))}
      </g>
    );
  }
  // 9 Dots
  return (
    <g>
      {[
        { y: 46, c: GREEN },
        { y: 73, c: RED },
        { y: 100, c: BLUE },
      ].map((row, r) =>
        [27, 50, 73].map((x, c) => dot(x, row.y, 9, row.c, `d${r}-${c}`))
      )}
    </g>
  );
}

function renderBamsArt(n: number) {
  // Iconic 1 Bam Sparrow / Bird!
  if (n === 1) {
    return (
      <g transform="translate(0, 6)">
        {/* Perched branch */}
        <path d="M24 98 Q50 92 78 96" stroke="#7c532d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Tail feathers */}
        <path d="M36 82 L20 96 L32 92 L24 102 L42 88 Z" fill={BLUE} />
        {/* Body */}
        <ellipse cx={50} cy={74} rx={17} ry={14} fill={GREEN} />
        {/* Wing accent */}
        <path d="M40 72 Q52 62 64 73 Q53 84 40 72 Z" fill={RED} opacity={0.9} />
        {/* Head */}
        <circle cx={60} cy={54} r={11} fill={GREEN} />
        {/* Crest */}
        <path d="M55 44 Q58 34 65 40" stroke={RED} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Eye */}
        <circle cx={63} cy={52} r={2.3} fill="#fdfaf2" />
        <circle cx={63.6} cy={52} r={1.1} fill={INK} />
        {/* Beak */}
        <polygon points="70,51 80,55 70,58" fill={GOLD} />
      </g>
    );
  }

  const stick = (x: number, y: number, h: number, color: string, key: string, rot = 0) => (
    <g key={key} transform={rot ? `rotate(${rot} ${x} ${y + h / 2})` : undefined}>
      <rect x={x - 4.4} y={y} width={8.8} height={h} rx={4.2} fill={color} />
      <line x1={x - 5} y1={y + h * 0.5} x2={x + 5} y2={y + h * 0.5} stroke="#fdfaf2" strokeWidth={2.2} />
      <line x1={x} y1={y + 4} x2={x} y2={y + h - 4} stroke="#fdfaf2" strokeWidth={1.3} opacity={0.65} />
    </g>
  );

  if (n === 2) {
    return (
      <g>
        {stick(50, 42, 26, BLUE, 'b1')}
        {stick(50, 76, 26, GREEN, 'b2')}
      </g>
    );
  }
  if (n === 3) {
    return (
      <g>
        {stick(50, 40, 26, BLUE, 'b1')}
        {stick(34, 76, 26, GREEN, 'b2')}
        {stick(66, 76, 26, GREEN, 'b3')}
      </g>
    );
  }
  if (n === 4) {
    return (
      <g>
        {stick(35, 42, 26, BLUE, 'b1')}
        {stick(65, 42, 26, GREEN, 'b2')}
        {stick(35, 76, 26, GREEN, 'b3')}
        {stick(65, 76, 26, BLUE, 'b4')}
      </g>
    );
  }
  if (n === 5) {
    return (
      <g>
        {stick(30, 42, 24, GREEN, 'b1')}
        {stick(70, 42, 24, BLUE, 'b2')}
        {stick(50, 58, 26, RED, 'b3')}
        {stick(30, 78, 24, BLUE, 'b4')}
        {stick(70, 78, 24, GREEN, 'b5')}
      </g>
    );
  }
  if (n === 6) {
    return (
      <g>
        {[31, 50, 69].map((x, i) => stick(x, 42, 25, GREEN, `t${i}`))}
        {[31, 50, 69].map((x, i) => stick(x, 76, 25, BLUE, `b${i}`))}
      </g>
    );
  }
  if (n === 7) {
    return (
      <g>
        {stick(50, 35, 20, RED, 'top')}
        {[31, 50, 69].map((x, i) => stick(x, 60, 20, GREEN, `m${i}`))}
        {[31, 50, 69].map((x, i) => stick(x, 86, 20, BLUE, `b${i}`))}
      </g>
    );
  }
  if (n === 8) {
    return (
      <g>
        {stick(30, 40, 22, GREEN, 'b1')}
        {stick(50, 40, 22, GREEN, 'b2', -22)}
        {stick(70, 40, 22, GREEN, 'b3')}
        {stick(50, 40, 22, GREEN, 'b4', 22)}
        {stick(30, 78, 22, BLUE, 'b5')}
        {stick(50, 78, 22, BLUE, 'b6', 22)}
        {stick(70, 78, 22, BLUE, 'b7')}
        {stick(50, 78, 22, BLUE, 'b8', -22)}
      </g>
    );
  }
  // 9 Bams
  return (
    <g>
      {[31, 50, 69].map((x, i) => stick(x, 36, 20, i === 1 ? RED : GREEN, `r1-${i}`))}
      {[31, 50, 69].map((x, i) => stick(x, 62, 20, i === 1 ? RED : BLUE, `r2-${i}`))}
      {[31, 50, 69].map((x, i) => stick(x, 88, 20, i === 1 ? RED : GREEN, `r3-${i}`))}
    </g>
  );
}

const WIND_CHAR: Record<string, { char: string; full: string }> = {
  N: { char: '北', full: 'NORTH' },
  E: { char: '東', full: 'EAST' },
  W: { char: '西', full: 'WEST' },
  S: { char: '南', full: 'SOUTH' },
};

export const MahjongTile: React.FC<MahjongTileProps> = ({
  tile,
  size = 'md',
  faceDown = false,
  selected = false,
  suggested = false,
  danger = false,
  dimmed = false,
  badge,
  badgeTone = 'gold',
  freshDraw = false,
  onClick,
  disabled = false,
  hintMatch,
  hintDanger,
  disableHint = false,
}) => {
  const { hintsEnabled } = useGuideMode();
  const { w, h } = SIZE_MAP[size];
  const interactive = Boolean(onClick) && !disabled;
  const plainHint = !faceDown && !disableHint ? describeTilePlainEnglish(tile, hintMatch, hintDanger) : null;

  const renderFace = () => {
    if (faceDown) {
      return (
        <svg viewBox="0 0 100 132" width={w} height={h} aria-label="Hidden Mahjong tile">
          <rect x="0" y="0" width="100" height="132" rx="12" fill="#1e654b" />
          <rect x="8" y="8" width="84" height="116" rx="8" fill="none" stroke="#e6b85c" strokeWidth="2.5" opacity="0.55" />
          <circle cx="50" cy="66" r="18" fill="none" stroke="#e6b85c" strokeWidth="2" opacity="0.4" />
          <circle cx="50" cy="66" r="7" fill="#e6b85c" opacity="0.35" />
        </svg>
      );
    }

    let cornerText = '';
    let cornerColor = INK;
    let body: React.ReactNode = null;

    if (tile.kind === 'dot' && tile.number) {
      cornerText = String(tile.number);
      cornerColor = BLUE;
      body = renderDotsArt(tile.number);
    } else if (tile.kind === 'bam' && tile.number) {
      cornerText = String(tile.number);
      cornerColor = GREEN;
      body = renderBamsArt(tile.number);
    } else if (tile.kind === 'crak' && tile.number) {
      cornerText = String(tile.number);
      cornerColor = RED;
      body = (
        <g>
          <text
            x="52"
            y="63"
            textAnchor="middle"
            fontSize="38"
            fontWeight="800"
            fill={INK}
            fontFamily="Georgia, serif"
          >
            {tile.number}
          </text>
          <text
            x="50"
            y="108"
            textAnchor="middle"
            fontSize="44"
            fontWeight="700"
            fill={RED}
            fontFamily="serif"
          >
            萬
          </text>
        </g>
      );
    } else if (tile.kind === 'wind' && tile.wind) {
      cornerText = tile.wind;
      cornerColor = INK;
      const meta = WIND_CHAR[tile.wind];
      body = (
        <g>
          <text
            x="50"
            y="84"
            textAnchor="middle"
            fontSize="50"
            fontWeight="700"
            fill={INK}
            fontFamily="serif"
          >
            {meta.char}
          </text>
          <text
            x="50"
            y="112"
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            letterSpacing="1.2"
            fill="#566068"
          >
            {meta.full}
          </text>
        </g>
      );
    } else if (tile.kind === 'dragon') {
      if (tile.dragon === 'red') {
        cornerText = 'R';
        cornerColor = RED;
        body = (
          <g>
            <text x="50" y="86" textAnchor="middle" fontSize="54" fontWeight="800" fill={RED} fontFamily="serif">
              中
            </text>
            <text x="50" y="114" textAnchor="middle" fontSize="12" fontWeight="800" fill={RED} letterSpacing="0.8">
              RED DRAGON
            </text>
          </g>
        );
      } else if (tile.dragon === 'green') {
        cornerText = 'G';
        cornerColor = GREEN;
        body = (
          <g>
            <text x="50" y="86" textAnchor="middle" fontSize="50" fontWeight="800" fill={GREEN} fontFamily="serif">
              發
            </text>
            <text x="50" y="114" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={GREEN} letterSpacing="0.5">
              GREEN DRG
            </text>
          </g>
        );
      } else {
        // White Dragon / Soap (also 0!)
        cornerText = '0';
        cornerColor = BLUE;
        body = (
          <g>
            <rect
              x="22"
              y="32"
              width="56"
              height="68"
              rx="8"
              fill="none"
              stroke={BLUE}
              strokeWidth="5.5"
            />
            <rect
              x="29"
              y="39"
              width="42"
              height="54"
              rx="4"
              fill="none"
              stroke={BLUE}
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            <text x="50" y="75" textAnchor="middle" fontSize="22" fontWeight="800" fill={BLUE} opacity="0.55">
              0
            </text>
            <text x="50" y="116" textAnchor="middle" fontSize="13" fontWeight="800" fill={BLUE} letterSpacing="1.2">
              SOAP
            </text>
          </g>
        );
      }
    } else if (tile.kind === 'flower') {
      cornerText = 'F';
      cornerColor = ROSE;
      body = (
        <g transform="translate(50, 72)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-17"
              rx="10"
              ry="15"
              fill={ROSE}
              opacity="0.86"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="9.5" fill={GOLD} />
          <circle cx="0" cy="0" r="4.5" fill="#fdfaf2" />
          <text x="0" y="44" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={ROSE} letterSpacing="0.8">
            FLOWER
          </text>
        </g>
      );
    } else if (tile.kind === 'joker') {
      cornerText = '★';
      cornerColor = VIOLET;
      body = (
        <g>
          <rect x="13" y="28" width="74" height="86" rx="12" fill="#f3ecff" stroke={VIOLET} strokeWidth="2.5" />
          {/* Crown / Star */}
          <polygon
            points="50,36 56,52 73,52 59,62 64,78 50,68 36,78 41,62 27,52 44,52"
            fill={GOLD}
            stroke={VIOLET}
            strokeWidth="2"
          />
          <rect x="17" y="86" width="66" height="22" rx="6" fill={VIOLET} />
          <text x="50" y="102" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#ffffff" letterSpacing="1.3">
            JOKER
          </text>
        </g>
      );
    }

    return (
      <svg viewBox="0 0 100 132" width={w} height={h} aria-label={tileDisplayName(tile.code)}>
        {/* Warm ivory tile surface */}
        <rect x="0" y="0" width="100" height="132" rx="12" fill="#fdfaf2" />
        {/* Subtle inner bevel highlight */}
        <rect x="3" y="3" width="94" height="126" rx="10" fill="none" stroke="#efe6d2" strokeWidth="2" />
        {/* Bold legible corner index */}
        <text
          x="13"
          y="25"
          fontSize="21"
          fontWeight="800"
          fill={cornerColor}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {cornerText}
        </text>
        {body}
      </svg>
    );
  };

  const cls = [
    'mj-tile-btn',
    interactive ? 'interactive' : '',
    selected ? 'selected' : '',
    suggested ? 'suggested' : '',
    danger ? 'danger-glow' : '',
    dimmed ? 'dimmed' : '',
    freshDraw ? 'fresh-draw' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const tileElement = !onClick ? (
    <div
      className={cls}
      title={!hintsEnabled ? (faceDown ? 'Hidden tile' : tileDisplayName(tile.code)) : undefined}
    >
      {badge && <span className={`mj-tile-badge ${badgeTone}`}>{badge}</span>}
      <span className="mj-tile-frame">{renderFace()}</span>
    </div>
  ) : (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={faceDown ? 'Hidden tile' : tileDisplayName(tile.code)}
      title={!hintsEnabled ? (faceDown ? 'Hidden tile' : tileDisplayName(tile.code)) : undefined}
    >
      {badge && <span className={`mj-tile-badge ${badgeTone}`}>{badge}</span>}
      <span className="mj-tile-frame">{renderFace()}</span>
    </button>
  );

  if (!plainHint) return tileElement;

  return (
    <SmartHint
      title={plainHint.title}
      text={plainHint.body}
      status={plainHint.status}
      statusTone={plainHint.statusTone}
    >
      {tileElement}
    </SmartHint>
  );
};
