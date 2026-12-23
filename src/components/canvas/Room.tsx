import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { getCatalogItem } from '../../data/catalog.ts';
import {
  ALL_SLOT_TRANSFORMS,
  GRID_SIZE,
  canPlaceItem,
  getAllowedSlotsForItem,
  getFootprintWorldCenter,
  getOccupiedCells,
  gridToWorld,
  isNoBlockZone,
  isReservedMainCell,
} from '../../lib/gridUtils.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import type { PlacedItem, RotationDeg, TimeOfDay } from '../../types/loftin.ts';
import { FurnitureItem } from './FurnitureItem.tsx';
import { GlbModel } from './GlbModel.tsx';

const STUDIO_GLB_URL = '/models/loftin_studio.glb';

const GRID_CELLS: readonly { gridX: number; gridZ: number }[] = Array.from(
  { length: GRID_SIZE * GRID_SIZE },
  (_, index) => ({
    gridX: index % GRID_SIZE,
    gridZ: Math.floor(index / GRID_SIZE),
  }),
);

function RoomPlaceholderFallback() {
  return (
    <group name="room-fallback">
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.1, 4.0]} />
        <meshStandardMaterial color="#C99663" roughness={0.65} />
      </mesh>
      <mesh position={[-2.08, 1.35, -0.08]} receiveShadow>
        <boxGeometry args={[0.16, 2.7, 4.16]} />
        <meshStandardMaterial color="#EFE6D8" roughness={0.85} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[4.0, 2.7, 0.16]} />
        <meshStandardMaterial color="#EFE6D8" roughness={0.85} side={THREE.FrontSide} />
      </mesh>
    </group>
  );
}

interface RoomProps {
  timeOfDay: TimeOfDay;
  pendingItemId: string | null;
  pendingRotation: RotationDeg;
  selectedInstanceId: string | null;
  isMovingSelected: boolean;
  onPlaceOnCell: (gridX: number, gridZ: number) => void;
  onPlaceOnSlot: (slotId: string) => void;
  onSelectInstance: (instanceId: string | null) => void;
}

export function Room({
  pendingItemId,
  pendingRotation,
  selectedInstanceId,
  isMovingSelected,
  onPlaceOnCell,
  onPlaceOnSlot,
  onSelectInstance,
}: RoomProps) {
  const [hoveredCell, setHoveredCell] = useState<{ gridX: number; gridZ: number } | null>(null);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItems = useRoomStore((s) => s.placedItems);

  const pendingCatalog = pendingItemId ? getCatalogItem(pendingItemId) : undefined;
  const selectedItem = selectedInstanceId
    ? placedItems.find((item) => item.instanceId === selectedInstanceId)
    : undefined;
  const selectedCatalog = selectedItem ? getCatalogItem(selectedItem.itemId) : undefined;

  const previewState = useMemo(() => {
    if (!isEditMode || !hoveredCell) return null;

    if (
      pendingCatalog &&
      (pendingCatalog.layer === 'flooring' || pendingCatalog.layer === 'main')
    ) {
      const candidate: PlacedItem = {
        instanceId: '__preview__',
        itemId: pendingCatalog.id,
        layer: pendingCatalog.layer,
        gridX: hoveredCell.gridX,
        gridZ: hoveredCell.gridZ,
        rotation: pendingRotation,
      };
      const cells = getOccupiedCells(
        hoveredCell.gridX,
        hoveredCell.gridZ,
        pendingCatalog.footprint,
        pendingRotation,
      );
      return {
        valid: canPlaceItem(candidate, placedItems),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    if (
      isMovingSelected &&
      selectedItem &&
      selectedCatalog &&
      (selectedCatalog.layer === 'flooring' || selectedCatalog.layer === 'main')
    ) {
      const candidate: PlacedItem = {
        ...selectedItem,
        gridX: hoveredCell.gridX,
        gridZ: hoveredCell.gridZ,
      };
      const cells = getOccupiedCells(
        hoveredCell.gridX,
        hoveredCell.gridZ,
        selectedCatalog.footprint,
        selectedItem.rotation,
      );
      return {
        valid: canPlaceItem(candidate, placedItems, selectedItem.instanceId),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    return null;
  }, [
    hoveredCell,
    isEditMode,
    isMovingSelected,
    pendingCatalog,
    pendingRotation,
    placedItems,
    selectedCatalog,
    selectedItem,
  ]);

  const activeSlotTargets = useMemo(() => {
    if (
      !isEditMode ||
      !pendingCatalog ||
      (pendingCatalog.layer !== 'surface' && pendingCatalog.layer !== 'wall')
    ) {
      return [];
    }
    const allowed = getAllowedSlotsForItem(pendingCatalog.id);
    return allowed
      .filter((slotId) => !placedItems.some((item) => item.slotId === slotId))
      .map((slotId) => ALL_SLOT_TRANSFORMS[slotId])
      .filter((slot): slot is NonNullable<typeof slot> => slot !== undefined);
  }, [isEditMode, pendingCatalog, placedItems]);

  return (
    <group name="room-diorama">
      {/* Blender-authored Draco GLB Studio Room (auto-falls back to placeholder if missing) */}
      <GlbModel url={STUDIO_GLB_URL} fallback={<RoomPlaceholderFallback />} />

      {/* Placed Furniture & Props from Shop */}
      <group name="placed-items">
        {placedItems.map((placed) => {
          const catalogItem = getCatalogItem(placed.itemId);
          if (!catalogItem) return null;

          if (placed.layer === 'surface' || placed.layer === 'wall') {
            const slot = placed.slotId ? ALL_SLOT_TRANSFORMS[placed.slotId] : undefined;
            if (!slot) return null;
            return (
              <FurnitureItem
                key={placed.instanceId}
                itemId={placed.itemId}
                position={slot.position}
                rotationY={slot.rotationY}
                isEditMode={isEditMode}
                isSelected={selectedInstanceId === placed.instanceId}
                onSelect={() => onSelectInstance(placed.instanceId)}
              />
            );
          }

          if (placed.gridX === undefined || placed.gridZ === undefined) return null;
          const [wx, wz] = getFootprintWorldCenter(
            placed.gridX,
            placed.gridZ,
            catalogItem.footprint,
            placed.rotation,
          );
          const rotRad = (placed.rotation * Math.PI) / 180;
          return (
            <FurnitureItem
              key={placed.instanceId}
              itemId={placed.itemId}
              position={[wx, 0, wz]}
              rotationY={rotRad}
              isEditMode={isEditMode}
              isSelected={selectedInstanceId === placed.instanceId}
              onSelect={() => onSelectInstance(placed.instanceId)}
            />
          );
        })}
      </group>

      {/* Edit Room 8x8 Grid Overlay + No-Block Zone + Slot Markers */}
      {isEditMode && (
        <group name="edit-grid-overlay">
          {GRID_CELLS.map((cell) => {
            const [wx, wz] = gridToWorld(cell.gridX, cell.gridZ);
            const key = `${cell.gridX},${cell.gridZ}`;
            const isPreview = previewState?.keys.has(key) ?? false;
            const noBlock = isNoBlockZone(cell);
            const reserved = isReservedMainCell(cell);

            let color = '#FFFFFF';
            let opacity = 0.08;
            if (isPreview) {
              color = previewState?.valid ? '#7A9A7E' : '#C84B31';
              opacity = 0.55;
            } else if (noBlock) {
              color = '#C84B31';
              opacity = 0.42;
            } else if (reserved) {
              color = '#6E6A66';
              opacity = 0.22;
            }

            return (
              <mesh
                key={key}
                position={[wx, 0.018, wz]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHoveredCell(cell);
                }}
                onPointerOut={() => {
                  setHoveredCell((prev) =>
                    prev && prev.gridX === cell.gridX && prev.gridZ === cell.gridZ
                      ? null
                      : prev,
                  );
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (pendingItemId || isMovingSelected) {
                    onPlaceOnCell(cell.gridX, cell.gridZ);
                  } else {
                    onSelectInstance(null);
                  }
                }}
              >
                <planeGeometry args={[0.46, 0.46]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={opacity}
                  depthWrite={false}
                />
              </mesh>
            );
          })}

          {activeSlotTargets.map((slot) => (
            <mesh
              key={slot.id}
              position={[
                slot.position[0],
                slot.position[1] + (slot.layer === 'surface' ? 0.02 : 0),
                slot.position[2] + (slot.layer === 'wall' ? 0.03 : 0),
              ]}
              rotation={
                slot.layer === 'surface'
                  ? [-Math.PI / 2, 0, 0]
                  : [0, slot.rotationY, 0]
              }
              onClick={(e) => {
                e.stopPropagation();
                onPlaceOnSlot(slot.id);
              }}
            >
              <circleGeometry args={[slot.layer === 'surface' ? 0.09 : 0.14, 20]} />
              <meshBasicMaterial
                color="#7A9A7E"
                transparent
                opacity={0.75}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
