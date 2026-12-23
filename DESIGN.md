# DESIGN.md — Loftin Design System & Visual Direction

## 1. Visual Philosophy
**Cozy, Warm, Uncluttered.** The 3D room is always the hero. UI elements must float lightly over the canvas without competing for attention or blocking the character.

---

## 2. Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `bg-day` | `#F3EFE6` | Canvas background (Warm Sand — Day Mode) |
| `bg-night` | `#1E222B` | Canvas background (Deep Slate — Night Mode) |
| `accent-primary` | `#D96B43` | Terracotta — Primary CTA (*Start Lock In*), active states |
| `accent-secondary` | `#7A9A7E` | Sage Green — Completed tasks, focus progress, positive feedback |
| `surface-glass` | `rgba(255, 255, 255, 0.80)` | Floating HUD panels (with `backdrop-blur-md`) |
| `surface-glass-dark` | `rgba(30, 34, 43, 0.78)` | Floating HUD panels in Night Mode |
| `text-primary` | `#2C2A29` | Warm Charcoal for high-readability text |
| `text-muted` | `#6E6A66` | Secondary labels, timestamps, hints |
| `danger` | `#C84B31` | Abort session warning, No-Block Zone highlight |

---

## 3. Typography & Shape
- **Font Family:** `Inter` or `Plus Jakarta Sans` (clean geometric sans-serif) for UI; `JetBrains Mono` or tabular numerals (`tabular-nums`) for the Timer so digits never jitter.
- **Border Radius:** Soft and friendly — `rounded-2xl` (`16px`) for modals/drawers, `rounded-full` for floating pills and buttons.
- **Elevation:** Subtle borders (`border border-black/5` or `border-white/10`) and soft ambient shadows (`shadow-sm` / `shadow-md`). Never use harsh neon glows.

---

## 4. HUD Layout & Split-Screen Rules

### Fullscreen (`>= 600px` width)
- **Top-Left:** Coin balance pill + Camera Switcher (`Iso` | `Top` | `Desk`).
- **Top-Right:** Collapsible `TaskDrawer` toggle, `SoundMixer`, `Shop`, `Edit Room`, `Study Profile`.
- **Bottom-Center:** Floating `TimerWidget` pill (Method selector, Timer display, *Start/Stop Lock In* button).

### Split-Screen Compact Mode (`< 600px` width)
- Collapse Top-Right & Camera buttons into a single compact menu icon in the Top-Left next to the Coin pill.
- Shrink `TimerWidget` into a sleek single-row translucent bar at the bottom so the 3D character and desk remain unobstructed in the center.

### Focus Lock State (`isLockingIn === true`)
- Hide or disable `Shop` and `Edit Room` buttons to eliminate mid-session decoration temptations.

---

## 5. 3D Art Direction & Lighting
- **Shading:** Stylized low-poly with flat/soft matte materials (`roughness: 0.85`, `metalness: 0.05`).
- **Lighting Setup:**
  - Soft warm `ambientLight` (`#FFF8EE`, intensity `0.7`).
  - One soft `directionalLight` casting subtle shadows (`#FFEAD0`, intensity `1.1`) for cozy sunlight feel.
  - Warm `pointLight` near the desk lamp (toggled brighter in Night Mode).
- **Backface Culling:** Front-facing exterior walls must never obstruct the `isometric` camera, while interior walls remain visible in `lockin` view.

---

## 6. Visual References (to be filled)
Put images in `docs/refs/` and record what to copy from each. Until filled, use sections 1-5.

| Area | File | Take from it | Do not take |
| :--- | :--- | :--- | :--- |
| Room layout | `docs/refs/room-pixel.png` | Arrangement, wall shelves, rug, personal objects | Purple palette and pixel texture in default mode |
| Lock In view | `docs/refs/lockin-night.png` | Rear view, lamp beam, glowing screen, writing hand | Traced artwork (signed illustration; inspiration only) |
| Window & weather | `docs/refs/window-rain.png` | Wide window in front of desk, gradient sky, rain, headphones | Sketch lines, cluttered wall |
| HUD & timer | `docs/refs/timer-ring.png`, `docs/refs/timer-dial.png` | Thick rounded arc, tick marks, large centered number | Purple/white palette, full-screen layout that hides the room |
| Modals & shop | | | |

---

## 7. Identity & Atmosphere (overrides earlier Day/Night rules)
- **Identity:** a lofi study app where the user has a personal space.
- **Time of day follows the device clock:** `morning` 05-10 (soft, slightly cool), `noon` 10-15 (neutral, brightest), `afternoon` 15-18 (golden, long shadows), `night` 18-05 (deep blue, desk lamp is the key light). Transition smoothly; re-check every minute and when the tab becomes visible.
- **Atmosphere lock:** default is Auto; the user may lock any of the four.
- **HUD:** light glass for morning/noon/afternoon, dark glass for night.
- **Window and sky:** the window sits on the back wall above the desk. The sky behind the whole diorama changes with time of day.
- **Always visible below 600px (including 450px):** character, timer, window.

## 8. Lock In Camera
- `lockin` (default, proposal): three-quarter rear view showing hands, desk lamp, and window.
- During focus the user may also switch to `isometric` or `topdown` (view only, no editing). Remember the last choice.
- Companion cues: typing/writing motion, slow breathing, lamp glow, movement outside the window.

## 9. Weather (post-MVP)
- Bought in the Shop. Shows through the window AND across the sky behind the room, never inside the room.
- Each weather has matching procedural sound with its own volume in SoundMixer.
- Purely cosmetic: no effect on coins. Price and list are undecided.

## 10. Render Style & Window
- **Default:** 3D with flat cartoon colors, using the palette in section 2. References do not change the default palette.
- **Pixel mode (post-MVP, sold in Shop):** the same 3D scene rendered at low resolution and upscaled with nearest-neighbor filtering. No per-direction sprites; all cameras and rotations keep working. HUD stays sharp.
- **Window:** one wide window on the back wall behind the desk, spanning about grid X 2-5.

## 11. Pets (post-MVP)
- Bought in the Shop, not free. Sleeps in the room; cosmetic only.

## 12. Timer
- **Idle:** ring dial with method and preset selector.
- **Running:** shrinks to a compact ring pill with MM:SS so room, character, and window stay visible. Always compact below 600px.
- Colors follow section 2 (terracotta arc, sage progress).

## 13. Shop, Money & Pets (all post-MVP)
- Items are bought with study coins. Players may also buy coins with real money.
- Real-money coins REQUIRE a backend first: accounts, server-held coin balance, verified payments. Never grant paid coins from client code or localStorage. A Steam build must use Steam's purchase system.
- **Item of the month:** one limited item per month; needs a server-provided date and catalog.
- **Pets react:** sleep during focus, wake on break, celebrate on session completion.
