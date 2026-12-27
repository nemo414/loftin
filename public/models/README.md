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

## Current Draco `.glb` Models
Total payload: `2,678,348` bytes (`87` models, `2.55 MiB`, `<= 8 MiB` total CI budget, per-file caps enforced).

Legacy multi-character and multi-room shell GLBs (`loftin_character.glb`, `loftin_char_nyc.glb`, `loftin_char_vroid_stand.glb`, `loftin_room_nyc.glb`, `loftin_studio.glb`) were retired in favor of a single rigged 7-clip `loftin_char_vroid.glb` (`465,096` B) and the expandable modular `8x8` to `50x50` Starter Room engine, while keeping all standalone Shop furniture, monitor rigs, architectural desks, designer chairs, and 11 modular windows.

| File | Bytes | Role |
| :--- | ---: | :--- |
| `loftin_char_vroid.glb` | 465,096 | Ren (single rigged 1:1 anime avatar with 7 NLA clips) |
| `loftin_wall_shelf_walnut.glb` | 141,668 | LED Floating Shelves with ivy |
| `loftin_coffee_station.glb` | 121,824 | Coffee Station desk prop |
| `loftin_credenza_walnut.glb` | 100,672 | Walnut Book Credenza (Tier-1 optimized) |
| `loftin_desk_command.glb` | 68,168 | Command Cockpit curved U-shaped desk |
| `loftin_armchair_nyc.glb` | 67,560 | Modern Lounge Armchair (Tier-1 optimized) |
| `loftin_pet_cat.glb` | 61,440 | Mochi the Persian Cat (3 NLA clips, 6 fur coats) |
| `loftin_rug_cream.glb` | 61,140 | Cream Woven Rug |
| `loftin_monitor_triple.glb` | 54,500 | Triple Monitor Rig (live screen overlay) |
| `loftin_alcove_shelf.glb` | 45,984 | Slatted Alcove Shelf (Tier-1 optimized) |
| `loftin_monitor_studio.glb` | 24,308 | Studio Curved Monitor (Tier-1 optimized, live screen overlay) |
| `loftin_plant_nyc.glb` | 50,492 | NYC Potted Plant (extracted) |
| `loftin_pet_shiba.glb` | 50,036 | Kuro the Shiba Inu (`Pet_Body`, `Pet_Head`, `Pet_Tail`) |
| `loftin_monitor_tie.glb` | 49,072 | TIE-Fighter Triple Rig (live screen overlay) |
| `loftin_plant_monstera.glb` | 48,548 | Monstera Plant |
| `loftin_monitor_hex.glb` | 41,992 | 6-Monitor Command Wall (live screen overlays) |
| `loftin_monitor_dual_arm.glb` | 37,208 | Articulated Dual Arm Rig (live screen overlays) |
| `loftin_chair_boss.glb` | 35,920 | CEO Boss Executive Chair (2x2, desk chair) |
| `loftin_chair_walnut.glb` | 32,784 | Studio Mesh Chair (extracted) |
| `loftin_chair_walnut_tuft.glb` | 27,468 | Walnut Boss Swivel Chair |
| `loftin_chair_exec_cream.glb` | 26,340 | Cream Executive Chair |
| `loftin_chair_papasan.glb` | 23,076 | Cozy Papasan Nest Chair (2x2 lounge) |
| `loftin_chair_egg.glb` | 16,588 | Sculpted Swan Egg Chair (2x2 lounge) |
| `loftin_chair_ball.glb` | 14,712 | Mod Pod Ball Chair (2x2 lounge) |
| `loftin_chair_retro_office.glb` | 19,416 | Mid-Century Task Chair |
| `loftin_chair_eames.glb` | 10,640 | Scandi Molded Shell Chair |
| `loftin_monitor_dev.glb` | 32,124 | Dev Horizontal + Vertical Rig (live screen overlay) |
| `loftin_chair_ergo.glb` | 31,796 | Ergonomic Study Chair |
| `loftin_shelf.glb` | 29,056 | White Bookshelf |
| `loftin_desk_l_left.glb` | 28,096 | L-Shaped Desk (Right Wing) |
| `loftin_desk_l_right.glb` | 28,080 | L-Shaped Desk (Left Wing) |
| `loftin_bed_mod.glb` | 26,704 | Minimalist Bed |
| `loftin_vinyl_stand.glb` | 26,564 | Vinyl Record Stand |
| `loftin_wall_guitar.glb` | 26,176 | Wall Electric Guitar |
| `loftin_dresser_nyc.glb` | 24,536 | NYC 4-Drawer Dresser (extracted) |
| `loftin_desk_corner.glb` | 23,924 | Corner Rounded Desk |
| `loftin_monitor_dual.glb` | 23,704 | Dual Studio Monitors (live screen overlays) |
| `loftin_window_garden.glb` | 23,364 | Sunlit Garden greenhouse window |
| `loftin_desk_exec_curve.glb` | 22,956 | Executive Curved Desk |
| `loftin_wall_bookshelf_nyc.glb` | 22,240 | NYC Wall Book Tower (extracted) |
| `loftin_sofa_cozy.glb` | 22,204 | Warm Lounge Sofa |
| `loftin_wall_collage_nyc.glb` | 21,856 | NYC Note Collage (extracted) |
| `loftin_window_glass_block.glb` | 20,744 | Retro Glass Block window (frosted live tint) |
| `loftin_window_arch.glb` | 19,940 | Classic Arched Radius window (plaster spandrel) |
| `loftin_wall_gallery.glb` | 19,916 | Gallery Art Grid |
| `loftin_cactus.glb` | 19,004 | Mini Cactus |
| `loftin_pc_tower.glb` | 18,648 | Warm RGB PC Tower |
| `loftin_desk_compact.glb` | 18,484 | Compact Study Desk |
| `loftin_bench_nyc.glb` | 18,336 | NYC Side Bench (extracted) |
| `loftin_desk_nyc.glb` | 18,016 | NYC Steel Study Desk (extracted) |
| `loftin_headphone_stand.glb` | 17,008 | Headphone & Pen Dock |
| `loftin_chair_nyc.glb` | 16,640 | NYC Task Chair (extracted) |
| `loftin_stool.glb` | 16,444 | Terracotta Stool |
| `loftin_window_bay.glb` | 16,400 | Cozy Reading Bay window |
| `loftin_window_lunette.glb` | 16,108 | Half-Moon Lunette window (plaster spandrel) |
| `loftin_window_french.glb` | 15,832 | Classic French Double window |
| `loftin_wall_slats.glb` | 15,564 | Acoustic Wood Slats |
| `loftin_togo_chair.glb` | 15,484 | Togo Lounge Chair |
| `loftin_monitor_stacked_laptop.glb` | 15,228 | Laptop + External Monitor (live screen overlays) |
| `loftin_monitor_single.glb` | 15,060 | Single Studio Monitor (live screen overlay) |
| `loftin_window_casement.glb` | 14,584 | Slim Black Casement window |
| `loftin_podcast_mic.glb` | 13,968 | Studio Condenser Mic |
| `loftin_window_awning.glb` | 13,636 | Modern Black Awning window |
| `loftin_monitor_uw.glb` | 13,260 | Ultrawide Monitor frame + mechanical keyboard (live screen overlay) |
| `loftin_desk_walnut.glb` | 13,020 | Walnut Studio Desk (extracted) |
| `loftin_window_picture.glb` | 13,008 | Panoramic Picture window |
| `loftin_wall_shelf.glb` | 12,776 | Floating Plant Shelf |
| `loftin_cat_bed.glb` | 12,732 | Boucle Cat Bed |
| `loftin_wall_pegboard.glb` | 12,720 | Wooden Pegboard |
| `loftin_bed_nyc.glb` | 12,360 | NYC Loft Bed (extracted) |
| `loftin_desk_lamp.glb` | 11,940 | Warm Mushroom Desk Lamp |
| `loftin_side_cabinet.glb` | 10,836 | 2-Drawer Side Cabinet |
| `loftin_books.glb` | 9,728 | Book Stack |
| `loftin_studio_speaker.glb` | 9,616 | Studio Monitor Speaker |
| `loftin_mug.glb` | 9,592 | Coffee Mug on Coaster |
| `loftin_coffee_table.glb` | 9,084 | Modern Coffee Table |
| `loftin_rug_round.glb` | 8,408 | Round Woven Rug |
| `loftin_window_round.glb` | 8,392 | Circular Porthole window (plaster spandrel) |
| `loftin_laptop.glb` | 7,512 | Study Laptop (live screen overlay) |
| `loftin_wall_ac.glb` | 6,560 | Minimalist Wall AC |
| `loftin_lamp_mushroom.glb` | 6,496 | Amber Mushroom Lamp (extracted) |
| `loftin_floor_lamp.glb` | 6,120 | Arched Brass Lamp |
| `loftin_plant_terracotta.glb` | 4,488 | Corner Leaf Plant (extracted) |
| `loftin_plant_snake.glb` | 4,208 | Potted Snake Plant (extracted) |
| `loftin_wall_sconce_nyc.glb` | 3,828 | Warm Brass Wall Sconce (extracted) |
| `loftin_laptop_red.glb` | 3,496 | Creator Red Laptop (extracted) |
| `loftin_lamp_walnut.glb` | 3,092 | Walnut Globe Desk Lamp (extracted) |
