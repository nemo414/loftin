# HANDOFF.md — Loftin Phased Execution Blueprint

## 1. Target Folder Structure
```text
src/
├── components/
│   ├── canvas/
│   │   ├── Scene.tsx             # R3F Canvas, Lighting, Adaptive FPS, Visibility pause
│   │   ├── CameraRig.tsx         # Smooth lerp between isometric, topdown, lockin
│   │   ├── Room.tsx              # 8x8 floor grid, 2 walls (backface culling), No-Block Zone
│   │   ├── Character.tsx         # Procedural low-poly avatar + state animations
│   │   └── FurnitureItem.tsx     # Procedural 3D mesh renderer by item_id (GLB-ready)
│   └── hud/
│       ├── TopBar.tsx            # Coin balance, Camera switcher, Shop/Profile/Edit triggers
│       ├── TimerWidget.tsx       # Floating pill: Method selector, Timer, Start/Stop Lock In
│       ├── TaskDrawer.tsx        # Collapsible daily to-do list
│       ├── ReflectionModal.tsx   # Feynman Explain / Blurting Pad + Focus Rating (1-5)
│       ├── ShopModal.tsx         # 15-item catalog, buy & place flow
│       ├── StudyProfileModal.tsx # Method effectiveness analytics
│       └── SoundMixer.tsx        # Ambient sound toggles + Battery Saver toggle
├── types/
│   └── loftin.ts                 # Types from DATA_CONTRACT.md
├── data/
│   └── catalog.ts                # 15 MVP items definition
├── services/
│   └── storage.ts                # Storage adapter (localStorage -> future Supabase/Steam)
├── store/
│   ├── useRoomStore.ts           # CameraMode, EditMode, placed items, grid validation
│   ├── useSessionStore.ts        # Active method, timer state, tasks, session logs
│   └── useUserStore.ts           # Coins, owned item IDs, preferences (batterySaver, atmosphereLock, focusCamera)
├── lib/
│   ├── coinCalculator.ts         # Anti-spam coin formula
│   ├── gridUtils.ts              # 8x8 collision, footprint rotation, No-Block Zone check
│   └── studyAnalytics.ts         # Study Profile scoring logic
├── App.tsx
└── main.tsx
```

---

## 2. Phased Execution Plan

### Phase 1: Scaffold, Store & 3D Sandbox
- Initialize Vite + React + TypeScript + Tailwind CSS + R3F (`three`, `@react-three/fiber`, `@react-three/drei`) + `zustand` + `lucide-react`.
- Create `src/types/loftin.ts`, `src/services/storage.ts`, `src/store/useRoomStore.ts`, and `src/store/useUserStore.ts`.
- Build `Scene.tsx`, `CameraRig.tsx`, `Room.tsx` (8x8 floor + 2 walls with backface culling + default desk & chair at the cells in DATA_CONTRACT.md), and `Character.tsx` (stylized low-poly procedural avatar).
- Add `src/lib/timeOfDay.ts`, a wide window on the back wall behind the desk, and a sky background that follows the device clock (with lock option).
- Add a clean `TopBar.tsx` with camera switcher buttons (`Isometric`, `Top-Down`, `Lock In`) and coin badge.
- **Verification Gate:** `npx tsc -b` & `npm run build` pass; all 3 camera transitions lerp smoothly.

### Phase 2: Study Engine, Character States & Responsive HUD
- Implement `src/store/useSessionStore.ts`, `src/lib/coinCalculator.ts`, and `src/lib/studyAnalytics.ts`.
- Build `TimerWidget.tsx` supporting Pomodoro (`25/5`, `50/10`), Flowtime, Feynman, and Active Recall using `Date.now()` timestamp deltas.
- Wire session lifecycle to `CameraRig` (auto-switch to `lockin`), `Character` animations (`Idle_Stand` -> `Walk` -> `Sit_Focus` -> `Sit_Break` -> `Celebrate`), and **Focus Lock** (disable Shop & Edit Room while active).
- Build `TaskDrawer.tsx`, `ReflectionModal.tsx` (Feynman >= 50 chars / Blurting pad + 1-5 focus rating), and `StudyProfileModal.tsx`.
- Implement split-screen responsive HUD (`< 600px` compact layout).
- Add Vitest tests for `coinCalculator` and `studyAnalytics`; restore an active session after reload.
- **Verification Gate:** `npx vitest run` passes; reload mid-session keeps the timer; complete a full session flow, verify coins & Study Profile update, verify HUD at `450px` width.

### Phase 3: Grid Placement, Shop & 15-Item Catalog
- Create `src/data/catalog.ts` and `src/lib/gridUtils.ts` (collision detection, footprint rotation, No-Block Zone enforcement).
- Build procedural low-poly meshes for all 15 items in `FurnitureItem.tsx`.
- Build `ShopModal.tsx` (purchase items with coins, inspect owned inventory).
- Implement interactive **Edit Room** mode: auto-switches to `topdown`, displays 8x8 grid overlay + red No-Block Zone indicator, supports click-to-place, move, remove, and rotate (`R` key or button).
- Add Vitest tests for `gridUtils` (bounds, rotation, collision, reserved cells).
- **Verification Gate:** Buy an item, place & rotate it on the grid, reload the browser, and confirm persistence with zero clipping.

### Phase 4: Performance Optimization & Ambient Sound
- Implement Adaptive FPS (`60 FPS` in Edit/Idle, `24-30 FPS` in Lock In or Battery Saver) and Page Visibility API rendering pause in `Scene.tsx`.
- Build `SoundMixer.tsx` using Web Audio API procedural generators (Rain, Brown Noise, White Noise) with individual volume sliders and a Battery Saver toggle.
- Final UI polish: atmosphere lock selector (Auto + 4 times of day) and smooth modal transitions.
- **Verification Gate:** `npx tsc -b`, `npx vitest run` & `npm run build` pass with no errors. Split `three` into a vendor chunk; a size warning for that chunk alone may be silenced via `chunkSizeWarningLimit`.
