# Product Requirements Document (PRD) — Loftin

- **Product Name:** Loftin
- **Tagline:** *Lock in, find your method, build your room.*
- **Version:** 1.0 (MVP Web-First, Steam-Ready)
- **Platform:** Web SPA (Vite + React + Three.js), Offline-First, ready for Tauri/Electron wrapping.

---

## 1. Problem & Solution
- **Problem:** Existing 3D focus apps (e.g., *gogh*, *Spirit City*) are GPU-heavy, require Steam installation, drain laptop batteries, and only function as static Pomodoro timers.
- **Solution:** A lightweight, browser-first 3D isometric study room that runs smoothly side-by-side in split-screen, featuring 3 camera perspectives, 4 interactive study methods with personal analytics, and an 8x8 grid room decoration system powered by earned study coins.

---

## 2. Target Users & User Stories
1. **As a student**, I want a cozy 3D study companion open in a narrow browser tab next to my PDF/notes without overheating my laptop, so I benefit from the *body doubling* effect.
2. **As a learner exploring study habits**, I want to try Pomodoro, Flowtime, Feynman, and Active Recall—and see which method gives me the highest focus and completion rate.
3. **As a user who needs daily motivation**, I want to earn coins from genuine focus sessions to buy and arrange furniture in my virtual room.

---

## 3. Functional Requirements (MVP)

### 3.1. 3D Room & 3-Camera System
- **Grid System:** 8x8 floor grid (`0.5m` per unit) with 4 placement layers (`flooring`, `main`, `surface`, `wall`).
- **No-Block Zone:** The `1x1` cell directly in front of the desk chair is permanently locked so the character can always walk to the desk.
- **3 Camera Presets (Smooth Lerp):**
  - `isometric`: Full diorama view (default & break state).
  - `topdown`: Overhead view (auto-activated in *Edit Room* mode).
  - `lockin`: Three-quarter rear view showing desk and window (default when *Lock In* starts; user may switch, see DESIGN.md section 8).
- **Character State Machine:** `Idle_Stand`, `Walk`, `Sit_Focus`, `Sit_Break`, `Celebrate`.

### 3.2. Study Method Engine
- **Pomodoro:** `25/5` and `50/10` minute presets. Auto-transitions character between `Sit_Focus` and `Sit_Break`.
- **Flowtime:** Count-up stopwatch. On stop, calculates proportional break (`20%` of focus duration).
- **Feynman Mode:** Timer-based focus followed by an **Explain Modal** requiring >= 50 characters of plain-language explanation before claiming coins.
- **Active Recall (Blurting):** Final 5 minutes (or manual trigger) opens a **Blurting Pad** to type recalled points without notes.
- **Study Profile:** After >= 5 logged sessions, scores each method with >= 2 sessions via `(avgFocusRating / 5) * 0.6 + completionRate * 0.4` (completionRate is 0-1) and highlights the user's top method.

### Session Rules
- **Feynman / Active Recall:** 25 min focus. Blurting opens in the last 5 minutes (inside the 25) or manually.
- **Pomodoro:** one focus block = one session log, followed by its break. Breaks earn no coins.
- **Flowtime:** focus counts up to a maximum of 120 minutes.
- **completedFullCycle:** timed methods reach zero; Flowtime reaches >= 25 minutes.
- **Focus Lock:** active during focus and reflection; released during breaks.
- **Logging:** only sessions >= 10 minutes are logged. There is no pause in the MVP.
- **Focus rating (1-5):** asked after every logged session, all methods.

### 3.3. Coin Economy & Anti-Spam
- **Minimum Valid Session:** `10 minutes`. Aborting earlier yields `0 coins`.
- **Coin Formula:**
  - Base: `Math.floor(durationMinutes / 2)` (1 coin per 2 valid minutes).
  - Task Bonus: `+10 coins` per task, max 3 per session. Only tasks created before the session started, completed during it, and never rewarded before.
  - Reflection Bonus: `+15 coins`, once per session, for a Feynman or Active Recall note >= 50 characters. Not given if aborted.
  - Aborted after >= 10 min: base + task bonus only.
- **Focus Lock:** Shop and Edit Room buttons are disabled/hidden during active sessions.

---

## 4. MVP 15-Item Catalog
Starting balance: **50 coins**.

| ID | Name | Layer | Footprint | Price |
| :--- | :--- | :--- | :---: | :---: |
| `prop_mug` | Coffee Mug | `surface` | slot | 30 |
| `prop_books` | Book Stack | `surface` | slot | 40 |
| `prop_cactus` | Mini Cactus | `surface` | slot | 45 |
| `wall_poster_1` | Minimalist Poster | `wall` | slot | 50 |
| `wall_clock` | Wall Clock | `wall` | slot | 60 |
| `prop_lamp` | Warm Desk Lamp | `surface` | slot | 100 |
| `floor_rug_1` | Minimalist Grey Rug | `flooring` | 3x2 | 120 |
| `prop_deskmat` | Felt Desk Mat | `surface` | slot | 120 |
| `furn_stool` | Terracotta Stool | `main` | 1x1 | 150 |
| `wall_guitar` | Wall Electric Guitar | `wall` | slot | 180 |
| `furn_plant_lg` | Monstera Plant | `main` | 1x1 | 200 |
| `furn_chair_ergo` | Ergonomic Chair | `main` | 1x1 | 300 |
| `prop_monitor_uw` | Ultrawide Monitor | `surface` | slot | 350 |
| `furn_shelf` | White Bookshelf | `main` | 2x1 | 400 |
| `furn_bed_mod` | Minimalist Bed | `main` | 2x3 | 500 |

---

## 5. Non-Functional Requirements
- **Performance:** DPR capped at `1.5`, Adaptive FPS (`60` edit / `24-30` lock-in), WebGL auto-pause on hidden tab.
- **Offline-First:** Full functionality without internet via `storage.ts` adapter (`localStorage` -> future Supabase / Steam Cloud).
- **Split-Screen Ready:** Compact HUD automatically activates below `600px` viewport width.

---

## 6. Acceptance Criteria (Definition of Done)
- [ ] Smooth transitions between all 3 camera angles with zero stutter.
- [ ] All 4 study methods run accurately even when the browser tab is backgrounded.
- [ ] Coin economy prevents `< 10 min` spam and awards bonuses accurately.
- [ ] Users can buy, place, rotate (`0/90/180/270`), and persist all 15 items without clipping or blocking the No-Block Zone.
- [ ] Zero TypeScript errors (`tsc -b`) and clean production build (`npm run build`).
