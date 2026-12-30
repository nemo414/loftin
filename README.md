<div align="center">

# Loftin

**Offline-first 3D & 2D Pixel isometric study companion and spatial learning information system.**

[![Live Demo](https://img.shields.io/badge/Live_App-loftin--ten.vercel.app-4E6E5D?style=for-the-badge&logo=vercel&logoColor=white)](https://loftin-ten.vercel.app)
[![CI](https://github.com/nemo414/loftin/actions/workflows/ci.yml/badge.svg)](https://github.com/nemo414/loftin/actions/workflows/ci.yml)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Three.js](https://img.shields.io/badge/Three.js-R3F_9-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/Tests-118_Passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)
[![Tauri v2](https://img.shields.io/badge/Desktop-Tauri_v2-FFC131?style=flat-square&logo=tauri&logoColor=black)](https://v2.tauri.app)

[Live Web App](https://loftin-ten.vercel.app) | [Architecture](#system-architecture) | [Data Model (ERD)](#database-schema--entity-relationship-diagram) | [Getting Started](#getting-started) | [CI & Quality Gates](#ci--verification-pipeline)

</div>

---

## Table of Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Information Systems Design](#information-systems-design)
   - [Database Schema & Entity-Relationship Diagram](#database-schema--entity-relationship-diagram)
   - [Focus Session Lifecycle & Study Engine](#focus-session-lifecycle--study-engine)
   - [Offline-First Synchronization & Atomic Economy Flow](#offline-first-synchronization--atomic-economy-flow)
   - [Security, Integrity & Access Controls](#security-integrity--access-controls)
5. [Graphics & Performance Engineering](#graphics--performance-engineering)
6. [Tech Stack](#tech-stack)
7. [Project Structure](#project-structure)
8. [Getting Started](#getting-started)
9. [CI & Verification Pipeline](#ci--verification-pipeline)
10. [Asset Attributions](#asset-attributions)

---

## Overview

**Loftin** combines an evidence-based study engine with an interactive isometric room builder delivered as a 100% client-side Single Page Application (SPA), Progressive Web App (PWA), and native Tauri v2 desktop application.

Rather than acting as a passive countdown timer, Loftin models the entire learning loop as a lightweight personal information system:

- **Structured Cognitive Workflows:** Supports 7 distinct study methodologies grouped by learning objective (time boxing, deep comprehension, active retrieval, guided reading, and spaced review scheduling).
- **Spatial Gamification Loop:** Verified study minutes, task completions, and post-session reflections generate virtual coins that expand a modular multi-floor study room (`8x8` up to `50x50` tiles) and unlock 114 furniture, architectural finish, weather, and companion assets.
- **Dual Visual Engine (3D & 2D Pixel Mode):** Switch seamlessly in one tap (desktop and mobile) between stylized 3D PBR isometric rendering and a locked 2D orthographic Pixel Art Diorama shader with hand-authored pixel sprites.
- **Offline-First Reliability:** Operates with zero backend dependency using local browser persistence and background-accurate `Date.now()` timing, with optional multi-device synchronization backed by Supabase PostgreSQL, Row Level Security (RLS), and server-validated RPC transactions.

---

## Key Features

### 1. Seven Evidence-Based Study Methods
Methods are organized into three functional groups inside the Study Method Selector:

| Category | Study Method | Mechanism & Information Output |
| :--- | :--- | :--- |
| **Focus & Time** | **Pomodoro** | Structured `25/5` and `50/10` focus/break cycles with full-cycle reward verification. |
| **Focus & Time** | **Flowtime** | Count-up deep-work tracking that calculates a proportional `20%` recovery break dynamically. |
| **Comprehension & Recall** | **Feynman Technique** | Guided simplicity explanation workflow with structured post-session reflection capture. |
| **Comprehension & Recall** | **Active Recall** | Automatically opens a 5-minute Blurting Pad to test unaided retrieval before review. |
| **Comprehension & Recall** | **Spaced Repetition Lite** | Topic-level review scheduler using `Day 1 / Day 3 / Day 7 / Day 14` mastery intervals stored locally and synced to `review_topics`. |
| **Reading & Practice** | **SQ3R Guided Flow** | 5-step stepper (`Survey` timer -> `Question` input -> `Read` focus timer -> `Recite` summary -> `Review` checklist). |
| **Reading & Practice** | **Interleaving Mode** | Multi-topic shuffler (2 to 3 subjects) with soft block-switch prompts and active/upcoming queue indicators. |

- **Background-Accurate Timing:** All timers calculate elapsed and remaining durations strictly from `Date.now()` timestamps so throttling or tab backgrounding never introduces drift.
- **Focus Lock Enforcement:** During active Lock In sessions (`isLockingIn === true`), Shop, Edit Room, and Avatar Studio actions are automatically hidden/disabled to preserve distraction-free focus.
- **Study Analytics & Reflection Export:** Tracks daily focus streaks, Study Arc chapter milestones, total hours, method effectiveness, and exports reflection notes to Markdown.

### 2. Dual Rendering Engine: 3D PBR & 2D Pixel Art Mode
- **3D Studio Mode:** Draco-compressed `.glb` assets, procedural 512x512 PBR wood/parquet/marble/plaster finishes (`proceduralSurfaceFactory.ts`), live `CanvasTexture` desk monitor & LED clock displays, dynamic sky dome (`Morning`, `Noon`, `Afternoon`, `Night`), and weather particles (`Rain`, `Snow`, `Sakura Petals`).
- **2D Isometric Pixel Mode:** Dedicated locked orthographic 2:1 isometric camera (`Pixel2DCameraRig.tsx`) with a custom WebGL2 post-processing pipeline (`PixelPostProcessor.tsx`) offering depth/normal ink outlines, subtle Bayer dithering, matte cel-shading for 3D furniture (`GlbModel.tsx`), pixel-art desktop monitor screens, and an `alpha = 2.0` post-process bypass for crisp `46x64` pixel characters and `28x26` animated pixel pets (`sit_idle`, `walk`, `vocalize`, `sleep`).
- **1-Tap Mobile & Desktop Toggle:** Accessible directly from the Top Bar (`< 600px` mobile and desktop) with live style presets (`Cozy Diorama`, `Retro Office`) and pixel density options (`Fine`, `Classic`, `Chunky`).

### 3. Expandable Modular Room Builder & Autonomous Companion
- **Multi-Slot & Multi-Floor Rooms:** Manage multiple saved room slots, expand floor grids across 9 tiers (`8x8`, `10x10`, `12x12`, `16x16`, `20x20`, `24x24`, `30x30`, `40x40`, `50x50`), and unlock vertical multi-floor levels.
- **Multi-Layer Placement System:** Supports `flooring` (rugs), `main` (desks, chairs, beds, storage, partitions with non-rectangular L/U `occupiedOffsets`), `surface` (nested `7x3` desk sub-grid with underlay layering), and `wall` (dynamic window wall-cutout segments and wall mounts).
- **Avatar Studio & Autonomous Pets:** Full character customization (`AvatarStudioModal`) with rigged NLA animations, desk-contact inverse kinematics, and autonomous wandering/vocalizing pets (Mochi the Cat & Kuro the Shiba Inu) with 6 coat variants that curl up to sleep during Focus Lock.

### 4. Procedural Audio Engine & Spotify Companion
- **Zero-Bundle Web Audio Synthesis:** Procedural generators for Rain, Brown Noise, White Noise, Snow Wind, Sakura Breeze, and generative Lofi Chords, plus synthesized UI chimes and pet vocalizations.
- **Spotify Player Integration:** Built-in Spotify tab inside the Sound Mixer supporting curated focus playlists and saved custom track/playlist links.

---

## System Architecture

Loftin follows a layered client-first architecture separating real-time 3D/2D graphics, deterministic domain logic (`src/lib/`), reactive state stores (`src/store/`), and an optional cloud persistence boundary (`src/services/`).

```mermaid
flowchart TB
    subgraph Client["Client Application (Vite 8 + React 19 SPA / PWA / Tauri v2)"]
        direction TB
        subgraph UI["Presentation & Responsive HUD Layer (< 600px & Desktop)"]
            HUD["TopBar, TimerWidget, TaskDrawer, StudyProfile"]
            CATALOG_UI["ShopModal, AvatarStudioModal, SoundMixer + Spotify"]
        end

        subgraph GFX["Dual Rendering Engine (Three.js + R3F 9 + Drei 10)"]
            R3F["Scene.tsx & Adaptive FrameLoopController"]
            CAM["CameraRig (3D Orbit) / Pixel2DCameraRig (2D Ortho)"]
            WORLD["StarterRoom, Room, FurnitureItem, Character, Pet"]
            POST["PixelPostProcessor (Depth/Normal Outlines + Sprite Bypass)"]
            TEX["Live CanvasTexture Screens & Procedural PBR Cache"]
        end

        subgraph DOMAIN["Domain & Business Logic Layer (src/lib/)"]
            GRID["gridUtils.ts (Collision, Sub-Grid, Wall Cutouts)"]
            STUDY["studyMethods.ts, coinCalculator.ts, spacedRepetition.ts"]
            SPRITES["pixelCharacterSprite.ts, pixelPetSprite.ts, petBehavior.ts"]
            AUDIO["Web Audio API Procedural Sound Engine"]
        end

        subgraph STATE["State Management & Local Persistence (Zustand 5)"]
            STORES["useSessionStore | useRoomStore | useUserStore | useAuthStore"]
            LOCAL["storage.ts (LocalStorage / IndexedDB) + syncEngine.ts Queue"]
        end
    end

    subgraph CLOUD["Optional Cloud Backend (Supabase)"]
        AUTH["Supabase Auth (Email/Password & Google OAuth)"]
        DB["PostgreSQL + Row Level Security (RLS)"]
        RPC["Security Definer RPCs (rpc_complete_session, rpc_buy_item)"]
    end

    subgraph EXT["External Services & Distribution"]
        SPOTIFY["Spotify Embed API"]
        SW["Service Worker CacheFirst (.glb & Draco)"]
    end

    UI --> STORES
    UI --> AUDIO
    UI --> SPOTIFY
    GFX --> STORES
    WORLD --> DOMAIN
    R3F --> CAM
    R3F --> WORLD
    R3F --> POST
    WORLD --> TEX
    STORES --> DOMAIN
    STORES --> LOCAL
    LOCAL <-->|"Debounced Sync & Offline Replay"| DB
    LOCAL -->|"Atomic Economy Settlement"| RPC
    STORES <--> AUTH
    R3F --> SW
```

---

## Information Systems Design

### Database Schema & Entity-Relationship Diagram

Loftin uses a hybrid relational + JSONB schema in PostgreSQL ([supabase/schema.sql](supabase/schema.sql) and [supabase/migrations/20261227_monetization_and_rooms.sql](supabase/migrations/20261227_monetization_and_rooms.sql)). Transactional records (`study_sessions`, `tasks`, `review_topics`, `user_inventory`, `coin_ledger`) are strictly normalized for analytics and auditability, while flexible spatial coordinates (`placed_items`) and visual presets (`character_style`, `pet_config`, `settings`) leverage `jsonb` for atomic layout snapshots.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        string email
    }

    PROFILES {
        uuid id PK, FK
        text username UK
        text display_name
        text role "user | admin"
        integer coins "CHECK >= 0"
        text active_room_id
        smallint room_level "1..5"
        text study_arc
        jsonb character_style
        jsonb settings
        timestamptz updated_at
    }

    USER_ENTITLEMENTS {
        uuid user_id PK, FK
        boolean is_pro
        timestamptz pro_expires_at
        integer extra_room_slots "0..10"
        integer max_unlocked_grid_size "8..50"
        text[] owned_pet_coats
    }

    ROOM_SLOTS {
        text id PK
        uuid user_id PK, FK
        text name
        integer grid_size "8..50"
        text floor_finish_id
        text wall_finish_id
        text time_atmosphere_override
        jsonb placed_items
        jsonb pet_config
        timestamptz updated_at
    }

    USER_INVENTORY {
        uuid user_id PK, FK
        text item_id PK
        text source
        timestamptz acquired_at
    }

    STUDY_SESSIONS {
        text id PK
        uuid user_id FK
        text method "7 study methods"
        integer duration_minutes "10..180"
        boolean completed_full_cycle
        smallint focus_rating "1..5"
        text reflection_note
        integer coins_earned
        timestamptz completed_at
    }

    TASKS {
        text id PK
        uuid user_id FK
        text title
        boolean is_completed
        timestamptz created_at
        timestamptz completed_at
        timestamptz rewarded_at
    }

    REVIEW_TOPICS {
        text id PK
        uuid user_id FK
        text title
        smallint stage_index "0..4 (1d/3d/7d/14d)"
        timestamptz next_review_at
        timestamptz last_reviewed_at
        integer completed_reviews
    }

    COIN_LEDGER {
        uuid id PK
        uuid user_id FK
        integer delta
        text source "study | purchase | pro_stipend | spend"
        text external_tx_id UK
        timestamptz created_at
    }

    MONTHLY_CATALOG {
        text month_key PK
        text item_id
        text name
        integer price
        timestamptz active_from
        timestamptz active_until
    }

    AUTH_USERS ||--|| PROFILES : "owns"
    AUTH_USERS ||--|| USER_ENTITLEMENTS : "holds"
    AUTH_USERS ||--o{ ROOM_SLOTS : "designs"
    AUTH_USERS ||--o{ USER_INVENTORY : "collects"
    AUTH_USERS ||--o{ STUDY_SESSIONS : "logs"
    AUTH_USERS ||--o{ TASKS : "manages"
    AUTH_USERS ||--o{ REVIEW_TOPICS : "schedules"
    AUTH_USERS ||--o{ COIN_LEDGER : "audits"
```

---

### Focus Session Lifecycle & Study Engine

The study engine operates as a deterministic state machine that governs UI lockouts, character/pet animations, coin calculations, and spaced-repetition updates.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> FocusActive : "Start Session (Pomodoro / Flowtime / Feynman / Active Recall / Interleaving / SQ3R / Review)"

    state FocusActive {
        [*] --> Running
        Running --> TopicSwitch : "Interleaving block elapsed"
        TopicSwitch --> Running : "Advance to next topic"
        Running --> StepTransition : "SQ3R step done (Survey -> Question -> Read -> Recite -> Review)"
        StepTransition --> Running : "Next SQ3R step"
    }

    FocusActive --> BreakPhase : "Focus complete (Focus Lock lifted, Pet wakes)"
    FocusActive --> ReflectionModal : "Skip break or end >= 10 min"
    FocusActive --> Idle : "Abandon (< 10 min, 0 coins)"

    BreakPhase --> ReflectionModal : "Break ends or skipped"

    ReflectionModal --> Settlement : "Submit rating (1-5), note & optional review topic"

    state Settlement {
        [*] --> ComputeRewards
        ComputeRewards --> UpdateStores : "Base coins + task bonus + reflection bonus"
        UpdateStores --> ScheduleReview : "Save/advance Spaced Repetition (+1d, +3d, +7d, +14d)"
        ScheduleReview --> EnqueueSync : "Persist locally & queue Cloud RPC"
    }

    Settlement --> Idle : "Celebrate animation & unlock Study Arc chapters"
```

---

### Offline-First Synchronization & Atomic Economy Flow

Every user action commits locally first for zero-latency responsiveness, then synchronizes asynchronously when authenticated and online. Economy mutations execute inside PostgreSQL `SECURITY DEFINER` RPCs to prevent client-side coin tampering.

```mermaid
sequenceDiagram
    actor User
    participant UI as TimerWidget / ReflectionModal
    participant Store as Zustand Store (useSessionStore / useUserStore)
    participant Local as LocalStorage + syncEngine Queue
    participant Supa as Supabase PostgreSQL (RLS + RPC)

    User->>UI: Complete study session & submit reflection
    UI->>Store: completeSession(rating, note, topic)
    Store->>Store: Compute Date.now() duration & reward coins
    Store->>Local: Persist sessionLog, coins, reviewTopic immediately
    Store-->>User: Trigger Celebrate animation & toast feedback

    alt User authenticated & online
        Store->>Supa: RPC rpc_complete_session(session_id, method, duration, rating, note)
        Supa->>Supa: Validate duration >= 10m & recompute coin formula server-side
        Supa->>Supa: INSERT study_sessions ON CONFLICT DO NOTHING
        Supa->>Supa: UPDATE profiles SET coins = coins + v_total
        Supa-->>Store: Return verified coin total
    else Offline or network failure
        Store->>Local: Enqueue idempotent SyncEvent in retry queue
        Note over Local,Supa: Auto-flushed on window 'online' event or next sign-in
        Local->>Supa: Replay queued RPCs & merge state safely
    end
```

---

### Security, Integrity & Access Controls

| Control Domain | Implementation Details |
| :--- | :--- |
| **Row Level Security (RLS)** | Enabled on every user table (`profiles`, `user_entitlements`, `room_slots`, `room_layouts`, `user_inventory`, `study_sessions`, `tasks`, `review_topics`, `coin_ledger`), enforcing strict `auth.uid() = user_id` tenant isolation. |
| **Anti-Tamper Economy RPCs** | `rpc_complete_session` recalculates coin payouts server-side (`floor(minutes / 2) + task_bonus + reflection_bonus`) with `ON CONFLICT (id) DO NOTHING` idempotency. `rpc_buy_item` uses `SELECT ... FOR UPDATE` row locking to prevent race-condition double spends. |
| **Audit Ledger** | `coin_ledger` is an append-only ledger separating user-recorded (`study`, `spend`) transactions from `service_role`-only billing entries (`purchase`, `pro_stipend`) with unique `external_tx_id` idempotency keys. |
| **Domain Constraints** | Database-level `CHECK` constraints enforce valid study methods, session duration bounds (`10..180` min), focus ratings (`1..5`), room grid tiers (`8..50`), and non-negative coin balances. |
| **Client Resilience** | Global React `ErrorBoundary`, WebGL `webglcontextlost` recovery UI, and automatic stale-item pruning on room hydration (`normalizeRoomItems`). |

---

## Graphics & Performance Engineering

Loftin is engineered to stay cool and battery-friendly on laptops and mobile devices while rendering interactive 3D/2D scenes:

- **Adaptive Frame Pacing:** `FrameLoopController` runs on R3F `frameloop="demand"` at `60 FPS` during Idle/Edit mode, throttles to `28 FPS` during active Focus Lock or Battery Saver mode, `20 FPS` behind live modals, and `0 FPS` (complete pause) when `document.visibilityState === 'hidden'`.
- **DPR & GPU Guardrails:** Canvas device pixel ratio is capped at `[1, 1.5]` (`[1, 1]` in Battery Saver). WebGL2 `HalfFloatType` render targets explicitly request `EXT_color_buffer_half_float` / `EXT_color_buffer_float` with automatic `UnsignedByteType` fallback for broad iOS Safari and Android compatibility.
- **O(1) Draw-Call Edit Grid:** Edit Mode renders grid overlays using merged `THREE.LineSegments` buffers and a single raycast plane, supporting up to `50x50` rooms without per-tile mesh overhead.
- **Procedural LRU Texture Cache:** `proceduralSurfaceFactory.ts` generates 512x512 Albedo, Bump, and Roughness maps procedurally with an LRU cache (max 4 active finishes) and adaptive anisotropy.
- **Headless WebGL Thumbnail Pipeline:** `scripts/generate-thumbnails.mjs` renders transparent `160x160` WebP catalog previews via Playwright with SHA-256 incremental caching (currently `114` thumbnails totaling `309.9 KB`, strictly verified under `20 KB` each in CI).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | Vite 8, React 19, TypeScript 5.9 (`strict: true`) |
| **3D / 2D Graphics Engine** | Three.js `0.187`, React Three Fiber 9, Drei 10, Custom GLSL Post-Processing |
| **State & Persistence** | Zustand 5 (`persist` middleware), LocalStorage / IndexedDB, Offline Sync Queue |
| **Styling & UI** | Tailwind CSS 4 (`@tailwindcss/vite`), Studio Glass + Cozy Catalog dual-tone tokens, Lucide React |
| **Audio Engine** | Web Audio API (100% procedural synthesis) + Spotify Embed integration |
| **Cloud Backend (Optional)** | Supabase Auth (Email + Google OAuth), PostgreSQL, RLS, PL/pgSQL RPCs |
| **Desktop Packaging** | Tauri v2 (Rust) Windows executable + NSIS installer |
| **Testing & Quality** | Vitest 5 (28 test files, 118 unit tests), Playwright E2E & Thumbnail Harness, GitHub Actions CI |

---

## Project Structure

```text
loftin/
├── .github/workflows/
│   └── ci.yml                      # Automated typecheck, tests, build, thumbnail & GLB size gates
├── public/
│   ├── draco/                      # Draco 3D mesh decoders
│   ├── models/                     # 70 optimized Draco-compressed .glb assets (<= 8 MB total)
│   ├── thumbnails/items/           # 114 pre-rendered 160x160 transparent WebP catalog previews
│   ├── manifest.webmanifest        # PWA manifest
│   └── sw.js                       # Service Worker (CacheFirst for .glb & Draco)
├── scripts/
│   ├── generate-thumbnails.mjs     # Headless Playwright WebGL thumbnail generator
│   └── check-thumbnails.mjs        # CI validator (completeness & <= 20 KB per asset)
├── src/
│   ├── components/
│   │   ├── canvas/                 # Scene, StarterRoom, Room, FurnitureItem, GlbModel, Character,
│   │   │                           # PixelCharacterSprite, Pet, CameraRig, Pixel2DCameraRig,
│   │   │                           # PixelPostProcessor, WeatherEffects
│   │   ├── hud/                    # TopBar, TimerWidget, TaskDrawer, ShopModal, AvatarStudioModal,
│   │   │                           # SoundMixer, SpotifyPanel, StudyProfileModal, ReflectionModal,
│   │   │                           # CoinStoreModal, AuthModal, OnboardingCard, FeedbackModal
│   │   └── ErrorBoundary.tsx       # Global React error boundary
│   ├── config/                     # Economy tiers (8x8..50x50), room slots, pet coats, feature flags
│   ├── data/                       # Modular item & cosmetic catalog (114 items), room definitions
│   ├── lib/                        # Pure domain modules & Vitest unit suites (gridUtils, coinCalculator,
│   │                               # studyMethods, studyAnalytics, spacedRepetition, pixelRender,
│   │                               # pixelCharacterSprite, pixelPetSprite, pixelSurfaceTextures,
│   │                               # proceduralSurfaceFactory, liveScreenTextures, soundEffects, spotify)
│   ├── services/                   # storage.ts, supabaseClient.ts, cloudSync.ts, syncEngine.ts,
│   │                               # desktopWindow.ts, notifications.ts, telemetry.ts
│   ├── store/                      # Zustand stores (useSessionStore, useRoomStore, useUserStore, useAuthStore)
│   ├── tools/                      # thumbnailHarness.ts (standalone WebGL preview renderer)
│   └── types/                      # Single-source-of-truth TypeScript domain contracts (loftin.ts)
├── supabase/
│   ├── schema.sql                  # Core PostgreSQL tables, RLS policies, and economy RPCs
│   └── migrations/                 # Monetization ledger, entitlements, and multi-room slots migration
└── src-tauri/                      # Tauri v2 Rust native desktop wrapper
```

---

## Getting Started

### Prerequisites
- **Node.js 20+** (CI runs on Node.js 22) and `npm`
- **Optional:** Rust toolchain (`cargo`) for building the native Tauri desktop executable
- **Optional:** Supabase project for cloud synchronization and authentication

### Installation & Local Development

```bash
git clone https://github.com/nemo414/loftin.git
cd loftin
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. By default, Loftin starts immediately in offline local mode with no external keys required.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run typecheck` | Run strict TypeScript project references build check (`tsc -b`) |
| `npm run test` | Execute all Vitest unit tests (`28` suites, `118` tests) |
| `npm run build` | Run strict typecheck and build production bundle into `dist/` |
| `npm run check:thumbs` | Validate that every catalog item has a valid `<= 20 KB` WebP thumbnail |
| `npm run gen:thumbs` | Regenerate 3D WebP catalog thumbnails via headless Playwright WebGL |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run tauri:build` | Package the compiled web app into a Windows NSIS desktop installer |

### Optional: Supabase Cloud Sync Setup

1. Copy `.env.example` to `.env.local` and configure your project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
2. Run [supabase/schema.sql](supabase/schema.sql) followed by [supabase/migrations/20261227_monetization_and_rooms.sql](supabase/migrations/20261227_monetization_and_rooms.sql) in the Supabase SQL Editor.
3. Enable **Email/Password** and **Google OAuth** under **Authentication -> Providers** in Supabase.

### Optional: Native Windows Desktop Build (Tauri v2)

```bash
npm run build
cargo build --manifest-path src-tauri/Cargo.toml --release
```

The standalone Windows executable is generated at `src-tauri/target/release/loftin.exe`.

---

## CI & Verification Pipeline

Every push and pull request targeting `main` or `staging` runs five automated verification gates in [.github/workflows/ci.yml](.github/workflows/ci.yml):

1. **Strict Type Check:** `npx tsc -b` must pass with 0 TypeScript errors.
2. **Unit Test Suite:** `npx vitest run` verifies grid collision math, non-rectangular footprints, wall cutout geometry, coin calculation, spaced repetition intervals, study analytics, offline sync queueing, camera bounds, and pixel sprite rendering (`28/28` files, `118/118` tests).
3. **Production Bundle Build:** `npm run build` verifies clean Vite 8 static production output.
4. **Thumbnail Integrity Gate:** `npm run check:thumbs` ensures 100% thumbnail coverage across all catalog items with a strict `<= 20 KB` cap per image.
5. **3D Asset Payload Budget:** Enforces per-file size caps (`<= 250 KB` per furniture `.glb`, `<= 1.2 MiB` for character `.glb`) and a `<= 8 MiB` total `.glb` budget across `public/models/`.

---

## Asset Attributions

Third-party CC0 PBR textures and reference assets sourced from Poly Haven are documented in [CREDITS.md](CREDITS.md).
