import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ERGONOMIC_CHAIR_ID, getCatalogItem } from '../../data/catalog.ts';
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
import { TIME_OF_DAY_PRESETS } from '../../lib/timeOfDay.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { PlacedItem, RotationDeg, TimeOfDay } from '../../types/loftin.ts';
import { ErgonomicChairMesh, FurnitureItem } from './FurnitureItem.tsx';

const FLOOR_PLANKS = [
  { x: -1.75, color: '#D9C3A3' },
  { x: -1.25, color: '#D1BA99' },
  { x: -0.75, color: '#DBC5A6' },
  { x: -0.25, color: '#D3BC9C' },
  { x: 0.25, color: '#D9C3A3' },
  { x: 0.75, color: '#D0B998' },
  { x: 1.25, color: '#DAC4A4' },
  { x: 1.75, color: '#D2BB9B' },
] as const;

const GRID_CELLS: readonly { gridX: number; gridZ: number }[] = Array.from(
  { length: GRID_SIZE * GRID_SIZE },
  (_, index) => ({
    gridX: index % GRID_SIZE,
    gridZ: Math.floor(index / GRID_SIZE),
  }),
);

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
  timeOfDay,
  pendingItemId,
  pendingRotation,
  selectedInstanceId,
  isMovingSelected,
  onPlaceOnCell,
  onPlaceOnSlot,
  onSelectInstance,
}: RoomProps) {
  const lampBulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lampShadeInnerRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hoveredCell, setHoveredCell] = useState<{ gridX: number; gridZ: number } | null>(null);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItems = useRoomStore((s) => s.placedItems);
  const equippedChairId = useUserStore((s) => s.equippedChairId);

  const pendingCatalog = pendingItemId ? getCatalogItem(pendingItemId) : undefined;
  const selectedItem = selectedInstanceId
    ? placedItems.find((item) => item.instanceId === selectedInstanceId)
    : undefined;
  const selectedCatalog = selectedItem ? getCatalogItem(selectedItem.itemId) : undefined;

  // Compute live hover footprint preview for placing or moving a grid item.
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

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 4);
    const targetEmissive = TIME_OF_DAY_PRESETS[timeOfDay].lampEmissiveIntensity;

    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampBulbMatRef.current.emissiveIntensity,
        targetEmissive,
        t,
      );
    }
    if (lampShadeInnerRef.current) {
      lampShadeInnerRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampShadeInnerRef.current.emissiveIntensity,
        targetEmissive * 0.45,
        t,
      );
    }
  });

  return (
    <group name="room-diorama">
      {/* 8x8 Floor Slab (4m x 4m, top surface at y = 0) */}
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.18, 4.0]} />
        <meshStandardMaterial
          color="#B89B78"
          roughness={0.85}
          metalness={0.05}
          flatShading={false}
        />
      </mesh>

      {/* Subtle wood plank strips */}
      <group position={[0, 0.001, 0]}>
        {FLOOR_PLANKS.map((plank) => (
          <mesh key={plank.x} position={[plank.x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[0.49, 3.98]} />
            <meshStandardMaterial
              color={plank.color}
              roughness={0.85}
              metalness={0.05}
              flatShading={false}
            />
          </mesh>
        ))}
      </group>

      {/* Left Wall (X = -2.0, extends outward to -2.14, backface culled) */}
      <mesh position={[-2.07, 1.25, -0.07]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.5, 4.14]} />
        <meshStandardMaterial
          color="#EFE8DC"
          roughness={0.85}
          metalness={0.05}
          side={THREE.FrontSide}
          flatShading={false}
        />
      </mesh>

      {/* Back Wall (Z = -2.0) built from 4 non-overlapping segments around the window cutout */}
      <group name="back-wall">
        {/* Left pillar: X in [-2.0, -0.95] */}
        <mesh position={[-1.475, 1.25, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 2.5, 0.14]} />
          <meshStandardMaterial
            color="#EFE8DC"
            roughness={0.85}
            metalness={0.05}
            side={THREE.FrontSide}
            flatShading={false}
          />
        </mesh>
        {/* Right pillar: X in [+0.95, +2.0] */}
        <mesh position={[1.475, 1.25, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 2.5, 0.14]} />
          <meshStandardMaterial
            color="#EFE8DC"
            roughness={0.85}
            metalness={0.05}
            side={THREE.FrontSide}
            flatShading={false}
          />
        </mesh>
        {/* Lower wall below window sill: Y in [0, 0.90] */}
        <mesh position={[0, 0.45, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.9, 0.14]} />
          <meshStandardMaterial
            color="#EFE8DC"
            roughness={0.85}
            metalness={0.05}
            side={THREE.FrontSide}
            flatShading={false}
          />
        </mesh>
        {/* Upper header above window: Y in [2.15, 2.50] */}
        <mesh position={[0, 2.325, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.35, 0.14]} />
          <meshStandardMaterial
            color="#EFE8DC"
            roughness={0.85}
            metalness={0.05}
            side={THREE.FrontSide}
            flatShading={false}
          />
        </mesh>
      </group>

      {/* Interior Baseboard Trim */}
      <mesh position={[-1.99, 0.04, 0]} receiveShadow>
        <boxGeometry args={[0.02, 0.08, 4.0]} />
        <meshStandardMaterial color="#B89872" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[0.01, 0.04, -1.99]} receiveShadow>
        <boxGeometry args={[3.98, 0.08, 0.02]} />
        <meshStandardMaterial color="#B89872" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>

      {/* Wide Window Frame & Translucent Glass (grid X 2..5) */}
      <group name="back-window">
        {/* Interior sill ledge */}
        <mesh position={[0, 0.9, -2.04]} castShadow receiveShadow>
          <boxGeometry args={[2.02, 0.045, 0.22]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Top frame */}
        <mesh position={[0, 2.13, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.04, 0.16]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Left jamb */}
        <mesh position={[-0.9275, 1.515, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 1.19, 0.16]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Right jamb */}
        <mesh position={[0.9275, 1.515, -2.07]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 1.19, 0.16]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Center vertical mullion */}
        <mesh position={[0, 1.515, -2.07]} castShadow>
          <boxGeometry args={[0.04, 1.19, 0.05]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Subtle glass pane */}
        <mesh position={[0, 1.515, -2.09]}>
          <planeGeometry args={[1.82, 1.19]} />
          <meshStandardMaterial
            color="#D7ECFF"
            transparent
            opacity={0.12}
            depthWrite={false}
            roughness={0.2}
            metalness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Default Study Desk — 2x1 at (3,0)-(4,0), world center (0, 0, -1.75), origin at bottom-center */}
      <group name="default-desk" position={[0, 0, -1.75]}>
        {/* Tabletop: top surface at y = 0.72 */}
        <mesh position={[0, 0.6975, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.98, 0.045, 0.48]} />
          <meshStandardMaterial color="#C69C72" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Back modesty rail */}
        <mesh position={[0, 0.57, -0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.21, 0.025]} />
          <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Four legs resting on y = 0 */}
        <mesh position={[-0.44, 0.3375, -0.19]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 0.675, 0.045]} />
          <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0.44, 0.3375, -0.19]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 0.675, 0.045]} />
          <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[-0.44, 0.3375, 0.19]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 0.675, 0.045]} />
          <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0.44, 0.3375, 0.19]} castShadow receiveShadow>
          <boxGeometry args={[0.045, 0.675, 0.045]} />
          <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Slim under-desk drawer on the right */}
        <mesh position={[0.26, 0.625, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.1, 0.4]} />
          <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0.26, 0.625, 0.228]}>
          <boxGeometry args={[0.09, 0.018, 0.016]} />
          <meshStandardMaterial color="#5E4D3C" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Open study notebook in front of the character */}
        <group position={[-0.22, 0.72, 0.09]}>
          <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.01, 0.16]} />
            <meshStandardMaterial color="#526458" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.058, 0.012, 0]} receiveShadow>
            <boxGeometry args={[0.108, 0.006, 0.146]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.058, 0.012, 0]} receiveShadow>
            <boxGeometry args={[0.108, 0.006, 0.146]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Bookmark ribbon */}
          <mesh position={[0, 0.014, 0.01]}>
            <boxGeometry args={[0.008, 0.004, 0.165]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>

        {/* Built-in minimal desk lamp on right-back corner */}
        <group position={[0.4, 0.72, -0.13]} rotation={[0, -0.45, 0]}>
          {/* Matte base */}
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.055, 0.062, 0.024, 20]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Lower arm */}
          <mesh position={[0, 0.11, -0.015]} rotation={[-0.22, 0, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.011, 0.2, 12]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Upper arm reaching forward */}
          <mesh position={[0, 0.28, 0.025]} rotation={[0.55, 0, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.009, 0.2, 12]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Joint cap */}
          <mesh position={[0, 0.205, -0.036]}>
            <sphereGeometry args={[0.014, 12, 12]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Terracotta lampshade angled toward desk center */}
          <group position={[0, 0.34, 0.08]} rotation={[0.38, 0, 0.12]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.03, 0.075, 0.085, 20, 1, true]} />
              <meshStandardMaterial
                color="#D96B43"
                roughness={0.85}
                metalness={0.05}
                side={THREE.FrontSide}
                flatShading={false}
              />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.028, 0.072, 0.082, 20, 1, true]} />
              <meshStandardMaterial
                ref={lampShadeInnerRef}
                color="#FFF3D6"
                emissive="#FFCA7A"
                emissiveIntensity={0.15}
                roughness={0.6}
                metalness={0.0}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.031, 0.016, 16]} />
              <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            {/* Glowing warm bulb */}
            <mesh position={[0, -0.012, 0]}>
              <sphereGeometry args={[0.022, 14, 14]} />
              <meshStandardMaterial
                ref={lampBulbMatRef}
                color="#FFF5DC"
                emissive="#FFCB7D"
                emissiveIntensity={0.25}
                roughness={0.3}
                metalness={0.0}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Default Study Chair — 1x1 at (3,1), world center (-0.25, 0, -1.25), facing -Z */}
      <group name="default-chair" position={[-0.25, 0, -1.25]}>
        {equippedChairId === ERGONOMIC_CHAIR_ID ? (
          <ErgonomicChairMesh />
        ) : (
          <>
            {/* Four wooden legs resting on y = 0 */}
            <mesh position={[-0.17, 0.21, -0.16]} castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.42, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            <mesh position={[0.17, 0.21, -0.16]} castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.42, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            <mesh position={[-0.17, 0.21, 0.16]} castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.42, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            <mesh position={[0.17, 0.21, 0.16]} castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.42, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            {/* Wooden seat frame */}
            <mesh position={[0, 0.415, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.032, 0.4]} />
              <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            {/* Cushioned seat top at y = 0.44 */}
            <mesh position={[0, 0.433, -0.005]} castShadow receiveShadow>
              <boxGeometry args={[0.39, 0.022, 0.37]} />
              <meshStandardMaterial color="#E5D9C8" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            {/* Backrest posts (+Z side so chair faces -Z) */}
            <mesh position={[-0.16, 0.62, 0.175]} rotation={[0.08, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.032, 0.39, 0.03]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            <mesh position={[0.16, 0.62, 0.175]} rotation={[0.08, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.032, 0.39, 0.03]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            {/* Curved-feeling backrest panel */}
            <mesh position={[0, 0.72, 0.185]} rotation={[0.08, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.39, 0.19, 0.038]} />
              <meshStandardMaterial color="#C97E5B" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
          </>
        )}
      </group>

      {/* Placed Furniture & Props */}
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
                position={[wx, 0.006, wz]}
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

          {/* Clickable Slot Markers for Surface / Wall Items */}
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
