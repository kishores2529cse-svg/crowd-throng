import { useId } from 'react';
import { motion } from 'framer-motion';
import { COLORS } from '../engine/colors';
import type { Direction, Sleigh } from '../engine/types';
import { SymbolSvg } from './SymbolSvg';

function dirToDeg(dir: Direction): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return 90;
    case 'left':
      return 180;
    case 'up':
      return -90;
  }
}

interface TopDownSleighGraphicProps {
  color: Sleigh['color'];
  dir: Direction;
  /** Number displayed in the upright capacity/seats-left pill. */
  badgeValue: number;
  /** When true, show the large white directional arrow on the roof. */
  showArrow?: boolean;
  /** Optional 0..1 boarding fill ratio when docked. */
  fillRatio?: number;
}

/**
 * Glossy toy-like top-down SVG sleigh facing its exit direction.
 * Features curved hull, gold runners with curled front tips, cushioned seats,
 * ribboned gift sack, gradient highlights, drop shadow, big white roof arrow,
 * upright colour-blind symbol medallion, and capacity / seats-left badge.
 */
export function TopDownSleighGraphic({
  color,
  dir,
  badgeValue,
  showArrow = true,
  fillRatio = 0,
}: TopDownSleighGraphicProps) {
  const uid = useId().replace(/:/g, '');
  const meta = COLORS[color];
  const rot = dirToDeg(dir);
  const symbolInk = color === 'gold' || color === 'teal' ? '#1c2434' : '#ffffff';

  const bodyGradId = `sl-body-${uid}`;
  const roofGradId = `sl-roof-${uid}`;
  const goldGradId = `sl-gold-${uid}`;
  const sackGradId = `sl-sack-${uid}`;
  const glossGradId = `sl-gloss-${uid}`;
  const seatGradId = `sl-seat-${uid}`;

  // Place capacity badge away from the nose arrow
  const badgeStyle =
    dir === 'down'
      ? { top: 3, left: 3 }
      : dir === 'right'
        ? { bottom: 3, left: 3 }
        : { bottom: 3, right: 3 };

  const symbolPos =
    dir === 'up'
      ? { cx: 40, cy: 55 }
      : dir === 'down'
        ? { cx: 40, cy: 25 }
        : dir === 'left'
          ? { cx: 55, cy: 40 }
          : { cx: 25, cy: 40 };

  return (
    <div className="sleigh-graphic-wrap" aria-hidden="true">
      <svg viewBox="0 0 80 80" className="sleigh-svg">
        <defs>
          <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={meta.light} />
            <stop offset="48%" stopColor={meta.fill} />
            <stop offset="100%" stopColor={meta.dark} />
          </linearGradient>
          <linearGradient id={roofGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={meta.light} />
            <stop offset="52%" stopColor={meta.fill} />
            <stop offset="100%" stopColor={meta.dark} />
          </linearGradient>
          <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff4b5" />
            <stop offset="48%" stopColor="#f5be2e" />
            <stop offset="100%" stopColor="#ad7305" />
          </linearGradient>
          <radialGradient id={sackGradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#f8e1c4" />
            <stop offset="62%" stopColor="#cb8e56" />
            <stop offset="100%" stopColor="#855125" />
          </radialGradient>
          <linearGradient id={seatGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7e8" />
            <stop offset="100%" stopColor="#d9b082" />
          </linearGradient>
          <linearGradient id={glossGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grounded soft drop shadow */}
        <ellipse
          cx="40"
          cy="44"
          rx="32"
          ry="24"
          fill="rgba(22, 54, 96, 0.30)"
          transform={`rotate(${rot} 40 40)`}
        />

        {/* Rotated top-down sleigh facing RIGHT (+X) by default */}
        <g transform={`rotate(${rot} 40 40)`}>
          {/* Gold runners peeking out along top & bottom sides with curled tips */}
          <path
            d="M10 15.5 H57 C65 15.5 70 11 72.5 17 C73.5 20 69.5 23.5 64 22.5"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10 64.5 H57 C65 64.5 70 69 72.5 63 C73.5 60 69.5 56.5 64 57.5"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13 14.5 H56" stroke="rgba(255,255,255,0.72)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13 63.5 H56" stroke="rgba(255,255,255,0.62)" strokeWidth="1.4" strokeLinecap="round" />

          {/* Lower 3D body lip */}
          <path
            d="M9 24 C9 17.5 19 16.5 30 17.5 H53 C64.5 17.5 71.5 27 71.5 40 C71.5 53 64.5 62.5 53 62.5 H30 C19 63.5 9 62.5 9 56 Z"
            fill={meta.dark}
          />

          {/* Main curved sleigh hull */}
          <path
            d="M10.5 24 C10.5 18.8 19.5 18 30 19 H52 C62.5 19 68.5 28 68.5 40 C68.5 52 62.5 61 52 61 H30 C19.5 62 10.5 61.2 10.5 56 Z"
            fill={`url(#${bodyGradId})`}
            stroke={meta.light}
            strokeWidth="1.8"
          />

          {/* Interior cockpit */}
          <path
            d="M15 25 H50 C57.5 25 62.5 31.8 62.5 40 C62.5 48.2 57.5 55 50 55 H15 C13 55 13 25 15 25 Z"
            fill="rgba(24, 14, 8, 0.36)"
          />

          {/* Cushioned front bench seats */}
          <rect
            x="40"
            y="26.5"
            width="13"
            height="27"
            rx="4.5"
            fill={`url(#${seatGradId})`}
            stroke="#8a562c"
            strokeWidth="1.3"
          />
          <line x1="46.5" y1="27.5" x2="46.5" y2="52.5" stroke="rgba(138,86,44,0.28)" strokeWidth="1.2" />

          {/* Gold bow rail */}
          <path
            d="M57 26 C62.2 30 64.5 34.5 64.5 40 C64.5 45.5 62.2 50 57 54"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Plump ribboned gift sack + peeking wrapped gifts */}
          <g>
            <ellipse
              cx="22"
              cy="40"
              rx="10"
              ry="11.5"
              fill={`url(#${sackGradId})`}
              stroke="#7a481e"
              strokeWidth="1.3"
            />
            <circle cx="18.5" cy="36" r="2.2" fill="rgba(255,255,255,0.45)" />
            <path d="M15.5 32 Q22 36 28 31" fill="none" stroke="#f5be2e" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="22" cy="33.5" r="2" fill="#e33b4d" />
            {/* Tiny gifts tucked by the sack */}
            <rect x="26" y="26.5" width="8.5" height="8" rx="1.8" fill="#20a867" stroke="#0d6439" strokeWidth="1" />
            <rect x="29.3" y="26.5" width="2" height="8" fill="#ffe283" />
            <rect x="26" y="45.5" width="8.5" height="8" rx="1.8" fill="#f4bc2e" stroke="#a66f06" strokeWidth="1" />
            <rect x="29.3" y="45.5" width="2" height="8" fill="#e33b4d" />
          </g>

          {/* Glossy curved roof canopy */}
          <path
            d="M32 23 H53.5 C59.5 23 64 30.2 64 40 C64 49.8 59.5 57 53.5 57 H32 C34.5 49 34.5 31 32 23 Z"
            fill={`url(#${roofGradId})`}
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="1.6"
          />

          {/* Top glossy reflection band */}
          <path
            d="M35.5 25.5 H52.5 C56.5 25.5 59.5 29.8 60.5 35 H35.5 Z"
            fill={`url(#${glossGradId})`}
          />

          {/* Dock boarding progress bar glowing along canopy edge */}
          {fillRatio > 0 && (
            <rect
              x="36.5"
              y="26"
              width={Math.max(3, 21 * fillRatio)}
              height="4.2"
              rx="2.1"
              fill="#fff3b0"
              opacity="0.92"
            />
          )}

          {/* Big bold white directional arrow on the roof */}
          {showArrow && (
            <g>
              <path
                d="M36.5 40.8 H55 M49 32.5 L58.2 40.8 L49 49.1"
                fill="none"
                stroke="rgba(11, 23, 48, 0.40)"
                strokeWidth="7.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36.5 39.8 H55 M49 31.5 L58.2 39.8 L49 48.1"
                fill="none"
                stroke="#ffffff"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>

        {/* Upright colour-blind symbol medallion */}
        <g transform={`translate(${symbolPos.cx}, ${symbolPos.cy})`}>
          <circle
            cx="0"
            cy="0"
            r="10.8"
            fill={meta.fill}
            stroke="#ffffff"
            strokeWidth="2.2"
          />
          <g transform="translate(-7, -7)">
            <SymbolSvg symbol={meta.symbol} color={symbolInk} size={14} />
          </g>
        </g>
      </svg>

      {/* Upright capacity / seat-countdown badge */}
      <span
        className="sleigh-cap-pill"
        style={{
          top: badgeStyle.top,
          bottom: badgeStyle.bottom,
          left: badgeStyle.left,
          right: badgeStyle.right,
          backgroundColor: '#102446',
          borderColor: '#ffffff',
          color: '#ffe99a',
        }}
      >
        {badgeValue}
      </span>
    </div>
  );
}

interface GridSleighProps {
  sleigh: Sleigh;
  blockedTick: number;
  tutorialPulse?: boolean;
  hiddenDuringLaunch?: boolean;
  onTap: (sleighId: string, rect: DOMRect | null) => void;
  gridSize: number;
}

export function GridSleigh({
  sleigh,
  blockedTick,
  tutorialPulse = false,
  hiddenDuringLaunch = false,
  onTap,
  gridSize,
}: GridSleighProps) {
  const meta = COLORS[sleigh.color];
  const compact = gridSize >= 7;

  return (
    <motion.button
      type="button"
      className={`sleigh-tile-svg ${compact ? 'sleigh-compact' : ''} ${tutorialPulse ? 'tutorial-pulse' : ''}`}
      style={{ visibility: hiddenDuringLaunch ? 'hidden' : 'visible' }}
      onClick={(e) => onTap(sleigh.id, e.currentTarget.getBoundingClientRect())}
      aria-label={`${meta.name} sleigh, facing ${sleigh.dir}, capacity ${sleigh.capacity}`}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={
        blockedTick > 0
          ? {
              scale: 1,
              opacity: 1,
              x: [0, -7, 7, -5, 5, -2, 0],
              rotate: [0, -5, 5, -3, 2, 0],
            }
          : { scale: 1, opacity: 1, x: 0, rotate: 0 }
      }
      whileHover={{ scale: 1.07, y: -1 }}
      whileTap={{ scale: 0.9, y: 1 }}
      transition={
        blockedTick > 0
          ? { duration: 0.36, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 460, damping: 24 }
      }
    >
      <TopDownSleighGraphic
        color={sleigh.color}
        dir={sleigh.dir}
        badgeValue={sleigh.capacity}
        showArrow
      />
    </motion.button>
  );
}

interface DockSleighProps {
  sleigh: Sleigh;
  displayBoarded: number;
  isMatchedFront: boolean;
  hopPulseTick?: number;
  hiddenDuringArrival?: boolean;
}

export function DockSleigh({
  sleigh,
  displayBoarded,
  isMatchedFront,
  hopPulseTick = 0,
  hiddenDuringArrival = false,
}: DockSleighProps) {
  const meta = COLORS[sleigh.color];
  const remaining = Math.max(0, sleigh.capacity - displayBoarded);
  const fillRatio = Math.min(1, displayBoarded / sleigh.capacity);

  return (
    <motion.div
      className={`dock-sleigh-svg ${isMatchedFront ? 'dock-sleigh-active' : ''}`}
      style={{ visibility: hiddenDuringArrival ? 'hidden' : 'visible' }}
      initial={{ scale: 0.72, opacity: 0 }}
      animate={
        hopPulseTick > 0
          ? { scale: [1, 1.14, 0.95, 1], opacity: 1, y: [0, -5, 0] }
          : { scale: 1, opacity: 1, y: 0 }
      }
      transition={{ duration: 0.24, ease: 'easeOut' }}
      aria-label={`Parked ${meta.name} sleigh, ${remaining} seats left`}
    >
      <TopDownSleighGraphic
        color={sleigh.color}
        dir="up"
        badgeValue={remaining}
        showArrow={false}
        fillRatio={fillRatio}
      />
      {/* Live seat countdown meter tucked beneath the sleigh */}
      <div className="dock-stall-meter" aria-hidden="true">
        <motion.div
          className="dock-stall-meter-fill"
          initial={false}
          animate={{ width: `${fillRatio * 100}%` }}
          transition={{ duration: 0.18 }}
          style={{ backgroundColor: meta.fill }}
        />
      </div>
    </motion.div>
  );
}
