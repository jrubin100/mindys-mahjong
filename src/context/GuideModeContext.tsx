import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DiscardDanger, HandMatch } from '../engine/evaluator';
import { Tile, tileDisplayName } from '../engine/tiles';

interface GuideModeContextValue {
  hintsEnabled: boolean;
  toggleHints: () => void;
}

const GuideModeContext = createContext<GuideModeContextValue>({
  hintsEnabled: true,
  toggleHints: () => {},
});

const HINTS_KEY = 'mindy_mj_hints_on';

export const GuideModeProvider: React.FC<{
  children: React.ReactNode;
  value?: boolean;
  onToggle?: () => void;
}> = ({ children, value, onToggle }) => {
  const [localHints, setLocalHints] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(HINTS_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const hintsEnabled = value !== undefined ? value : localHints;

  useEffect(() => {
    try {
      localStorage.setItem(HINTS_KEY, String(hintsEnabled));
    } catch {
      // ignore
    }
  }, [hintsEnabled]);

  const toggleHints = () => {
    if (onToggle) onToggle();
    else setLocalHints((v) => !v);
  };

  return (
    <GuideModeContext.Provider value={{ hintsEnabled, toggleHints }}>
      {children}
    </GuideModeContext.Provider>
  );
};

export function useGuideMode() {
  return useContext(GuideModeContext);
}

/** Generate a warm, plain-English explanation for any tile (plus live hand context if available!) */
export function describeTilePlainEnglish(
  tile: Tile,
  topMatch?: HandMatch | null,
  danger?: DiscardDanger
): { title: string; body: string; status?: string; statusTone?: 'good' | 'warn' | 'neutral' } {
  const title = tileDisplayName(tile.code);
  let base = '';

  if (tile.kind === 'dot') {
    base = `Number ${tile.number} in the Dots (Circles) suit. Dots pair with the White Dragon ("Soap").`;
  } else if (tile.kind === 'bam') {
    base =
      tile.number === 1
        ? `Number 1 in the Bams (Bamboo) suit — always drawn as a little Bird! Bams pair with the Green Dragon.`
        : `Number ${tile.number} in the Bams (Bamboo) suit. Bams pair with the Green Dragon.`;
  } else if (tile.kind === 'crak') {
    base = `Number ${tile.number} in the Craks (Characters) suit. Craks pair with the Red Dragon.`;
  } else if (tile.kind === 'wind') {
    base = `One of the 4 compass Winds (North, East, West, South). Often used in NEWS or Wind sets.`;
  } else if (tile.kind === 'dragon') {
    if (tile.dragon === 'red') {
      base = `Matches the Craks suit! Look for red "DDDD" on the Card.`;
    } else if (tile.dragon === 'green') {
      base = `Matches the Bams suit! Look for green "DDDD" on the Card.`;
    } else {
      base = `Matches the Dots suit — AND doubles as the number ZERO ("0") in 2026 Year hands!`;
    }
  } else if (tile.kind === 'flower') {
    base = `All 8 Flowers match each other ("FF" on the Card). Super versatile — usually worth keeping!`;
  } else {
    base = `Precious wildcard! Can fill any group of 3 or more (Pung, Kong, Quint) — NEVER Singles or Pairs, and NEVER pass in the Charleston!`;
  }

  let status: string | undefined;
  let statusTone: 'good' | 'warn' | 'neutral' = 'neutral';

  if (tile.code === 'joker') {
    status = '★ Golden Wildcard — keep on your rack!';
    statusTone = 'good';
  } else if (topMatch) {
    if (topMatch.keptTileIds.has(tile.id)) {
      status = `★ Helps your closest hand (${topMatch.hand.section}, ${topMatch.matchedCount}/14)`;
      statusTone = 'good';
    } else if (danger?.level === 'risky') {
      status = `⚠ Not in your top hand, but risky to discard (${danger.reason})`;
      statusTone = 'warn';
    } else {
      status = `Extra tile for your top hand (${topMatch.hand.section}) — candidate to pass or discard.`;
      statusTone = 'neutral';
    }
  }

  return { title, body: base, status, statusTone };
}

interface SmartHintProps {
  title: string;
  text: string;
  status?: string;
  statusTone?: 'good' | 'warn' | 'neutral';
  children: React.ReactNode;
  disabled?: boolean;
  inline?: boolean;
  tapToExplain?: boolean; // Enables tap-to-open tooltip on phones for non-interactive badges like (X), (C), Wall!
}

/**
 * Viewport-aware plain-English hover tooltip (and optional tap-to-explain on phones!).
 * Uses a React portal so it is never clipped by overflow containers or wooden racks.
 */
export const SmartHint: React.FC<SmartHintProps> = ({
  title,
  text,
  status,
  statusTone = 'neutral',
  children,
  disabled = false,
  inline = true,
  tapToExplain = false,
}) => {
  const { hintsEnabled } = useGuideMode();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number; below: boolean } | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const delayRef = useRef<number | null>(null);
  const longPressRef = useRef<number | null>(null);
  const suppressedClickRef = useRef<boolean>(false);

  const computeAndOpen = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const cardWidth = 280;
    const margin = 12;
    const rawLeft = rect.left + rect.width / 2 - cardWidth / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(rawLeft, window.innerWidth - cardWidth - margin)
    );
    const showBelow = rect.top < 155;
    const top = showBelow ? rect.bottom + 10 : rect.top - 10;
    setCoords({ left: clampedLeft, top, below: showBelow });
    setOpen(true);
  };

  const show = () => {
    if (!hintsEnabled || disabled) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches) {
      return;
    }
    if (delayRef.current) window.clearTimeout(delayRef.current);
    delayRef.current = window.setTimeout(computeAndOpen, 140);
  };

  const hide = () => {
    if (delayRef.current) {
      window.clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    setOpen(false);
  };

  const handleTouchStart = () => {
    if (!hintsEnabled || disabled) return;
    suppressedClickRef.current = false;
    if (longPressRef.current) window.clearTimeout(longPressRef.current);
    longPressRef.current = window.setTimeout(() => {
      suppressedClickRef.current = true;
      computeAndOpen();
    }, 420);
  };

  const handleTouchEnd = () => {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressedClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressedClickRef.current = false;
    }
  };

  const handleTapExplain = (e: React.MouseEvent) => {
    if (!tapToExplain || !hintsEnabled || disabled) return;
    e.stopPropagation();
    if (open) {
      hide();
    } else {
      computeAndOpen();
    }
  };

  useEffect(() => {
    if (!open) return;
    const dismiss = () => setOpen(false);
    const t = window.setTimeout(() => {
      window.addEventListener('pointerdown', dismiss, { once: true });
    }, 60);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('pointerdown', dismiss);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (delayRef.current) window.clearTimeout(delayRef.current);
      if (longPressRef.current) window.clearTimeout(longPressRef.current);
    };
  }, []);

  return (
    <span
      ref={triggerRef}
      onMouseEnter={show}
      onMouseLeave={hide}
      onMouseDown={tapToExplain ? undefined : hide}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchEnd}
      onClickCapture={handleClickCapture}
      onClick={tapToExplain ? handleTapExplain : undefined}
      style={{
        display: inline ? 'inline-flex' : 'block',
        maxWidth: '100%',
        cursor: tapToExplain && hintsEnabled ? 'help' : undefined,
      }}
    >
      {children}
      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            className="smart-hint-popover"
            style={{
              left: coords.left,
              top: coords.top,
              transform: coords.below ? 'translateY(0)' : 'translateY(-100%)',
            }}
          >
            <div className="smart-hint-title">{title}</div>
            <div className="smart-hint-body">{text}</div>
            {status && (
              <div className={`smart-hint-status tone-${statusTone}`}>{status}</div>
            )}
          </div>,
          document.body
        )}
    </span>
  );
};
