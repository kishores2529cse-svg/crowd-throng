import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  applyExtraDock,
  applyUndo,
  canSleighExit,
  computeStars,
  createGameState,
  findSolvableShuffle,
  tapSleigh,
} from '../engine/engine';
import type { ColorId, Direction, GameState, LevelDefinition, Sleigh } from '../engine/types';
import { sound } from '../utils/audio';
import { ElfCharacterSvg, ElfQueuePath, type QueuedElfItem } from './ElfSprite';
import {
  BackIcon,
  ExtraDockIcon,
  RetryIcon,
  ShuffleIcon,
  SnowflakeIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
  UndoIcon,
} from './Icons';
import { LoseModal, WinModal } from './Modals';
import { DockSleigh, GridSleigh, TopDownSleighGraphic } from './SleighSprite';

interface LaunchingSleighFx {
  fxId: string;
  sleighId: string;
  color: ColorId;
  dir: Direction;
  capacity: number;
  startX: number;
  startY: number;
  exitX: number;
  exitY: number;
  dockX: number;
  dockY: number;
  size: number;
}

interface SnowPuffFx {
  fxId: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
  size: number;
}

interface HoppingElfFx {
  fxId: string;
  color: ColorId;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
}

interface DepartingSleighFx {
  fxId: string;
  color: ColorId;
  startX: number;
  startY: number;
  size: number;
}

interface SparkleFx {
  fxId: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
  color: string;
  size: number;
}

interface VisualSlotGhost {
  sleigh: Sleigh;
  displayBoarded: number;
  pulseTick: number;
}

interface GameScreenProps {
  level: LevelDefinition;
  muted: boolean;
  showTutorial: boolean;
  onTutorialComplete: () => void;
  onWin: (levelNumber: number, stars: 1 | 2 | 3) => void;
  onNextLevel: () => void;
  onBackToMap: () => void;
  onToggleMute: () => void;
}

function CornerPine({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 44 50"
      className={`lot-pine ${flip ? 'lot-pine-flip' : ''}`}
      aria-hidden="true"
    >
      <ellipse cx="22" cy="46" rx="14" ry="4" fill="rgba(16, 42, 74, 0.25)" />
      <rect x="19" y="39" width="6" height="8" rx="1.5" fill="#6d4020" />
      <path d="M4 39 L22 18 L40 39 Z" fill="#177c4e" />
      <path d="M9 31 L22 18 L35 31 Z" fill="#e9f6ff" opacity="0.72" />
      <path d="M8 29 L22 10 L36 29 Z" fill="#1fa164" />
      <path d="M13 20 L22 10 L31 20 Z" fill="#f3faff" opacity="0.82" />
      <path d="M12 19 L22 3 L32 19 Z" fill="#28bd77" />
      <path d="M16 11 L22 3 L28 11 Z" fill="#ffffff" opacity="0.92" />
    </svg>
  );
}

const LIGHT_COLORS = ['#ffe066', '#ff5b6e', '#4be39b', '#66c9ff', '#ff9b42'];

function StringLights({ position }: { position: 'top' | 'bottom' }) {
  const bulbs = [28, 66, 108, 152, 196, 238, 278, 314];
  return (
    <svg
      viewBox="0 0 340 20"
      className={`string-lights string-lights-${position}`}
      aria-hidden="true"
    >
      <path
        d="M8 4 Q90 16 170 6 T332 4"
        fill="none"
        stroke="#2a3548"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {bulbs.map((bx, i) => {
        const by = i % 2 === 0 ? 11 : 13;
        const c = LIGHT_COLORS[i % LIGHT_COLORS.length];
        return (
          <g key={bx} className="light-bulb" style={{ animationDelay: `${i * 0.22}s` }}>
            <circle cx={bx} cy={by} r="6.5" fill={c} opacity="0.34" />
            <circle cx={bx} cy={by} r="3.4" fill={c} />
            <circle cx={bx - 1} cy={by - 1} r="1.2" fill="#ffffff" opacity="0.85" />
          </g>
        );
      })}
    </svg>
  );
}

export function GameScreen({
  level,
  muted,
  showTutorial,
  onTutorialComplete,
  onWin,
  onNextLevel,
  onBackToMap,
  onToggleMute,
}: GameScreenProps) {
  const [state, setState] = useState<GameState>(() => createGameState(level));
  const [blockedMap, setBlockedMap] = useState<Record<string, number>>({});
  const [tutorialStep, setTutorialStep] = useState<number>(
    showTutorial && level.levelNumber === 1 ? 0 : -1
  );
  const [verifiedShuffle, setVerifiedShuffle] = useState<Sleigh[] | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showLoseModal, setShowLoseModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Purely visual motion state (never mutates engine GameState)
  const [visualQueueIndex, setVisualQueueIndex] = useState(0);
  const [visualSlotGhosts, setVisualSlotGhosts] = useState<Record<number, VisualSlotGhost>>({});
  const [hiddenDockIds, setHiddenDockIds] = useState<Record<string, boolean>>({});
  const [launchingFx, setLaunchingFx] = useState<LaunchingSleighFx[]>([]);
  const [snowPuffs, setSnowPuffs] = useState<SnowPuffFx[]>([]);
  const [hoppingElves, setHoppingElves] = useState<HoppingElfFx[]>([]);
  const [departingFx, setDepartingFx] = useState<DepartingSleighFx[]>([]);
  const [sparkles, setSparkles] = useState<SparkleFx[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const gateRef = useRef<HTMLDivElement | null>(null);
  const lotRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const winReportedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const fxTimersRef = useRef<number[]>([]);
  const fxCounterRef = useRef(0);
  const lastWinDelayRef = useRef(500);

  const nextFxId = (prefix: string) => {
    fxCounterRef.current += 1;
    return `${prefix}-${fxCounterRef.current}`;
  };

  const clearFxTimers = useCallback(() => {
    fxTimersRef.current.forEach((id) => window.clearTimeout(id));
    fxTimersRef.current = [];
  }, []);

  const snapVisualsToState = useCallback(
    (target: GameState) => {
      clearFxTimers();
      setVisualQueueIndex(target.queueIndex);
      setVisualSlotGhosts({});
      setHiddenDockIds({});
      setLaunchingFx([]);
      setSnowPuffs([]);
      setHoppingElves([]);
      setDepartingFx([]);
      setSparkles([]);
    },
    [clearFxTimers]
  );

  // Reset completely when level changes
  useEffect(() => {
    const fresh = createGameState(level);
    setState(fresh);
    snapVisualsToState(fresh);
    setBlockedMap({});
    setVerifiedShuffle(null);
    setShowWinModal(false);
    setShowLoseModal(false);
    winReportedRef.current = false;
    setTutorialStep(showTutorial && level.levelNumber === 1 ? 0 : -1);
    return clearFxTimers;
  }, [level, showTutorial, snapVisualsToState, clearFxTimers]);

  // Verify in background whether a solver-confirmed colour shuffle exists.
  // Shuffle booster is ONLY shown when verified solvable.
  useEffect(() => {
    if (state.boosters.shuffleUsed || state.status !== 'playing' || state.sleighs.length < 2) {
      setVerifiedShuffle(null);
      return;
    }

    const distinctColors = new Set(state.sleighs.map((s) => s.color));
    if (distinctColors.size < 2) {
      setVerifiedShuffle(null);
      return;
    }

    let cancelled = false;
    const handle = window.setTimeout(() => {
      const seed =
        level.levelNumber * 1009 + state.queueIndex * 37 + state.sleighs.length * 13 + 7;
      const candidate = findSolvableShuffle(state, seed, 14, 2400);
      if (!cancelled) {
        setVerifiedShuffle(candidate);
      }
    }, 16);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [
    level.levelNumber,
    state.boosters.shuffleUsed,
    state.status,
    state.sleighs,
    state.queueIndex,
    state.dock,
    state.maxDockSlots,
  ]);

  // Handle win/lose modals politely after flight/boarding choreography completes
  useEffect(() => {
    if (state.status === 'won' && !winReportedRef.current) {
      winReportedRef.current = true;
      const earnedStars = computeStars(state.boostersUsedCount);
      onWin(level.levelNumber, earnedStars);

      const delay = Math.max(550, lastWinDelayRef.current);
      const t = window.setTimeout(() => {
        sound.win();
        try {
          void confetti({
            particleCount: 90,
            spread: 74,
            origin: { y: 0.6 },
            colors: ['#e33b4d', '#20a867', '#f4bc2e', '#ffffff', '#2b9cf2'],
          });
          window.setTimeout(() => {
            void confetti({
              particleCount: 55,
              angle: 60,
              spread: 56,
              origin: { x: 0.08, y: 0.65 },
              colors: ['#f4bc2e', '#e33b4d', '#ffffff'],
            });
            void confetti({
              particleCount: 55,
              angle: 120,
              spread: 56,
              origin: { x: 0.92, y: 0.65 },
              colors: ['#20a867', '#f4bc2e', '#ffffff'],
            });
          }, 220);
        } catch {
          // Canvas fallback no-op
        }
        setShowWinModal(true);
      }, delay);

      return () => window.clearTimeout(t);
    }

    if (state.status === 'lost') {
      sound.lose();
      const t = window.setTimeout(() => setShowLoseModal(true), 460);
      return () => window.clearTimeout(t);
    }
    setShowLoseModal(false);
  }, [state.status, state.boostersUsedCount, level.levelNumber, onWin]);

  const scheduleFx = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      fxTimersRef.current = fxTimersRef.current.filter((item) => item !== id);
      fn();
    }, ms);
    fxTimersRef.current.push(id);
  };

  function showToast(message: string) {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 1350);
  }

  function handleRetry() {
    sound.click();
    const fresh = createGameState(level);
    setState(fresh);
    snapVisualsToState(fresh);
    setBlockedMap({});
    setVerifiedShuffle(null);
    setShowWinModal(false);
    setShowLoseModal(false);
    winReportedRef.current = false;
  }

  function getRelativeCenter(el: Element | null, containerRect: DOMRect) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: r.left - containerRect.left + r.width / 2,
      y: r.top - containerRect.top + r.height / 2,
      w: r.width,
      h: r.height,
    };
  }

  function spawnSparkles(x: number, y: number) {
    const colors = ['#ffe47a', '#ffffff', '#ff8aa1', '#7ce3ff', '#6eeea8'];
    const burst: SparkleFx[] = Array.from({ length: 12 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 12 + (i % 2) * 0.22;
      const dist = 34 + (i % 3) * 18;
      return {
        fxId: nextFxId('sp'),
        x,
        y,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 14,
        delay: (i % 4) * 0.04,
        color: colors[i % colors.length],
        size: 6 + (i % 3) * 3,
      };
    });
    setSparkles((prev) => [...prev, ...burst]);
    scheduleFx(() => {
      const ids = new Set(burst.map((b) => b.fxId));
      setSparkles((prev) => prev.filter((s) => !ids.has(s.fxId)));
    }, 760);
  }

  function handleTapSleigh(sleighId: string, clickedRect: DOMRect | null) {
    if (state.status !== 'playing') return;
    const tappedSleigh = state.sleighs.find((s) => s.id === sleighId);
    if (!tappedSleigh) return;

    const next = tapSleigh(state, sleighId);

    if (next.lastMove?.result === 'blocked') {
      sound.blocked();
      setBlockedMap((prev) => ({ ...prev, [sleighId]: (prev[sleighId] ?? 0) + 1 }));
      showToast('Path blocked');
      return;
    }

    // Flush any prior in-flight visual animation so rapid taps stay 100% consistent
    snapVisualsToState(state);

    const events = next.lastMove?.boardEvents ?? [];
    const targetSlotIdx = (() => {
      const inDock = next.dock.findIndex((d) => d.sleigh?.id === sleighId);
      if (inDock !== -1) return inDock;
      const firstEmptyInPrev = state.dock.findIndex((d) => d.sleigh === null);
      if (firstEmptyInPrev !== -1) return firstEmptyInPrev;
      return events[0]?.dockIndex ?? 0;
    })();

    // Compute exact flight coordinates relative to the GameScreen stage
    const stageEl = stageRef.current;
    const stageRect = stageEl?.getBoundingClientRect();
    const lotRect = lotRef.current?.getBoundingClientRect();
    const slotCenter = stageRect
      ? getRelativeCenter(slotRefs.current[targetSlotIdx], stageRect)
      : null;
    const gateCenter = stageRect ? getRelativeCenter(gateRef.current, stageRect) : null;

    // 1. Update real game state immediately (pure engine unchanged!)
    setState(next);
    setVerifiedShuffle(null);
    sound.sleighLaunch();

    if (tutorialStep === 0) {
      setTutorialStep(1);
    }

    // 2. Build visual sleigh ghosts so newly docked & departing sleighs stay visible until animation finishes
    const initialGhosts: Record<number, VisualSlotGhost> = {};
    // Preserve previous docked sleighs at their pre-boarding boarded count if they receive events
    state.dock.forEach((slot, idx) => {
      if (slot.sleigh && events.some((e) => e.sleighId === slot.sleigh!.id)) {
        initialGhosts[idx] = {
          sleigh: { ...slot.sleigh },
          displayBoarded: slot.sleigh.boarded,
          pulseTick: 0,
        };
      }
    });
    // Hold the newly arrived sleigh inside its target stall starting at 0 boarded
    initialGhosts[targetSlotIdx] = {
      sleigh: { ...tappedSleigh, boarded: 0 },
      displayBoarded: 0,
      pulseTick: 0,
    };
    setVisualSlotGhosts(initialGhosts);
    setHiddenDockIds({ [sleighId]: true });

    const driveDurationMs = 400;

    // 3. Launch sleigh out along its arrow with snow trail, then into the wooden stall
    if (stageRect && clickedRect && slotCenter) {
      const startX = clickedRect.left - stageRect.left + clickedRect.width / 2;
      const startY = clickedRect.top - stageRect.top + clickedRect.height / 2;
      const lotLeft = (lotRect?.left ?? stageRect.left) - stageRect.left;
      const lotRight = (lotRect?.right ?? stageRect.right) - stageRect.left;
      const lotTop = (lotRect?.top ?? stageRect.top) - stageRect.top;
      const lotBottom = (lotRect?.bottom ?? stageRect.bottom) - stageRect.top;

      let exitX = startX;
      let exitY = startY;
      if (tappedSleigh.dir === 'right') exitX = lotRight + 22;
      else if (tappedSleigh.dir === 'left') exitX = lotLeft - 22;
      else if (tappedSleigh.dir === 'up') exitY = lotTop - 22;
      else exitY = lotBottom + 22;

      const fxId = nextFxId('launch');
      const size = Math.max(46, Math.min(58, clickedRect.width));
      setLaunchingFx([
        {
          fxId,
          sleighId,
          color: tappedSleigh.color,
          dir: tappedSleigh.dir,
          capacity: tappedSleigh.capacity,
          startX,
          startY,
          exitX,
          exitY,
          dockX: slotCenter.x,
          dockY: slotCenter.y,
          size,
        },
      ]);

      // Spawn puffy snow trail along the exit arrow path
      const puffs: SnowPuffFx[] = Array.from({ length: 5 }, (_, i) => {
        const t = (i + 0.5) / 5;
        return {
          fxId: nextFxId('puff'),
          x: startX + (exitX - startX) * t,
          y: startY + (exitY - startY) * t,
          dx: ((i % 2 === 0 ? 1 : -1) * 8) + (tappedSleigh.dir === 'left' ? 10 : tappedSleigh.dir === 'right' ? -10 : 0),
          dy: ((i % 2 === 0 ? -1 : 1) * 6) + (tappedSleigh.dir === 'up' ? 10 : tappedSleigh.dir === 'down' ? -10 : 0),
          delay: i * 0.035,
          size: 10 + (i % 3) * 4,
        };
      });
      setSnowPuffs(puffs);
      scheduleFx(() => {
        const puffIds = new Set(puffs.map((p) => p.fxId));
        setSnowPuffs((prev) => prev.filter((p) => !puffIds.has(p.fxId)));
      }, 620);

      scheduleFx(() => {
        setLaunchingFx((prev) => prev.filter((l) => l.fxId !== fxId));
        setHiddenDockIds((prev) => {
          const copy = { ...prev };
          delete copy[sleighId];
          return copy;
        });
      }, driveDurationMs);
    } else {
      scheduleFx(() => {
        setHiddenDockIds({});
      }, 60);
    }

    // 4. Stagger hopping elves one by one from the S-path gate into wooden dock stalls
    const baseDelay = driveDurationMs - 40;
    const stepMs = events.length > 6 ? 90 : 120;
    let maxEndMs = driveDurationMs + 120;

    if (events.length === 0) {
      scheduleFx(() => {
        setVisualSlotGhosts({});
        setVisualQueueIndex(next.queueIndex);
      }, driveDurationMs + 40);
      lastWinDelayRef.current = driveDurationMs + 150;
      return;
    }

    events.forEach((evt, idx) => {
      const startAt = baseDelay + idx * stepMs;
      const landAt = startAt + 170;
      maxEndMs = Math.max(maxEndMs, landAt + (evt.departed ? 560 : 80));

      scheduleFx(() => {
        // Advance visible elf queue so remaining elves shuffle forward smoothly
        setVisualQueueIndex((prev) => Math.max(prev, evt.elfIndex + 1));

        // Spawn hopping elf arc from S-path gate to wooden dock stall
        if (stageRect && gateCenter) {
          const destCenter = getRelativeCenter(slotRefs.current[evt.dockIndex], stageRect);
          if (destCenter) {
            const hopId = nextFxId('hop');
            const midX = (gateCenter.x + destCenter.x) / 2;
            const midY = Math.min(gateCenter.y, destCenter.y) - 34;
            setHoppingElves((prev) => [
              ...prev,
              {
                fxId: hopId,
                color: evt.elfColor,
                startX: gateCenter.x,
                startY: gateCenter.y,
                midX,
                midY,
                endX: destCenter.x,
                endY: destCenter.y,
              },
            ]);
            scheduleFx(() => {
              setHoppingElves((prev) => prev.filter((h) => h.fxId !== hopId));
            }, 220);
          }
        }
      }, startAt);

      scheduleFx(() => {
        if (evt.departed) {
          sound.sleighDepart();
          // Trigger skyward takeoff with golden & frosty sparkles!
          if (stageRect) {
            const destCenter = getRelativeCenter(slotRefs.current[evt.dockIndex], stageRect);
            if (destCenter) {
              const depId = nextFxId('dep');
              setDepartingFx((prev) => [
                ...prev,
                {
                  fxId: depId,
                  color: evt.elfColor,
                  startX: destCenter.x,
                  startY: destCenter.y,
                  size: Math.min(58, Math.max(46, destCenter.w - 4)),
                },
              ]);
              spawnSparkles(destCenter.x, destCenter.y - 10);
              scheduleFx(() => {
                setDepartingFx((prev) => prev.filter((d) => d.fxId !== depId));
              }, 700);
            }
          }
          setVisualSlotGhosts((prev) => {
            const copy = { ...prev };
            delete copy[evt.dockIndex];
            return copy;
          });
        } else {
          sound.elfBoard(idx);
          setVisualSlotGhosts((prev) => {
            const cur = prev[evt.dockIndex];
            if (!cur) return prev;
            return {
              ...prev,
              [evt.dockIndex]: {
                ...cur,
                displayBoarded: evt.boardedCount,
                pulseTick: cur.pulseTick + 1,
              },
            };
          });
        }
      }, landAt);
    });

    // Final safety sync after all hops finish
    scheduleFx(() => {
      setVisualQueueIndex(next.queueIndex);
      setVisualSlotGhosts({});
    }, baseDelay + events.length * stepMs + 260);

    lastWinDelayRef.current = maxEndMs;
  }

  function handleUndo() {
    if (state.boosters.undoUsed || state.history.length === 0) return;
    sound.booster();
    const next = applyUndo(state);
    setState(next);
    snapVisualsToState(next);
    setVerifiedShuffle(null);
    setShowLoseModal(false);
    showToast('Move undone');
  }

  function handleShuffle() {
    if (state.boosters.shuffleUsed || !verifiedShuffle) return;
    sound.booster();
    const next: GameState = {
      ...state,
      sleighs: verifiedShuffle,
      boosters: { ...state.boosters, shuffleUsed: true },
      boostersUsedCount: state.boostersUsedCount + 1,
      history: [
        ...state.history,
        {
          sleighs: state.sleighs.map((s) => ({ ...s })),
          dock: state.dock.map((d) => ({
            dockOrder: d.dockOrder,
            sleigh: d.sleigh ? { ...d.sleigh } : null,
          })),
          maxDockSlots: state.maxDockSlots,
          queueIndex: state.queueIndex,
          dockOrderCounter: state.dockOrderCounter,
        },
      ],
      lastMove: undefined,
    };
    setState(next);
    setVerifiedShuffle(null);
    showToast('Colours shuffled');
  }

  function handleExtraDock() {
    if (state.boosters.extraDockUsed || state.maxDockSlots >= 6) return;
    sound.booster();
    const next = applyExtraDock(state);
    setState(next);
    snapVisualsToState(next);
    setVerifiedShuffle(null);
    setShowLoseModal(false);
    showToast('Extra stall open');
  }

  function handleAdvanceTutorial() {
    sound.click();
    if (tutorialStep >= 2) {
      setTutorialStep(-1);
      onTutorialComplete();
    } else {
      setTutorialStep(tutorialStep + 1);
    }
  }

  function handleSkipTutorial() {
    sound.click();
    setTutorialStep(-1);
    onTutorialComplete();
  }

  // Visible S-path queue (up to 20 elves) driven by visualQueueIndex
  const visibleElfItems: QueuedElfItem[] = useMemo(() => {
    const start = Math.min(state.queue.length, visualQueueIndex);
    return state.queue.slice(start, start + 20).map((color, offset) => ({
      key: `elf-${start + offset}-${color}`,
      color,
      absIndex: start + offset,
    }));
  }, [state.queue, visualQueueIndex]);

  const visualRemainingElves = Math.max(0, state.queue.length - visualQueueIndex);
  const realRemainingElves = Math.max(0, state.queue.length - state.queueIndex);
  const frontElfColor = visibleElfItems[0]?.color ?? null;
  const potentialStars = computeStars(state.boostersUsedCount);

  const sleighByCoord = useMemo(() => {
    const map = new Map<string, Sleigh>();
    for (const s of state.sleighs) {
      map.set(`${s.row},${s.col}`, s);
    }
    return map;
  }, [state.sleighs]);

  const tutorialSleighId = useMemo(() => {
    if (tutorialStep !== 0) return null;
    const clear = state.sleighs.find((s) => canSleighExit(s, state.sleighs, state.gridSize));
    return clear?.id ?? null;
  }, [tutorialStep, state.sleighs, state.gridSize]);

  const gridIndices = useMemo(() => {
    const arr: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < level.gridSize; r++) {
      for (let c = 0; c < level.gridSize; c++) {
        arr.push({ row: r, col: c });
      }
    }
    return arr;
  }, [level.gridSize]);

  const showShuffleBooster = state.boosters.shuffleUsed || verifiedShuffle !== null;

  return (
    <div
      ref={stageRef}
      className={`screen game-screen ${level.isBlizzard ? 'game-blizzard' : ''}`}
    >
      {/* Top Bar */}
      <header className="game-header">
        <button
          type="button"
          className="icon-btn icon-btn-gloss"
          onClick={() => {
            sound.click();
            onBackToMap();
          }}
          aria-label="Back to roadmap"
        >
          <BackIcon size={20} />
        </button>

        <div className="game-header-info">
          <div className="game-level-row">
            <h1 className="game-title">Night {level.levelNumber}</h1>
            {level.isBlizzard && (
              <span className="blizzard-pill">
                <SnowflakeIcon size={11} /> Blizzard
              </span>
            )}
          </div>
          <div className="game-subtitle-row">
            <span>{level.templateName}</span>
            <span className="dot-sep" />
            <span className="star-potential" aria-label={`Up to ${potentialStars} stars`}>
              {[1, 2, 3].map((idx) => (
                <StarIcon key={idx} size={11} filled={idx <= potentialStars} />
              ))}
            </span>
          </div>
        </div>

        <div className="game-header-actions">
          <button
            type="button"
            className="icon-btn icon-btn-gloss"
            onClick={handleRetry}
            aria-label="Restart level"
          >
            <RetryIcon size={17} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-gloss"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <SoundOffIcon size={18} /> : <SoundOnIcon size={18} />}
          </button>
        </div>
      </header>

      {/* Wide S-Shaped Snowy Elf Trail */}
      <section
        className={`elf-trail-wrap ${tutorialStep === 1 ? 'tutorial-highlight' : ''}`}
        aria-label="Elf queue"
      >
        <ElfQueuePath
          elves={visibleElfItems}
          remainingCount={visualRemainingElves}
          gateRef={gateRef}
        />
      </section>

      {/* Wooden Dock Stalls */}
      <section
        className={`wooden-dock-section ${tutorialStep === 1 || tutorialStep === 2 ? 'tutorial-highlight' : ''}`}
        aria-label="Wooden sleigh dock stalls"
      >
        {/* Snow-capped timber roof overhang */}
        <div className="dock-roof" aria-hidden="true">
          <div className="dock-roof-snow" />
        </div>
        <div
          className="dock-stalls-grid"
          style={{
            gridTemplateColumns: `repeat(${state.maxDockSlots}, minmax(0, 1fr))`,
          }}
        >
          {state.dock.map((slot, idx) => {
            const ghost = visualSlotGhosts[idx];
            const displaySleigh = ghost ? ghost.sleigh : slot.sleigh;
            const displayBoarded = ghost
              ? ghost.displayBoarded
              : slot.sleigh?.boarded ?? 0;
            const isHidden = displaySleigh ? Boolean(hiddenDockIds[displaySleigh.id]) : false;

            return (
              <div
                key={`stall-${idx}`}
                ref={(el) => {
                  slotRefs.current[idx] = el;
                }}
                className={`wooden-stall ${idx === 5 ? 'wooden-stall-extra' : ''}`}
              >
                <span className="stall-lantern" aria-hidden="true" />
                <span className="stall-plate" aria-hidden="true">
                  {idx === 5 ? '★' : idx + 1}
                </span>
                {displaySleigh && (
                  <DockSleigh
                    key={displaySleigh.id}
                    sleigh={displaySleigh}
                    displayBoarded={displayBoarded}
                    isMatchedFront={frontElfColor === displaySleigh.color}
                    hopPulseTick={ghost?.pulseTick ?? 0}
                    hiddenDuringArrival={isHidden}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Toast message */}
      <div className="toast-anchor" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.div
              className="game-toast"
              initial={{ opacity: 0, y: 8, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.94 }}
              transition={{ duration: 0.16 }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Light Snowy Parking Lot with Candy-Cane Border, Pine Trees & Glowing Lights */}
      <section className="grid-stage" aria-label="Sleigh parking lot">
        <div ref={lotRef} className="candy-lot-outer">
          {/* Decorative corner evergreen pines */}
          <div className="lot-pine-pos lot-pine-tl" aria-hidden="true">
            <CornerPine />
          </div>
          <div className="lot-pine-pos lot-pine-tr" aria-hidden="true">
            <CornerPine flip />
          </div>
          <div className="lot-pine-pos lot-pine-bl" aria-hidden="true">
            <CornerPine flip />
          </div>
          <div className="lot-pine-pos lot-pine-br" aria-hidden="true">
            <CornerPine />
          </div>

          {/* Twinkling string lights */}
          <StringLights position="top" />
          <StringLights position="bottom" />

          {/* Candy-cane frame wrapping the bright powdery snow lot */}
          <div className="candy-frame">
            <div className="snow-lot-inner">
              <div
                className={`parking-grid grid-size-${level.gridSize}`}
                style={{
                  gridTemplateColumns: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                }}
              >
                {gridIndices.map(({ row, col }) => {
                  const key = `${row},${col}`;
                  const sleigh = sleighByCoord.get(key);
                  // Hide empty and unused grid squares so the bright snowy lot stays clean!
                  return (
                    <div key={key} className="grid-cell-open">
                      {sleigh && (
                        <GridSleigh
                          key={sleigh.id}
                          sleigh={sleigh}
                          blockedTick={blockedMap[sleigh.id] ?? 0}
                          tutorialPulse={sleigh.id === tutorialSleighId}
                          hiddenDuringLaunch={Boolean(hiddenDockIds[sleigh.id])}
                          onTap={handleTapSleigh}
                          gridSize={level.gridSize}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Tutorial Banner (Level 1) */}
      <AnimatePresence>
        {tutorialStep >= 0 && (
          <motion.div
            className="tutorial-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            role="status"
          >
            <div className="tutorial-body">
              <span className="tutorial-step-tag">Tip {tutorialStep + 1} / 3</span>
              <p>
                {tutorialStep === 0 &&
                  'Tap a sleigh with a clear arrow to drive it to a wooden stall.'}
                {tutorialStep === 1 &&
                  'Matching front elves hop down the snowy path into parked sleighs.'}
                {tutorialStep === 2 &&
                  'Full sleighs soar into the sky! Keep at least one stall free.'}
              </p>
            </div>
            <div className="tutorial-actions">
              <button
                type="button"
                className="tutorial-skip"
                onClick={handleSkipTutorial}
              >
                Skip
              </button>
              <button
                type="button"
                className="btn-3d btn-gold btn-xs"
                onClick={handleAdvanceTutorial}
              >
                {tutorialStep === 2 ? 'Got it' : 'Next'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Large Round Glossy Booster Orb Buttons */}
      <footer className="boosters-bar-round" aria-label="Boosters">
        <div className="booster-orb-wrap">
          <button
            type="button"
            className="booster-orb orb-blue"
            disabled={state.boosters.undoUsed || state.history.length === 0 || state.status !== 'playing'}
            onClick={handleUndo}
            aria-label="Undo move booster"
          >
            <UndoIcon size={24} />
            <span className="booster-orb-badge">{state.boosters.undoUsed ? '0' : '1'}</span>
          </button>
          <span className="booster-orb-label">Undo</span>
        </div>

        {showShuffleBooster && (
          <div className="booster-orb-wrap">
            <button
              type="button"
              className="booster-orb orb-purple"
              disabled={state.boosters.shuffleUsed || !verifiedShuffle || state.status !== 'playing'}
              onClick={handleShuffle}
              aria-label="Shuffle sleigh colours booster"
            >
              <ShuffleIcon size={24} />
              <span className="booster-orb-badge">{state.boosters.shuffleUsed ? '0' : '1'}</span>
            </button>
            <span className="booster-orb-label">Shuffle</span>
          </div>
        )}

        <div className="booster-orb-wrap">
          <button
            type="button"
            className="booster-orb orb-green"
            disabled={state.boosters.extraDockUsed || state.maxDockSlots >= 6 || state.status !== 'playing'}
            onClick={handleExtraDock}
            aria-label="Extra dock stall booster"
          >
            <ExtraDockIcon size={24} />
            <span className="booster-orb-badge">{state.boosters.extraDockUsed ? '0' : '1'}</span>
          </button>
          <span className="booster-orb-label">+1 Stall</span>
        </div>
      </footer>

      {/* ==================== FX OVERLAY (SNOW TRAIL, FLYING SLEIGHS, HOPPING ELVES, SKY TAKEOFF) ==================== */}
      <div className="fx-layer" aria-hidden="true">
        {snowPuffs.map((p) => (
          <motion.span
            key={p.fxId}
            className="snow-puff"
            style={{
              left: p.x - p.size / 2,
              top: p.y - p.size / 2,
              width: p.size,
              height: p.size,
            }}
            initial={{ opacity: 0.92, scale: 0.5, x: 0, y: 0 }}
            animate={{ opacity: 0, scale: 1.9, x: p.dx, y: p.dy }}
            transition={{ duration: 0.5, delay: p.delay, ease: 'easeOut' }}
          />
        ))}

        {launchingFx.map((fx) => (
          <motion.div
            key={fx.fxId}
            className="fx-actor"
            style={{
              width: fx.size,
              height: fx.size,
              marginLeft: -fx.size / 2,
              marginTop: -fx.size / 2,
            }}
            initial={{ x: fx.startX, y: fx.startY, scale: 1 }}
            animate={{
              x: [fx.startX, fx.exitX, fx.dockX],
              y: [fx.startY, fx.exitY, fx.dockY],
              scale: [1, 1.12, 0.94],
            }}
            transition={{
              duration: 0.4,
              times: [0, 0.42, 1],
              ease: 'easeInOut',
            }}
          >
            <TopDownSleighGraphic
              color={fx.color}
              dir={fx.dir}
              badgeValue={fx.capacity}
              showArrow
            />
          </motion.div>
        ))}

        {hoppingElves.map((h) => (
          <motion.div
            key={h.fxId}
            className="fx-actor"
            style={{ width: 28, height: 34, marginLeft: -14, marginTop: -17 }}
            initial={{ x: h.startX, y: h.startY, scale: 1 }}
            animate={{
              x: [h.startX, h.midX, h.endX],
              y: [h.startY, h.midY, h.endY],
              scale: [1.1, 1.25, 0.65],
            }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <ElfCharacterSvg color={h.color} size={26} />
          </motion.div>
        ))}

        {departingFx.map((d) => (
          <motion.div
            key={d.fxId}
            className="fx-actor"
            style={{
              width: d.size,
              height: d.size,
              marginLeft: -d.size / 2,
              marginTop: -d.size / 2,
            }}
            initial={{ x: d.startX, y: d.startY, scale: 1, rotate: 0, opacity: 1 }}
            animate={{
              x: d.startX + 48,
              y: -90,
              scale: 0.45,
              rotate: 18,
              opacity: 0,
            }}
            transition={{ duration: 0.62, ease: 'easeIn' }}
          >
            <TopDownSleighGraphic
              color={d.color}
              dir="up"
              badgeValue={0}
              showArrow={false}
              fillRatio={1}
            />
          </motion.div>
        ))}

        {sparkles.map((s) => (
          <motion.svg
            key={s.fxId}
            viewBox="0 0 16 16"
            className="fx-sparkle"
            style={{
              left: s.x - s.size / 2,
              top: s.y - s.size / 2,
              width: s.size,
              height: s.size,
            }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
            animate={{ x: s.dx, y: s.dy, scale: [0, 1.35, 0], opacity: [1, 1, 0], rotate: 90 }}
            transition={{ duration: 0.65, delay: s.delay, ease: 'easeOut' }}
          >
            <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" fill={s.color} />
          </motion.svg>
        ))}
      </div>

      {/* Win & Lose Modals */}
      <WinModal
        open={showWinModal}
        levelNumber={level.levelNumber}
        isBlizzard={level.isBlizzard}
        stars={computeStars(state.boostersUsedCount)}
        boostersUsedCount={state.boostersUsedCount}
        hasNext={level.levelNumber < 100}
        onNext={() => {
          sound.click();
          onNextLevel();
        }}
        onRetry={handleRetry}
        onMap={() => {
          sound.click();
          onBackToMap();
        }}
      />

      <LoseModal
        open={showLoseModal}
        levelNumber={level.levelNumber}
        remainingElves={realRemainingElves}
        canRescueUndo={!state.boosters.undoUsed && state.history.length > 0}
        canRescueDock={!state.boosters.extraDockUsed && state.maxDockSlots < 6}
        onRescueUndo={handleUndo}
        onRescueDock={handleExtraDock}
        onRetry={handleRetry}
        onMap={() => {
          sound.click();
          onBackToMap();
        }}
      />
    </div>
  );
}
