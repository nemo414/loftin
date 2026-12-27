# PROGRESS.md — Loftin Development Tracker

> **Agent Instruction:** Update this file after completing each phase or resolving a major issue.

## Current Status
- **Active Phase:** Beta-Ready Release (36 Draco GLB Assets, Pinterest Cozy Studio Pack, Retention Loop, Launch Polish, Tauri System Tray & NSIS Installer)
- **Last Verified Build:** 2026-12-27 | `npx tsc -b` (0 errors), `npx vitest run` (18/18 files, 81/81 tests passed), `npx playwright test` (7/7 E2E smoke passed), `npm run build` (clean), GLB total `4,613,752` B (36 models, `<= 8 MB` CI cap with per-file limits), `loftin.exe` `8,921,088` B (8.51 MiB), `Loftin_0.1.0_x64-setup.exe` `6,324,002` B (6.03 MiB)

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
- *2026-12-27:* Completed **Character Desk-Connect Arm Fix (`fix/character-desk-hand-connect`)**:
  - Leveled resting forearm and hand vertices along local `-X` in `public/models/loftin_character.glb` (`958,780` B, hand `Z = [0.7603, 0.8116]`) and `public/models/loftin_char_nyc.glb` (`51,792` B, hand `Z = [0.7563, 0.8057]`) with Draco level-6 re-export, keeping shoulder seam vertices untouched so arms no longer droop below desk tabletops (`Y = 0.742..0.745`).
  - Added pure desk-proximity detection and arm elevation kinematics in `src/lib/deskInteraction.ts` (`src/lib/deskInteraction.test.ts`), covering all four room themes plus movable/rotatable desk and chair layouts in `starter_room`.
  - Updated `src/components/canvas/Character.tsx` and `src/components/canvas/Scene.tsx` to sample each character's arm lower envelope at runtime and smoothly damp arms onto the tabletop with activity-aware typing, writing, or palm-rest micro-animations when facing a desk, or relax arms onto the lap when away from a desk.
- *2026-12-27:* Completed **15-Item Pinterest Cozy Studio Pack (`feat/shop-pinterest-studio-pack-glbs`)**:
  - Exported 15 beveled Draco level-6 `.glb` models via headless Blender 5.3 inspired by the 8 Pinterest studio references (`loftin_sofa_cozy.glb`, `loftin_togo_chair.glb`, `loftin_side_cabinet.glb`, `loftin_coffee_table.glb`, `loftin_vinyl_stand.glb`, `loftin_studio_speaker.glb`, `loftin_podcast_mic.glb`, `loftin_pc_tower.glb`, `loftin_headphone_stand.glb`, `loftin_wall_pegboard.glb`, `loftin_wall_slats.glb`, `loftin_wall_ac.glb`, `loftin_wall_shelf.glb`, `loftin_wall_gallery.glb`, `loftin_rug_round.glb`). Total across 36 models is `4,613,932` B (4.40 MiB).
  - Wired all 15 items in `src/data/catalog.ts`, added procedural fallbacks in `src/components/canvas/FurnitureItem.tsx`, custom 64x64 SVG thumbnails in `src/components/hud/ItemThumbnail.tsx`, catalog integrity tests in `src/data/catalog.test.ts`, per-file + `8 MB` total CI budget checks in `.github/workflows/ci.yml`, and updated `public/models/README.md`.
- *2026-12-27:* Completed **Shop Upgrade Draco GLB Batch 1 (`feat/blender-upgrade-remaining-shop-glbs`)**:
  - Exported 8 remaining procedural Shop items to beveled Draco level-6 `.glb` via headless Blender 5.3 (`loftin_plant_monstera.glb` 48,548 B, `loftin_wall_guitar.glb` 26,176 B, `loftin_cactus.glb` 19,004 B, `loftin_stool.glb` 16,444 B, `loftin_desk_lamp.glb` 11,940 B, `loftin_books.glb` 9,728 B, `loftin_mug.glb` 9,592 B, `loftin_laptop.glb` 7,512 B). Total across 21 models is `4,394,576` B (4.19 MiB).
  - Wired `modelUrl` in `src/data/catalog.ts`, updated `prop_laptop` in `src/components/canvas/FurnitureItem.tsx` to pair `loftin_laptop.glb` with the tilted live `monitorTexture` screen overlay, and updated `public/models/README.md`.
- *2026-12-27:* Completed **Tauri v2 System Tray & Windows NSIS Installer (`feat/tauri-tray-and-installer`)**:
  - Enabled `tray-icon` feature in `src-tauri/Cargo.toml` and registered a native Windows System Tray in `src-tauri/src/main.rs` (`Show Loftin`, `Toggle Mini Companion`, `Hide to Tray`, `Quit Loftin`, left-click window restore, shared `IS_MINI_MODE` flag) plus `hide_to_tray` command.
  - Exported `hideDesktopToTray()` in `src/services/desktopWindow.ts` and added `"tauri:build": "npx --yes @tauri-apps/cli@2 build --bundles nsis"` in `package.json`.
  - Verified optimized release binary `src-tauri/target/release/loftin.exe` (`8,921,088` B / 8.51 MiB) and NSIS setup installer `src-tauri/target/release/bundle/nsis/Loftin_0.1.0_x64-setup.exe` (`6,324,002` B / 6.03 MiB).
- *2026-12-27:* Completed **Headless Blender 5.3 Draco Hero GLB Assets (`feat/blender-hero-glb-assets`)**:
  - Exported 5 beveled Draco level-6 `.glb` hero models via headless Blender 5.3 (`loftin_pet_shiba.glb` 50,036 B with `Pet_Body`/`Pet_Head`/`Pet_Tail` pivots, `loftin_bed_mod.glb` 26,704 B, `loftin_shelf.glb` 29,056 B, `loftin_chair_ergo.glb` 31,796 B facing `-Z`, and `loftin_monitor_uw.glb` 13,260 B). Total `public/models/*.glb` payload is `4,245,632` bytes (safely under the `5,242,880` byte CI cap).
  - Wired `modelUrl` in `src/data/catalog.ts`, generalized `AnimatedGlbPet` in `src/components/canvas/Pet.tsx` for both Mochi and Kuro, wired `loftin_chair_ergo.glb` for `useErgoChairVisual` and `loftin_monitor_uw.glb` with live `monitorTexture` overlay at `z = -0.084` in `src/components/canvas/FurnitureItem.tsx`, and updated `public/models/README.md`.
- *2026-12-27:* Completed **Viral Retention Loop (`feat/retention-share-card-goal-coworking`)**:
  - Added persisted `dailyGoalMinutes` (`15..480`, default `60`) in `DATA_CONTRACT.md`, `src/types/loftin.ts`, `src/store/useUserStore.ts`, and `profiles.settings` JSONB cloud sync in `src/services/cloudSync.ts`, plus `computeTodayFocusMinutes` in `src/lib/studyAnalytics.ts` (`src/lib/studyAnalytics.test.ts`).
  - Added 100% offline HTML5 Canvas share card generator (`src/lib/shareCard.ts`, `src/lib/shareCard.test.ts`) for Session Receipts, Chapter Polaroids, and Study Profile summaries; wired PNG export buttons into `ReflectionModal.tsx` and `StudyProfileModal.tsx`.
  - Extended Pomodoro in `StudyMethodSelector.tsx` and `TimerWidget.tsx` with `Custom` mode (`15-90` min focus, `3-30` min break).
  - Added anonymous zero-chat Supabase Realtime presence counter (`src/services/coworkingPresence.ts`, `src/services/coworkingPresence.test.ts`) displayed calmly inside `TimerWidget.tsx` when `focusingPeers > 1`.
  - Added E2E test 7 in `e2e/smoke.spec.ts` covering Custom Pomodoro, Daily Focus Goal, and the `Privacy & Credits` modal.
- *2026-12-27:* Completed **Launch Polish, PWA Icons, OG Banner & Legal/Credits (`feat/launch-polish-og-pwa-legal`)**:
  - Generated PNG brand assets from `public/favicon.svg`: `public/icon-192.png`, `public/icon-512.png`, and 1200x630 Studio Glass `public/og-image.png`.
  - Updated `public/manifest.webmanifest` with raster PNG icons and updated `index.html` SEO/OG/Twitter metadata for all 7 study methods and `og:image`.
  - Unified `AuthModal.tsx` and `FeedbackModal.tsx` onto Minimalist Studio Glass surfaces with backdrop blur and cleaned up copy punctuation.
  - Added `src/components/hud/LegalCreditsModal.tsx` (`Privacy | Credits` tabs with offline-first policy, Spotify note, and Poly Haven CC0 attributions), wired from `TopBar.tsx` and `App.tsx`.
- *2026-12-27:* Completed **Official Spotify Embed Mini Player (`feat/spotify-embed-mini-player`)**:
  - Added strict URL/URI parsing, embed URL generation, and capped (`5` items) local persistence in `src/lib/spotify.ts` (`src/lib/spotify.test.ts`), supporting `https://open.spotify.com/` (including `intl-xx` and `/embed/`) and `spotify:` URIs with 4 verified editorial focus playlists.
  - Added Studio Glass `src/components/hud/SpotifyPanel.tsx` and upgraded `src/components/hud/SoundMixer.tsx` with an `Ambience | Spotify` tab switcher, live emerald status dot, simultaneous Web Audio mixing, and a single persistently mounted dark-theme iframe (offscreen when closed, collapsed when viewing `Ambience`) so audio never reloads or stops during tab switches, drawer toggles, or day-to-night transitions.
  - Added Playwright E2E coverage for `SoundMixer` tab switching and invalid link validation in `e2e/smoke.spec.ts` (zero external network traffic until user selects Spotify).
- *2026-12-27:* Completed **Telemetry, Playwright E2E QA, CI Budget & Tauri Mini Window (`feat/qa-playwright-telemetry-tauri-mini`)**:
  - Added privacy-first diagnostics and optional Sentry DSN envelope / analytics beacon support in `src/services/telemetry.ts` (`src/services/telemetry.test.ts`), wired into `src/main.tsx`, `ErrorBoundary.tsx`, and `Scene.tsx` (`webglcontextlost`), plus `VITE_ANALYTICS_ENDPOINT` in `.env.example`.
  - Added Tauri v2 `set_always_on_top` and `set_mini_mode` commands (`460x660` companion window) in `src-tauri/src/main.rs`, enabled `bundle.active` (`nsis`/`msi`) in `src-tauri/tauri.conf.json`, created `src/services/desktopWindow.ts`, and added the desktop Pin toggle in `TopBar.tsx`. Verified release build `loftin.exe` (`8.24 MB`).
  - Installed `@playwright/test`, isolated unit tests via `vitest.config.ts`, added `playwright.config.ts` and `e2e/smoke.spec.ts` (5 critical flows including `450x800` split-screen check), and added a `<= 5 MB` GLB asset budget check in `.github/workflows/ci.yml`.
  - Fixed a real stacking bug caught by Playwright where `OnboardingCard` intercepted clicks on the opened `StudyMethodSelector` (`TimerWidget.tsx` now raises selector wrapper to `z-40`).
- *2026-12-27:* Completed **3D Hero Polish, Break-Time Rituals & Chapter Polaroids (`feat/hero-3d-polish-break-rituals-polaroids`)**:
  - Upgraded procedural hero meshes in `FurnitureItem.tsx` (`prop_lamp`, `wall_guitar`, `furn_plant_lg`, `furn_shelf`, `furn_bed_mod`) and added animated `CoffeeSteamMesh` for brewed coffee/mug items.
  - Added break-only `BreakRitualBar.tsx` (coffee steam, hydration/stretch check, pet petting or 4-4-4 breathing cue) in `TimerWidget.tsx` and `App.tsx`, strictly hidden during focus sessions.
  - Upgraded Journey Chapters in `StudyProfileModal.tsx` to interactive illustrated Polaroid memory cards with locked progress bars and inline expanded view.
- *2026-12-27:* Completed **Dynamic Starter Room Expansion & Room Theme Unlocks (`feat/room-expansion-and-unlocks`)**:
  - Added `StarterRoomTier` (`0=8x8`, `1=10x10`, `2=12x12`) in `progression.ts`, anchored wall/floor expansion math in `gridUtils.ts`, dynamic geometry scaling in `StarterRoom.tsx`, and `unlockPrice`/`requiredLevel`/`unlockedRooms` access control in `rooms.ts`, `useUserStore.ts`, `useRoomStore.ts`, `schema.sql`, and `cloudSync.ts`.
  - Added Starter Room size expansion buttons and live 3D locked-room **Preview** / **Unlock** controls in `WardrobeModal.tsx`, `Room.tsx`, `Scene.tsx`, and `App.tsx`, plus unit test coverage in `progression.test.ts`, `rooms.test.ts`, and `gridUtils.test.ts`.
- *2026-12-27:* Completed **Spaced Repetition Cloud Sync & Browser Notifications (`feat/cloud-review-sync-and-notifications`)**:
  - Added `public.review_topics` table with RLS in `supabase/schema.sql`, `review_topic_upserted`/`review_topic_deleted` offline sync events in `syncEngine.ts`, pull/merge/push sync in `cloudSync.ts`, and live `reviewTopics` subscription in `App.tsx`.
  - Added `src/services/notifications.ts` (`src/services/notifications.test.ts`), `notificationsEnabled` persistence in `useUserStore.ts`, Desktop Notifications toggle in `SoundMixer.tsx`, and hidden-tab alerts on Interleaving, SQ3R, Focus, and Break transitions.
- *2026-12-27:* Completed **7-Method Study Method Selector Expansion (`feat/study-methods-expansion`)**:
  - Expanded `StudyMethod` in `DATA_CONTRACT.md`, `src/types/loftin.ts`, and `supabase/schema.sql` with `interleaving`, `sq3r`, and `spaced_repetition`, plus typed `InterleavingState`, `Sq3rState`, `SpacedReviewTopic`, and `StartSessionOptions`.
  - Added pure logic modules `src/lib/studyMethods.ts` (3 goal-based groups: `Fokus & Waktu`, `Pemahaman & Hafalan`, `Membaca & Latihan`, with concise `"Cocok untuk..."` tags) and `src/lib/spacedRepetition.ts` (standard `1, 3, 7, 14` day intervals with deterministic `nowMs` helpers).
  - Updated `src/lib/studyAnalytics.ts`, `src/lib/coinCalculator.ts` (SQ3R Recite qualifies for `+15` reflection bonus), `src/lib/soundEffects.ts` (`playSoftSwitchChime`), and `src/lib/liveScreenTextures.ts` (live in-room monitor states for all 7 methods).
  - Extended `src/store/useSessionStore.ts` with `Date.now()` accurate Interleaving block switching, SQ3R 5-step transitions (`Survey`, `Question`, `Read`, `Recite`, `Review`), and persisted `reviewTopics` scheduling (`loftin-session-v1`).
  - Added modular Minimalist Studio Glass HUD components: `StudyMethodSelector.tsx`, `InterleavingOverlay.tsx`, `Sq3rStepperOverlay.tsx`, and `SpacedReviewPanel.tsx`. Integrated cleanly into `TimerWidget.tsx`, `TaskDrawer.tsx` (`Tasks` / `Review` tabs), `ReflectionModal.tsx` (optional save-to-review input & auto-advance), `StudyProfileModal.tsx`, `OnboardingCard.tsx`, and `App.tsx`.
  - Added `src/lib/studyMethods.test.ts` and `src/lib/spacedRepetition.test.ts`, and expanded `src/lib/coinCalculator.test.ts` and `src/lib/studyAnalytics.test.ts`.
- *2026-12-27:* Completed **Minimalist Studio Glass UI Redesign (`feat/ui-studio-glass-redesign`)**:
  - Added translucent VisionOS-inspired glass surface utilities (`.studio-glass-dark`, `.studio-glass-light`), thin translucent scrollbar styling (`.studio-scroll`, `.studio-scroll-hidden`), and slide-in sheet motion (`.animate-studio-sheet`) in `src/index.css`, removing native white Windows scrollbars.
  - Redesigned `WardrobeModal.tsx` into a right-docked **Studio Inspector** sheet (`Room` / `Avatar` / `Pet` segmented control, transparent click-outside backdrop so the 3D room stays live and unobstructed) and `ShopModal.tsx` into a right-docked **Room Gallery** sheet (`All` / category pills, 3-column bare-thumbnail visual tiles, live 3D room visible).
  - Replaced the Edit Room bottom bar in `src/App.tsx` with a paginated macOS-style floating icon dock (`ItemThumbnail` icons, lift-on-hover animation, floating pill tooltips, wheel paging, and compact `Revert` / `Reset` / `Shop` / `Done` controls).
  - Unified `TopBar.tsx`, `TimerWidget.tsx`, `TaskDrawer.tsx`, `SoundMixer.tsx`, and `StudyProfileModal.tsx` onto the same Minimalist Studio Glass language.
- *2026-12-27:* Completed **Movable Starter Window with Dynamic Wall Cutouts (`feat/movable-window-cutout`)**:
  - Added `Wooden Window` (`wall_window_wood`, `3x3` wall item) to `CATALOG` and `DEFAULT_OWNED_ITEM_IDS` in `src/data/catalog.ts`, plus default placement (`starter_window_1`) and v3 save migration in `src/store/useRoomStore.ts`.
  - Cleared static `blockedCells` on `starter_room`'s back wall and added `getWallOpeningsForRoom` and `computeWallSegmentsWithCutout` in `src/lib/gridUtils.ts` so walls dynamically carve real see-through openings on either `wall_back` or `wall_left` and refill cleanly when moved.
  - Updated `StarterRoom.tsx`, `FurnitureItem.tsx`, and `Room.tsx` with dynamic wall panel splitting, time-reactive translucent window glass, upright wall selection ring, offset floating ghost preview, and 1-click wall item picking through the Edit Mode wall grid overlay.
  - Added an SVG thumbnail in `ItemThumbnail.tsx`, hid the starter-only window in non-starter rooms (`ShopModal.tsx`, `App.tsx`, and `canPlaceItem`), and expanded Vitest coverage in `src/lib/gridUtils.test.ts` and `src/store/useRoomStore.test.ts`.
- *2026-12-27:* Completed **360-Degree All-Directions Orbital Camera Controls (`feat/camera-360-orbit-controls`)**:
  - Added pure spherical orbit math and clamping helpers in `src/lib/cameraOrbit.ts` (`CAMERA_POLAR_MIN = 0.05`, `CAMERA_POLAR_MAX = Math.PI - 0.05`, unbounded horizontal rotation, shortest-arc reset normalization, and zero dead-slack pole clamping).
  - Updated `src/components/canvas/CameraRig.tsx` to support left/middle/right mouse drag, 1-finger touch drag (cancelled automatically on 2-finger pinch), and arrow-key orbit (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` in 15 degree steps), plus `CAMERA_RESET_EVENT` (`double-click` outside Edit mode, `0` key, or clicking/pressing the active camera preset).
  - Wired `CAMERA_RESET_EVENT` in `src/components/hud/TopBar.tsx` and `src/App.tsx`, and added `src/lib/cameraOrbit.test.ts` covering round-trip spherical math, polar bounds, angle wrapping, drag directions, and keyboard stepping.
- *2026-12-27:* Completed **Clamped Smooth Camera Zoom Controls (`feat/camera-zoom-controls`)**:
  - Added pure zoom bounds and clamping helpers in `src/lib/cameraZoom.ts` (`isometric`: `0.58` to `1.48`, `topdown`: `0.55` to `1.38`, `lockin`: `0.62` to `1.45`) covering wheel deltas and two-finger pinch ratios.
  - Updated `src/components/canvas/CameraRig.tsx` to support smooth exponentially damped zoom via canvas mouse wheel/trackpad scroll (`{ passive: false }`), two-finger touch pinch, and keyboard shortcuts (`+`/`=` zoom in, `-` zoom out, `0` reset), automatically resetting zoom to `1` on camera mode change and keeping modals scrollable.
  - Added unit tests in `src/lib/cameraZoom.test.ts` verifying per-mode bounds, non-finite fallbacks, wheel delta capping, and pinch gestures.
- *2026-12-27:* Completed **Parcel Box Removal & Peter Facial Detail Polish (`fix/remove-parcel-box-and-peter-face`)**:
  - Removed the 3D delivery parcel box from the room floor (`Room.tsx`), cleared parcel queueing on purchase (`useUserStore.ts`), and switched owned Shop items straight to the `Place` button (`ShopModal.tsx`).
  - Added stylized eyebrows, soft upper eyelid arches, rounded nose, warm smile arc, and translucent cheek blush (`Char_FaceSupplement` in `Character.tsx`) for `loftin_char_nyc.glb` (`nyc_guy`), plus slight inward eye recess adjustment and proper geometry/material disposal on unmount.
- *2026-12-27:* Completed **1-Click Direct Move, Edit Session Revert & Reset Room to Default (`feat/edit-direct-move-and-reset`)**:
  - Updated Edit Room interaction in `App.tsx` so clicking any placed item immediately enters move mode (`isMovingSelected = true`) without clicking a separate `Move` button; placing drops cleanly back to idle so the next item can be moved in 1 click.
  - Added direct hit-testing in `Room.tsx` so clicking `flooring` rugs or desk `underlay` mats through the grid overlay picks them up directly.
  - Added `setRoomItems` (powers the `Revert` button using an edit-session snapshot) and `resetRoomToDefault` (powers the `Reset` button with inline confirmation to return `starter_room` to desk/chair/notebook and clear extra items in non-starter rooms).
- *2026-12-27:* Completed **Movable Starter Desk/Chair, Parent-Child Sub-Grid, `8x4` 2D Wall Grid & Live Analog Wall Clock (`feat/movable-furniture-and-wall-grid`)**:
  - Turned `StarterRoom.tsx` into a pure empty `8x8` shell; moved **Wooden Study Desk** (`furn_desk_wood`, `3x2`) and **Wooden Study Chair** (`furn_chair_wood`, `1x1`) into `CATALOG` and `DEFAULT_OWNED_ITEM_IDS` as freely movable items.
  - Wired **Parent-Child Sub-Grid** (`getSurfaceGridsForRoom(roomId, placedItems)`), dynamic Character positioning (`getDynamicChairTransform`), Ergonomic Chair in-place visual swap, and dynamic Lock In camera framing (`getDynamicDeskLockInCamera`) so moving/rotating the desk or chair keeps every prop, avatar, and camera synchronized.
  - Implemented a full **`8x4` 2D Wall Grid** on both `wall_back` (with window `blockedCells`) and `wall_left`, supporting multi-cell items (`wall_guitar` `1x2`), 3D wall ghost preview, `moveWallItem`, and legacy `slotId` migration (`migrateLegacyWallSlot`).
  - Upgraded `wall_clock` to a live real-time analog `WallClockMesh` synced to device time every 10 seconds.
- *2026-12-27:* Completed **Nested Desk Sub-Grid (`6x3`) & Minimal Starter Room Revision (`feat/desk-subgrid-and-minimal-starter`)**:
  - Replaced rigid desk slot points with a local **`6x3` Nested Surface Sub-Grid** (`0.25m` cells) in `gridUtils.ts`, supporting free placement, rotation (`R`), `moveSurfaceItem`, collision checks, and `underlay` vs `prop` sub-layering (so props sit on top of `Felt Desk Mat`).
  - Added dynamic `gridSize` bounds (`RoomGridBounds`) anchored at `(-1.75, -1.75)` so future level-based room expansion (`8x8` -> `10x10` -> `12x12`) never shifts existing items.
  - Revised `StarterRoom.tsx` to contain only the `8x8` floor, window, wooden desk (`1.50m x 0.75m`), and wooden chair; granted **Study Notebook** (`prop_notebook`) by default on the desk as a movable item.
  - Added **Study Laptop** (`prop_laptop`, `2x1`, live Loftin OS display) and **Digital Desk Clock** (`prop_clock_led`, `1x1`, real-time clock display) to the Shop with custom SVG thumbnails and standalone live `CanvasTexture` instances.
- *2026-12-27:* Completed **Default Starter Room (`starter_room`), Room Locking & Production Admin Account (`feat/starter-room-and-admin`)**:
  - Built `src/components/canvas/StarterRoom.tsx` as the default room (`DEFAULT_ROOM_ID = 'starter_room'`) for all regular/guest users.
  - Locked `walnut_studio`, `nyc_apartment`, and `indo_kos_rain` for non-admin accounts (`isRoomUnlockedForUser`), with clear Lock badges in `WardrobeModal.tsx` and safe fallback on logout/rehydration/cloud sync.
  - Enabled production Admin account (`admin` / `admin@loftin.app` + owner Google OAuth emails in `supabaseClient.ts`) with unlimited coins (`∞`) and all 4 rooms unlocked automatically.
- *2026-12-27:* Completed **Tauri v2 Windows Desktop PoC (`feat/tauri-desktop-poc`)**:
  - Added `src-tauri/` (`Cargo.toml`, `build.rs`, `src/main.rs`, `tauri.conf.json`, `capabilities/default.json`, `icons/icon.ico` & `icons/icon.png` matching Folded Ribbon "L" Logo #1).
  - Configured native desktop window (`1200×760`, min `450×620` split-screen safe) loading `../dist`, excluded `src-tauri/target/` from Git and `src-tauri/` from Vercel deploys.
  - Verified optimized release compile: `src-tauri/target/release/loftin.exe` (**8.22 MB**).
- *2026-12-27:* Completed **Room 3: Kamar Kos Hujan (Cozy Indo Pack)** (`2ee9ed0`):
  - Built `src/components/canvas/IndoKosRoom.tsx` inspired by *Warung Life Simulator* (wooden rain window with warm rain glow, spinning desk fan, blue 19L water gallon dispenser, single bed with Indonesian bolster *guling*, wall calendar, wooden desk with live Loftin OS laptop & digital clock).
  - Wired `'indo_kos_rain'` across `loftin.ts`, `rooms.ts`, `gridUtils.ts`, `useRoomStore.ts`, `cloudSync.ts`, and `Room.tsx`; deployed live to `https://loftin-ten.vercel.app`.
- *2026-12-27:* Completed **Supabase Auth (Google OAuth + Email/Password), Cloud Save Auto-Sync & Beta Feedback** (`41ea0d5`, `8a4075d`):
  - Added `src/services/supabaseClient.ts`, `src/services/cloudSync.ts`, and `src/components/hud/FeedbackModal.tsx`; wired live Google OAuth, Email auth, and automatic pull/merge/push cloud sync into `useAuthStore.ts`, `AuthModal.tsx`, `TopBar.tsx`, `ShopModal.tsx`, and `App.tsx`.
- *2026-12-26:* Completed **Pre-Production Tracks 2, 3, 4, 5 & 6** (all merged to `main` & pushed to `origin/main`):
  - **Track 2 (3D & Edit Room):** Per-room `lights` config in `rooms.ts` + `Scene.tsx` (zero light leak across rooms), `webglcontextlost` recovery banner, Pet-to-Cat-Bed passive behavior, 3D Ghost Preview & 3D Delivery Parcel box in `Room.tsx`, quick unplace in `ShopModal.tsx`.
  - **Track 3 (Audio & Study Retention):** Generative Web Audio `Cozy Lofi Chords` + 3 atmosphere presets in `SoundMixer.tsx`, dynamic live timer tab title (`MM:SS · Loftin` -> `Loftin`), daily streak (`computeDailyStreak`), Study Arc Chapter milestones & Markdown reflection export (`exportReflectionsMarkdown`) in `StudyProfileModal.tsx`.
  - **Track 5 (PWA, CI/CD & Resilience):** `manifest.webmanifest`, `public/sw.js` (`CacheFirst` for `/models/*.glb` & `/draco/*`), global React `ErrorBoundary.tsx`, SEO/OG metadata in `index.html`, `.github/workflows/ci.yml`, and `CREDITS.md` (Poly Haven CC0 ledger).
  - **Track 4 (Backend-Ready Supabase):** `supabase/schema.sql` (tables + RLS + atomic `rpc_complete_session` & `rpc_buy_item`), `.env.example`, and injectable offline-first `syncEngine.ts` + unit tests.
  - **Track 6 (QA & Release):** Expanded per-room grid, streak, reflection export, progression, and sync queue Vitest coverage; deployed final pre-production build to Vercel (`https://loftin-ten.vercel.app`).
- *2026-12-26:* Completed **Pre-Production Track 1** on `feat/preprod-track-1`:
  - **Per-Room Grid & Layout (`gridUtils.ts`, `useRoomStore.ts`, `Room.tsx`, `ShopModal.tsx`, `App.tsx`):** Migrated flat `placedItems` to `placedItemsByRoom: Record<RoomThemeId, PlacedItem[]>` with seamless v1→v2 storage migration (`migratePersistedRoomState`) and per-room `NO_BLOCK_ZONE` / `RESERVED_MAIN_CELLS` (`walnut_studio` `-X` desk vs `nyc_apartment` `-Z` desk).
  - **Guest-First & Dev-Only Admin (`useAuthStore.ts`, `AuthModal.tsx`, `TopBar.tsx`, `App.tsx`):** Removed forced login wall on initial load; users enter directly as Guest and can open Sign In/Register anytime from TopBar. Gated `SEEDED_ADMIN_ACCOUNT` and unlimited coins behind `import.meta.env.DEV` and hashed local offline passwords.
  - **Starter Default, Study Arc, Room Level & Delivery Queue (`progression.ts`, `useUserStore.ts`, `OnboardingCard.tsx`, `ShopModal.tsx`):** Production builds now default to `roomPreset: 'starter'` (50 coins, empty decor, no free pet). Added `STUDY_ARCS`, `JOURNEY_CHAPTERS` (5h/20h/50h/100h), `computeRoomLevel` (Lv.1–5 shown in TopBar account menu), tactile `Unbox` delivery parcel flow in Shop, and a non-blocking 3-step `OnboardingCard`.
- *2026-12-24:* Completed **Deploy-Ready Shop & Multi-Room Polish** on `main`:
  - **Per-Room 3D Placement (`gridUtils.ts`, `Room.tsx`):** Added `getSlotTransformsForRoom(roomId)` so all 7 surface slots (including a 5th general slot `desk_side_shelf`) and 3 wall slots snap accurately onto the real desks, credenza/workbench, and walls of both `walnut_studio` and `nyc_apartment`. Wired `equippedChairId === ERGONOMIC_CHAIR_ID` to hide default studio `Chair_*` meshes and render `<ErgonomicChairMesh />` in place.
  - **Upgraded 3D Shiba Pet (`Pet.tsx`):** Replaced plain fallback spheres for `pet_shiba` (Kuro) with a detailed sitting 3D Shiba Inu (pointed ears, cream muzzle/cheeks/eyebrows, red collar + brass bell, curly tail, paws).
  - **24 Illustrated Shop Display Thumbnails (`ItemThumbnail.tsx`, `ShopModal.tsx`):** Replaced plain solid-color squares with custom shaded SVG product displays for all 18 room items and 6 cosmetic items.
  - **NYC Winter Apartment (`loftin_room_nyc.glb`):** Upgraded with Poly Haven CC0 PBR textures (`old_wooden_floor_02`, `beige_wall_001`, `red_bricks_04`, `oak_veneer_03`) and sculpted models (`modern_arm_chair_01`, `desk_lamp_arm_01`, `potted_plant_04`, `decorative_book_set_01`), plus per-room Lock In camera (`CameraRig.tsx`) and baseColor-preserving character tinting (`Character.tsx`).
- *2026-12-24:* Completed full **Blender 3D Studio, Anime Girl, Persian Cat, Real-Time Screens, Wardrobe & Shop GLB** milestone on `feat/design-overhaul`:
  - **Blender Draco `.glb` Assets (`public/models/`):**
    - `loftin_studio.glb` (`853.7 KB`): beveled honey-oak plank floor, cream rug, exposed brick pillar, 3×3 cutout window, warm walnut alcove bookcase & credenza with frosted orb lamp, floating shelves with LEDs & trailing ivy, Alex 5-drawer desk, curved ultrawide monitor, mechanical keyboard, `10:24` desk clock, ergonomic mesh chair.
    - `loftin_character.glb` (`936.3 KB`, downscaled `256×256` bump/hair textures): sculpted Cute 3D Anime Girl with rounded wavy bob, top bun, wispy bangs, round lavender glasses, chunky V-stitch knit sweater, continuous pleated skirt, ribbed crew socks, and platform loafers.
    - `loftin_pet_cat.glb` (`210.1 KB`, downscaled `256×256` velvet fur textures): Fluffy Silver-Cream Persian Cat with seamless curved plume tail, integrated chest ruff, olive eyes, and graceful whiskers.
    - **First 3 Blender Shop Props (`137.4 KB` combined):** `loftin_cat_bed.glb` (`12.4 KB`), `loftin_coffee_station.glb` (`119.0 KB`), `loftin_floor_lamp.glb` (`6.0 KB`) wired into `catalog.ts` & `FurnitureItem.tsx` (`GlbModel` on-demand loading).
  - **Real-Time 3D Screens (`src/lib/liveScreenTextures.ts` + `Room.tsx`):** `CanvasTexture` synced to `Date.now()` for the desk LED clock (`HH:MM` + blinking colon) and ultrawide monitor (live clock, date, dynamic monthly calendar, live `useSessionStore` focus/break ring timer, live `Today's Goals` checklist, and time-of-day sky palette).
  - **Live Window & Lighting (`GlbModel.tsx`, `Room.tsx`, `Scene.tsx`):** `Win_GlowPane` converted to translucent tinted window glass so live sky, moon, stars, clouds, and weather show through; `pointLight`s aligned to exact Blender lamp coordinates; lamp/LED/screen emissive intensity reactive to `timeOfDay`.
  - **Wardrobe, Pet Switcher & Room Mode (`WardrobeModal.tsx`, `useUserStore.ts`, `Character.tsx`, `Pet.tsx`):** Live sweater/hair/glasses customization (Focus-Locked during sessions), Mochi/Kuro/None pet switcher, Dream Showcase vs Minimal Starter room toggle, natural character eye blinking, and click-to-pet cat interaction with floating sparkles + procedural `playPetPurrChime()`.
  - **Steam/Desktop Packaging Note:** `cargo 1.100.1` is available locally; keep `package.json` locked and run `npm create tauri-app` / `@tauri-apps/cli` init when ready to wrap `dist/` for Steam.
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
