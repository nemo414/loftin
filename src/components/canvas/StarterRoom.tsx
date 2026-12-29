import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_FLOOR_ID, DEFAULT_WALL_ID } from '../../data/catalog.ts';
import {
  CELL_SIZE,
  computeWallSegmentsWithCutouts,
  type WallOpening,
} from '../../lib/gridUtils.ts';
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

  useEffect(() => {
    invalidate();
  }, [invalidate, isPixelMode]);

  const leftSegments = useMemo(() => {
    const leftOpenings = openings.filter((o) => o.wallId === 'wall_left');
    return computeWallSegmentsWithCutouts(-2.16, maxZ, 0, 2.7, leftOpenings);
  }, [maxZ, openings]);

  const backSegments = useMemo(() => {
    const backOpenings = openings.filter((o) => o.wallId === 'wall_back');
    return computeWallSegmentsWithCutouts(-2.0, maxX, 0, 2.7, backOpenings);
  }, [maxX, openings]);

  const floorGeometry = useMemo(
    () =>
      createWorldUvBoxGeometry(
        floorW,
        0.1,
        floorD,
        centerX,
        -0.05,
        centerZ,
        floorSpec.tilesPerMeter,
      ),
    [floorW, floorD, centerX, centerZ, floorSpec.tilesPerMeter],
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
        position={[centerX, -0.05, centerZ]}
        geometry={floorGeometry}
        receiveShadow
      >
        <meshStandardMaterial
          key={`floor-mat-${floorPbr.key}-${isPixelMode ? 'px' : 'std'}`}
          color={floorPbr.map ? '#FFFFFF' : floorSpec.fallbackColor}
          map={floorPbr.map ?? undefined}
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
            color={wallPbr.map ? '#FFFFFF' : wallSpec.fallbackColor}
            map={wallPbr.map ?? undefined}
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
            color={wallPbr.map ? '#FAF6F0' : wallSpec.fallbackColor}
            map={wallPbr.map ?? undefined}
            bumpMap={isPixelMode ? undefined : wallPbr.bumpMap ?? undefined}
            bumpScale={isPixelMode ? 0 : wallPbr.bumpScale}
            roughnessMap={isPixelMode ? undefined : wallPbr.roughnessMap ?? undefined}
            roughness={isPixelMode ? 0.96 : wallPbr.roughness}
            metalness={isPixelMode ? 0 : wallPbr.metalness}
          />
        </mesh>
      ))}

      {/* Clean Baseboards tinted to complement active wall finish */}
      <mesh position={[-1.985, 0.055, centerZ]} receiveShadow>
        <boxGeometry args={[0.03, 0.11, floorD]} />
        <meshStandardMaterial color={wallSpec.baseboardColor} roughness={0.78} />
      </mesh>
      <mesh position={[centerX, 0.055, -1.985]} receiveShadow>
        <boxGeometry args={[floorW, 0.11, 0.03]} />
        <meshStandardMaterial color={wallSpec.baseboardColor} roughness={0.78} />
      </mesh>

      {/* Cutaway architectural top rim caps in 2D Pixel Mode (Tuber Simulator border) */}
      {isPixelMode && (
        <>
          <mesh position={[-2.08, 2.715, (maxZ - 2.16) / 2]}>
            <boxGeometry args={[0.16, 0.03, floorD + 0.16]} />
            <meshStandardMaterial color="#4C515E" roughness={0.92} metalness={0} />
          </mesh>
          <mesh position={[centerX, 2.715, -2.08]}>
            <boxGeometry args={[floorW, 0.03, 0.16]} />
            <meshStandardMaterial color="#4C515E" roughness={0.92} metalness={0} />
          </mesh>
        </>
      )}
    </group>
  );
}
