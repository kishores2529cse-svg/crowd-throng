import { createRng } from './rng';
import type {
  BoardEvent,
  Capacity,
  ColorId,
  Direction,
  DockSlot,
  GameSnapshot,
  GameState,
  GameStatus,
  LevelDefinition,
  Sleigh,
} from './types';

export const BASE_DOCK_SLOTS = 5;
export const EXTRA_DOCK_SLOTS = 6;

const DIR_DELTAS: Record<Direction, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

export function getDirDelta(dir: Direction): { dr: number; dc: number } {
  return DIR_DELTAS[dir];
}

export function cloneSleigh(s: Sleigh): Sleigh {
  return { ...s };
}

export function cloneDock(dock: readonly DockSlot[]): DockSlot[] {
  return dock.map((slot) => ({
    dockOrder: slot.dockOrder,
    sleigh: slot.sleigh ? cloneSleigh(slot.sleigh) : null,
  }));
}

export function createEmptyDock(size: number): DockSlot[] {
  return Array.from({ length: size }, () => ({ sleigh: null, dockOrder: 0 }));
}

export function createGameState(level: LevelDefinition): GameState {
  return {
    levelNumber: level.levelNumber,
    gridSize: level.gridSize,
    maskCells: level.maskCells.map((c) => ({ ...c })),
    sleighs: level.sleighs.map(cloneSleigh),
    dock: createEmptyDock(BASE_DOCK_SLOTS),
    maxDockSlots: BASE_DOCK_SLOTS,
    queue: level.queue.slice(),
    queueIndex: 0,
    dockOrderCounter: 0,
    status: 'playing',
    boosters: {
      undoUsed: false,
      shuffleUsed: false,
      extraDockUsed: false,
    },
    boostersUsedCount: 0,
    history: [],
  };
}

/**
 * Returns true if the path from `target` along its arrow direction to the edge of the grid
 * has no other sleighs in the way.
 */
export function canSleighExit(
  target: Sleigh,
  sleighs: readonly Sleigh[],
  gridSize: number
): boolean {
  const { dr, dc } = DIR_DELTAS[target.dir];
  let r = target.row + dr;
  let c = target.col + dc;

  while (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
    for (let i = 0; i < sleighs.length; i++) {
      const other = sleighs[i];
      if (other.id !== target.id && other.row === r && other.col === c) {
        return false;
      }
    }
    r += dr;
    c += dc;
  }
  return true;
}

/** Returns the first sleigh blocking `target` along its exit ray, or null if clear. */
export function findBlockingSleigh(
  target: Sleigh,
  sleighs: readonly Sleigh[],
  gridSize: number
): Sleigh | null {
  const { dr, dc } = DIR_DELTAS[target.dir];
  let r = target.row + dr;
  let c = target.col + dc;

  while (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
    for (let i = 0; i < sleighs.length; i++) {
      const other = sleighs[i];
      if (other.id !== target.id && other.row === r && other.col === c) {
        return other;
      }
    }
    r += dr;
    c += dc;
  }
  return null;
}

/**
 * Advances the elf queue by boarding matching elves onto the earliest-docked sleigh
 * of the same colour until the front elf cannot board or the queue empties.
 */
export function resolveBoarding(
  dock: readonly DockSlot[],
  queue: readonly ColorId[],
  startQueueIndex: number
): { dock: DockSlot[]; queueIndex: number; events: BoardEvent[] } {
  const nextDock = cloneDock(dock);
  let queueIndex = startQueueIndex;
  const events: BoardEvent[] = [];

  while (queueIndex < queue.length) {
    const frontColor = queue[queueIndex];
    let bestSlotIdx = -1;
    let bestOrder = Infinity;

    for (let i = 0; i < nextDock.length; i++) {
      const slot = nextDock[i];
      if (
        slot.sleigh &&
        slot.sleigh.color === frontColor &&
        slot.sleigh.boarded < slot.sleigh.capacity &&
        slot.dockOrder < bestOrder
      ) {
        bestOrder = slot.dockOrder;
        bestSlotIdx = i;
      }
    }

    if (bestSlotIdx === -1) {
      break;
    }

    const slot = nextDock[bestSlotIdx];
    const sleigh = slot.sleigh!;
    sleigh.boarded += 1;
    const departed = sleigh.boarded >= sleigh.capacity;

    events.push({
      elfColor: frontColor,
      sleighId: sleigh.id,
      dockIndex: bestSlotIdx,
      boardedCount: sleigh.boarded,
      capacity: sleigh.capacity,
      departed,
      elfIndex: queueIndex,
    });

    queueIndex += 1;

    if (departed) {
      slot.sleigh = null;
      slot.dockOrder = 0;
    }
  }

  return { dock: nextDock, queueIndex, events };
}

export function evaluateGameStatus(
  dock: readonly DockSlot[],
  queue: readonly ColorId[],
  queueIndex: number
): GameStatus {
  if (queueIndex >= queue.length) {
    return 'won';
  }
  const hasFreeSlot = dock.some((slot) => slot.sleigh === null);
  if (hasFreeSlot) {
    return 'playing';
  }
  const frontColor = queue[queueIndex];
  const canBoard = dock.some(
    (slot) =>
      slot.sleigh !== null &&
      slot.sleigh.color === frontColor &&
      slot.sleigh.boarded < slot.sleigh.capacity
  );
  return canBoard ? 'playing' : 'lost';
}

function makeSnapshot(state: GameState): GameSnapshot {
  return {
    sleighs: state.sleighs.map(cloneSleigh),
    dock: cloneDock(state.dock),
    maxDockSlots: state.maxDockSlots,
    queueIndex: state.queueIndex,
    dockOrderCounter: state.dockOrderCounter,
  };
}

/**
 * Taps a sleigh on the grid. If clear to the edge and a dock slot is free,
 * drives it to the dock and auto-boards all matching front elves.
 * Pure function: returns a new state object.
 */
export function tapSleigh(state: GameState, sleighId: string): GameState {
  if (state.status !== 'playing') return state;

  const target = state.sleighs.find((s) => s.id === sleighId);
  if (!target) return state;

  if (!canSleighExit(target, state.sleighs, state.gridSize)) {
    return {
      ...state,
      lastMove: {
        sleighId,
        result: 'blocked',
        boardEvents: [],
      },
    };
  }

  const freeDockIdx = state.dock.findIndex((slot) => slot.sleigh === null);
  if (freeDockIdx === -1) {
    return {
      ...state,
      lastMove: {
        sleighId,
        result: 'blocked',
        boardEvents: [],
      },
    };
  }

  const snapshot = makeSnapshot(state);
  const nextOrder = state.dockOrderCounter + 1;
  const remainingSleighs = state.sleighs
    .filter((s) => s.id !== sleighId)
    .map(cloneSleigh);

  const preBoardDock = cloneDock(state.dock);
  preBoardDock[freeDockIdx] = {
    sleigh: { ...target, boarded: 0 },
    dockOrder: nextOrder,
  };

  const boarded = resolveBoarding(preBoardDock, state.queue, state.queueIndex);
  const status = evaluateGameStatus(boarded.dock, state.queue, boarded.queueIndex);

  return {
    ...state,
    sleighs: remainingSleighs,
    dock: boarded.dock,
    queueIndex: boarded.queueIndex,
    dockOrderCounter: nextOrder,
    status,
    history: [...state.history, snapshot],
    lastMove: {
      sleighId,
      result: 'docked',
      boardEvents: boarded.events,
    },
  };
}

/**
 * Replays a sequence of sleigh IDs directly against the engine.
 * Used by tests and by verification helpers.
 */
export function replaySolution(
  level: LevelDefinition,
  solution: readonly string[]
): GameState {
  let state = createGameState(level);
  for (const sleighId of solution) {
    if (state.status !== 'playing') break;
    state = tapSleigh(state, sleighId);
  }
  return state;
}

/**
 * Undoes the most recent move (once per level).
 * Can also rescue a lost state back to playing.
 */
export function applyUndo(state: GameState): GameState {
  if (state.boosters.undoUsed || state.history.length === 0 || state.status === 'won') {
    return state;
  }

  const prev = state.history[state.history.length - 1];
  const nextHistory = state.history.slice(0, -1);
  const status = evaluateGameStatus(prev.dock, state.queue, prev.queueIndex);

  return {
    ...state,
    sleighs: prev.sleighs.map(cloneSleigh),
    dock: cloneDock(prev.dock),
    maxDockSlots: prev.maxDockSlots,
    queueIndex: prev.queueIndex,
    dockOrderCounter: prev.dockOrderCounter,
    status,
    boosters: {
      ...state.boosters,
      undoUsed: true,
    },
    boostersUsedCount: state.boostersUsedCount + 1,
    history: nextHistory,
    lastMove: undefined,
  };
}

/**
 * Adds one temporary extra dock slot (5 -> 6), once per level.
 * Can also rescue a lost state back to playing.
 */
export function applyExtraDock(state: GameState): GameState {
  if (
    state.boosters.extraDockUsed ||
    state.maxDockSlots >= EXTRA_DOCK_SLOTS ||
    state.status === 'won'
  ) {
    return state;
  }

  const snapshot = makeSnapshot(state);
  const nextDock = [...cloneDock(state.dock), { sleigh: null, dockOrder: 0 }];
  const status = evaluateGameStatus(nextDock, state.queue, state.queueIndex);

  return {
    ...state,
    dock: nextDock,
    maxDockSlots: state.maxDockSlots + 1,
    status,
    boosters: {
      ...state.boosters,
      extraDockUsed: true,
    },
    boostersUsedCount: state.boostersUsedCount + 1,
    history: [...state.history, snapshot],
    lastMove: undefined,
  };
}

/** Compute stars awarded for winning a level based on boosters used. */
export function computeStars(boostersUsedCount: number): 1 | 2 | 3 {
  if (boostersUsedCount <= 0) return 3;
  if (boostersUsedCount === 1) return 2;
  return 1;
}

/** Returns remaining elves count (including front elf). */
export function getRemainingElvesCount(state: GameState): number {
  return Math.max(0, state.queue.length - state.queueIndex);
}

/** Returns up to `count` upcoming elves starting from the front elf. */
export function getVisibleElfQueue(state: GameState, count = 20): ColorId[] {
  return state.queue.slice(state.queueIndex, state.queueIndex + count);
}

/**
 * Fast bounded DFS solver with heuristic move ordering and memoization.
 * Returns true if the given state is definitely solvable within `maxNodes` expansions.
 */
export function isStateSolvable(
  state: GameState,
  maxNodes = 12000
): boolean {
  if (state.status === 'won') return true;
  if (state.status === 'lost') return false;

  const gridSize = state.gridSize;
  const sleighCount = state.sleighs.length;
  const queueLen = state.queue.length;

  // Map colors to compact integers 0..7
  const colorMap = new Map<ColorId, number>();
  let nextColorId = 0;
  const getColorIdx = (c: ColorId): number => {
    let id = colorMap.get(c);
    if (id === undefined) {
      id = nextColorId++;
      colorMap.set(c, id);
    }
    return id;
  };

  const queueArr = new Int8Array(queueLen);
  for (let i = 0; i < queueLen; i++) {
    queueArr[i] = getColorIdx(state.queue[i]);
  }

  // Remaining supply sanity check
  const remainingDemand = new Int16Array(Math.max(8, nextColorId + 1));
  for (let i = state.queueIndex; i < queueLen; i++) {
    remainingDemand[queueArr[i]] += 1;
  }

  const sRow = new Int8Array(sleighCount);
  const sCol = new Int8Array(sleighCount);
  const sDr = new Int8Array(sleighCount);
  const sDc = new Int8Array(sleighCount);
  const sColor = new Int8Array(sleighCount);
  const sCap = new Int8Array(sleighCount);

  const grid = new Int16Array(gridSize * gridSize);
  grid.fill(-1);

  for (let i = 0; i < sleighCount; i++) {
    const s = state.sleighs[i];
    const delta = DIR_DELTAS[s.dir];
    sRow[i] = s.row;
    sCol[i] = s.col;
    sDr[i] = delta.dr;
    sDc[i] = delta.dc;
    const cIdx = getColorIdx(s.color);
    sColor[i] = cIdx;
    sCap[i] = s.capacity;
    grid[s.row * gridSize + s.col] = i;
  }

  // Precompute maxDockSlots and initial dock arrays
  const maxDock = state.maxDockSlots;
  const initDockColor = new Int8Array(maxDock);
  const initDockNeed = new Int8Array(maxDock);
  const initDockOrder = new Int32Array(maxDock);
  initDockColor.fill(-1);

  const supply = new Int16Array(remainingDemand.length);
  for (let i = 0; i < sleighCount; i++) {
    if (sColor[i] < supply.length) {
      supply[sColor[i]] += sCap[i];
    }
  }
  for (let i = 0; i < maxDock; i++) {
    const sl = state.dock[i]?.sleigh;
    if (sl) {
      const cIdx = getColorIdx(sl.color);
      initDockColor[i] = cIdx;
      const need = sl.capacity - sl.boarded;
      initDockNeed[i] = need;
      initDockOrder[i] = state.dock[i].dockOrder;
      if (cIdx < supply.length) {
        supply[cIdx] += need;
      }
    }
  }

  for (let c = 0; c < remainingDemand.length; c++) {
    if (supply[c] < remainingDemand[c]) {
      return false;
    }
  }

  const numColors = Math.max(8, nextColorId);
  const visited = new Set<string>();
  let nodes = 0;

  function canExitIdx(idx: number): boolean {
    let r = sRow[idx] + sDr[idx];
    let c = sCol[idx] + sDc[idx];
    const dr = sDr[idx];
    const dc = sDc[idx];
    while (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
      if (grid[r * gridSize + c] !== -1) return false;
      r += dr;
      c += dc;
    }
    return true;
  }

  function countBlockedBy(idx: number): number {
    // How many other grid sleighs' rays pass through (sRow[idx], sCol[idx])?
    const tr = sRow[idx];
    const tc = sCol[idx];
    let count = 0;
    for (let j = 0; j < sleighCount; j++) {
      if (j === idx || grid[sRow[j] * gridSize + sCol[j]] === -1) continue;
      const dr = sDr[j];
      const dc = sDc[j];
      if (dr !== 0 && sCol[j] === tc && (tr - sRow[j]) * dr > 0) count++;
      else if (dc !== 0 && sRow[j] === tr && (tc - sCol[j]) * dc > 0) count++;
    }
    return count;
  }

  // Pack alive bits using two 32-bit integers (supports up to 64 sleighs)
  function stateKey(
    maskLo: number,
    maskHi: number,
    dCol: Int8Array,
    dNeed: Int8Array,
    dOrd: Int32Array,
    qIdx: number
  ): string {
    const active: string[] = [];
    for (let i = 0; i < maxDock; i++) {
      if (dCol[i] !== -1) {
        active.push(`${dOrd[i]}:${dCol[i]}:${dNeed[i]}`);
      }
    }
    active.sort();
    return `${(maskLo >>> 0).toString(36)},${(maskHi >>> 0).toString(36)}|${qIdx}|${active.join(';')}`;
  }

  function boardInPlace(
    dCol: Int8Array,
    dNeed: Int8Array,
    dOrd: Int32Array,
    qIdx: number
  ): number {
    let qi = qIdx;
    while (qi < queueLen) {
      const fc = queueArr[qi];
      let best = -1;
      let bestOrder = 0x7fffffff;
      for (let i = 0; i < maxDock; i++) {
        if (dCol[i] === fc && dOrd[i] < bestOrder) {
          bestOrder = dOrd[i];
          best = i;
        }
      }
      if (best === -1) break;
      qi++;
      dNeed[best]--;
      if (dNeed[best] <= 0) {
        dCol[best] = -1;
        dNeed[best] = 0;
        dOrd[best] = 0;
      }
    }
    return qi;
  }

  let initLo = 0;
  let initHi = 0;
  for (let i = 0; i < sleighCount; i++) {
    if (i < 31) initLo |= 1 << i;
    else initHi |= 1 << (i - 31);
  }

  function dfs(
    maskLo: number,
    maskHi: number,
    dCol: Int8Array,
    dNeed: Int8Array,
    dOrd: Int32Array,
    qIdx: number,
    orderCounter: number
  ): boolean {
    if (nodes >= maxNodes) return false;
    nodes++;

    if (qIdx >= queueLen) return true;

    let freeSlot = -1;
    let freeSlotsCount = 0;
    for (let i = 0; i < maxDock; i++) {
      if (dCol[i] === -1) {
        if (freeSlot === -1) freeSlot = i;
        freeSlotsCount++;
      }
    }
    if (freeSlot === -1) return false;

    const key = stateKey(maskLo, maskHi, dCol, dNeed, dOrd, qIdx);
    if (visited.has(key)) return false;

    // Earliest occurrence of each color from qIdx onward
    const earliest = new Int16Array(numColors);
    earliest.fill(32767);
    const frontColor = queueArr[qIdx];
    for (let k = qIdx; k < queueLen && k < qIdx + 48; k++) {
      const c = queueArr[k];
      if (c < numColors && earliest[c] === 32767) {
        earliest[c] = k - qIdx;
      }
    }

    // Collect currently freeable sleigh indices
    const candidates: Array<{ idx: number; score: number }> = [];
    for (let i = 0; i < sleighCount; i++) {
      const alive = i < 31 ? (maskLo & (1 << i)) !== 0 : (maskHi & (1 << (i - 31))) !== 0;
      if (!alive) continue;
      if (!canExitIdx(i)) continue;

      const c = sColor[i];
      const dist = c < numColors ? earliest[c] : 32767;
      // Score lower = try first
      let score = dist * 20;
      if (c === frontColor) {
        // Immediate front elf match: huge win!
        score = -10000 + sCap[i] * 5;
      } else if (freeSlotsCount === 1) {
        // Last free slot: if it doesn't match the front elf, it causes an instant loss!
        continue;
      }
      // Slightly prefer unblocking more sleighs when distances tie
      score -= countBlockedBy(i) * 3;
      // Slightly prefer smaller capacity to clear dock fast
      score += sCap[i];
      candidates.push({ idx: i, score });
    }

    candidates.sort((a, b) => a.score - b.score);

    for (let m = 0; m < candidates.length; m++) {
      const idx = candidates[m].idx;
      const cell = sRow[idx] * gridSize + sCol[idx];
      grid[cell] = -1;

      const nextLo = idx < 31 ? maskLo & ~(1 << idx) : maskLo;
      const nextHi = idx >= 31 ? maskHi & ~(1 << (idx - 31)) : maskHi;
      const nextCol = dCol.slice();
      const nextNeed = dNeed.slice();
      const nextOrd = dOrd.slice();
      const nextCounter = orderCounter + 1;

      nextCol[freeSlot] = sColor[idx];
      nextNeed[freeSlot] = sCap[idx];
      nextOrd[freeSlot] = nextCounter;

      const nextQIdx = boardInPlace(nextCol, nextNeed, nextOrd, qIdx);

      if (dfs(nextLo, nextHi, nextCol, nextNeed, nextOrd, nextQIdx, nextCounter)) {
        grid[cell] = idx;
        return true;
      }

      grid[cell] = idx;
      if (nodes >= maxNodes) break;
    }

    visited.add(key);
    return false;
  }

  return dfs(
    initLo,
    initHi,
    initDockColor,
    initDockNeed,
    initDockOrder,
    state.queueIndex,
    state.dockOrderCounter
  );
}

/**
 * Attempts to find a shuffled assignment of colours (and capacities if needed when all capacities differ)
 * for remaining sleighs on the grid such that:
 *  1. Supply of (color, capacity) pairs is strictly preserved.
 *  2. At least two sleighs visibly change colour.
 *  3. The resulting state is verified solvable by `isStateSolvable`.
 * Returns the new grid sleigh array, or null if no solvable shuffle could be verified.
 */
export function findSolvableShuffle(
  state: GameState,
  seed: number,
  maxAttempts = 24,
  maxNodesPerAttempt = 4000
): Sleigh[] | null {
  if (state.status !== 'playing') return null;
  if (state.sleighs.length < 2) return null;

  const distinctColors = new Set(state.sleighs.map((s) => s.color));
  if (distinctColors.size < 2) return null;

  const rng = createRng(seed);

  // Group indices by capacity so color-only swaps preserve exact supply per color
  const capGroups = new Map<Capacity, number[]>();
  state.sleighs.forEach((s, idx) => {
    const list = capGroups.get(s.capacity) ?? [];
    list.push(idx);
    capGroups.set(s.capacity, list);
  });

  const canColorOnlySwap = Array.from(capGroups.values()).some((indices) => {
    const groupColors = new Set(indices.map((i) => state.sleighs[i].color));
    return groupColors.size >= 2;
  });

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidateSleighs = state.sleighs.map(cloneSleigh);
    let changed = 0;

    if (canColorOnlySwap) {
      for (const indices of capGroups.values()) {
        if (indices.length < 2) continue;
        const colors = indices.map((i) => state.sleighs[i].color);
        if (new Set(colors).size < 2) continue;
        const shuffled = rng.shuffle(colors);
        indices.forEach((sleighIdx, k) => {
          if (candidateSleighs[sleighIdx].color !== shuffled[k]) changed++;
          candidateSleighs[sleighIdx].color = shuffled[k];
        });
      }
    } else {
      const pairs = state.sleighs.map((s) => ({ color: s.color, capacity: s.capacity }));
      const shuffled = rng.shuffle(pairs);
      candidateSleighs.forEach((s, i) => {
        if (s.color !== shuffled[i].color) changed++;
        s.color = shuffled[i].color;
        s.capacity = shuffled[i].capacity;
      });
    }

    if (changed < 2) continue;

    const testState: GameState = {
      ...state,
      sleighs: candidateSleighs,
    };

    if (isStateSolvable(testState, maxNodesPerAttempt)) {
      return candidateSleighs;
    }
  }

  return null;
}

/**
 * Applies the Shuffle sleigh colours booster if a verified solvable shuffle exists.
 */
export function applyShuffle(
  state: GameState,
  seed: number,
  maxAttempts = 24,
  maxNodesPerAttempt = 4000
): { state: GameState; shuffled: boolean } {
  if (state.boosters.shuffleUsed || state.status !== 'playing') {
    return { state, shuffled: false };
  }

  const nextSleighs = findSolvableShuffle(state, seed, maxAttempts, maxNodesPerAttempt);
  if (!nextSleighs) {
    return { state, shuffled: false };
  }

  const snapshot = makeSnapshot(state);
  return {
    shuffled: true,
    state: {
      ...state,
      sleighs: nextSleighs,
      boosters: {
        ...state.boosters,
        shuffleUsed: true,
      },
      boostersUsedCount: state.boostersUsedCount + 1,
      history: [...state.history, snapshot],
      lastMove: undefined,
    },
  };
}
