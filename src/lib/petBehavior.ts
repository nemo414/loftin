import { getCatalogItem } from '../data/catalog.ts';
import type { PlacedItem, RoomGridBounds } from '../types/loftin.ts';
import { CELL_SIZE, getOccupiedCells, gridToWorld } from './gridUtils.ts';

export type PetBehaviorPhase = 'idle' | 'walk' | 'vocalize';

export interface PetWanderPoint {
  x: number;
  z: number;
}

export function buildBlockedPetCellKeys(placedItems: readonly PlacedItem[]): Set<string> {
  const blocked = new Set<string>();
  for (const item of placedItems) {
    if (item.layer !== 'main') continue;
    if (item.gridX === undefined || item.gridZ === undefined) continue;
    // Allow pet to walk onto its own cozy cat bed
    if (item.itemId === 'furn_cat_bed') continue;
    const cat = getCatalogItem(item.itemId);
    if (!cat) continue;
    const cells = getOccupiedCells(
      item.gridX,
      item.gridZ,
      cat.footprint,
      item.rotation,
      cat.occupiedOffsets,
    );
    for (const c of cells) {
      blocked.add(`${c.gridX},${c.gridZ}`);
    }
  }
  return blocked;
}

export function clampPetToRoomBounds(
  x: number,
  z: number,
  bounds: RoomGridBounds,
): PetWanderPoint {
  const margin = 0.32;
  const minX = -2.0 + margin;
  const maxX = Math.max(minX, -2.0 + bounds.cols * CELL_SIZE - margin);
  const minZ = -2.0 + margin;
  const maxZ = Math.max(minZ, -2.0 + bounds.rows * CELL_SIZE - margin);
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}

/**
 * Picks a cozy walkable floor point inside the room, avoiding furniture cells
 * and keeping travel distance natural even inside huge expanded rooms (up to 50x50).
 */
export function pickPetWanderTarget(
  currentX: number,
  currentZ: number,
  bounds: RoomGridBounds,
  blockedCellKeys: ReadonlySet<string>,
  seed: number,
  homePoint?: PetWanderPoint,
): PetWanderPoint {
  const candidates: PetWanderPoint[] = [];
  const maxRadius = Math.min(3.2, Math.max(1.8, Math.min(bounds.cols, bounds.rows) * CELL_SIZE * 0.45));

  for (let gx = 0; gx < bounds.cols; gx++) {
    for (let gz = 0; gz < bounds.rows; gz++) {
      if (blockedCellKeys.has(`${gx},${gz}`)) continue;
      const [wx, wz] = gridToWorld(gx, gz);
      const dist = Math.hypot(wx - currentX, wz - currentZ);
      if (dist >= 0.45 && dist <= maxRadius) {
        candidates.push({ x: wx, z: wz });
      }
    }
  }

  if (homePoint) {
    const distHome = Math.hypot(homePoint.x - currentX, homePoint.z - currentZ);
    if (distHome >= 0.45 && distHome <= maxRadius * 1.4) {
      candidates.push(homePoint);
    }
  }

  if (candidates.length === 0) {
    for (let gx = 0; gx < bounds.cols; gx++) {
      for (let gz = 0; gz < bounds.rows; gz++) {
        if (blockedCellKeys.has(`${gx},${gz}`)) continue;
        const [wx, wz] = gridToWorld(gx, gz);
        candidates.push({ x: wx, z: wz });
      }
    }
  }

  if (candidates.length === 0) {
    return clampPetToRoomBounds(homePoint?.x ?? currentX, homePoint?.z ?? currentZ, bounds);
  }

  const normalized = Math.abs(Math.floor(seed * 9973 + 31)) % candidates.length;
  return clampPetToRoomBounds(candidates[normalized]!.x, candidates[normalized]!.z, bounds);
}

export function getPetVocalLabel(petId: string, variantIndex: number, isPetted = false): string {
  const isDog = petId === 'pet_shiba';
  if (isPetted) {
    return isDog ? 'Woof! ♥' : 'Purr~ ♥';
  }
  const catLines = ['Meow~', 'Mrrp~', 'Nyaa~'] as const;
  const dogLines = ['Woof!', 'Arf~', 'Bark!'] as const;
  const pool = isDog ? dogLines : catLines;
  return pool[Math.abs(variantIndex) % pool.length]!;
}
