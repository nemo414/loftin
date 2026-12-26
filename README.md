# Loftin

Lightweight, offline-first 3D isometric study companion built as a client-side web application and native desktop wrapper. Designed around science-backed study methods, customizable 3D rooms, procedural ambient audio, and a distraction-free Focus Lock workflow.

**Live Web App:** [https://loftin-ten.vercel.app](https://loftin-ten.vercel.app)

## Overview

Loftin pairs a cozy, real-time 3D isometric room with a structured study timer. Every completed focus session earns coins that unlock room furniture, surface decor, weather effects, wardrobe styles, and reactive companion pets. The application runs completely offline in the browser with local persistence, and optionally syncs progress across devices via Supabase Auth and Cloud Save.

## Key Features

### 1. Study Engine & Analytics
- **Four Study Methods:** Pomodoro (25/5 and 50/10), Flowtime (count-up with proportional 20% break), Feynman Technique, and Active Recall (auto-opening 5-minute Blurting Pad).
- **Accurate Background Timing:** Elapsed and remaining durations are computed from `Date.now()` deltas so the timer stays accurate when browser tabs are throttled or minimized.
- **Focus Lock:** Editing, shop, and wardrobe controls are locked during active focus sessions to prevent mid-session distractions.
- **Study Profile & Reflection:** Tracks daily streaks, Study Arc chapter milestones, total focus hours, method effectiveness, and supports exporting session reflections to Markdown.

### 2. Interactive 3D Isometric Rooms
- **Three Selectable Room Themes:**
  - **Warm Walnut Studio:** Custom Draco-compressed 3D studio with walnut shelving, brick pillar, live monitor OS, and LED desk clock.
  - **NYC Winter Apartment:** Textured apartment diorama with Poly Haven CC0 PBR materials, warm sconces, and window view.
  - **Kamar Kos Hujan (Cozy Indo Pack):** Stylized Indonesian boarding room featuring a wooden rain window, spinning desk fan, 19L water dispenser, single bed with bolster, and live laptop screen.
- **Real-Time Atmosphere & Weather:** Clock-driven sky shader (Morning, Afternoon, Dusk, Night), dynamic lamp lighting, and external weather particles (Rain, Snow, Sakura Petals).
- **Real-Time 3D Screens:** Live `CanvasTexture` surfaces for the desk LED clock and monitor/laptop display showing the current clock, calendar, active timer ring, and task list.
- **Grid Placement & Shop:** 8x8 floor grid with collision detection, per-room No-Block Zones, desk surface and wall slot snapping, 3D placement ghost preview, parcel unboxing flow, and instant room switching with independent layouts per room.
- **Wardrobe & Reactive Pets:** Customizable character colors and companion pets (Mochi the Persian Cat and Kuro the Shiba Inu) that sleep during focus sessions, rest in their cat bed when placed, and celebrate on session completion.

### 3. Procedural Ambient Soundscape
- Built entirely on the Web Audio API with zero heavy audio bundles.
- Independent channels for Rain, Brown Noise, White Noise, Snow Wind, Sakura Breeze, and generative Cozy Lofi Chords, plus quick atmosphere presets.

### 4. Performance, Offline PWA & Desktop Support
- **Adaptive Rendering:** Canvas DPR capped at `[1, 1.5]`, adaptive frame pacing (60 FPS in Idle/Edit mode, 28 FPS during Lock In or Battery Saver), and automatic WebGL pause when the tab is hidden via the Page Visibility API.
- **Split-Screen Responsive HUD:** Designed to remain legible and uncluttered on narrow split-screen viewports (`< 600px` width).
- **PWA & Asset Caching:** Web App Manifest and Service Worker (`CacheFirst` strategy for 3D `.glb` models and Draco decoders) with global React Error Boundary and WebGL context-loss recovery.
- **Optional Cloud Sync:** Guest-first entry with optional Google OAuth and Email/Password sign-in backed by Supabase PostgreSQL, Row Level Security (RLS), and automatic offline-to-cloud state merging.
- **Native Desktop Build:** Includes a Tauri v2 wrapper in `src-tauri/` that packages the compiled web bundle into a lightweight Windows desktop executable.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | Vite 8, React 19, TypeScript (`strict: true`) |
| 3D Engine | Three.js, React Three Fiber 9, Drei 10 |
| State & Persistence | Zustand 5 (`persist` middleware), LocalStorage / IndexedDB |
| Styling & Icons | Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React |
| Audio | Web Audio API (procedural synthesis) |
| Backend (Optional) | Supabase Auth & PostgreSQL (RLS + atomic RPCs) |
| Desktop Packaging | Tauri v2 (Rust) |
| Testing & CI | Vitest, GitHub Actions |

## Project Structure

```text
loftin/
├── public/
│   ├── draco/                  # Draco mesh decoders
│   ├── models/                 # Optimized Draco .glb 3D assets
│   ├── favicon.svg             # Application icon
│   ├── manifest.webmanifest    # PWA manifest
│   └── sw.js                   # Service Worker for offline caching
├── src/
│   ├── components/
│   │   ├── canvas/             # 3D Scene, Rooms, Character, Pet, Weather, CameraRig
│   │   ├── hud/                # TopBar, TimerWidget, Shop, Wardrobe, Tasks, SoundMixer, Auth
│   │   └── ErrorBoundary.tsx   # Global React error boundary
│   ├── data/                   # Room definitions and item catalog
│   ├── lib/                    # Grid math, timer/coin calculators, analytics, live textures
│   ├── services/               # Storage adapter, Supabase client, cloud sync & offline queue
│   ├── stores/                 # Zustand stores (session, room, user, auth)
│   └── types/                  # Shared TypeScript interfaces
├── supabase/
│   └── schema.sql              # PostgreSQL tables, RLS policies, and economy RPCs
├── src-tauri/                  # Tauri v2 native desktop wrapper
└── .github/workflows/ci.yml    # Type-check, unit test, and production build workflow
```

## Getting Started

### Prerequisites
- Node.js 20+ and npm
- Optional: Rust toolchain (for building the Tauri desktop executable)

### Installation & Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Verification & Production Build

```bash
npx tsc -b          # Strict TypeScript check
npx vitest run      # Unit tests (grid math, economy, streaks, progression, sync queue)
npm run build       # Production static bundle in dist/
```

### Optional: Supabase Cloud Sync Setup

1. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
2. Run `supabase/schema.sql` in your Supabase SQL Editor to create tables, RLS policies, and RPC functions.
3. Enable Email/Password and Google OAuth providers under Authentication in the Supabase dashboard.

If environment variables are omitted, Loftin automatically runs in 100% offline local mode.

### Optional: Windows Desktop Build (Tauri v2)

```bash
npm run build
cargo build --manifest-path src-tauri/Cargo.toml --release
```

The compiled executable is output to `src-tauri/target/release/loftin.exe`.

## Asset Attributions

Third-party CC0 textures and 3D models sourced from Poly Haven are documented in [CREDITS.md](./CREDITS.md).
