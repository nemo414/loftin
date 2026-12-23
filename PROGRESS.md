# PROGRESS.md — Loftin Development Tracker

> **Agent Instruction:** Update this file after completing each phase or resolving a major issue.

## Current Status
- **Active Phase:** Phase 1 — Scaffold, Store & 3D Sandbox (Not Started)
- **Last Verified Build:** None yet

---

## Phase Checklist

### Phase 1: Scaffold, Store & 3D Sandbox
- [ ] Initialize Vite + React + TypeScript + Tailwind + R3F + Zustand
- [ ] Create `storage.ts`, `useRoomStore.ts`, `useUserStore.ts`
- [ ] Build `Scene.tsx`, `CameraRig.tsx`, `Room.tsx`, `Character.tsx`
- [ ] Add `timeOfDay.ts`, window, and clock-driven sky
- [ ] Add `TopBar.tsx` with 3-camera switcher & coin badge
- [ ] Verify `npx tsc -b` & `npm run build`

### Phase 2: Study Engine, Character States & Responsive HUD
- [ ] Implement `useSessionStore.ts`, `coinCalculator.ts`, `studyAnalytics.ts`
- [ ] Build `TimerWidget.tsx` (Pomodoro, Flowtime, Feynman, Active Recall)
- [ ] Connect Character state animations & Focus Lock
- [ ] Build `TaskDrawer.tsx`, `ReflectionModal.tsx`, `StudyProfileModal.tsx`
- [ ] Verify split-screen HUD (`< 600px`) & build

### Phase 3: Grid Placement, Shop & 15-Item Catalog
- [ ] Create `catalog.ts` & `gridUtils.ts` (8x8 collision + No-Block Zone)
- [ ] Build 15 procedural meshes in `FurnitureItem.tsx`
- [ ] Build `ShopModal.tsx` & interactive `topdown` Edit Room mode
- [ ] Verify persistence across reload & build

### Phase 4: Performance Optimization & Ambient Sound
- [ ] Implement Adaptive FPS & Page Visibility API auto-pause
- [ ] Build `SoundMixer.tsx` (Web Audio API procedural ambient sounds)
- [ ] Add atmosphere lock selector & final UI polish
- [ ] Final `npx tsc -b`, `npx vitest run` & `npm run build` check

---

## Technical Decisions & Notes
- *2026-12-22:* Updated `AGENTS.md` commit protocol from 1 commit/phase to atomic Conventional Commits per completed file/component/sub-task.
- *2026-12-22:* Docs revised: versions pinned, store schemas, session/coin rules, default layout and slots added. Type check is `tsc -b`.
- *2026-12-22:* Locked product name as **Loftin** and stack as Vite + React SPA (no SSR) for future Tauri/Electron Steam packaging.
