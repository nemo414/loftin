# 3D_ASSET_SPEC.md — Procedural MVP & Future GLB Pipeline

## 1. MVP Procedural Low-Poly Standard
During Phases 1-4, all 3D models are built procedurally using Three.js primitives so the app runs immediately with zero external asset bottlenecks.
- Use `flatShading: false` with matte `meshStandardMaterial` (`roughness: 0.85`).
- Group each furniture item's meshes inside a `<group>` whose local origin `(0, 0, 0)` sits at the **bottom-center** of the object (resting cleanly on `y = 0` or the desk surface height).

## 2. Future Blender -> Draco GLB Swap-In Standard
When replacing procedural placeholders with custom Blender `.glb` assets:
- **Triangle Budgets:**
  - Base Room (floor + 2 walls + window): `<= 1,500 tris`
  - Character Avatar (rigged): `<= 3,500 tris`
  - Large Furniture (`main` layer): `<= 800 tris` each
  - Small Props (`surface` / `wall` layer): `<= 300 tris` each
- **Total Initial Payload:** Base room + character `< 5 MB` combined.
- **Compression & Textures:**
  - Export `.glb` with **Draco compression** enabled.
  - Use a shared `256x256` **Color Palette Texture** + baked Ambient Occlusion (no real-time heavy PBR maps).
- **Required Character Animation Clips:**
  1. `Idle_Stand`
  2. `Walk`
  3. `Sit_Focus`
  4. `Sit_Break`
  5. `Celebrate`
- **Lazy Loading:** Only fetch `.glb` files for items currently placed in `placedItems`. Shop previews use lightweight 2D thumbnails or icons.
