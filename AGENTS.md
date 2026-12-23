# AGENTS.md — AI Coding Agent Guardrails for Loftin

You are building **Loftin**, a lightweight, offline-first 3D isometric study companion web app (Steam-ready via Tauri/Electron). Follow every rule below without exception.

## 1. Tech Stack Lock (Non-Negotiable)
- **Framework:** Vite 8 + React 19 (`>=19 <19.4`) + TypeScript (`strict: true`). Commit the lockfile; do not upgrade majors without asking.
- **DO NOT** use Next.js, Remix, or any SSR framework. The app must remain a 100% client-side SPA.
- **3D Engine:** `three` (0.187.x), `@react-three/fiber` 9, `@react-three/drei` 10.
- **State Management:** `zustand` 5 with `persist` middleware routed through `src/services/storage.ts`.
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`, CSS-first config) + `lucide-react`.
- **Testing:** `vitest` for `src/lib/`.
- **Audio:** Web Audio API procedural sound synthesis (no heavy MP3/WAV bundles in MVP).

## 2. Architecture & Code Quality Rules
- **Single Source of Truth:** All TypeScript interfaces and store shapes must strictly match `DATA_CONTRACT.md`. Do not invent ad-hoc field names.
- **Placeholder-First 3D:** Never block on missing `.glb` files. Build clean, stylized low-poly procedural Three.js meshes in `FurnitureItem.tsx`, `Room.tsx`, and `Character.tsx` following `3D_ASSET_SPEC.md`.
- **Accurate Background Timers:** Never rely solely on `setInterval` ticks for elapsed time. Always compute elapsed/remaining time using `Date.now()` deltas so the timer stays accurate when the browser tab is throttled or hidden.
- **Performance Guardrails:**
  - Cap R3F Canvas `dpr` at `[1, 1.5]`.
  - Implement Adaptive FPS (`60 FPS` in Edit/Idle mode; `24-30 FPS` during active Lock In or when Battery Saver is enabled).
  - Pause WebGL rendering when `document.visibilityState === 'hidden'`.
- **Focus Lock Enforcement:** While `isLockingIn === true`, Shop and Edit Room controls must be hidden/disabled.

## 3. UI & Design Guardrails
- Follow `DESIGN.md` strictly for colors, typography, and glassmorphism.
- **No generic AI aesthetics:** Avoid neon gradients, heavy drop shadows, or cluttered dashboards. Keep the 3D room as the hero.
- **Split-Screen First:** Always test and support narrow viewports (`< 600px` width).

## 4. Workflow & Verification Protocol
1. **One Phase at a Time:** Execute only the requested phase from `HANDOFF.md`.
2. **Mandatory Verification:** Before declaring any phase complete, run:
   - `npx tsc -b` (0 errors). Do **not** use `tsc --noEmit` at the root: the Vite template's root `tsconfig.json` has `"files": []`, so it checks nothing.
   - `npx vitest run` (from Phase 2 on)
   - `npm run build` (must succeed cleanly)
3. **Update Memory:** After every completed phase or major fix, update `PROGRESS.md` with what was built, any technical notes, and the exact next step.
4. **Commit:** Use **atomic Conventional Commits** (`feat:`, `fix:`, `test:`, `refactor:`, `style:`, `docs:`, `chore:`). Make one clean commit after each completed file, component, or verified sub-task (not one giant commit per phase). Never commit broken code; run `npx tsc -b` before committing larger changes, and use feature branches per phase when working with Pull Requests.
5. **Ambiguity:** If a rule is missing or two documents conflict, ask. Do not guess.
6. **No Silent Destructive Changes:** Do not delete or refactor working code from previous phases unless explicitly required by the current phase.
