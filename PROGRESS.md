# PROGRESS.md — Loftin Development Tracker

> **Agent Instruction:** Update this file after completing each phase or resolving a major issue.

## Current Status
- **Active Phase:** Post-MVP Features & UX Polish (Complete — Ready for Review)
- **Last Verified Build:** 2026-12-23 — `npx tsc -b` (0 errors), `npx vitest run` (13/13 passed), `npm run build` (clean, 0 warnings)

---

## Phase Checklist

### Phase 1: Scaffold, Store & 3D Sandbox
- [x] Initialize Vite + React + TypeScript + Tailwind + R3F + Zustand
- [x] Create `storage.ts`, `useRoomStore.ts`, `useUserStore.ts`
- [x] Build `Scene.tsx`, `CameraRig.tsx`, `Room.tsx`, `Character.tsx`
- [x] Add `timeOfDay.ts`, window, and clock-driven sky
- [x] Add `TopBar.tsx` with 3-camera switcher & coin badge
- [x] Verify `npx tsc -b` & `npm run build`

### Phase 2: Study Engine, Character States & Responsive HUD
- [x] Implement `useSessionStore.ts`, `coinCalculator.ts`, `studyAnalytics.ts`
- [x] Build `TimerWidget.tsx` (Pomodoro, Flowtime, Feynman, Active Recall)
- [x] Connect Character state animations & Focus Lock
- [x] Build `TaskDrawer.tsx`, `ReflectionModal.tsx`, `StudyProfileModal.tsx`
- [x] Verify split-screen HUD (`< 600px`) & build

### Phase 3: Grid Placement, Shop & 15-Item Catalog
- [x] Create `catalog.ts` & `gridUtils.ts` (8x8 collision + No-Block Zone)
- [x] Build 15 procedural meshes in `FurnitureItem.tsx`
- [x] Build `ShopModal.tsx` & interactive `topdown` Edit Room mode
- [x] Verify persistence across reload & build

### Phase 4: Performance Optimization & Ambient Sound
- [x] Implement Adaptive FPS & Page Visibility API auto-pause
- [x] Build `SoundMixer.tsx` (Web Audio API procedural ambient sounds)
- [x] Add atmosphere lock selector & final UI polish
- [x] Final `npx tsc -b`, `npx vitest run` & `npm run build` check

---

## Technical Decisions & Notes
- *2026-12-23:* Completed cozy lofi diorama **Design Overhaul** on branch `feat/design-overhaul`: upgraded `Room.tsx` & `Character.tsx` with `@react-three/drei` `RoundedBox` & capsule silhouettes, added pleated window curtains, two-tone wainscoting + dado rail, upper-left floating wall shelf, window sill succulent, glowing open laptop, volumetric warm desk lamp light cone, angled window sunbeam, floating dust motes, 3-stop atmospheric sky shader + `hemisphereLight` bounce fill, closer hero diorama `CameraRig` with subtle pointer parallax, and 24-tick radial `TimerWidget` dial + frosted glass `TopBar`.
- *2026-12-23:* Completed client-side **Post-MVP & UX Polish** on branch `feat/post-mvp-polish` with atomic Conventional Commits:
  - **Weather System:** `WeatherEffects.tsx` (InstancedMesh rain, snowfall, and sakura petals strictly outside the room & through the window) + matching procedural Web Audio weather channels (`snow` winter wind, `petals` sakura breeze) in `SoundMixer.tsx`.
  - **Pixel Mode:** Low-res 3D canvas (`dpr: 0.28`, `antialias: false`) with CSS nearest-neighbor upscaling (`image-rendering: pixelated`) while keeping React HUD razor-sharp; sold in Shop and toggleable in `ShopModal` & `SoundMixer`.
  - **Reactive Pets:** `Pet.tsx` (Mochi the Cat & Kuro the Shiba) resting on a cushion; sleeps during focus, wakes on break/idle, celebrates on session completion.
  - **UX Polish:** Procedural Web Audio completion chime (`soundEffects.ts`), floating toast notifications, global `1`/`2`/`3` camera shortcuts, `Escape` & backdrop-click modal dismiss.
  - **Deferred (requires backend / packaging):** Real-money coins & Item of the Month (strictly blocked from client-side per `DESIGN.md` Section 13), Supabase/Steam Cloud sync, custom Blender Draco `.glb` swaps, and Tauri/Electron wrapping.
- *2026-12-23:* Completed Phase 4 (MVP complete) on branch `feat/phase-4-perf-audio` with atomic Conventional Commits. Added `FrameLoopController` in `Scene.tsx` (`frameloop="demand"` at 60 FPS Idle/Edit, 28 FPS Lock In/Battery Saver, auto-paused on `visibilityState === 'hidden'`), procedural Web Audio API `SoundMixer.tsx` (Rain, Brown Noise, White Noise + Battery Saver toggle), subtle modal/drawer entrance transitions, refined `Auto · <Time>` atmosphere selector, and Vite 8 Rolldown `three-vendor` chunk splitting (`index` 331 kB / `three-vendor` 928 kB, 0 build warnings).
- *2026-12-23:* **Next Step:** Final review on `http://localhost:5173/`, then merge feature branches into `main` or begin post-MVP features (weather, pixel mode, pets, Tauri/Electron packaging).
- *2026-12-23:* Completed Phase 3 on branch `feat/phase-3-shop-grid` with atomic Conventional Commits. Added 15-item `catalog.ts`, `gridUtils.ts` (8x8 bounds, 90/270 footprint swap, surface/wall slot snapping, No-Block Zone `(3,2)` & default desk/chair reservation), Vitest suite `gridUtils.test.ts` (`13/13` total passing), procedural meshes for all 15 items in `FurnitureItem.tsx`, automatic Ergonomic Chair swap via `equippedChairId`, `ShopModal.tsx`, and interactive `topdown` Edit Room mode (hover preview, click-to-place, move, remove, `R` key rotate).
- *2026-12-23:* **Next Step:** User review of Phase 3 on local dev server (`http://localhost:5173/`), then start Phase 4 (Adaptive FPS, Page Visibility API pause, Web Audio API `SoundMixer.tsx`, Battery Saver toggle, `three` vendor chunk split, and final polish).
- *2026-12-23:* Completed Phase 2 on branch `feat/phase-2-study-engine` with atomic Conventional Commits. Implemented `coinCalculator.ts`, `studyAnalytics.ts`, `useSessionStore.ts` (persisted active session restored from `Date.now()`), `TimerWidget.tsx` (Pomodoro 25/5 & 50/10, Flowtime count-up + 20% break, Feynman, Active Recall with auto-opening 5m Blurting Pad), `TaskDrawer.tsx`, `ReflectionModal.tsx`, `StudyProfileModal.tsx`, Focus Lock enforcement in `TopBar.tsx`, and `Character` state machine (`Idle_Stand` -> `Walk` -> `Sit_Focus` -> `Sit_Break` -> `Celebrate`) + camera auto-switching in `App.tsx`. Added Vitest unit tests (`7/7` passing).
- *2026-12-23:* **Next Step:** User review of Phase 2 on local dev server, then start Phase 3 (`catalog.ts`, `gridUtils.ts`, 15 procedural meshes in `FurnitureItem.tsx`, `ShopModal.tsx`, interactive `topdown` Edit Room mode, and Vitest tests for `gridUtils`).
- *2026-12-23:* Completed Phase 1 on branch `feat/phase-1-sandbox` using atomic Conventional Commits. Normalized documentation from `loftin-vibe-coding-docs-v6/` to project root and initialized git on `main`.
- *2026-12-23:* Pinned stack to `vite@8.4.5`, `react@~19.3.1`, `three@~0.187.0`, `@types/three@~0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`, `zustand@5.1.1`, `tailwindcss@4.3.5`, `typescript@~5.9.3`, `vitest@5.1.2`. Added `src/vite-env.d.ts` for CSS module typing under `noUncheckedSideEffectImports`.
- *2026-12-23:* Built 8×8 diorama floor with backface-culled walls, true 4-segment back wall window cutout (grid X 2..5), default desk at `(3,0)-(4,0)` with notebook and time-reactive lamp, default chair at `(3,1)`, stylized procedural low-poly character, smooth exponential-damped 3-preset `CameraRig` with narrow-viewport scaling (`< 600px`), clock-driven gradient sky (`skyMaterial`, shared `starMaterial`/`cloudMaterial`), and responsive glassmorphism `TopBar` with Atmosphere lock selector. Note: Vite emits the expected `> 500 kB` chunk warning for the monolithic Three.js bundle; Phase 4 splits `three` into a vendor chunk per `HANDOFF.md`.
- *2026-12-23:* **Next Step:** User review of Phase 1 (`npm run dev` to visually inspect cameras, lighting, window, and `< 600px` HUD), then start Phase 2 (`useSessionStore.ts`, `coinCalculator.ts`, `studyAnalytics.ts`, `TimerWidget.tsx`, character state wiring, Focus Lock, `TaskDrawer`, `ReflectionModal`, `StudyProfileModal`, Vitest tests).
- *2026-12-22:* Updated `AGENTS.md` commit protocol from 1 commit/phase to atomic Conventional Commits per completed file/component/sub-task.
- *2026-12-22:* Docs revised: versions pinned, store schemas, session/coin rules, default layout and slots added. Type check is `tsc -b`.
- *2026-12-22:* Locked product name as **Loftin** and stack as Vite + React SPA (no SSR) for future Tauri/Electron Steam packaging.
