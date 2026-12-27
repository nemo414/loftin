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

## Current Draco `.glb` Hero Models
Total payload: `4,613,932` bytes (`36` models, `<= 8 MB` total CI budget, per-file caps enforced).

| File | Bytes | Role |
| :--- | ---: | :--- |
| `loftin_room_nyc.glb` | 1,854,044 | NYC Winter Apartment shell |
| `loftin_character.glb` | 958,820 | Yuki avatar |
| `loftin_studio.glb` | 874,156 | Warm Walnut Studio shell |
| `loftin_pet_cat.glb` | 215,152 | Mochi the Persian Cat (`Pet_Body`, `Pet_Head`, `Pet_Tail`) |
| `loftin_coffee_station.glb` | 121,824 | Coffee Station desk prop |
| `loftin_char_nyc.glb` | 51,932 | Peter avatar |
| `loftin_pet_shiba.glb` | 50,036 | Kuro the Shiba Inu (`Pet_Body`, `Pet_Head`, `Pet_Tail`) |
| `loftin_plant_monstera.glb` | 48,548 | Monstera Plant |
| `loftin_chair_ergo.glb` | 31,796 | Ergonomic Study Chair |
| `loftin_shelf.glb` | 29,056 | White Bookshelf |
| `loftin_bed_mod.glb` | 26,704 | Minimalist Bed |
| `loftin_vinyl_stand.glb` | 26,564 | Vinyl Record Stand |
| `loftin_wall_guitar.glb` | 26,176 | Wall Electric Guitar |
| `loftin_sofa_cozy.glb` | 22,204 | Warm Lounge Sofa |
| `loftin_wall_gallery.glb` | 19,916 | Gallery Art Grid |
| `loftin_cactus.glb` | 19,004 | Mini Cactus |
| `loftin_pc_tower.glb` | 18,648 | Warm RGB PC Tower |
| `loftin_headphone_stand.glb` | 17,008 | Headphone & Pen Dock |
| `loftin_stool.glb` | 16,444 | Terracotta Stool |
| `loftin_wall_slats.glb` | 15,564 | Acoustic Wood Slats |
| `loftin_togo_chair.glb` | 15,484 | Togo Lounge Chair |
| `loftin_podcast_mic.glb` | 13,968 | Studio Condenser Mic |
| `loftin_monitor_uw.glb` | 13,260 | Ultrawide Monitor frame + mechanical keyboard (live screen overlay) |
| `loftin_wall_shelf.glb` | 12,776 | Floating Plant Shelf |
| `loftin_cat_bed.glb` | 12,732 | Boucle Cat Bed |
| `loftin_wall_pegboard.glb` | 12,720 | Wooden Pegboard |
| `loftin_desk_lamp.glb` | 11,940 | Warm Mushroom Desk Lamp |
| `loftin_side_cabinet.glb` | 10,836 | 2-Drawer Side Cabinet |
| `loftin_books.glb` | 9,728 | Book Stack |
| `loftin_studio_speaker.glb` | 9,616 | Studio Monitor Speaker |
| `loftin_mug.glb` | 9,592 | Coffee Mug on Coaster |
| `loftin_coffee_table.glb` | 9,084 | Modern Coffee Table |
| `loftin_rug_round.glb` | 8,408 | Round Woven Rug |
| `loftin_laptop.glb` | 7,512 | Study Laptop (live screen overlay) |
| `loftin_wall_ac.glb` | 6,560 | Minimalist Wall AC |
| `loftin_floor_lamp.glb` | 6,120 | Arched Brass Lamp |
