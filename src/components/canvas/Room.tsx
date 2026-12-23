import { useMemo, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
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
  { x: -1.75, color: '#D9C2A0' },
  { x: -1.25, color: '#D0B794' },
  { x: -0.75, color: '#DCC6A5' },
  { x: -0.25, color: '#D3BB98' },
  { x: 0.25, color: '#D9C2A0' },
  { x: 0.75, color: '#CFB693' },
  { x: 1.25, color: '#DBC5A4' },
  { x: 1.75, color: '#D2BA97' },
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
  const lampConeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const laptopScreenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const sunBeamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sunBeamColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].sunBeamColor));
  const [hoveredCell, setHoveredCell] = useState<{ gridX: number; gridZ: number } | null>(null);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItems = useRoomStore((s) => s.placedItems);
  const equippedChairId = useUserStore((s) => s.equippedChairId);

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

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 4);
    const preset = TIME_OF_DAY_PRESETS[timeOfDay];

    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampBulbMatRef.current.emissiveIntensity,
        preset.lampEmissiveIntensity,
        t,
      );
    }
    if (lampShadeInnerRef.current) {
      lampShadeInnerRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampShadeInnerRef.current.emissiveIntensity,
        preset.lampEmissiveIntensity * 0.5,
        t,
      );
    }
    if (lampConeMatRef.current) {
      const targetCone =
        timeOfDay === 'night' ? 0.16 : timeOfDay === 'afternoon' ? 0.06 : 0.0;
      lampConeMatRef.current.opacity = THREE.MathUtils.lerp(
        lampConeMatRef.current.opacity,
        targetCone,
        t,
      );
    }
    if (laptopScreenMatRef.current) {
      const targetScreen = timeOfDay === 'night' ? 0.85 : 0.3;
      laptopScreenMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        laptopScreenMatRef.current.emissiveIntensity,
        targetScreen,
        t,
      );
    }
    if (sunBeamMatRef.current) {
      sunBeamColorRef.current.set(preset.sunBeamColor);
      sunBeamMatRef.current.color.lerp(sunBeamColorRef.current, t);
      sunBeamMatRef.current.opacity = THREE.MathUtils.lerp(
        sunBeamMatRef.current.opacity,
        preset.sunBeamOpacity,
        t,
      );
    }
  });

  return (
    <group name="room-diorama">
      {/* 8x8 Rounded Diorama Floor Base (4m x 4m, top surface at y = 0) */}
      <RoundedBox args={[4.16, 0.22, 4.16]} radius={0.05} smoothness={4} position={[-0.06, -0.11, -0.06]} receiveShadow>
        <meshStandardMaterial color="#8E6F52" roughness={0.85} metalness={0.05} flatShading={false} />
      </RoundedBox>
      <mesh position={[0, -0.015, 0]} receiveShadow>
        <boxGeometry args={[4.02, 0.03, 4.02]} />
        <meshStandardMaterial color="#B89B78" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>

      {/* Warm oak floor plank strips */}
      <group position={[0, 0.001, 0]}>
        {FLOOR_PLANKS.map((plank) => (
          <mesh key={plank.x} position={[plank.x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[0.488, 3.98]} />
            <meshStandardMaterial
              color={plank.color}
              roughness={0.85}
              metalness={0.05}
              flatShading={false}
            />
          </mesh>
        ))}
      </group>

      {/* Left Wall (X = -2.0, extends outward to -2.16, backface culled) */}
      <group name="left-wall">
        <mesh position={[-2.08, 1.25, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 2.5, 4.16]} />
          <meshStandardMaterial
            color="#F3ECE0"
            roughness={0.85}
            metalness={0.05}
            side={THREE.FrontSide}
            flatShading={false}
          />
        </mesh>
        {/* Lower wainscoting panel */}
        <mesh position={[-1.995, 0.4, 0]} receiveShadow>
          <boxGeometry args={[0.012, 0.78, 3.98]} />
          <meshStandardMaterial color="#E5DCD0" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Dado rail trim */}
        <mesh position={[-1.988, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.026, 0.035, 3.99]} />
          <meshStandardMaterial color="#C8AC8B" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Top architectural wall cap */}
        <mesh position={[-2.08, 2.515, -0.08]}>
          <boxGeometry args={[0.18, 0.035, 4.18]} />
          <meshStandardMaterial color="#C5B6A2" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Built-in upper-left cozy wall shelf (y = 2.12, safely above wall_left_center) */}
        <group position={[-1.88, 2.1, -0.65]}>
          <RoundedBox args={[0.2, 0.032, 0.85]} radius={0.012} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#C69C72" roughness={0.85} metalness={0.05} flatShading={false} />
          </RoundedBox>
          {/* Mini books on shelf */}
          <RoundedBox args={[0.11, 0.16, 0.045]} radius={0.008} position={[0, 0.095, -0.22]} castShadow>
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <RoundedBox args={[0.11, 0.14, 0.04]} radius={0.008} position={[0, 0.085, -0.17]} castShadow>
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <RoundedBox args={[0.11, 0.15, 0.042]} radius={0.008} position={[0, 0.09, -0.12]} rotation={[0.18, 0, 0]} castShadow>
            <meshStandardMaterial color="#5E6E85" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          {/* Tiny potted trailing plant on shelf */}
          <mesh position={[0, 0.055, 0.22]} castShadow>
            <cylinderGeometry args={[0.045, 0.035, 0.08, 14]} />
            <meshStandardMaterial color="#EDE4D5" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.02, 0.11, 0.22]} castShadow>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#6D916E" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.06, 0.04, 0.25]} castShadow>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>
      </group>

      {/* Back Wall (Z = -2.0) built from 4 non-overlapping segments around the window cutout */}
      <group name="back-wall">
        <mesh position={[-1.475, 1.25, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 2.5, 0.16]} />
          <meshStandardMaterial color="#F3ECE0" roughness={0.85} metalness={0.05} side={THREE.FrontSide} flatShading={false} />
        </mesh>
        <mesh position={[1.475, 1.25, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 2.5, 0.16]} />
          <meshStandardMaterial color="#F3ECE0" roughness={0.85} metalness={0.05} side={THREE.FrontSide} flatShading={false} />
        </mesh>
        <mesh position={[0, 0.45, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.9, 0.16]} />
          <meshStandardMaterial color="#F3ECE0" roughness={0.85} metalness={0.05} side={THREE.FrontSide} flatShading={false} />
        </mesh>
        <mesh position={[0, 2.325, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.35, 0.16]} />
          <meshStandardMaterial color="#F3ECE0" roughness={0.85} metalness={0.05} side={THREE.FrontSide} flatShading={false} />
        </mesh>
        {/* Lower wainscoting & dado rail on back wall */}
        <mesh position={[0, 0.4, -1.995]} receiveShadow>
          <boxGeometry args={[3.98, 0.78, 0.012]} />
          <meshStandardMaterial color="#E5DCD0" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0, 0.8, -1.988]} castShadow receiveShadow>
          <boxGeometry args={[3.99, 0.035, 0.026]} />
          <meshStandardMaterial color="#C8AC8B" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Top architectural wall cap */}
        <mesh position={[0, 2.515, -2.08]}>
          <boxGeometry args={[4.02, 0.035, 0.18]} />
          <meshStandardMaterial color="#C5B6A2" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
      </group>

      {/* Interior Baseboard Trim */}
      <mesh position={[-1.985, 0.045, 0]} receiveShadow>
        <boxGeometry args={[0.028, 0.09, 4.0]} />
        <meshStandardMaterial color="#B5936E" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[0.01, 0.045, -1.985]} receiveShadow>
        <boxGeometry args={[3.98, 0.09, 0.028]} />
        <meshStandardMaterial color="#B5936E" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>

      {/* Wide Window Frame, Curtains, Sill Succulent & Soft Sunlight Shaft */}
      <group name="back-window">
        <RoundedBox args={[2.06, 0.052, 0.24]} radius={0.015} smoothness={3} position={[0, 0.9, -2.03]} castShadow receiveShadow>
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </RoundedBox>
        <mesh position={[0, 2.13, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.045, 0.18]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[-0.9275, 1.515, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[0.048, 1.19, 0.18]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0.9275, 1.515, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[0.048, 1.19, 0.18]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Center vertical mullion */}
        <mesh position={[0, 1.515, -2.07]} castShadow>
          <boxGeometry args={[0.038, 1.19, 0.05]} />
          <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Subtle glass pane */}
        <mesh position={[0, 1.515, -2.1]}>
          <planeGeometry args={[1.82, 1.19]} />
          <meshStandardMaterial
            color="#D7ECFF"
            transparent
            opacity={0.1}
            depthWrite={false}
            roughness={0.18}
            metalness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Wooden curtain rod + warm linen curtains framing the window */}
        <mesh position={[0, 2.22, -1.94]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 2.26, 12]} />
          <meshStandardMaterial color="#8C6A4A" roughness={0.8} metalness={0.08} />
        </mesh>
        <mesh position={[-1.14, 2.22, -1.94]}>
          <sphereGeometry args={[0.028, 12, 12]} />
          <meshStandardMaterial color="#D9A86C" roughness={0.65} metalness={0.12} />
        </mesh>
        <mesh position={[1.14, 2.22, -1.94]}>
          <sphereGeometry args={[0.028, 12, 12]} />
          <meshStandardMaterial color="#D9A86C" roughness={0.65} metalness={0.12} />
        </mesh>
        {/* Left linen drape pleats */}
        {[-1.02, -0.94, -0.87].map((x, idx) => (
          <mesh key={`l-${idx}`} position={[x, 1.52, -1.94 + (idx % 2) * 0.012]} castShadow receiveShadow>
            <cylinderGeometry args={[0.044, 0.052, 1.38, 12]} />
            <meshStandardMaterial color="#ECE3D3" roughness={0.92} metalness={0.0} flatShading={false} />
          </mesh>
        ))}
        {/* Right linen drape pleats */}
        {[0.87, 0.94, 1.02].map((x, idx) => (
          <mesh key={`r-${idx}`} position={[x, 1.52, -1.94 + (idx % 2) * 0.012]} castShadow receiveShadow>
            <cylinderGeometry args={[0.044, 0.052, 1.38, 12]} />
            <meshStandardMaterial color="#ECE3D3" roughness={0.92} metalness={0.0} flatShading={false} />
          </mesh>
        ))}

        {/* Tiny succulent on window sill */}
        <group position={[-0.68, 0.926, -1.96]}>
          <mesh position={[0, 0.032, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.028, 0.064, 12]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.075, 0]} castShadow>
            <dodecahedronGeometry args={[0.038, 0]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>

        {/* Soft angled window sunbeam / moonbeam shaft */}
        <mesh position={[-0.1, 0.92, -1.3]} rotation={[-0.58, 0, 0]}>
          <planeGeometry args={[1.65, 1.85]} />
          <meshBasicMaterial
            ref={sunBeamMatRef}
            color={TIME_OF_DAY_PRESETS[timeOfDay].sunBeamColor}
            transparent
            opacity={TIME_OF_DAY_PRESETS[timeOfDay].sunBeamOpacity}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Default Study Desk — 2x1 at (3,0)-(4,0), world center (0, 0, -1.75) */}
      <group name="default-desk" position={[0, 0, -1.75]}>
        {/* Rounded beveled oak tabletop: top surface at y = 0.72 */}
        <RoundedBox args={[0.98, 0.048, 0.48]} radius={0.016} smoothness={4} position={[0, 0.696, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#C89F74" roughness={0.85} metalness={0.05} flatShading={false} />
        </RoundedBox>
        {/* Back modesty rail */}
        <RoundedBox args={[0.88, 0.18, 0.024]} radius={0.008} smoothness={2} position={[0, 0.58, -0.2]} castShadow receiveShadow>
          <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
        </RoundedBox>
        {/* Four rounded tapered Scandinavian legs resting on y = 0 */}
        {[
          [-0.43, -0.18, 0.04, -0.04],
          [0.43, -0.18, -0.04, -0.04],
          [-0.43, 0.18, 0.04, 0.04],
          [0.43, 0.18, -0.04, 0.04],
        ].map(([x, z, rotZ, rotX], idx) => (
          <mesh key={idx} position={[x, 0.34, z]} rotation={[rotX, 0, rotZ]} castShadow receiveShadow>
            <cylinderGeometry args={[0.022, 0.015, 0.68, 12]} />
            <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        ))}
        {/* Rounded under-desk drawer on the right */}
        <RoundedBox args={[0.31, 0.105, 0.4]} radius={0.014} smoothness={3} position={[0.26, 0.625, 0.015]} castShadow receiveShadow>
          <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
        </RoundedBox>
        <RoundedBox args={[0.085, 0.016, 0.018]} radius={0.006} position={[0.26, 0.625, 0.222]}>
          <meshStandardMaterial color="#5E4D3C" roughness={0.85} metalness={0.05} />
        </RoundedBox>

        {/* Cozy open laptop angled slightly left (clear of desk_back_center monitor slot) */}
        <group position={[-0.27, 0.72, -0.05]} rotation={[0, 0.18, 0]}>
          <RoundedBox args={[0.24, 0.012, 0.16]} radius={0.005} position={[0, 0.006, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3A3F4B" roughness={0.75} metalness={0.12} />
          </RoundedBox>
          <group position={[0, 0.012, -0.075]} rotation={[-0.22, 0, 0]}>
            <RoundedBox args={[0.24, 0.155, 0.01]} radius={0.005} position={[0, 0.078, 0]} castShadow>
              <meshStandardMaterial color="#3A3F4B" roughness={0.75} metalness={0.12} />
            </RoundedBox>
            <mesh position={[0, 0.078, 0.006]}>
              <planeGeometry args={[0.215, 0.132]} />
              <meshStandardMaterial
                ref={laptopScreenMatRef}
                color="#FFF1D0"
                emissive="#FFDA9E"
                emissiveIntensity={0.45}
                roughness={0.4}
                metalness={0.0}
              />
            </mesh>
          </group>
        </group>

        {/* Open study notebook right in front of the character's hands */}
        <group position={[-0.14, 0.72, 0.13]} rotation={[0, -0.06, 0]}>
          <RoundedBox args={[0.22, 0.01, 0.14]} radius={0.004} position={[0, 0.005, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#526458" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <mesh position={[-0.052, 0.012, 0]} receiveShadow>
            <boxGeometry args={[0.098, 0.005, 0.128]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.052, 0.012, 0]} receiveShadow>
            <boxGeometry args={[0.098, 0.005, 0.128]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.014, 0.01]}>
            <boxGeometry args={[0.008, 0.004, 0.145]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>

        {/* Built-in minimal desk lamp with soft volumetric light cone */}
        <group position={[0.4, 0.72, -0.13]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.014, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.056, 0.064, 0.028, 22]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.11, -0.015]} rotation={[-0.22, 0, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.011, 0.2, 12]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.28, 0.025]} rotation={[0.55, 0, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.009, 0.2, 12]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.205, -0.036]}>
            <sphereGeometry args={[0.015, 12, 12]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </mesh>
          <group position={[0, 0.34, 0.08]} rotation={[0.38, 0, 0.12]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.03, 0.078, 0.09, 22, 1, true]} />
              <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} side={THREE.FrontSide} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.028, 0.075, 0.086, 22, 1, true]} />
              <meshStandardMaterial
                ref={lampShadeInnerRef}
                color="#FFF3D6"
                emissive="#FFCA7A"
                emissiveIntensity={0.2}
                roughness={0.6}
                metalness={0.0}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, 0.042, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.031, 0.018, 16]} />
              <meshStandardMaterial color="#3A3D45" roughness={0.85} metalness={0.05} />
            </mesh>
            <mesh position={[0, -0.012, 0]}>
              <sphereGeometry args={[0.024, 14, 14]} />
              <meshStandardMaterial
                ref={lampBulbMatRef}
                color="#FFF5DC"
                emissive="#FFCB7D"
                emissiveIntensity={0.3}
                roughness={0.3}
                metalness={0.0}
              />
            </mesh>
            {/* Soft warm volumetric lamp beam cone (glows at dusk/night) */}
            <mesh position={[0, -0.22, 0]}>
              <coneGeometry args={[0.28, 0.42, 24, 1, true]} />
              <meshBasicMaterial
                ref={lampConeMatRef}
                color="#FFD38A"
                transparent
                opacity={0.0}
                depthWrite={false}
                side={THREE.DoubleSide}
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
            {[
              [-0.16, -0.15, 0.04, -0.04],
              [0.16, -0.15, -0.04, -0.04],
              [-0.16, 0.15, 0.04, 0.04],
              [0.16, 0.15, -0.04, 0.04],
            ].map(([x, z, rotZ, rotX], idx) => (
              <mesh key={idx} position={[x, 0.205, z]} rotation={[rotX, 0, rotZ]} castShadow receiveShadow>
                <cylinderGeometry args={[0.019, 0.014, 0.41, 12]} />
                <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} />
              </mesh>
            ))}
            <RoundedBox args={[0.42, 0.036, 0.4]} radius={0.014} smoothness={3} position={[0, 0.41, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} />
            </RoundedBox>
            <RoundedBox args={[0.38, 0.034, 0.36]} radius={0.016} smoothness={3} position={[0, 0.435, -0.005]} castShadow receiveShadow>
              <meshStandardMaterial color="#EAE0D2" roughness={0.9} metalness={0.02} />
            </RoundedBox>
            {/* Rounded backrest posts + cozy terracotta backrest */}
            <mesh position={[-0.155, 0.62, 0.175]} rotation={[0.09, 0, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.018, 0.4, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} />
            </mesh>
            <mesh position={[0.155, 0.62, 0.175]} rotation={[0.09, 0, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.018, 0.4, 12]} />
              <meshStandardMaterial color="#9E7752" roughness={0.85} metalness={0.05} />
            </mesh>
            <RoundedBox
              args={[0.4, 0.21, 0.048]}
              radius={0.022}
              smoothness={4}
              position={[0, 0.73, 0.188]}
              rotation={[0.09, 0, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color="#D07A57" roughness={0.88} metalness={0.02} />
            </RoundedBox>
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
