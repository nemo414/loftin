import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  CELL_SIZE,
  computeWallSegmentsWithCutout,
  type WallOpening,
} from '../../lib/gridUtils.ts';
import type { RoomGridBounds } from '../../types/loftin.ts';

interface StarterRoomProps {
  bounds?: RoomGridBounds;
  openings?: readonly WallOpening[];
  onPrepare?: (scene: THREE.Group) => void;
}

/**
 * Default Starter Room (Loftin Minimal Study Room).
 * Clean expandable architectural shell (8x8 -> 10x10 -> 12x12) anchored at (-2.0, -2.0).
 * The Wooden Desk, Wooden Chair, Study Notebook, and Wooden Window are movable grid items.
 */
export function StarterRoom({
  bounds = { cols: 8, rows: 8 },
  openings = [],
  onPrepare,
}: StarterRoomProps) {
  const rootRef = useRef<THREE.Group>(null);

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

  const seamPositions = useMemo(
    () => Array.from({ length: Math.max(0, bounds.cols - 1) }, (_, idx) => -2.0 + (idx + 1) * CELL_SIZE),
    [bounds.cols],
  );

  const leftSegments = useMemo(() => {
    const leftOpening = openings.find((o) => o.wallId === 'wall_left') ?? null;
    return computeWallSegmentsWithCutout(-2.16, maxZ, 0, 2.7, leftOpening);
  }, [maxZ, openings]);

  const backSegments = useMemo(() => {
    const backOpening = openings.find((o) => o.wallId === 'wall_back') ?? null;
    return computeWallSegmentsWithCutout(-2.0, maxX, 0, 2.7, backOpening);
  }, [maxX, openings]);

  return (
    <group ref={rootRef} name="starter-room-root">
      {/* Warm Light Oak Floor Slab anchored at (-2.0, -2.0) */}
      <mesh position={[centerX, -0.05, centerZ]} receiveShadow>
        <boxGeometry args={[floorW, 0.1, floorD]} />
        <meshStandardMaterial color="#D4B28C" roughness={0.72} metalness={0.02} />
      </mesh>

      {/* Subtle Floor Plank Seams matching 0.5m grid */}
      {seamPositions.map((x) => (
        <mesh key={x} position={[x, 0.002, centerZ]} receiveShadow>
          <boxGeometry args={[0.012, 0.002, Math.max(0.1, floorD - 0.04)]} />
          <meshStandardMaterial color="#BA956E" roughness={0.85} />
        </mesh>
      ))}

      {/* Left Wall (-X) split dynamically around any movable window opening */}
      {leftSegments.map((seg, idx) => (
        <mesh
          key={`left-${idx}`}
          position={[-2.08, seg.yCenter, seg.uCenter]}
          receiveShadow
        >
          <boxGeometry args={[0.16, seg.height, seg.width]} />
          <meshStandardMaterial color="#F2EAE0" roughness={0.88} />
        </mesh>
      ))}

      {/* Back Wall (-Z) split dynamically around any movable window opening */}
      {backSegments.map((seg, idx) => (
        <mesh
          key={`back-${idx}`}
          position={[seg.uCenter, seg.yCenter, -2.08]}
          receiveShadow
        >
          <boxGeometry args={[seg.width, seg.height, 0.16]} />
          <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
        </mesh>
      ))}

      {/* Clean Baseboards */}
      <mesh position={[-1.985, 0.055, centerZ]} receiveShadow>
        <boxGeometry args={[0.03, 0.11, floorD]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>
      <mesh position={[centerX, 0.055, -1.985]} receiveShadow>
        <boxGeometry args={[floorW, 0.11, 0.03]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>
    </group>
  );
}
