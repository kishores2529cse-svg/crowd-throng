import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { TOTAL_LEVELS, ZONES } from '../engine/generator';
import type { SavedProgress } from '../engine/types';
import { getTotalStars } from '../utils/storage';
import {
  BackIcon,
  LockIcon,
  SantaHatIcon,
  SnowflakeIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
} from './Icons';

interface RoadmapScreenProps {
  progress: SavedProgress;
  onSelectLevel: (levelNumber: number) => void;
  onBack: () => void;
  onToggleMute: () => void;
}

const NODE_SPACING_Y = 74;
const ZONE_HEADER_SPACE = 68;
const TOP_PADDING = 52;
const BOTTOM_PADDING = 88;
const PATH_WIDTH = 340;

interface NodePosition {
  levelNumber: number;
  x: number;
  y: number;
  zoneIndex: number;
  isBlizzard: boolean;
}

export function RoadmapScreen({
  progress,
  onSelectLevel,
  onBack,
  onToggleMute,
}: RoadmapScreenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<HTMLButtonElement | null>(null);
  const totalStars = getTotalStars(progress);

  // Build bottom-to-top winding path: Level 1 at bottom, Level 100 at top (North Pole!)
  const { nodes, zoneBanners, svgHeight, pathD } = useMemo(() => {
    const list: NodePosition[] = [];
    const banners: Array<{ zoneIndex: number; y: number }> = [];

    let cursorY = TOP_PADDING;
    for (let z = ZONES.length - 1; z >= 0; z--) {
      banners.push({ zoneIndex: z, y: cursorY });
      cursorY += ZONE_HEADER_SPACE;

      const start = z * 10 + 1;
      const end = start + 9;
      for (let lvl = end; lvl >= start; lvl--) {
        const wave = Math.sin(((lvl - 1) / 2.2) * Math.PI * 0.72);
        const x = PATH_WIDTH / 2 + wave * 96;
        list.push({
          levelNumber: lvl,
          x,
          y: cursorY,
          zoneIndex: z,
          isBlizzard: lvl % 10 === 0,
        });
        cursorY += NODE_SPACING_Y;
      }
      cursorY += 16;
    }

    const totalH = cursorY + BOTTOM_PADDING;

    // Smooth quadratic path connecting nodes in order
    let d = '';
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (i === 0) {
        d += `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      } else {
        const prev = list[i - 1];
        const midX = (prev.x + p.x) / 2;
        const midY = (prev.y + p.y) / 2;
        d += ` Q ${prev.x.toFixed(1)} ${midY.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
        d += ` T ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
    }

    return { nodes: list, zoneBanners: banners, svgHeight: totalH, pathD: d };
  }, []);

  // Auto-scroll smoothly to current unlocked level on open
  useEffect(() => {
    const timer = window.setTimeout(() => {
      currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [progress.highestUnlocked]);

  return (
    <div className="screen roadmap-screen">
      <header className="roadmap-header">
        <button
          type="button"
          className="icon-btn"
          onClick={onBack}
          aria-label="Back to home"
        >
          <BackIcon size={22} />
        </button>
        <div className="roadmap-header-center">
          <h1 className="roadmap-title">100 Nights</h1>
          <span className="roadmap-meta">
            <StarIcon size={14} filled /> {totalStars}/300 · Night {progress.highestUnlocked}/{TOTAL_LEVELS}
          </span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleMute}
          aria-label={progress.muted ? 'Unmute sound' : 'Mute sound'}
        >
          {progress.muted ? <SoundOffIcon size={20} /> : <SoundOnIcon size={20} />}
        </button>
      </header>

      <div ref={scrollRef} className="roadmap-scroll">
        <div className="roadmap-canvas" style={{ height: `${svgHeight}px`, width: `${PATH_WIDTH}px` }}>
          {/* Zone atmosphere bands */}
          {zoneBanners.map(({ zoneIndex, y }) => {
            const zone = ZONES[zoneIndex];
            return (
              <div
                key={`band-${zoneIndex}`}
                className="zone-band"
                style={{
                  top: `${y - 12}px`,
                  height: `${ZONE_HEADER_SPACE + 10 * NODE_SPACING_Y + 8}px`,
                  background: `linear-gradient(180deg, ${zone.skyTop} 0%, ${zone.skyBottom} 100%)`,
                  borderColor: `${zone.accent}44`,
                }}
              />
            );
          })}

          {/* Winding snowy trail SVG */}
          <svg
            className="roadmap-path-svg"
            width={PATH_WIDTH}
            height={svgHeight}
            viewBox={`0 0 ${PATH_WIDTH} ${svgHeight}`}
            aria-hidden="true"
          >
            <path
              d={pathD}
              fill="none"
              stroke="rgba(220, 238, 255, 0.22)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="rgba(255, 255, 255, 0.72)"
              strokeWidth="4"
              strokeDasharray="6 12"
              strokeLinecap="round"
            />
          </svg>

          {/* Zone headers */}
          {zoneBanners.map(({ zoneIndex, y }) => {
            const zone = ZONES[zoneIndex];
            return (
              <div
                key={`zone-${zoneIndex}`}
                className="zone-banner"
                style={{ top: `${y}px`, borderColor: zone.accent }}
              >
                <span className="zone-badge" style={{ backgroundColor: zone.accent }}>
                  Zone {zoneIndex + 1}
                </span>
                <div className="zone-banner-text">
                  <strong>{zone.name}</strong>
                  <span>
                    Nights {zone.startLevel}–{zone.endLevel}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Level Nodes */}
          {nodes.map((node) => {
            const earnedStars = progress.stars[String(node.levelNumber)] ?? 0;
            const isUnlocked = node.levelNumber <= progress.highestUnlocked;
            const isCurrent = node.levelNumber === progress.highestUnlocked;
            const isCompleted = earnedStars > 0;
            const zone = ZONES[node.zoneIndex];

            return (
              <div
                key={node.levelNumber}
                className="roadmap-node-wrap"
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
              >
                {isCurrent && (
                  <motion.div
                    className="santa-marker"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                    aria-hidden="true"
                  >
                    <SantaHatIcon size={28} />
                  </motion.div>
                )}

                <button
                  ref={isCurrent ? currentRef : undefined}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onSelectLevel(node.levelNumber)}
                  className={[
                    'roadmap-node',
                    node.isBlizzard ? 'node-blizzard' : '',
                    isCompleted ? 'node-done' : '',
                    isCurrent ? 'node-current' : '',
                    !isUnlocked ? 'node-locked' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={
                    isUnlocked
                      ? {
                          backgroundColor: node.isBlizzard
                            ? '#1975c8'
                            : isCurrent
                              ? '#e33b4d'
                              : isCompleted
                                ? '#20a867'
                                : zone.accent,
                        }
                      : undefined
                  }
                  aria-label={
                    isUnlocked
                      ? `Night ${node.levelNumber}${node.isBlizzard ? ' Blizzard Boss' : ''}, ${earnedStars} stars`
                      : `Night ${node.levelNumber} locked`
                  }
                >
                  {!isUnlocked ? (
                    <LockIcon size={16} />
                  ) : (
                    <>
                      {node.isBlizzard && (
                        <span className="node-blizzard-icon" aria-hidden="true">
                          <SnowflakeIcon size={11} />
                        </span>
                      )}
                      <span className="node-num">{node.levelNumber}</span>
                    </>
                  )}
                </button>

                {isCompleted && (
                  <div className="node-stars" aria-hidden="true">
                    {[1, 2, 3].map((s) => (
                      <StarIcon key={s} size={11} filled={s <= earnedStars} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
