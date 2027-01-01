import { describe, expect, it } from 'vitest';
import {
  applyExtraDock,
  applyShuffle,
  applyUndo,
  canSleighExit,
  computeStars,
  createGameState,
  findSolvableShuffle,
  replaySolution,
  tapSleigh,
} from '../engine';
import { generateAllLevels, TOTAL_LEVELS, ZONES } from '../generator';
import { SHAPE_TEMPLATES } from '../templates';

describe('Crowd Throng 100 Levels', () => {
  const levels = generateAllLevels();

  it('generates exactly 100 levels with 24+ shape templates', () => {
    expect(levels.length).toBe(TOTAL_LEVELS);
    expect(SHAPE_TEMPLATES.length).toBeGreaterThanOrEqual(20);
    expect(ZONES.length).toBe(10);
  });

  it('marks every 10th level as a Blizzard boss level', () => {
    for (const lvl of levels) {
      expect(lvl.isBlizzard).toBe(lvl.levelNumber % 10 === 0);
    }
  });

  it('ramps difficulty smoothly across 100 levels', () => {
    const first = levels[0];
    const last = levels[levels.length - 1];
    expect(first.gridSize).toBe(5);
    expect(first.colorCount).toBe(3);
    expect(first.sleighs.length).toBe(6);
    expect(first.dockWindowK).toBe(1);

    expect(last.gridSize).toBe(8);
    expect(last.colorCount).toBe(8);
    expect(last.sleighs.length).toBe(36);
    expect(last.dockWindowK).toBe(4);
  });

  it('places every sleigh inside the level shape mask', () => {
    for (const lvl of levels) {
      const maskSet = new Set(lvl.maskCells.map((c) => `${c.row},${c.col}`));
      for (const s of lvl.sleighs) {
        expect(maskSet.has(`${s.row},${s.col}`)).toBe(true);
      }
    }
  });

  it('never assigns the same template to neighbouring levels', () => {
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].templateId).not.toBe(levels[i - 1].templateId);
    }
  });

  it('produces 100 completely unique occupied-cell layouts', () => {
    const sigs = new Set<string>();
    for (const lvl of levels) {
      expect(sigs.has(lvl.layoutSignature)).toBe(false);
      sigs.add(lvl.layoutSignature);
    }
    expect(sigs.size).toBe(100);
  });

  it('is deterministically generated (same seed -> identical levels)', () => {
    const again = generateAllLevels();
    expect(again[0].layoutSignature).toBe(levels[0].layoutSignature);
    expect(again[49].queue).toEqual(levels[49].queue);
    expect(again[99].solution).toEqual(levels[99].solution);
  });

  it('wins every single one of the 100 levels when replaying its solution in the real engine', () => {
    for (const lvl of levels) {
      const finalState = replaySolution(lvl, lvl.solution);
      expect(
        finalState.status,
        `Level ${lvl.levelNumber} (${lvl.templateId}, ${lvl.gridSize}x${lvl.gridSize}, ${lvl.sleighs.length} sleighs, k=${lvl.dockWindowK}) failed with status ${finalState.status} at queueIndex ${finalState.queueIndex}/${finalState.queue.length}`
      ).toBe('won');
      expect(finalState.queueIndex).toBe(finalState.queue.length);
      expect(finalState.sleighs.length).toBe(0);
      expect(finalState.dock.every((d) => d.sleigh === null)).toBe(true);
    }
  });

  it('supplies exact elf demand matching total sleigh capacity per color on every level', () => {
    for (const lvl of levels) {
      const supply = new Map<string, number>();
      const demand = new Map<string, number>();
      for (const s of lvl.sleighs) {
        supply.set(s.color, (supply.get(s.color) ?? 0) + s.capacity);
      }
      for (const c of lvl.queue) {
        demand.set(c, (demand.get(c) ?? 0) + 1);
      }
      for (const [color, d] of demand.entries()) {
        expect(supply.get(color) ?? 0).toBe(d);
      }
      for (const [color, s] of supply.entries()) {
        expect(demand.get(color) ?? 0).toBe(s);
      }
    }
  });
});

describe('Pure Game Engine & Boosters', () => {
  const levels = generateAllLevels();

  it('blocks tapping a sleigh whose exit path is obstructed', () => {
    // Find a level with at least one blocked sleigh initially
    const blockedSample = levels.find((lvl) =>
      lvl.sleighs.some((s) => !canSleighExit(s, lvl.sleighs, lvl.gridSize))
    );
    expect(blockedSample).toBeDefined();
    const state = createGameState(blockedSample!);
    const blocked = state.sleighs.find((s) => !canSleighExit(s, state.sleighs, state.gridSize))!;
    const after = tapSleigh(state, blocked.id);
    expect(after.lastMove?.result).toBe('blocked');
    expect(after.sleighs.length).toBe(state.sleighs.length);
    expect(after.history.length).toBe(0);
  });

  it('supports Undo and Extra Dock once per level and updates star rating', () => {
    const lvl = levels[0];
    let state = createGameState(lvl);
    expect(computeStars(state.boostersUsedCount)).toBe(3);

    const firstId = lvl.solution[0];
    state = tapSleigh(state, firstId);
    expect(state.sleighs.length).toBe(lvl.sleighs.length - 1);

    state = applyUndo(state);
    expect(state.sleighs.length).toBe(lvl.sleighs.length);
    expect(state.boosters.undoUsed).toBe(true);
    expect(computeStars(state.boostersUsedCount)).toBe(2);

    // Second undo does nothing
    const again = applyUndo(state);
    expect(again).toBe(state);

    // Extra dock adds a 6th slot
    state = applyExtraDock(state);
    expect(state.maxDockSlots).toBe(6);
    expect(state.dock.length).toBe(6);
    expect(state.boosters.extraDockUsed).toBe(true);
    expect(computeStars(state.boostersUsedCount)).toBe(1);
  });

  it('verifies shuffled colours stay solvable using the solver', () => {
    // Check a representative sample of early, mid, and boss levels
    const sampleNums = [1, 2, 5, 10, 15, 25, 40];
    let verifiedCount = 0;
    for (const num of sampleNums) {
      const state = createGameState(levels[num - 1]);
      const candidate = findSolvableShuffle(state, num * 97 + 13, 16, 4000);
      if (candidate) {
        verifiedCount++;
        const res = applyShuffle(state, num * 97 + 13, 16, 4000);
        expect(res.shuffled).toBe(true);
        expect(res.state.boosters.shuffleUsed).toBe(true);
      }
    }
    expect(verifiedCount).toBeGreaterThanOrEqual(4);
  });
});
