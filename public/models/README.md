# Custom Blender `.glb` Assets Drop-In Guide (`3D_ASSET_SPEC.md`)

Loftin supports lazy-loaded **Draco-compressed `.glb`** models with automatic fallback to procedural meshes.

## How to Swap In a Blender `.glb` Model
1. Export your model from **Blender** as `.glb` with:
   - **Origin `(0, 0, 0)`** at the **bottom-center** of the object (`y = 0`).
   - **Draco mesh compression** enabled.
   - **Baked Ambient Occlusion** into a shared `256x256` palette texture for best browser performance.
   - Triangle budgets (`3D_ASSET_SPEC.md`):
     - Base room: `<= 1,500 tris`
     - Character: `<= 3,500 tris`
     - Large furniture (`main`): `<= 800 tris`
     - Small props (`surface`/`wall`): `<= 300 tris`
2. Place the `.glb` file inside `public/models/` (for example `public/models/furn_chair_ergo.glb`).
3. Set `modelUrl: '/models/furn_chair_ergo.glb'` on the matching item in `src/data/catalog.ts`.

Only `.glb` files for items currently placed in `placedItems` are fetched at runtime. If a file is missing, Loftin automatically renders the procedural placeholder without blocking.
