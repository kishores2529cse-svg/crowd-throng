import { useMemo } from 'react';

interface SnowfallProps {
  /** Heavier diagonal drifting snow for Blizzard boss levels. */
  blizzard?: boolean;
  count?: number;
}

/**
 * Pure CSS falling snow overlay with pointer-events disabled.
 * Uses deterministic pseudo-random positions so flakes never jump on re-render.
 */
export function Snowfall({ blizzard = false, count }: SnowfallProps) {
  const flakeCount = count ?? (blizzard ? 52 : 26);

  const flakes = useMemo(() => {
    const items = [];
    for (let i = 0; i < flakeCount; i++) {
      const seed = (i * 2654435761) >>> 0;
      const left = (seed % 1000) / 10;
      const size = blizzard ? 2.5 + ((seed >> 4) % 5) : 2 + ((seed >> 4) % 4);
      const duration = blizzard ? 2.8 + ((seed >> 8) % 30) / 10 : 7 + ((seed >> 8) % 70) / 10;
      const delay = -(((seed >> 12) % 100) / 10);
      const opacity = blizzard ? 0.45 + ((seed >> 16) % 45) / 100 : 0.3 + ((seed >> 16) % 50) / 100;
      const drift = blizzard ? 42 + ((seed >> 20) % 48) : -14 + ((seed >> 20) % 28);
      items.push({ id: i, left, size, duration, delay, opacity, drift });
    }
    return items;
  }, [blizzard, flakeCount]);

  return (
    <div
      className={`snowfall-layer ${blizzard ? 'snowfall-blizzard' : ''}`}
      aria-hidden="true"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            // @ts-expect-error custom CSS var for drift distance
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
