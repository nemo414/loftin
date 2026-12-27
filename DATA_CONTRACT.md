# DATA_CONTRACT.md — Loftin State, Types & Grid Math

All stores and components must strictly adhere to these TypeScript interfaces.

## 1. Core Types (`src/types/loftin.ts`)
```ts
export type CameraMode = 'isometric' | 'topdown' | 'lockin';
export type CharacterState = 'Idle_Stand' | 'Walk' | 'Sit_Focus' | 'Sit_Break' | 'Celebrate';
export type StudyMethod =
  | 'pomodoro'
  | 'flowtime'
  | 'feynman'
  | 'active_recall'
  | 'interleaving'
  | 'sq3r'
  | 'spaced_repetition';
export type StudyMethodGroupId = 'focus_time' | 'comprehension_memory' | 'reading_practice';
export type Sq3rStep = 'survey' | 'question' | 'read' | 'recite' | 'review';
export type ItemLayer = 'flooring' | 'main' | 'surface' | 'wall';
export type RotationDeg = 0 | 90 | 180 | 270;
export type TimeOfDay = 'morning' | 'noon' | 'afternoon' | 'night';
export type StarterRoomTier = 0 | 1 | 2;

export interface CatalogItem {
  id: string;
  name: string;
  layer: ItemLayer;
  price: number;
  footprint: [number, number]; // [width, depth] in grid units (1x1 for surface/wall)
  color: string;               // Primary procedural color hex
  modelUrl?: string;           // Optional future .glb path
}

export interface PlacedItem {
  instanceId: string;
  itemId: string;
  layer: ItemLayer;
  gridX?: number;              // flooring/main only: smallest X cell AFTER rotation
  gridZ?: number;              // flooring/main only: smallest Z cell AFTER rotation
  slotId?: string;             // For 'surface' or 'wall' snap points
  rotation: RotationDeg;
}

export interface TaskItem {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: number;
  completedAt?: number;
  rewardedAt?: number;         // set once the coin bonus is paid
}

export interface StudySessionLog {
  id: string;
  method: StudyMethod;
  durationMinutes: number;
  completedFullCycle: boolean;
  focusRating: 1 | 2 | 3 | 4 | 5;
  reflectionNote?: string;
  coinsEarned: number;
  completedAt: number;
}
```

## 2. 8x8 Grid Coordinate Math (`src/lib/gridUtils.ts`)
- **Grid Dimensions:** `GRID_SIZE = 8`, `CELL_SIZE = 0.5` (Total room floor = `4m x 4m`).
- **Grid-to-World Conversion:**
  ```ts
  // Maps grid (0..7, 0..7) to centered world coordinates (-1.75..+1.75)
  export function gridToWorld(gridX: number, gridZ: number): [number, number] {
    const offset = (8 * 0.5) / 2 - 0.25; // 1.75
    return [gridX * 0.5 - offset, gridZ * 0.5 - offset];
  }
  ```
- **Orientation:** back wall at `gridZ = 0`, left wall at `gridX = 0`. Isometric camera looks from +X/+Z.
- **Default furniture (not in `placedItems`, not removable):** desk 2x1 at `(3,0)-(4,0)`, chair at `(3,1)` facing the back wall. These cells are reserved for the `main` layer.
- **Footprint:** rotation 90/270 swaps width and depth. All cells must stay within 0..7. World center = `gridToWorld(x, z) + ((w-1)*0.25, (d-1)*0.25)`.
- **Ergonomic chair:** not placed on the grid; once bought it replaces the default chair mesh (`equippedChairId`).
- **Surface slots (desk):** `desk_mat`, `desk_back_center` (monitor), `desk_back_left`, `desk_back_right`, `desk_front_left`, `desk_front_right`. `prop_deskmat` uses only `desk_mat`; `prop_monitor_uw` only `desk_back_center`.
- **Wall slots:** `wall_back_left`, `wall_back_right`, `wall_left_center`, mounted at y >= 1.6. Back slots sit beside the window (grid X 0-1 and 6-7). `main` furniture stays below 1.5.
- **No-Block Zone:** Cell `{ gridX: 3, gridZ: 2 }` (directly in front of the default study chair) is permanently reserved. `canPlaceItem()` must return `false` if any cell of a `main` layer footprint overlaps it.
- **Collision Rules:**
  - `flooring` items only collide with other `flooring` items.
  - `main` items collide with other `main` items and the No-Block Zone.
  - `surface` and `wall` items snap to predefined `slotId`s (1 item per slot).

## 3. Offline-First Storage Adapter (`src/services/storage.ts`)
```ts
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
```
Default implementation wraps `window.localStorage` with `try/catch` safety. Zustand `persist` uses this adapter under keys:
- `loftin-user-v1` (coins, ownedItemIds, equippedChairId, atmosphereLock, focusCamera, batterySaver, renderStyle, notificationsEnabled, dailyGoalMinutes)
- `loftin-room-v1` (placedItems)
- `loftin-session-v1` (active, tasks, sessionLogs, reviewTopics)

Cloud sync (`src/services/cloudSync.ts`, `supabase/schema.sql`) mirrors `reviewTopics` into `public.review_topics` with RLS per `user_id` and offline retry via `loftin-sync-queue-v1`.

## 4. Store Schemas
```ts
export type SessionPhase = 'idle' | 'focus' | 'reflection' | 'break';

export interface InterleavingState {
  topics: string[];           // 2-3 distinct topics
  currentIndex: number;       // index into topics
  blockMs: number;            // duration per topic block (default 25 min)
  blockStartedAt: number;     // Date.now() when current block began
  completedBlocks: number;    // count of finished blocks
  awaitingSwitch: boolean;    // true when block ended and soft prompt awaits switch
}

export interface Sq3rState {
  step: Sq3rStep;
  surveyMs: number;                 // 2-3 min (default 3 min)
  readMs: number;                   // main reading timer (default 25 min)
  stepStartedAt: number;            // Date.now() when current step began
  questions: string[];              // 1-3 key questions
  reciteSummary: string;            // summary in user's own words
  reviewedQuestionIndices: number[];
}

export interface SpacedReviewTopic {
  id: string;
  title: string;
  stageIndex: number;               // 0->Day1, 1->Day3, 2->Day7, 3->Day14, 4->Mastered
  nextReviewAt: number | null;      // local start-of-day ms, null when mastered
  lastReviewedAt?: number;
  createdAt: number;
  completedReviews: number;
}

export interface StartSessionOptions {
  interleaving?: {
    topics: string[];
    blockMs: number;
  };
  sq3r?: {
    surveyMs: number;
    readMs: number;
  };
  reviewTopicId?: string;
  reviewTopicTitle?: string;
}

export interface ActiveSession {
  method: StudyMethod;
  phase: SessionPhase;
  startedAt: number;           // start of the current phase
  focusMs: number;             // planned focus length; 0 for flowtime
  breakMs: number;             // 0 until known (flowtime)
  interleaving?: InterleavingState;
  sq3r?: Sq3rState;
  reviewTopicId?: string;
  reviewTopicTitle?: string;
}

export interface UserStore {
  coins: number;               // starts at 50
  ownedItemIds: string[];
  equippedChairId: string | null;
  atmosphereLock: TimeOfDay | null;   // null = follow device clock
  focusCamera: CameraMode;            // default 'lockin'
  batterySaver: boolean;
  notificationsEnabled: boolean;
  dailyGoalMinutes: number;           // default 60, clamped 15..480
  unlockedRooms: RoomThemeId[];
  starterRoomTier: StarterRoomTier;
  renderStyle: 'flat3d' | 'pixel';    // MVP ships 'flat3d' only
  addCoins(amount: number): void;
  buyItem(itemId: string): boolean;   // false if owned or too poor
  setAtmosphereLock(time: TimeOfDay | null): void;
  setFocusCamera(mode: CameraMode): void;
  toggleBatterySaver(): void;
  setNotificationsEnabled(enabled: boolean): void;
  setDailyGoalMinutes(minutes: number): void;
  unlockRoom(roomId: RoomThemeId, roomLevel: RoomLevel): boolean;
  expandStarterRoom(roomLevel: RoomLevel): boolean;
}

export interface RoomStore {
  cameraMode: CameraMode;      // not persisted
  isEditMode: boolean;         // not persisted
  placedItems: PlacedItem[];
  setCameraMode(mode: CameraMode): void;
  setEditMode(on: boolean): void;
  placeItem(item: PlacedItem): boolean;
  moveItem(instanceId: string, gridX: number, gridZ: number): boolean;
  rotateItem(instanceId: string): boolean;
  removeItem(instanceId: string): void;
}

export interface SessionStore {
  active: ActiveSession | null; // persisted, restored from Date.now()
  tasks: TaskItem[];
  sessionLogs: StudySessionLog[];
  reviewTopics: SpacedReviewTopic[];
  startSession(
    method: StudyMethod,
    focusMs: number,
    breakMs: number,
    options?: StartSessionOptions,
  ): void;
  finishFocus(): void;
  submitReflection(rating: StudySessionLog['focusRating'], note?: string): void;
  abortSession(): void;
  markInterleavingBlockReady(): void;
  advanceInterleavingTopic(): void;
  setSq3rStep(step: Sq3rStep): void;
  updateSq3rQuestions(questions: string[]): void;
  updateSq3rReciteSummary(summary: string): void;
  toggleSq3rReviewedQuestion(index: number): void;
  addReviewTopic(title: string): SpacedReviewTopic | null;
  completeReviewTopic(id: string): void;
  removeReviewTopic(id: string): void;
  addTask(title: string): void;
  toggleTask(id: string): void;
  removeTask(id: string): void;
}
// Derived: isLockingIn = active?.phase === 'focus' || active?.phase === 'reflection'
```
