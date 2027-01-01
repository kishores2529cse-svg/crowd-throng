import type { SavedProgress } from '../engine/types';

const STORAGE_KEY = 'sleigh_jam_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  highestUnlocked: 1,
  stars: {},
  muted: false,
  tutorialSeen: false,
};

export function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, stars: {} };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const highest =
      typeof parsed.highestUnlocked === 'number' && Number.isFinite(parsed.highestUnlocked)
        ? Math.max(1, Math.min(100, Math.floor(parsed.highestUnlocked)))
        : 1;
    const stars: Record<string, number> = {};
    if (parsed.stars && typeof parsed.stars === 'object') {
      for (const [k, v] of Object.entries(parsed.stars)) {
        if (typeof v === 'number' && v >= 1 && v <= 3) {
          stars[k] = Math.floor(v);
        }
      }
    }
    return {
      highestUnlocked: highest,
      stars,
      muted: Boolean(parsed.muted),
      tutorialSeen: Boolean(parsed.tutorialSeen),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function recordLevelWin(
  progress: SavedProgress,
  levelNumber: number,
  earnedStars: 1 | 2 | 3
): SavedProgress {
  const key = String(levelNumber);
  const prevStars = progress.stars[key] ?? 0;
  const next: SavedProgress = {
    ...progress,
    highestUnlocked: Math.min(100, Math.max(progress.highestUnlocked, levelNumber + 1)),
    stars: {
      ...progress.stars,
      [key]: Math.max(prevStars, earnedStars),
    },
  };
  saveProgress(next);
  return next;
}

export function getTotalStars(progress: SavedProgress): number {
  let sum = 0;
  for (const val of Object.values(progress.stars)) {
    sum += val;
  }
  return sum;
}
