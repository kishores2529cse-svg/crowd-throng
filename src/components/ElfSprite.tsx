import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { COLORS } from '../engine/colors';
import type { ColorId } from '../engine/types';
import { SymbolSvg } from './SymbolSvg';

interface ElfCharacterProps {
  color: ColorId;
  size?: number;
}

/**
 * Glossy toy-like elf character SVG: boots, coloured tunic body,
 * gold belt, colour-blind symbol on chest, rosy head, pointed hat & pom-pom.
 */
export function ElfCharacterSvg({ color, size = 30 }: ElfCharacterProps) {
  const meta = COLORS[color];
  const symbolInk = color === 'gold' || color === 'teal' ? '#1c2434' : '#ffffff';

  return (
    <svg
      width={size}
      height={size * 1.24}
      viewBox="0 0 42 52"
      className="elf-char-svg"
      aria-hidden="true"
    >
      {/* Ground drop shadow */}
      <ellipse cx="21" cy="49" rx="12" ry="3.2" fill="rgba(18, 48, 86, 0.25)" />
      {/* Boots */}
      <ellipse cx="15" cy="46.5" rx="4.6" ry="3" fill="#5e3418" />
      <ellipse cx="27" cy="46.5" rx="4.6" ry="3" fill="#5e3418" />
      {/* Tunic body in elf colour */}
      <path
        d="M9 36 C9 29 14 26 21 26 C28 26 33 29 33 36 L34.5 44 C34.5 45.8 7.5 45.8 7.5 44 Z"
        fill={meta.fill}
        stroke={meta.dark}
        strokeWidth="1.6"
      />
      {/* Body glossy sheen */}
      <path
        d="M12 31 C14 28.5 17 28 20 28 L16 42 H11 Z"
        fill="#ffffff"
        opacity="0.2"
      />
      {/* White fur tunic hem */}
      <rect x="7" y="42.5" width="28" height="3.8" rx="1.9" fill="#ffffff" />
      {/* Belt & gold buckle */}
      <rect x="9" y="38.5" width="24" height="2.8" rx="1" fill="#462511" opacity="0.65" />
      <rect x="18.2" y="38" width="5.6" height="3.8" rx="1" fill="#f4bc2e" />
      {/* Colour-blind symbol on chest */}
      <g transform="translate(14.5, 28)">
        <SymbolSvg symbol={meta.symbol} color={symbolInk} size={13} />
      </g>
      {/* Cute rosy ears */}
      <path d="M11 21 L7.2 19 L10.5 24 Z" fill="#f8c8a2" />
      <path d="M31 21 L34.8 19 L31.5 24 Z" fill="#f8c8a2" />
      {/* Head */}
      <circle cx="21" cy="21" r="9.6" fill="#ffd9b8" stroke="#d99d73" strokeWidth="1.2" />
      {/* Rosy cheeks */}
      <circle cx="15.2" cy="22.8" r="2.1" fill="#f48c95" opacity="0.68" />
      <circle cx="26.8" cy="22.8" r="2.1" fill="#f48c95" opacity="0.68" />
      {/* Eyes */}
      <circle cx="17.8" cy="20.4" r="1.45" fill="#231a18" />
      <circle cx="24.2" cy="20.4" r="1.45" fill="#231a18" />
      <circle cx="18.2" cy="19.9" r="0.5" fill="#fff" />
      <circle cx="24.6" cy="19.9" r="0.5" fill="#fff" />
      {/* Happy smile */}
      <path
        d="M18.3 24.4 Q21 26.8 23.7 24.4"
        fill="none"
        stroke="#7a3e28"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Pointed elf hat in elf colour */}
      <path
        d="M10.5 16.5 C11.5 8 18 2.5 25.5 3.5 C24 8 27 11 31.5 16.5 Z"
        fill={meta.fill}
        stroke={meta.dark}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Hat highlight */}
      <path d="M13.5 14.5 C15 9.5 18 6 21.5 5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
      {/* Fluffy white hat brim */}
      <rect x="9.5" y="13.5" width="23" height="4.8" rx="2.4" fill="#ffffff" stroke="#d5e5f5" strokeWidth="1" />
      {/* Pom-pom */}
      <circle cx="26.5" cy="4.2" r="3.4" fill="#ffffff" stroke="#d5e5f5" strokeWidth="1" />
    </svg>
  );
}

interface PathPoint {
  x: number;
  y: number;
}

const VIEW_W = 340;
const VIEW_H = 122;

/**
 * Generates exact uniform arc-length waypoints along a wide S-shaped snowy path
 * winding from the top-left workshop doorway to the bottom-center boarding gate.
 */
function buildSPathPoints(): { points: PathPoint[]; svgPath: string; totalLen: number } {
  const segs: PathPoint[] = [];

  // Segment 1: top lane left -> right (y=24)
  for (let x = 28; x <= 298; x += 2) segs.push({ x, y: 24 });
  // Segment 2: right semicircle down (center 298, 43, r=19)
  for (let i = 1; i <= 36; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 36;
    segs.push({ x: 298 + Math.cos(a) * 19, y: 43 + Math.sin(a) * 19 });
  }
  // Segment 3: middle lane right -> left (y=62)
  for (let x = 296; x >= 42; x -= 2) segs.push({ x, y: 62 });
  // Segment 4: left semicircle down (center 42, 81, r=19)
  for (let i = 1; i <= 36; i++) {
    const a = -Math.PI / 2 - (Math.PI * i) / 36;
    segs.push({ x: 42 + Math.cos(a) * 19, y: 81 + Math.sin(a) * 19 });
  }
  // Segment 5: bottom lane left -> boarding gate at bottom-center (x=180, y=100)
  for (let x = 44; x <= 186; x += 2) segs.push({ x, y: 100 });

  const cum: number[] = [0];
  for (let i = 1; i < segs.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(segs[i].x - segs[i - 1].x, segs[i].y - segs[i - 1].y));
  }
  const totalLen = cum[cum.length - 1];

  // Sample dense uniform table for instant lookup
  const samples = 240;
  const points: PathPoint[] = [];
  let cursor = 0;
  for (let s = 0; s <= samples; s++) {
    const targetD = (s / samples) * totalLen;
    while (cursor < cum.length - 2 && cum[cursor + 1] < targetD) {
      cursor++;
    }
    const d0 = cum[cursor];
    const d1 = cum[cursor + 1];
    const t = d1 > d0 ? (targetD - d0) / (d1 - d0) : 0;
    points.push({
      x: segs[cursor].x + (segs[cursor + 1].x - segs[cursor].x) * t,
      y: segs[cursor].y + (segs[cursor + 1].y - segs[cursor].y) * t,
    });
  }

  const svgPath = [
    'M 28 24 H 298',
    'A 19 19 0 0 1 298 62',
    'H 42',
    'A 19 19 0 0 0 42 100',
    'H 186',
  ].join(' ');

  return { points, svgPath, totalLen };
}

const S_PATH = buildSPathPoints();

function pointAtDistanceFromGate(distBack: number): PathPoint {
  const clamped = Math.max(0, Math.min(S_PATH.totalLen, S_PATH.totalLen - distBack));
  const frac = clamped / S_PATH.totalLen;
  const idx = Math.min(S_PATH.points.length - 1, Math.round(frac * (S_PATH.points.length - 1)));
  return S_PATH.points[idx];
}

export interface QueuedElfItem {
  key: string;
  color: ColorId;
  absIndex: number;
}

interface ElfQueuePathProps {
  elves: QueuedElfItem[];
  remainingCount: number;
  gateRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Wide S-shaped snowy path holding up to 20 animated elf characters.
 * Elves bob softly while waiting and shuffle forward smoothly along the curve
 * whenever the front elf hops away toward the wooden dock stalls.
 */
export function ElfQueuePath({ elves, remainingCount, gateRef }: ElfQueuePathProps) {
  // Position each visible elf evenly behind the golden boarding gate
  const placed = useMemo(() => {
    const spacing = elves.length > 16 ? 34 : 37;
    return elves.map((item, idx) => {
      const pt = pointAtDistanceFromGate(idx * spacing);
      return { ...item, idx, xPct: (pt.x / VIEW_W) * 100, yPct: (pt.y / VIEW_H) * 100 };
    });
  }, [elves]);

  const gatePt = pointAtDistanceFromGate(0);

  return (
    <div className="elf-path-card">
      <div className="elf-path-header">
        <span className="elf-path-label">Elf Trail</span>
        <span className="elf-path-count">{remainingCount} left</span>
      </div>

      <div className="elf-path-stage">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="elf-path-svg"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="meadowSnow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eff7ff" />
              <stop offset="100%" stopColor="#cbe3fb" />
            </linearGradient>
            <linearGradient id="pathFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffdf7" />
              <stop offset="100%" stopColor="#e5f2ff" />
            </linearGradient>
          </defs>

          {/* Soft snowy hills inside the trail banner */}
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="16" fill="url(#meadowSnow)" />
          <ellipse cx="75" cy="118" rx="95" ry="26" fill="#ffffff" opacity="0.55" />
          <ellipse cx="268" cy="114" rx="108" ry="30" fill="#d9ecff" opacity="0.7" />
          <ellipse cx="290" cy="8" rx="70" ry="18" fill="#ffffff" opacity="0.6" />

          {/* Cute mini pine tufts tucked around the curve */}
          <g transform="translate(262, 82)">
            <path d="M0 16 L8 0 L16 16 Z" fill="#1d8f58" />
            <path d="M3 10 L8 0 L13 10 Z" fill="#e9f6ff" opacity="0.85" />
          </g>
          <g transform="translate(282, 86)">
            <path d="M0 14 L7 0 L14 14 Z" fill="#177849" />
            <path d="M2.5 8.5 L7 0 L11.5 8.5 Z" fill="#ffffff" opacity="0.85" />
          </g>
          <g transform="translate(314, 78)">
            <path d="M0 18 L9 0 L18 18 Z" fill="#20a867" />
            <path d="M3 10 L9 0 L15 10 Z" fill="#ffffff" opacity="0.9" />
          </g>
          <g transform="translate(226, 86)">
            <path d="M0 15 L7.5 0 L15 15 Z" fill="#20a867" />
            <path d="M2.5 8 L7.5 0 L12.5 8 Z" fill="#eef8ff" opacity="0.9" />
          </g>

          {/* Outer icy bevel shadow of the S-shaped path */}
          <path
            d={S_PATH.svgPath}
            fill="none"
            stroke="#9cc1e8"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Crisp white snow curb */}
          <path
            d={S_PATH.svgPath}
            fill="none"
            stroke="#ffffff"
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Warm cream-snow walking lane */}
          <path
            d={S_PATH.svgPath}
            fill="none"
            stroke="url(#pathFill)"
            strokeWidth="17"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Dashed footprints trail */}
          <path
            d={S_PATH.svgPath}
            fill="none"
            stroke="#b7cde6"
            strokeWidth="2.5"
            strokeDasharray="3 10"
            strokeLinecap="round"
          />

          {/* Tiny cozy workshop doorway at the start of the line */}
          <g transform="translate(8, 8)">
            <rect x="0" y="9" width="18" height="17" rx="3" fill="#8b5227" />
            <path d="M-3 10 L9 0 L21 10 Z" fill="#e33b4d" />
            <path d="M-2 10 L9 2 L20 10" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="5" y="14" width="8" height="12" rx="4" fill="#ffe07a" />
          </g>

          {/* Glowing wooden boarding gate arch at the end of the S-path */}
          <g transform={`translate(${gatePt.x - 16}, ${gatePt.y - 16})`}>
            <ellipse cx="16" cy="21" rx="19" ry="11" fill="rgba(244, 188, 46, 0.36)" />
            <circle cx="16" cy="18" r="14" fill="none" stroke="#f4bc2e" strokeWidth="3" strokeDasharray="5 4" />
          </g>
        </svg>

        {/* Invisible DOM anchor for hopping-elf launch coordinates */}
        <div
          ref={gateRef}
          className="elf-gate-anchor"
          style={{
            left: `${(gatePt.x / VIEW_W) * 100}%`,
            top: `${(gatePt.y / VIEW_H) * 100}%`,
          }}
          aria-hidden="true"
        />

        {/* Animated Elf characters shuffling along the S-path */}
        <div className="elf-path-actors">
          {placed.length === 0 && (
            <span className="elf-path-empty">All elves aboard!</span>
          )}

          {placed.map((item) => {
            const isFront = item.idx === 0;
            const zIndex = 40 - item.idx;
            return (
              <motion.div
                key={item.key}
                className={`elf-walker ${isFront ? 'elf-walker-front' : ''}`}
                initial={{
                  opacity: 0,
                  scale: 0.4,
                  x: '-50%',
                  y: '-66%',
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                }}
                animate={{
                  opacity: 1,
                  scale: isFront ? 1.18 : 0.94,
                  x: '-50%',
                  y: isFront ? '-68%' : '-66%',
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 320,
                  damping: 26,
                  mass: 0.7,
                }}
                style={{ zIndex }}
                aria-label={`${COLORS[item.color].name} elf${isFront ? ' (next to board)' : ''}`}
              >
                <motion.div
                  animate={{ y: isFront ? [0, -4, 0] : [0, -2.2, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: isFront ? 0.78 : 1.15,
                    delay: (item.absIndex % 6) * 0.12,
                    ease: 'easeInOut',
                  }}
                >
                  {isFront && <span className="elf-front-halo" aria-hidden="true" />}
                  <ElfCharacterSvg color={item.color} size={isFront ? 30 : 25} />
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
