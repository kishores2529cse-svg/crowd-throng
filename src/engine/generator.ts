import { COLOR_ORDER } from './colors';
import {
  createEmptyDock,
  getDirDelta,
  resolveBoarding,
  BASE_DOCK_SLOTS,
} from './engine';
import { createRng, type SeededRng } from './rng';
import {
  computeLayoutSignature,
  getTransformedMask,
  SHAPE_TEMPLATES,
  type Cell,
  type ShapeTemplate,
} from './templates';
import type {
  ArrowPattern,
  Capacity,
  ColorId,
  Direction,
  LevelDefinition,
  Sleigh,
  ZoneInfo,
} from './types';

export const TOTAL_LEVELS = 100;

export const ZONES: ZoneInfo[] = [
  {
    index: 0,
    name: 'Candy Lane',
    subtitle: 'Warm lights & easy exits',
    startLevel: 1,
    endLevel: 10,
    accent: '#e33b4d',
    skyTop: '#0b1834',
    skyBottom: '#16315e',
    badgeIcon: 'cane',
  },
  {
    index: 1,
    name: 'Pine Hollow',
    subtitle: 'Fresh drifts & wider lots',
    startLevel: 11,
    endLevel: 20,
    accent: '#20a867',
    skyTop: '#0a1f2b',
    skyBottom: '#123e4a',
    badgeIcon: 'tree',
  },
  {
    index: 2,
    name: 'Cocoa Ridge',
    subtitle: 'Toasty lanterns & twists',
    startLevel: 21,
    endLevel: 30,
    accent: '#f07926',
    skyTop: '#191433',
    skyBottom: '#332454',
    badgeIcon: 'mug',
  },
  {
    index: 3,
    name: 'Frost Harbor',
    subtitle: 'Ice docks & cross-traffic',
    startLevel: 31,
    endLevel: 40,
    accent: '#2b9cf2',
    skyTop: '#081b36',
    skyBottom: '#103b66',
    badgeIcon: 'flake',
  },
  {
    index: 4,
    name: 'Starlight Bell',
    subtitle: 'Golden chimes at midnight',
    startLevel: 41,
    endLevel: 50,
    accent: '#f4bc2e',
    skyTop: '#121936',
    skyBottom: '#262d59',
    badgeIcon: 'bell',
  },
  {
    index: 5,
    name: 'Plum Market',
    subtitle: 'Busy stalls & tight turns',
    startLevel: 51,
    endLevel: 60,
    accent: '#9758e6',
    skyTop: '#1b1136',
    skyBottom: '#361f5e',
    badgeIcon: 'gift',
  },
  {
    index: 6,
    name: 'Glacier Arch',
    subtitle: 'Crystal lanes & big crews',
    startLevel: 61,
    endLevel: 70,
    accent: '#13b5b5',
    skyTop: '#081e30',
    skyBottom: '#0f445c',
    badgeIcon: 'diamond',
  },
  {
    index: 7,
    name: 'Tinsel Peaks',
    subtitle: 'Steep climbs & full queues',
    startLevel: 71,
    endLevel: 80,
    accent: '#e6549f',
    skyTop: '#1f1233',
    skyBottom: '#422057',
    badgeIcon: 'star',
  },
  {
    index: 8,
    name: 'Aurora Pass',
    subtitle: 'Shimmering skies & sprints',
    startLevel: 81,
    endLevel: 90,
    accent: '#3bd6a4',
    skyTop: '#0a1f32',
    skyBottom: '#16454e',
    badgeIcon: 'moon',
  },
  {
    index: 9,
    name: 'Santa Citadel',
    subtitle: 'The final ten nights',
    startLevel: 91,
    endLevel: 100,
    accent: '#f4bc2e',
    skyTop: '#180f2b',
    skyBottom: '#2f1f4a',
    badgeIcon: 'crown',
  },
];

const ALL_DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];
const ARROW_PATTERNS: ArrowPattern[] = [
  'radialOut',
  'radialIn',
  'spiralCW',
  'spiralCCW',
  'banded',
  'mixed',
];

interface DifficultySpec {
  gridSize: 5 | 6 | 7 | 8;
  colorCount: number;
  targetSleighs: number;
  dockWindowK: number;
  isBlizzard: boolean;
}

function getDifficultySpec(levelNumber: number): DifficultySpec {
  const t = (levelNumber - 1) / (TOTAL_LEVELS - 1); // 0..1
  const isBlizzard = levelNumber % 10 === 0;

  let gridSize: 5 | 6 | 7 | 8;
  if (levelNumber <= 15) gridSize = 5;
  else if (levelNumber <= 35) gridSize = 6;
  else if (levelNumber <= 65) gridSize = 7;
  else gridSize = 8;

  // Ramp colours 3 -> 8
  const rawColors = Math.round(3 + t * 5 + (isBlizzard && levelNumber < 90 ? 0.5 : 0));
  const colorCount = Math.max(3, Math.min(8, rawColors));

  // Ramp sleighs 6 -> 36 (blizzard boss levels spike slightly, capped at 36)
  const rawSleighs = Math.round(6 + t * 30 + (isBlizzard ? 2 : 0));
  const maxForGrid = gridSize === 5 ? 19 : gridSize === 6 ? 26 : gridSize === 7 ? 33 : 36;
  const targetSleighs = Math.max(6, Math.min(36, Math.min(maxForGrid, rawSleighs)));

  // Ramp dock window k: 1 -> 4
  let dockWindowK: number;
  if (levelNumber <= 8) dockWindowK = 1;
  else if (levelNumber <= 30) dockWindowK = 2;
  else if (levelNumber <= 65) dockWindowK = isBlizzard && levelNumber >= 50 ? 4 : 3;
  else dockWindowK = 4;

  // Ensure exact endpoints
  if (levelNumber === 1) {
    return { gridSize: 5, colorCount: 3, targetSleighs: 6, dockWindowK: 1, isBlizzard: false };
  }
  if (levelNumber === TOTAL_LEVELS) {
    return { gridSize: 8, colorCount: 8, targetSleighs: 36, dockWindowK: 4, isBlizzard: true };
  }

  return { gridSize, colorCount, targetSleighs, dockWindowK, isBlizzard };
}

function isRayClearOfOccupied(
  row: number,
  col: number,
  dir: Direction,
  occupied: Set<string>,
  gridSize: number
): boolean {
  const { dr, dc } = getDirDelta(dir);
  let r = row + dr;
  let c = col + dc;
  while (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
    if (occupied.has(`${r},${c}`)) {
      return false;
    }
    r += dr;
    c += dc;
  }
  return true;
}

function pickPreferredDirections(
  row: number,
  col: number,
  gridSize: number,
  pattern: ArrowPattern,
  rng: SeededRng
): Direction[] {
  const center = (gridSize - 1) / 2;
  const dy = row - center;
  const dx = col - center;

  let primary: Direction[];
  switch (pattern) {
    case 'radialOut': {
      const horiz: Direction = dx >= 0 ? 'right' : 'left';
      const vert: Direction = dy >= 0 ? 'down' : 'up';
      primary = Math.abs(dx) >= Math.abs(dy) ? [horiz, vert] : [vert, horiz];
      break;
    }
    case 'radialIn': {
      const horiz: Direction = dx >= 0 ? 'left' : 'right';
      const vert: Direction = dy >= 0 ? 'up' : 'down';
      primary = Math.abs(dx) >= Math.abs(dy) ? [horiz, vert] : [vert, horiz];
      break;
    }
    case 'spiralCW': {
      if (Math.abs(dx) >= Math.abs(dy)) {
        primary = dx >= 0 ? ['down', 'left'] : ['up', 'right'];
      } else {
        primary = dy >= 0 ? ['left', 'up'] : ['right', 'down'];
      }
      break;
    }
    case 'spiralCCW': {
      if (Math.abs(dx) >= Math.abs(dy)) {
        primary = dx >= 0 ? ['up', 'left'] : ['down', 'right'];
      } else {
        primary = dy >= 0 ? ['right', 'up'] : ['left', 'down'];
      }
      break;
    }
    case 'banded': {
      primary =
        row % 2 === 0
          ? ['right', 'down', 'up', 'left']
          : ['left', 'up', 'down', 'right'];
      break;
    }
    case 'mixed':
    default: {
      primary = rng.shuffle(ALL_DIRECTIONS);
      break;
    }
  }

  const ordered = primary.slice();
  const rest = rng.shuffle(ALL_DIRECTIONS.filter((d) => !ordered.includes(d)));
  return [...ordered, ...rest];
}

function chooseCapacity(levelNumber: number, rng: SeededRng): Capacity {
  if (levelNumber <= 5) return 4;
  if (levelNumber <= 18) {
    return rng.chance(0.7) ? 4 : 6;
  }
  if (levelNumber <= 50) {
    const r = rng.next();
    if (r < 0.4) return 4;
    if (r < 0.85) return 6;
    return 8;
  }
  const r = rng.next();
  if (r < 0.25) return 4;
  if (r < 0.65) return 6;
  return 8;
}

/**
 * Selects cells from `maskCells` up to `targetCount` while preserving the silhouette's shape
 * by ordering from interior-weighted / farthest-spread cells and adding deterministic jitter.
 */
function placeSleighsInsideMask(
  levelNumber: number,
  maskCells: readonly Cell[],
  gridSize: number,
  targetCount: number,
  colorPalette: readonly ColorId[],
  pattern: ArrowPattern,
  rng: SeededRng
): { sleighs: Sleigh[]; solution: string[] } | null {
  const occupied = new Set<string>();
  const placed: Array<{ cell: Cell; dir: Direction }> = [];

  const center = (gridSize - 1) / 2;

  // Order mask cells inside-out with slight randomness so later sleighs naturally block earlier ones
  // and the resulting silhouette preserves the mask outline.
  const scoredCells = maskCells.map((cell) => {
    const distFromCenter = Math.hypot(cell.row - center, cell.col - center);
    // For smaller targetCounts relative to mask, keep evenly spaced silhouette points too
    const fillRatio = targetCount / Math.max(1, maskCells.length);
    const score =
      fillRatio < 0.65
        ? -distFromCenter * 0.25 + rng.next() * 2.2
        : distFromCenter + rng.next() * 1.4;
    return { cell, score };
  });
  scoredCells.sort((a, b) => a.score - b.score);

  const queueCells = scoredCells.map((s) => s.cell);

  // Greedy placement pass: each newly placed sleigh MUST have a clear ray to the grid edge
  // relative to all already-placed sleighs. Reverse order is guaranteed solvable!
  for (const cell of queueCells) {
    if (placed.length >= targetCount) break;
    const dirs = pickPreferredDirections(cell.row, cell.col, gridSize, pattern, rng);
    const validDir = dirs.find((dir) =>
      isRayClearOfOccupied(cell.row, cell.col, dir, occupied, gridSize)
    );
    if (validDir) {
      occupied.add(`${cell.row},${cell.col}`);
      placed.push({ cell, dir: validDir });
    }
  }

  // Fallback pass in case earlier choices left a few empty mask cells still valid
  if (placed.length < targetCount) {
    const leftover = rng.shuffle(
      maskCells.filter((c) => !occupied.has(`${c.row},${c.col}`))
    );
    for (const cell of leftover) {
      if (placed.length >= targetCount) break;
      const dirs = rng.shuffle(ALL_DIRECTIONS);
      const validDir = dirs.find((dir) =>
        isRayClearOfOccupied(cell.row, cell.col, dir, occupied, gridSize)
      );
      if (validDir) {
        occupied.add(`${cell.row},${cell.col}`);
        placed.push({ cell, dir: validDir });
      }
    }
  }

  if (placed.length < Math.min(targetCount, Math.max(6, Math.floor(maskCells.length * 0.5)))) {
    return null;
  }

  // Assign colors ensuring every color in the palette appears when sleigh count permits,
  // and adjacent exit-order sleighs have varied colors for richer dock play.
  const colorBag: ColorId[] = [];
  for (let i = 0; i < placed.length; i++) {
    colorBag.push(colorPalette[i % colorPalette.length]);
  }
  const shuffledColors = rng.shuffle(colorBag);

  // Build sleighs; placement index 0 is placed first (exits last).
  const sleighsPlacedOrder: Sleigh[] = placed.map((entry, idx) => ({
    id: `L${levelNumber}-S${idx}`,
    row: entry.cell.row,
    col: entry.cell.col,
    dir: entry.dir,
    color: shuffledColors[idx],
    capacity: chooseCapacity(levelNumber, rng),
    boarded: 0,
  }));

  // Valid exit solution is the exact reverse of placement order
  const solution = sleighsPlacedOrder
    .slice()
    .reverse()
    .map((s) => s.id);

  // Store grid sleighs sorted row-major for tidy deterministic rendering
  const sleighs = sleighsPlacedOrder
    .slice()
    .sort((a, b) => a.row - b.row || a.col - b.col);

  return { sleighs, solution };
}

/**
 * Generates the elf queue by simulating the valid exit solution through the REAL game engine!
 * Keeps up to `k` docked sleighs active at a time, chooses the next elf color from a docked
 * sleigh, calls `resolveBoarding`, and docks the next sleigh whenever a slot frees up.
 */
function buildQueueWithEngine(
  sleighs: readonly Sleigh[],
  solution: readonly string[],
  dockWindowK: number,
  rng: SeededRng
): ColorId[] {
  const byId = new Map<string, Sleigh>(sleighs.map((s) => [s.id, s]));
  const queue: ColorId[] = [];
  let dock = createEmptyDock(BASE_DOCK_SLOTS);
  let dockOrderCounter = 0;
  let nextSolutionIdx = 0;

  const targetWindow = Math.max(1, Math.min(BASE_DOCK_SLOTS, dockWindowK));

  function fillDockWindow() {
    while (nextSolutionIdx < solution.length) {
      const dockedCount = dock.reduce((acc, slot) => acc + (slot.sleigh ? 1 : 0), 0);
      if (dockedCount >= targetWindow) break;
      const freeIdx = dock.findIndex((slot) => slot.sleigh === null);
      if (freeIdx === -1) break;
      const source = byId.get(solution[nextSolutionIdx++]);
      if (!source) break;
      dockOrderCounter += 1;
      dock[freeIdx] = {
        sleigh: { ...source, boarded: 0 },
        dockOrder: dockOrderCounter,
      };
    }
  }

  fillDockWindow();

  let safety = 0;
  while (safety++ < 5000) {
    const activeSlots = dock.filter(
      (slot): slot is { sleigh: Sleigh; dockOrder: number } =>
        slot.sleigh !== null && slot.sleigh.boarded < slot.sleigh.capacity
    );

    if (activeSlots.length === 0) {
      fillDockWindow();
      if (dock.every((slot) => slot.sleigh === null)) break;
      continue;
    }

    // Weighted pick across docked sleighs:
    // Favor slight interleaving so the player feels the color-juggling puzzle,
    // while occasionally clustering 2 elves of the same color for satisfying bursts.
    let chosenSlot = activeSlots[0];
    if (activeSlots.length > 1) {
      const lastColor = queue.length > 0 ? queue[queue.length - 1] : null;
      const matchingLast = activeSlots.find((s) => s.sleigh.color === lastColor);
      if (matchingLast && rng.chance(0.32)) {
        chosenSlot = matchingLast;
      } else {
        // Weight slightly by remaining seats to keep flow steady
        const weights = activeSlots.map((s) => (s.sleigh.capacity - s.sleigh.boarded) + 1.5);
        const totalW = weights.reduce((a, b) => a + b, 0);
        let r = rng.next() * totalW;
        for (let i = 0; i < activeSlots.length; i++) {
          r -= weights[i];
          if (r <= 0) {
            chosenSlot = activeSlots[i];
            break;
          }
        }
      }
    }

    const nextElfColor = chosenSlot.sleigh.color;
    const prevQueueIdx = queue.length;
    queue.push(nextElfColor);

    // Run REAL engine boarding logic
    const boarded = resolveBoarding(dock, queue, prevQueueIdx);
    dock = boarded.dock;

    // Dock the next sleigh in solution order when a sleigh departs
    fillDockWindow();
  }

  return queue;
}

function chooseTemplateCandidates(
  rng: SeededRng,
  prevTemplateId: string | null,
  gridSize: 5 | 6 | 7 | 8,
  targetSleighs: number,
  isBlizzard: boolean
): ShapeTemplate[] {
  const blizzardFavorites = new Set([
    'snowflake',
    'star',
    'crown',
    'diamond',
    'ring',
    'frame',
    'spiral',
    'tree',
    'bell',
    'heart',
  ]);

  let pool = SHAPE_TEMPLATES.filter((t) => t.id !== prevTemplateId);

  // Prefer templates whose mask has at least enough cells for the target sleigh count
  const roomy = pool.filter(
    (t) => getTransformedMask(t, gridSize, 0, false).length >= targetSleighs
  );
  if (roomy.length > 0) {
    pool = roomy;
  }

  if (isBlizzard) {
    const favs = pool.filter((t) => blizzardFavorites.has(t.id));
    if (favs.length > 0) {
      const rest = pool.filter((t) => !blizzardFavorites.has(t.id));
      return [...rng.shuffle(favs), ...rng.shuffle(rest)];
    }
  }

  return rng.shuffle(pool);
}

let cachedLevels: LevelDefinition[] | null = null;

/**
 * Generates all 100 deterministic, unique, solver-guaranteed levels.
 * Seed = levelNumber (with template neighbor exclusion and global layout uniqueness enforced).
 */
export function generateAllLevels(): LevelDefinition[] {
  if (cachedLevels) return cachedLevels;

  const levels: LevelDefinition[] = [];
  const usedSignatures = new Set<string>();
  let prevTemplateId: string | null = null;

  for (let levelNumber = 1; levelNumber <= TOTAL_LEVELS; levelNumber++) {
    const spec = getDifficultySpec(levelNumber);
    const rng = createRng(levelNumber);
    const zoneIndex = Math.floor((levelNumber - 1) / 10);
    const zone = ZONES[zoneIndex];

    // Pick palette slice deterministically per level (always starts with iconic red/green/gold on L1)
    const palette =
      levelNumber === 1
        ? COLOR_ORDER.slice(0, 3)
        : rng.shuffle(COLOR_ORDER).slice(0, spec.colorCount);

    const templateOrder = chooseTemplateCandidates(
      rng,
      prevTemplateId,
      spec.gridSize,
      spec.targetSleighs,
      spec.isBlizzard
    );

    const rotations: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];
    let created: LevelDefinition | null = null;

    // Try template/rotation/mirror/arrow combos until we get a unique layout meeting target density
    outer: for (let pass = 0; pass < 3; pass++) {
      for (const template of templateOrder) {
        if (template.id === prevTemplateId) continue;

        const rotChoices = rng.shuffle(rotations);
        for (const rotation of rotChoices) {
          const mirrored = rng.chance(0.5);
          const maskCells = getTransformedMask(template, spec.gridSize, rotation, mirrored);

          // In pass 0, strictly keep roomy masks. In pass 1+, relax target slightly if needed.
          const target =
            pass === 0
              ? Math.min(spec.targetSleighs, maskCells.length)
              : Math.min(spec.targetSleighs, maskCells.length);

          if (target < 6) continue;

          // Vary arrow pattern deterministically across attempts
          const arrowPattern =
            pass === 0
              ? rng.pick(ARROW_PATTERNS)
              : ARROW_PATTERNS[(levelNumber + pass) % ARROW_PATTERNS.length];

          const placement = placeSleighsInsideMask(
            levelNumber,
            maskCells,
            spec.gridSize,
            target,
            palette,
            arrowPattern,
            rng
          );

          if (!placement) continue;

          const signature = computeLayoutSignature(
            placement.sleighs.map((s) => ({ row: s.row, col: s.col }))
          );

          if (usedSignatures.has(signature)) continue;

          // Verify we hit the exact endpoint sleigh count on Level 1 and Level 100
          if (levelNumber === 1 && placement.sleighs.length !== 6) continue;
          if (levelNumber === 100 && placement.sleighs.length !== 36) continue;

          const queue = buildQueueWithEngine(
            placement.sleighs,
            placement.solution,
            spec.dockWindowK,
            rng
          );

          if (queue.length === 0) continue;

          created = {
            levelNumber,
            gridSize: spec.gridSize,
            isBlizzard: spec.isBlizzard,
            zoneIndex,
            zoneName: zone.name,
            templateId: template.id,
            templateName: template.name,
            rotation,
            mirrored,
            arrowPattern,
            colorCount: new Set(placement.sleighs.map((s) => s.color)).size,
            dockWindowK: spec.dockWindowK,
            maskCells,
            sleighs: placement.sleighs,
            queue,
            solution: placement.solution,
            layoutSignature: signature,
          };
          break outer;
        }
      }
    }

    if (!created) {
      throw new Error(`Failed to generate unique solvable level ${levelNumber}`);
    }

    usedSignatures.add(created.layoutSignature);
    prevTemplateId = created.templateId;
    levels.push(created);
  }

  cachedLevels = levels;
  return levels;
}

export function getLevel(levelNumber: number): LevelDefinition {
  const levels = generateAllLevels();
  const idx = Math.max(0, Math.min(levels.length - 1, levelNumber - 1));
  return levels[idx];
}

export function getZoneForLevel(levelNumber: number): ZoneInfo {
  const idx = Math.max(0, Math.min(ZONES.length - 1, Math.floor((levelNumber - 1) / 10)));
  return ZONES[idx];
}
