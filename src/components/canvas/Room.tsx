import { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  createBrickPillarTexture,
  createMonitorScreenTexture,
  createPlasterTexture,
  createWoodFloorTexture,
} from '../../lib/proceduralTextures.ts';
import { TIME_OF_DAY_PRESETS } from '../../lib/timeOfDay.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { PlacedItem, RotationDeg, TimeOfDay } from '../../types/loftin.ts';
import { ErgonomicChairMesh, FurnitureItem } from './FurnitureItem.tsx';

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
  const deskLampMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ledStripMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const mushroomLampMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const windowGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hoveredCell, setHoveredCell] = useState<{ gridX: number; gridZ: number } | null>(null);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItems = useRoomStore((s) => s.placedItems);
  const equippedChairId = useUserStore((s) => s.equippedChairId);

  // Procedural offscreen canvas textures (0 external assets, disposed on unmount)
  const textures = useMemo(
    () => ({
      wood: createWoodFloorTexture(),
      brick: createBrickPillarTexture(),
      plaster: createPlasterTexture(),
      monitor: createMonitorScreenTexture(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      textures.wood?.dispose();
      textures.brick?.dispose();
      textures.plaster?.dispose();
      textures.monitor?.dispose();
    };
  }, [textures]);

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

    if (deskLampMatRef.current) {
      deskLampMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        deskLampMatRef.current.emissiveIntensity,
        Math.max(1.1, preset.lampEmissiveIntensity * 1.15),
        t,
      );
    }
    if (ledStripMatRef.current) {
      ledStripMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        ledStripMatRef.current.emissiveIntensity,
        timeOfDay === 'night' ? 2.6 : 1.7,
        t,
      );
    }
    if (mushroomLampMatRef.current) {
      mushroomLampMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        mushroomLampMatRef.current.emissiveIntensity,
        timeOfDay === 'night' ? 1.8 : 0.75,
        t,
      );
    }
    if (windowGlowMatRef.current) {
      const targetWinOpacity =
        timeOfDay === 'night' ? 0.08 : timeOfDay === 'afternoon' ? 0.34 : 0.22;
      windowGlowMatRef.current.opacity = THREE.MathUtils.lerp(
        windowGlowMatRef.current.opacity,
        targetWinOpacity,
        t,
      );
    }
  });

  return (
    <group name="room-diorama">
      {/* Crisp Architectural Floor Slab + Honey Oak Planked Floor */}
      <RoundedBox args={[4.16, 0.1, 4.16]} radius={0.02} smoothness={3} position={[-0.06, -0.055, -0.06]} receiveShadow>
        <meshStandardMaterial color="#DCD6CC" roughness={0.8} metalness={0.04} />
      </RoundedBox>
      <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.0, 4.0]} />
        <meshStandardMaterial
          map={textures.wood ?? undefined}
          color={textures.wood ? '#FFFFFF' : '#C99663'}
          roughness={0.56}
          metalness={0.04}
        />
      </mesh>

      {/* Minimalist Cream Woven Rug centered under the studio chair (catches 3x3 window shadow!) */}
      <RoundedBox args={[2.0, 0.012, 1.88]} radius={0.004} smoothness={2} position={[-0.12, 0.006, 0.12]} receiveShadow>
        <meshStandardMaterial color="#E6DDD1" roughness={0.94} metalness={0.0} />
      </RoundedBox>

      {/* Corner Exposed Terracotta Brick Pillar (Back-Left Corner) */}
      <mesh position={[-1.78, 1.35, -1.78]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 2.7, 0.44]} />
        <meshStandardMaterial
          map={textures.brick ?? undefined}
          color={textures.brick ? '#FFFFFF' : '#733E2D'}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* Left Wall (X = -2.0, height 2.7m, warm plaster with recessed bookcase & studio desk) */}
      <group name="left-wall">
        <mesh position={[-2.08, 1.35, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 2.7, 4.16]} />
          <meshStandardMaterial
            map={textures.plaster ?? undefined}
            color="#F0E7D9"
            roughness={0.85}
            metalness={0.03}
            side={THREE.FrontSide}
          />
        </mesh>
        {/* Warm sunlit top architectural wall rim */}
        <mesh position={[-2.08, 2.71, -0.08]}>
          <boxGeometry args={[0.17, 0.024, 4.17]} />
          <meshStandardMaterial color="#F5EBDC" emissive="#FFD59E" emissiveIntensity={0.22} roughness={0.7} />
        </mesh>

        {/* Built-in Tall Walnut Alcove Bookcase (Front-Left corner) */}
        <group position={[-1.86, 0, 1.58]}>
          <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 2.36, 0.66]} />
            <meshStandardMaterial color="#4A3525" roughness={0.8} metalness={0.05} />
          </mesh>
          {/* Slatted lower cabinet door */}
          <RoundedBox args={[0.04, 0.68, 0.6]} radius={0.008} position={[0.13, 0.36, 0]} castShadow>
            <meshStandardMaterial color="#6A4D36" roughness={0.78} metalness={0.05} />
          </RoundedBox>
          {/* 4 open shelving dividers */}
          {[0.72, 1.12, 1.52, 1.92, 2.32].map((y) => (
            <mesh key={y} position={[0.02, y, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.25, 0.028, 0.62]} />
              <meshStandardMaterial color="#5E4430" roughness={0.8} metalness={0.05} />
            </mesh>
          ))}
          <mesh position={[0.02, 1.52, 0]} castShadow>
            <boxGeometry args={[0.24, 1.6, 0.025]} />
            <meshStandardMaterial color="#5E4430" roughness={0.8} metalness={0.05} />
          </mesh>
          {/* Alcove decor: glowing amber candle, vases, clock, books */}
          <mesh position={[0.04, 1.62, 0.16]}>
            <cylinderGeometry args={[0.042, 0.042, 0.11, 14]} />
            <meshStandardMaterial color="#FF9642" emissive="#FF7B29" emissiveIntensity={1.6} roughness={0.5} />
          </mesh>
          <mesh position={[0.04, 2.04, 0.16]} castShadow>
            <cylinderGeometry args={[0.03, 0.055, 0.15, 14]} />
            <meshStandardMaterial color="#C8BC96" roughness={0.75} metalness={0.05} />
          </mesh>
          <mesh position={[0.04, 0.84, -0.16]} castShadow>
            <cylinderGeometry args={[0.032, 0.052, 0.15, 14]} />
            <meshStandardMaterial color="#D96B43" roughness={0.75} metalness={0.05} />
          </mesh>
          <mesh position={[0.04, 1.62, -0.16]} castShadow>
            <boxGeometry args={[0.06, 0.11, 0.11]} />
            <meshStandardMaterial color="#EDE6DA" roughness={0.7} metalness={0.05} />
          </mesh>
          <mesh position={[0.04, 1.24, 0.16]} castShadow>
            <cylinderGeometry args={[0.035, 0.048, 0.13, 14]} />
            <meshStandardMaterial color="#6D7280" roughness={0.75} metalness={0.05} />
          </mesh>
          <mesh position={[0.04, 0.85, 0.16]} castShadow>
            <boxGeometry args={[0.14, 0.16, 0.18]} />
            <meshStandardMaterial color="#DCD4C6" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>

        {/* Potted Floor Plant beside Alcove */}
        <group position={[-1.45, 0, 1.62]}>
          <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.22, 16]} />
            <meshStandardMaterial color="#DCD4C8" roughness={0.82} metalness={0.04} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const a = (idx / 6) * Math.PI * 2;
            return (
              <mesh
                key={idx}
                position={[Math.cos(a) * 0.08, 0.34 + (idx % 2) * 0.06, Math.sin(a) * 0.08]}
                rotation={[Math.sin(a) * 0.45, a, -Math.cos(a) * 0.45]}
                castShadow
              >
                <boxGeometry args={[0.09, 0.28, 0.015]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#4B6B46' : '#65855A'} roughness={0.8} />
              </mesh>
            );
          })}
        </group>

        {/* Two Floating Walnut Shelves with Warm LED Under-Glow */}
        {[1.48, 1.88].map((shelfY, sIdx) => (
          <group key={shelfY} position={[-1.83, shelfY, -0.04]}>
            <RoundedBox args={[0.28, 0.042, 1.88]} radius={0.01} smoothness={3} castShadow receiveShadow>
              <meshStandardMaterial color="#6B4C35" roughness={0.72} metalness={0.06} />
            </RoundedBox>
            {/* Warm under-shelf LED strip */}
            <mesh position={[-0.12, -0.025, 0]}>
              <boxGeometry args={[0.025, 0.012, 1.82]} />
              <meshStandardMaterial
                ref={sIdx === 0 ? ledStripMatRef : undefined}
                color="#FFE7BA"
                emissive="#FFBA68"
                emissiveIntensity={2.0}
                roughness={0.3}
              />
            </mesh>
          </group>
        ))}

        {/* Floating Shelf Decor: Books, Ceramic Vases, Small Plant & Trailing Ivy */}
        <group position={[-1.82, 1.9, -0.04]}>
          {/* Row of books on right side of top shelf */}
          {[-0.52, -0.46, -0.41, -0.36, -0.31, -0.25].map((z, idx) => (
            <mesh key={idx} position={[0, 0.11, z]} rotation={[idx === 5 ? 0.16 : 0, 0, 0]} castShadow>
              <boxGeometry args={[0.16, 0.2 + (idx % 3) * 0.02, 0.036]} />
              <meshStandardMaterial
                color={['#E8E2D6', '#5A616D', '#D9CBB8', '#7A9A7E', '#E3D9C8', '#C87856'][idx]}
                roughness={0.85}
              />
            </mesh>
          ))}
          {/* Charcoal ceramic vase */}
          <mesh position={[0, 0.11, -0.76]} castShadow>
            <sphereGeometry args={[0.1, 16, 14]} />
            <meshStandardMaterial color="#2C2B2B" roughness={0.75} metalness={0.08} />
          </mesh>
          {/* Warm beige flat vase */}
          <mesh position={[0.02, 0.09, 0.44]} castShadow>
            <sphereGeometry args={[0.085, 16, 14]} />
            <meshStandardMaterial color="#D9C6AF" roughness={0.78} metalness={0.04} />
          </mesh>
          {/* Trailing potted ivy hanging down left side of both shelves */}
          <group position={[0.04, 0.06, 0.78]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.065, 0.052, 0.11, 14]} />
              <meshStandardMaterial color="#5A4638" roughness={0.85} />
            </mesh>
            {[
              [0.06, -0.07, 0.04, 0.4, 0.2],
              [0.09, -0.16, 0.07, -0.3, 0.5],
              [0.07, -0.25, 0.02, 0.2, -0.4],
              [0.1, -0.35, 0.05, -0.2, 0.3],
              [0.06, -0.46, 0.01, 0.35, -0.2],
              [0.08, -0.12, -0.06, -0.25, -0.5],
              [0.09, -0.24, -0.08, 0.3, 0.4],
              [0.07, -0.38, -0.05, -0.35, 0.2],
              [0.08, -0.51, -0.03, 0.2, -0.3],
              [0.05, -0.2, 0.0, 0.1, 0.1],
              [0.06, -0.32, -0.01, -0.15, -0.25],
            ].map(([x, y, z, rx, rz], idx) => (
              <mesh
                key={idx}
                position={[x, y, z]}
                rotation={[rx, idx * 0.7, rz]}
                scale={[1.0, 0.38, 1.35]}
                castShadow
              >
                <sphereGeometry args={[0.042 + (idx % 3) * 0.008, 12, 10]} />
                <meshStandardMaterial
                  color={idx % 3 === 0 ? '#3E5E3A' : idx % 3 === 1 ? '#52754C' : '#64895D'}
                  roughness={0.78}
                  metalness={0.02}
                  flatShading={false}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* Lower shelf plant & stacked books */}
        <group position={[-1.82, 1.5, -0.04]}>
          <mesh position={[0.02, 0.045, -0.32]} castShadow>
            <cylinderGeometry args={[0.055, 0.042, 0.08, 16]} />
            <meshStandardMaterial color="#C87856" roughness={0.82} />
          </mesh>
          {[0, 1, 2, 3, 4].map((idx) => {
            const a = (idx / 5) * Math.PI * 2;
            return (
              <mesh
                key={idx}
                position={[0.02 + Math.cos(a) * 0.032, 0.105, -0.32 + Math.sin(a) * 0.032]}
                rotation={[Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55]}
                scale={[0.8, 0.35, 1.4]}
                castShadow
              >
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#55784E' : '#6B8F63'} roughness={0.78} />
              </mesh>
            );
          })}
          <mesh position={[0.02, 0.025, 0.16]} castShadow>
            <boxGeometry args={[0.17, 0.042, 0.24]} />
            <meshStandardMaterial color="#E6DDD0" roughness={0.85} />
          </mesh>
          <mesh position={[0.02, 0.025, -0.68]} castShadow>
            <boxGeometry args={[0.16, 0.04, 0.22]} />
            <meshStandardMaterial color="#3E444F" roughness={0.85} />
          </mesh>
        </group>

        {/* Modern White Studio Desk with 5-Drawer Alex Pedestal & Back LED Strip */}
        <group name="studio-desk" position={[-1.62, 0, -0.04]}>
          {/* Matte cream-white tabletop (top at y = 0.72) */}
          <RoundedBox args={[0.68, 0.042, 2.22]} radius={0.012} smoothness={3} position={[0, 0.7, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#F2ECE2" roughness={0.62} metalness={0.04} />
          </RoundedBox>
          {/* Warm LED strip along back of desk */}
          <mesh position={[-0.33, 0.725, 0]}>
            <boxGeometry args={[0.02, 0.015, 2.16]} />
            <meshStandardMaterial color="#FFE7BA" emissive="#FFBA68" emissiveIntensity={2.2} roughness={0.3} />
          </mesh>
          {/* 5-Drawer Alex Pedestal (Front-Left) */}
          <RoundedBox args={[0.62, 0.68, 0.46]} radius={0.012} smoothness={3} position={[0.0, 0.34, 0.85]} castShadow receiveShadow>
            <meshStandardMaterial color="#EBE5DB" roughness={0.68} metalness={0.03} />
          </RoundedBox>
          {[0.12, 0.24, 0.36, 0.48, 0.6].map((y) => (
            <mesh key={y} position={[0.312, y, 0.85]}>
              <boxGeometry args={[0.008, 0.02, 0.14]} />
              <meshStandardMaterial color="#383838" roughness={0.7} />
            </mesh>
          ))}
          {/* Slim right desk legs */}
          <mesh position={[-0.28, 0.34, -1.04]} castShadow receiveShadow>
            <boxGeometry args={[0.045, 0.68, 0.045]} />
            <meshStandardMaterial color="#E5DFD5" roughness={0.7} />
          </mesh>
          <mesh position={[0.28, 0.34, -1.04]} castShadow receiveShadow>
            <boxGeometry args={[0.045, 0.68, 0.045]} />
            <meshStandardMaterial color="#E5DFD5" roughness={0.7} />
          </mesh>

          {/* Warm Glowing Cylinder Desk Lamp (Left of desk) */}
          <group position={[-0.12, 0.72, 0.9]}>
            <mesh position={[0, 0.075, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.056, 0.15, 18]} />
              <meshStandardMaterial color="#C88240" roughness={0.72} metalness={0.06} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.17, 18]} />
              <meshStandardMaterial
                ref={deskLampMatRef}
                color="#FFF4DA"
                emissive="#FFBE66"
                emissiveIntensity={1.6}
                roughness={0.35}
              />
            </mesh>
          </group>

          {/* Pen cup + Stacked books */}
          <mesh position={[-0.08, 0.77, 0.68]} castShadow>
            <cylinderGeometry args={[0.035, 0.032, 0.095, 14]} />
            <meshStandardMaterial color="#D9C6AF" roughness={0.8} />
          </mesh>
          <RoundedBox args={[0.16, 0.045, 0.22]} radius={0.006} position={[0.14, 0.745, 0.68]} castShadow receiveShadow>
            <meshStandardMaterial color="#383B42" roughness={0.82} />
          </RoundedBox>
          <RoundedBox args={[0.14, 0.028, 0.19]} radius={0.005} position={[0.14, 0.778, 0.68]} rotation={[0, 0.12, 0]} castShadow>
            <meshStandardMaterial color="#EAE3D8" roughness={0.85} />
          </RoundedBox>

          {/* Dark Felt Desk Mat + Mechanical Keyboard + Mouse */}
          <RoundedBox args={[0.36, 0.008, 0.92]} radius={0.003} position={[0.12, 0.724, -0.02]} receiveShadow>
            <meshStandardMaterial color="#25272D" roughness={0.92} metalness={0.02} />
          </RoundedBox>
          {/* Mechanical keyboard */}
          <RoundedBox args={[0.13, 0.018, 0.38]} radius={0.006} position={[0.11, 0.736, 0.04]} castShadow receiveShadow>
            <meshStandardMaterial color="#33363F" roughness={0.72} metalness={0.08} />
          </RoundedBox>
          <mesh position={[0.11, 0.748, 0.04]}>
            <boxGeometry args={[0.105, 0.008, 0.34]} />
            <meshStandardMaterial color="#D8CFC2" emissive="#FFBA68" emissiveIntensity={0.22} roughness={0.75} />
          </mesh>
          {/* Wireless mouse */}
          <RoundedBox args={[0.085, 0.024, 0.056]} radius={0.012} position={[0.11, 0.738, -0.28]} castShadow>
            <meshStandardMaterial color="#3A3D47" roughness={0.68} metalness={0.08} />
          </RoundedBox>

          {/* Curved-Feel Ultrawide Studio Monitor with Procedural Sunset UI */}
          <group position={[-0.16, 0.72, -0.02]}>
            <mesh position={[0, 0.01, 0]} castShadow>
              <boxGeometry args={[0.14, 0.02, 0.24]} />
              <meshStandardMaterial color="#3A3E48" roughness={0.6} metalness={0.25} />
            </mesh>
            <mesh position={[-0.03, 0.14, 0]} castShadow>
              <boxGeometry args={[0.04, 0.26, 0.06]} />
              <meshStandardMaterial color="#3A3E48" roughness={0.6} metalness={0.25} />
            </mesh>
            <RoundedBox args={[0.032, 0.34, 0.88]} radius={0.01} position={[0.01, 0.32, 0]} castShadow>
              <meshStandardMaterial color="#252830" roughness={0.65} metalness={0.18} />
            </RoundedBox>
            <mesh position={[0.028, 0.32, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.84, 0.31]} />
              <meshStandardMaterial
                map={textures.monitor ?? undefined}
                emissiveMap={textures.monitor ?? undefined}
                emissive="#FFFFFF"
                emissiveIntensity={0.65}
                roughness={0.35}
                metalness={0.02}
              />
            </mesh>
          </group>

          {/* Mini clock + Small potted succulent + Ceramic coffee mug (Right side of desk) */}
          <RoundedBox args={[0.06, 0.07, 0.11]} radius={0.008} position={[-0.1, 0.755, 0.44]} castShadow>
            <meshStandardMaterial color="#F2ECE2" roughness={0.7} />
          </RoundedBox>
          <group position={[-0.08, 0.72, -0.74]}>
            <mesh position={[0, 0.048, 0]} castShadow>
              <cylinderGeometry args={[0.056, 0.046, 0.095, 16]} />
              <meshStandardMaterial color="#B96543" roughness={0.82} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const a = (idx / 6) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  position={[Math.cos(a) * 0.036, 0.115 + (idx % 2) * 0.012, Math.sin(a) * 0.036]}
                  rotation={[Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55]}
                  scale={[0.85, 0.32, 1.45]}
                  castShadow
                >
                  <sphereGeometry args={[0.042, 12, 10]} />
                  <meshStandardMaterial color={idx % 2 === 0 ? '#4B6E46' : '#62885B'} roughness={0.78} />
                </mesh>
              );
            })}
          </group>
          <mesh position={[0.14, 0.765, -0.88]} castShadow>
            <cylinderGeometry args={[0.034, 0.032, 0.085, 14]} />
            <meshStandardMaterial color="#C9A88E" roughness={0.72} />
          </mesh>
        </group>
      </group>

      {/* Back Wall (Z = -2.0, height 2.7m) with True 3x3 Gridded Sunlit Window + Low Credenza */}
      <group name="back-wall">
        {/* Left pillar beside window */}
        <mesh position={[-1.425, 1.35, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2.7, 0.16]} />
          <meshStandardMaterial map={textures.plaster ?? undefined} color="#F0E7D9" roughness={0.85} metalness={0.03} side={THREE.FrontSide} />
        </mesh>
        {/* Right pillar beside window */}
        <mesh position={[1.675, 1.35, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[0.65, 2.7, 0.16]} />
          <meshStandardMaterial map={textures.plaster ?? undefined} color="#F0E7D9" roughness={0.85} metalness={0.03} side={THREE.FrontSide} />
        </mesh>
        {/* Lower wall below window: Y in [0, 1.12] */}
        <mesh position={[0.25, 0.56, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.12, 0.16]} />
          <meshStandardMaterial map={textures.plaster ?? undefined} color="#F0E7D9" roughness={0.85} metalness={0.03} side={THREE.FrontSide} />
        </mesh>
        {/* Upper wall above window: Y in [2.32, 2.70] */}
        <mesh position={[0.25, 2.51, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.38, 0.16]} />
          <meshStandardMaterial map={textures.plaster ?? undefined} color="#F0E7D9" roughness={0.85} metalness={0.03} side={THREE.FrontSide} />
        </mesh>
        {/* Warm sunlit top rim on back wall */}
        <mesh position={[0.0, 2.71, -2.08]}>
          <boxGeometry args={[4.02, 0.024, 0.17]} />
          <meshStandardMaterial color="#F5EBDC" emissive="#FFD59E" emissiveIntensity={0.22} roughness={0.7} />
        </mesh>

        {/* 3x3 Gridded Architectural Window (casts crisp 3x3 shadows onto the floor rug!) */}
        <group name="sunlit-window" position={[0.25, 1.72, -2.05]}>
          {/* Outer frame */}
          <mesh position={[0, -0.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.22, 0.055, 0.18]} />
            <meshStandardMaterial color="#EAE3D8" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.22, 0.055, 0.18]} />
            <meshStandardMaterial color="#EAE3D8" roughness={0.72} />
          </mesh>
          <mesh position={[-1.08, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.055, 1.2, 0.18]} />
            <meshStandardMaterial color="#EAE3D8" roughness={0.72} />
          </mesh>
          <mesh position={[1.08, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.055, 1.2, 0.18]} />
            <meshStandardMaterial color="#EAE3D8" roughness={0.72} />
          </mesh>
          {/* 2 vertical + 2 horizontal mullions (3x3 grid, castShadow!) */}
          {[-0.36, 0.36].map((x) => (
            <mesh key={`v-${x}`} position={[x, 0, 0]} castShadow>
              <boxGeometry args={[0.042, 1.18, 0.06]} />
              <meshStandardMaterial color="#F0EAE0" roughness={0.72} />
            </mesh>
          ))}
          {[-0.2, 0.2].map((y) => (
            <mesh key={`h-${y}`} position={[0, y, 0]} castShadow>
              <boxGeometry args={[2.16, 0.042, 0.06]} />
              <meshStandardMaterial color="#F0EAE0" roughness={0.72} />
            </mesh>
          ))}
          {/* Warm glowing sunlight diffusion pane */}
          <mesh position={[0, 0, -0.05]}>
            <planeGeometry args={[2.14, 1.16]} />
            <meshBasicMaterial
              ref={windowGlowMatRef}
              color="#FFF0CC"
              transparent
              opacity={0.26}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Low Walnut Credenza Bookcase under the Window */}
        <group name="window-credenza" position={[0.14, 0, -1.78]}>
          <RoundedBox args={[3.22, 0.04, 0.42]} radius={0.01} position={[0, 0.74, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#8B6342" roughness={0.68} metalness={0.05} />
          </RoundedBox>
          <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.18, 0.06, 0.39]} />
            <meshStandardMaterial color="#6D4B30" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.38, -0.18]} receiveShadow>
            <boxGeometry args={[3.18, 0.72, 0.03]} />
            <meshStandardMaterial color="#583C26" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.16, 0.03, 0.38]} />
            <meshStandardMaterial color="#7C5638" roughness={0.72} />
          </mesh>
          {/* Vertical cubby dividers */}
          {[-1.58, -0.79, 0, 0.79, 1.58].map((x) => (
            <mesh key={x} position={[x, 0.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.035, 0.72, 0.4]} />
              <meshStandardMaterial color="#744F32" roughness={0.72} />
            </mesh>
          ))}

          {/* Books inside credenza cubbies */}
          {[-1.35, -1.27, -1.2, -1.12, -0.55, -0.48, -0.4, 0.25, 0.33, 0.41, 0.5, 1.05, 1.13].map(
            (x, idx) => (
              <mesh
                key={idx}
                position={[x, idx % 2 === 0 ? 0.54 : 0.19, 0.02]}
                castShadow
              >
                <boxGeometry args={[0.048, 0.23, 0.24]} />
                <meshStandardMaterial
                  color={['#E6DDD0', '#D96B43', '#7A9A7E', '#58667A', '#C8A57E'][idx % 5]}
                  roughness={0.85}
                />
              </mesh>
            ),
          )}

          {/* Cute white mini robot clock inside left-bottom cubby */}
          <RoundedBox args={[0.16, 0.14, 0.14]} radius={0.025} position={[-1.18, 0.14, 0.06]} castShadow>
            <meshStandardMaterial color="#EFEAE0" roughness={0.72} />
          </RoundedBox>
          <mesh position={[-1.18, 0.14, 0.135]}>
            <planeGeometry args={[0.11, 0.08]} />
            <meshStandardMaterial color="#252830" roughness={0.5} />
          </mesh>

          {/* Ceramic Vases on left top of credenza */}
          <mesh position={[-1.24, 0.92, -0.02]} castShadow>
            <cylinderGeometry args={[0.055, 0.11, 0.32, 18]} />
            <meshStandardMaterial color="#D8BE9F" roughness={0.72} />
          </mesh>
          <mesh position={[-0.98, 0.85, 0.04]} castShadow>
            <sphereGeometry args={[0.115, 18, 16]} />
            <meshStandardMaterial color="#DE562E" roughness={0.62} />
          </mesh>
          {/* Golden dried floral pom-poms in terracotta vase */}
          {[
            [-1.02, 1.02, 0.05],
            [-0.94, 1.04, 0.03],
            [-0.98, 1.07, 0.08],
            [-1.04, 1.0, -0.01],
          ].map(([x, y, z], idx) => (
            <mesh key={idx} position={[x, y, z]} castShadow>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial color="#E0A545" roughness={0.9} />
            </mesh>
          ))}

          {/* Cozy Orange Mushroom Lamp on right top of credenza */}
          <group position={[1.05, 0.76, 0.02]}>
            <mesh position={[0, 0.08, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.04, 0.16, 14]} />
              <meshStandardMaterial color="#E69A56" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.18, 0]} castShadow>
              <sphereGeometry args={[0.095, 18, 14]} />
              <meshStandardMaterial
                ref={mushroomLampMatRef}
                color="#EB7D3B"
                emissive="#FF8C3B"
                emissiveIntensity={1.1}
                roughness={0.5}
              />
            </mesh>
          </group>

          {/* Potted Snake Plant on far right of credenza */}
          <group position={[1.38, 0.76, -0.02]}>
            <mesh position={[0, 0.085, 0]} castShadow>
              <cylinderGeometry args={[0.095, 0.08, 0.17, 16]} />
              <meshStandardMaterial color="#DFD8CD" roughness={0.8} />
            </mesh>
            {[0, 1, 2, 3, 4].map((idx) => {
              const a = (idx / 5) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  position={[Math.cos(a) * 0.04, 0.28 + (idx % 2) * 0.05, Math.sin(a) * 0.04]}
                  rotation={[Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22]}
                  castShadow
                >
                  <boxGeometry args={[0.055, 0.34, 0.012]} />
                  <meshStandardMaterial color={idx % 2 === 0 ? '#6E8F5B' : '#85A66E'} roughness={0.8} />
                </mesh>
              );
            })}
          </group>
        </group>
      </group>

      {/* Studio Ergonomic Chair positioned in front of the left studio desk, facing -X */}
      <group name="default-chair" position={[-0.86, 0, -0.06]} rotation={[0, Math.PI / 2, 0]}>
        {equippedChairId === ERGONOMIC_CHAIR_ID ? (
          <ErgonomicChairMesh />
        ) : (
          <group name="studio-mesh-chair">
            {/* Chrome 5-star caster base */}
            {[0, 1, 2, 3, 4].map((idx) => {
              const angle = (idx * Math.PI * 2) / 5;
              return (
                <group key={idx} rotation={[0, angle, 0]}>
                  <mesh position={[0, 0.05, 0.13]} castShadow receiveShadow>
                    <boxGeometry args={[0.028, 0.022, 0.26]} />
                    <meshStandardMaterial color="#C8C4BC" roughness={0.35} metalness={0.55} />
                  </mesh>
                  <mesh position={[0, 0.022, 0.24]} castShadow>
                    <cylinderGeometry args={[0.022, 0.022, 0.026, 12]} />
                    <meshStandardMaterial color="#2C2E33" roughness={0.75} />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[0, 0.23, 0]} castShadow>
              <cylinderGeometry args={[0.026, 0.032, 0.34, 14]} />
              <meshStandardMaterial color="#B8B4AC" roughness={0.38} metalness={0.5} />
            </mesh>
            {/* Sculpted warm-cream ergonomic seat */}
            <RoundedBox args={[0.45, 0.06, 0.44]} radius={0.025} smoothness={4} position={[0, 0.43, -0.01]} castShadow receiveShadow>
              <meshStandardMaterial color="#DFD8CE" roughness={0.82} metalness={0.04} />
            </RoundedBox>
            {/* Curved armrests */}
            {[-0.24, 0.24].map((x) => (
              <group key={x} position={[x, 0.54, 0.02]}>
                <mesh position={[0, -0.04, 0]} castShadow>
                  <cylinderGeometry args={[0.016, 0.016, 0.16, 10]} />
                  <meshStandardMaterial color="#CFC8BE" roughness={0.65} />
                </mesh>
                <RoundedBox args={[0.06, 0.026, 0.24]} radius={0.01} position={[0, 0.05, -0.02]} castShadow>
                  <meshStandardMaterial color="#B5AEA4" roughness={0.78} />
                </RoundedBox>
              </group>
            ))}
            {/* Ergonomic mesh backrest + headrest */}
            <RoundedBox
              args={[0.42, 0.48, 0.045]}
              radius={0.022}
              smoothness={4}
              position={[0, 0.72, 0.19]}
              rotation={[0.09, 0, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color="#D5CEC4" roughness={0.8} metalness={0.04} />
            </RoundedBox>
            <RoundedBox
              args={[0.25, 0.11, 0.045]}
              radius={0.022}
              smoothness={4}
              position={[0, 1.04, 0.22]}
              rotation={[0.14, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color="#DFD8CE" roughness={0.8} />
            </RoundedBox>
          </group>
        )}
      </group>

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
                position={[wx, 0.016, wz]}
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
