import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_FLOOR_ID, DEFAULT_WALL_ID } from '../../data/catalog.ts';
import {
  CELL_SIZE,
  computeWallSegmentsWithCutouts,
  type WallOpening,
} from '../../lib/gridUtils.ts';
import {
  getPixelFloorTexture,
  getPixelRoomCutawayColors,
  getPixelWallTexture,
} from '../../lib/pixelSurfaceTextures.ts';
import { sharedSurfaceFactory } from '../../lib/proceduralSurfaceFactory.ts';
import {
  createWorldUvBoxGeometry,
  getFloorFinishSpec,
  getWallFinishSpec,
} from '../../lib/surfaceFinishes.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { RoomGridBounds } from '../../types/loftin.ts';

interface StarterRoomProps {
  bounds?: RoomGridBounds;
  openings?: readonly WallOpening[];
  floorFinishId?: string;
  wallFinishId?: string;
  onPrepare?: (scene: THREE.Group) => void;
}

/**
 * Default Starter Room (Loftin Minimal Study Room).
 * Clean expandable architectural shell (8x8 -> 10x10 -> 12x12) anchored at (-2.0, -2.0).
 * Supports customizable procedural wood/parquet/marble floors and architectural/marble walls
 * with world-space UV mapping that stays seamless across dynamic window cutouts.
 */
export function StarterRoom({
  bounds = { cols: 8, rows: 8 },
  openings = [],
  floorFinishId = DEFAULT_FLOOR_ID,
  wallFinishId = DEFAULT_WALL_ID,
  onPrepare,
}: StarterRoomProps) {
  const rootRef = useRef<THREE.Group>(null);
  const { size, invalidate } = useThree();
  const batterySaver = useUserStore((s) => s.batterySaver);
  const isPixelMode = useUserStore((s) => s.renderStyle === 'pixel');

  useEffect(() => {
    if (rootRef.current && onPrepare) {
      onPrepare(rootRef.current);
    }
  }, [onPrepare]);

  const floorW = bounds.cols * CELL_SIZE;
  const floorD = bounds.rows * CELL_SIZE;
  const centerX = -2.0 + floorW / 2;
  const centerZ = -2.0 + floorD / 2;
  const maxX = -2.0 + floorW;
  const maxZ = -2.0 + floorD;

  const floorSpec = useMemo(() => getFloorFinishSpec(floorFinishId), [floorFinishId]);
  const wallSpec = useMemo(() => getWallFinishSpec(wallFinishId), [wallFinishId]);

  const floorPbr = useMemo(
    () =>
      sharedSurfaceFactory.acquire('floor', floorSpec.id, {
        lowPower: batterySaver,
        viewportWidth: size.width,
      }),
    [batterySaver, floorSpec.id, size.width],
  );
  const wallPbr = useMemo(
    () =>
      sharedSurfaceFactory.acquire('wall', wallSpec.id, {
        lowPower: batterySaver,
        viewportWidth: size.width,
      }),
    [batterySaver, size.width, wallSpec.id],
  );

  const pixelFloorTex = useMemo(
    () => (isPixelMode ? getPixelFloorTexture(floorSpec) : null),
    [floorSpec, isPixelMode],
  );
  const pixelWallTex = useMemo(
    () => (isPixelMode ? getPixelWallTexture(wallSpec) : null),
    [isPixelMode, wallSpec],
  );
  const pixelCutaway = useMemo(
    () => getPixelRoomCutawayColors(wallSpec.fallbackColor, floorSpec.fallbackColor),
    [floorSpec.fallbackColor, wallSpec.fallbackColor],
  );

  useEffect(() => {
    invalidate();
  }, [bounds.cols, bounds.rows, floorFinishId, invalidate, isPixelMode, openings, wallFinishId]);

  const leftSegments = useMemo(() => {
    const leftOpenings = openings.filter((o) => o.wallId === 'wall_left');
    return computeWallSegmentsWithCutouts(-2.16, maxZ, 0, 2.7, leftOpenings);
  }, [maxZ, openings]);

  const backSegments = useMemo(() => {
    const backOpenings = openings.filter((o) => o.wallId === 'wall_back');
    return computeWallSegmentsWithCutouts(-2.0, maxX, 0, 2.7, backOpenings);
  }, [maxX, openings]);

  const floorThickness = isPixelMode ? 0.24 : 0.1;
  const floorGeometry = useMemo(
    () =>
      createWorldUvBoxGeometry(
        floorW,
        floorThickness,
        floorD,
        centerX,
        -floorThickness / 2,
        centerZ,
        floorSpec.tilesPerMeter,
      ),
    [floorW, floorThickness, floorD, centerX, centerZ, floorSpec.tilesPerMeter],
  );

  useEffect(() => {
    return () => {
      floorGeometry.dispose();
    };
  }, [floorGeometry]);

  const leftGeometries = useMemo(
    () =>
      leftSegments.map((seg) =>
        createWorldUvBoxGeometry(
          0.16,
          seg.height,
          seg.width,
          -2.08,
          seg.yCenter,
          seg.uCenter,
          wallSpec.tilesPerMeter,
        ),
      ),
    [leftSegments, wallSpec.tilesPerMeter],
  );

  useEffect(() => {
    return () => {
      for (const geo of leftGeometries) geo.dispose();
    };
  }, [leftGeometries]);

  const backGeometries = useMemo(
    () =>
      backSegments.map((seg) =>
        createWorldUvBoxGeometry(
          seg.width,
          seg.height,
          0.16,
          seg.uCenter,
          seg.yCenter,
          -2.08,
          wallSpec.tilesPerMeter,
        ),
      ),
    [backSegments, wallSpec.tilesPerMeter],
  );

  useEffect(() => {
    return () => {
      for (const geo of backGeometries) geo.dispose();
    };
  }, [backGeometries]);

  return (
    <group ref={rootRef} name="starter-room-root">
      {/* Customizable Floor Slab anchored at (-2.0, -2.0) */}
      <mesh
        position={[centerX, -floorThickness / 2, centerZ]}
        geometry={floorGeometry}
        receiveShadow
      >
        <meshStandardMaterial
          key={`floor-mat-${floorPbr.key}-${isPixelMode ? 'px' : 'std'}`}
          color={
            isPixelMode
              ? pixelFloorTex
                ? '#FFFFFF'
                : floorSpec.fallbackColor
              : floorPbr.map
                ? '#FFFFFF'
                : floorSpec.fallbackColor
          }
          map={(isPixelMode ? pixelFloorTex : floorPbr.map) ?? undefined}
          bumpMap={isPixelMode ? undefined : floorPbr.bumpMap ?? undefined}
          bumpScale={isPixelMode ? 0 : floorPbr.bumpScale}
          roughnessMap={isPixelMode ? undefined : floorPbr.roughnessMap ?? undefined}
          roughness={isPixelMode ? 0.96 : floorPbr.roughness}
          metalness={isPixelMode ? 0 : floorPbr.metalness}
        />
      </mesh>

      {/* Left Wall (-X) split dynamically around any movable window opening */}
      {leftSegments.map((seg, idx) => (
        <mesh
          key={`left-${idx}`}
          position={[-2.08, seg.yCenter, seg.uCenter]}
          geometry={leftGeometries[idx]}
          receiveShadow
        >
          <meshStandardMaterial
            key={`wall-left-mat-${wallPbr.key}-${isPixelMode ? 'px' : 'std'}`}
            color={
              isPixelMode
                ? pixelWallTex
                  ? pixelCutaway.leftWallTint
                  : wallSpec.fallbackColor
                : wallPbr.map
                  ? '#FFFFFF'
                  : wallSpec.fallbackColor
            }
            map={(isPixelMode ? pixelWallTex : wallPbr.map) ?? undefined}
            bumpMap={isPixelMode ? undefined : wallPbr.bumpMap ?? undefined}
            bumpScale={isPixelMode ? 0 : wallPbr.bumpScale}
            roughnessMap={isPixelMode ? undefined : wallPbr.roughnessMap ?? undefined}
            roughness={isPixelMode ? 0.96 : wallPbr.roughness}
            metalness={isPixelMode ? 0 : wallPbr.metalness}
          />
        </mesh>
      ))}

      {/* Back Wall (-Z) split dynamically around any movable window opening */}
      {backSegments.map((seg, idx) => (
        <mesh
          key={`back-${idx}`}
          position={[seg.uCenter, seg.yCenter, -2.08]}
          geometry={backGeometries[idx]}
          receiveShadow
        >
          <meshStandardMaterial
            key={`wall-back-mat-${wallPbr.key}-${isPixelMode ? 'px' : 'std'}`}
            color={
              isPixelMode
                ? pixelWallTex
                  ? pixelCutaway.backWallTint
                  : wallSpec.fallbackColor
                : wallPbr.map
                  ? '#FAF6F0'
                  : wallSpec.fallbackColor
            }
            map={(isPixelMode ? pixelWallTex : wallPbr.map) ?? undefined}
            bumpMap={isPixelMode ? undefined : wallPbr.bumpMap ?? undefined}
            bumpScale={isPixelMode ? 0 : wallPbr.bumpScale}
            roughnessMap={isPixelMode ? undefined : wallPbr.roughnessMap ?? undefined}
            roughness={isPixelMode ? 0.96 : wallPbr.roughness}
            metalness={isPixelMode ? 0 : wallPbr.metalness}
          />
        </mesh>
      ))}

      {/* Clean Baseboards tinted to complement active wall finish */}
      <mesh key={`bb-left-${floorD}`} position={[-1.985, 0.055, centerZ]} receiveShadow>
        <boxGeometry args={[0.03, 0.11, floorD]} />
        <meshStandardMaterial color={wallSpec.baseboardColor} roughness={0.78} />
      </mesh>
      <mesh key={`bb-back-${floorW}`} position={[centerX, 0.055, -1.985]} receiveShadow>
        <boxGeometry args={[floorW, 0.11, 0.03]} />
        <meshStandardMaterial color={wallSpec.baseboardColor} roughness={0.78} />
      </mesh>

      {/* Cutaway architectural top rims & thick floor slab trim in 2D Pixel Mode (Tuber Simulator framing) */}
      {isPixelMode && (
        <group key={`cutaway-${floorW}-${floorD}`}>
          <mesh position={[-2.08, 2.715, (maxZ - 2.16) / 2]}>
            <boxGeometry args={[0.16, 0.04, floorD + 0.16]} />
            <meshStandardMaterial color={pixelCutaway.wallTopCap} roughness={0.94} metalness={0} />
          </mesh>
          <mesh position={[centerX, 2.715, -2.08]}>
            <boxGeometry args={[floorW, 0.04, 0.16]} />
            <meshStandardMaterial color={pixelCutaway.wallTopCap} roughness={0.94} metalness={0} />
          </mesh>
          {/* Outer wall cutaway end-caps extending flush to floor slab base */}
          <mesh position={[-2.08, (2.73 - floorThickness) / 2, maxZ + 0.008]}>
            <boxGeometry args={[0.16, 2.73 + floorThickness, 0.02]} />
            <meshStandardMaterial color={pixelCutaway.wallTopCap} roughness={0.94} metalness={0} />
          </mesh>
          <mesh position={[maxX + 0.008, (2.73 - floorThickness) / 2, -2.08]}>
            <boxGeometry args={[0.02, 2.73 + floorThickness, 0.16]} />
            <meshStandardMaterial color={pixelCutaway.wallTopCap} roughness={0.94} metalness={0} />
          </mesh>
          {/* Crisp vertical inner wall corner seam for clean 2-wall isometric separation */}
          <mesh position={[-1.992, 1.35, -1.992]}>
            <boxGeometry args={[0.02, 2.7, 0.02]} />
            <meshStandardMaterial color={pixelCutaway.wallCornerSeam} roughness={0.96} metalness={0} />
          </mesh>
          {/* Front cutaway floor slab rim along +X and +Z edges (spans under left wall cleanly) */}
          <mesh position={[(maxX - 2.16) / 2, -floorThickness / 2, maxZ + 0.008]}>
            <boxGeometry args={[floorW + 0.18, floorThickness, 0.02]} />
            <meshStandardMaterial color={pixelCutaway.floorSlabSide} roughness={0.96} metalness={0} />
          </mesh>
          <mesh position={[maxX + 0.008, -floorThickness / 2, centerZ]}>
            <boxGeometry args={[0.02, floorThickness, floorD + 0.02]} />
            <meshStandardMaterial color={pixelCutaway.floorSlabSide} roughness={0.96} metalness={0} />
          </mesh>
          {/* 2-tone cutaway floor slab upper bevel lip (PTS diorama framing) */}
          <mesh position={[(maxX - 2.16) / 2, -0.0175, maxZ + 0.013]}>
            <boxGeometry args={[floorW + 0.18, 0.035, 0.012]} />
            <meshStandardMaterial color={pixelCutaway.floorSlabLip} roughness={0.94} metalness={0} />
          </mesh>
          <mesh position={[maxX + 0.013, -0.0175, centerZ]}>
            <boxGeometry args={[0.012, 0.035, floorD + 0.024]} />
            <meshStandardMaterial color={pixelCutaway.floorSlabLip} roughness={0.94} metalness={0} />
          </mesh>
          {/* Soft floating diorama drop-shadow grounding the cutaway slab */}
          <mesh
            position={[centerX + 0.08, -floorThickness - 0.04, centerZ + 0.08]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[floorW + 0.35, floorD + 0.35]} />
            <meshBasicMaterial
              color="#121521"
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
