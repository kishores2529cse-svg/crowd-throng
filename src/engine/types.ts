export type ColorId =
  | 'red'
  | 'green'
  | 'gold'
  | 'blue'
  | 'purple'
  | 'orange'
  | 'teal'
  | 'pink';

export type SymbolId =
  | 'heart'
  | 'triangle'
  | 'star'
  | 'diamond'
  | 'hex'
  | 'circle'
  | 'square'
  | 'moon';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type Capacity = 4 | 6 | 8;

export type ArrowPattern =
  | 'radialOut'
  | 'radialIn'
  | 'spiralCW'
  | 'spiralCCW'
  | 'banded'
  | 'mixed';

export interface Sleigh {
  id: string;
  row: number;
  col: number;
  dir: Direction;
  color: ColorId;
  capacity: Capacity;
  /** Number of elves already boarded (only > 0 while docked). */
  boarded: number;
}

export interface DockSlot {
  /** Sleigh currently parked in this slot, or null if empty. */
  sleigh: Sleigh | null;
  /** Monotonic arrival order for earliest-docked tie-breaking. */
  dockOrder: number;
}

export interface BoosterState {
  undoUsed: boolean;
  shuffleUsed: boolean;
  extraDockUsed: boolean;
}

export interface GameSnapshot {
  sleighs: Sleigh[];
  dock: DockSlot[];
  maxDockSlots: number;
  queueIndex: number;
  dockOrderCounter: number;
}

export interface BoardEvent {
  elfColor: ColorId;
  sleighId: string;
  dockIndex: number;
  boardedCount: number;
  capacity: Capacity;
  departed: boolean;
  elfIndex: number;
}

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GameState {
  levelNumber: number;
  gridSize: number;
  /** Active cells forming the level silhouette mask. */
  maskCells: Array<{ row: number; col: number }>;
  sleighs: Sleigh[];
  dock: DockSlot[];
  maxDockSlots: number;
  queue: ColorId[];
  queueIndex: number;
  dockOrderCounter: number;
  status: GameStatus;
  boosters: BoosterState;
  boostersUsedCount: number;
  history: GameSnapshot[];
  lastMove?: {
    sleighId: string;
    result: 'docked' | 'blocked';
    boardEvents: BoardEvent[];
  };
}

export interface LevelDefinition {
  levelNumber: number;
  gridSize: number;
  isBlizzard: boolean;
  zoneIndex: number; // 0..9
  zoneName: string;
  templateId: string;
  templateName: string;
  rotation: 0 | 90 | 180 | 270;
  mirrored: boolean;
  arrowPattern: ArrowPattern;
  colorCount: number;
  dockWindowK: number;
  maskCells: Array<{ row: number; col: number }>;
  sleighs: Sleigh[];
  queue: ColorId[];
  /** Valid sequence of sleigh IDs to tap from the initial state (reverse placement order). */
  solution: string[];
  /** Canonical sorted occupied-cell signature for uniqueness checks. */
  layoutSignature: string;
}

export interface ZoneInfo {
  index: number;
  name: string;
  subtitle: string;
  startLevel: number;
  endLevel: number;
  accent: string;
  skyTop: string;
  skyBottom: string;
  badgeIcon: string;
}

export interface SavedProgress {
  highestUnlocked: number;
  /** Map of levelNumber (string key) -> best stars (1..3). */
  stars: Record<string, number>;
  muted: boolean;
  tutorialSeen: boolean;
}
