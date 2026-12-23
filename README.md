# Loftin — Vibe Coding Documentation Bundle

Welcome to the **Loftin** (*Lock in, find your method, build your room*) project documentation bundle. These files are specifically structured for AI-assisted development (vibe coding) in **Antigravity IDE**.

## Included Files
| File | Purpose |
| :--- | :--- |
| `AGENTS.md` | Strict rules, guardrails, and verification commands the AI agent must obey every turn. |
| `PRD.md` | Full Product Requirements Document (vision, scope, mechanics, 15-item catalog, acceptance criteria). |
| `HANDOFF.md` | 4-Phase execution plan with exact folder structure and milestone gates. |
| `DESIGN.md` | Visual identity, color palette, glassmorphism HUD, split-screen `<600px` layout, and 3D art direction. |
| `DATA_CONTRACT.md` | TypeScript interfaces, Zustand store schemas, 8x8 grid math, and offline storage adapter spec. |
| `3D_ASSET_SPEC.md` | Procedural low-poly MVP guidelines + future Blender-to-GLB swap-in standards. |
| `PROGRESS.md` | Living checklist and cross-session memory file updated by the agent after each phase. |

## How to Start in Antigravity
1. Extract all files into the root of your project folder (or inside `/docs` and keep `AGENTS.md` at root).
2. Send this exact starter prompt to your Antigravity agent:

> Read `AGENTS.md`, `PRD.md`, `HANDOFF.md`, `DESIGN.md`, `DATA_CONTRACT.md`, `3D_ASSET_SPEC.md`, and `PROGRESS.md` carefully. Acknowledge the constraints, then execute **Phase 1 only** from `HANDOFF.md`. Run `npx tsc -b` and `npm run build` to verify before finishing, and update `PROGRESS.md`. Do not start Phase 2 until I review Phase 1.

3. Whenever you open a fresh chat thread, send:

> Read `AGENTS.md` and `PROGRESS.md` to restore context. Continue with the next unchecked phase in `HANDOFF.md`.
