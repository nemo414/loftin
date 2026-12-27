import { useEffect } from 'react';
import type * as THREE from 'three';
import { useRef } from 'react';

interface IndoKosRoomProps {
  onPrepare?: (group: THREE.Group) => void;
}

/**
 * Kamar Kos Hujan (Cozy Indo Pack) architectural shell.
 * All furniture and props are modular movable items managed via DEFAULT_ROOM_ITEMS.
 */
export function IndoKosRoom({ onPrepare }: IndoKosRoomProps) {
  const rootRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (rootRef.current && onPrepare) {
      onPrepare(rootRef.current);
    }
  }, [onPrepare]);

  return (
    <group ref={rootRef} name="room-indo-kos-hujan">
      {/* Floor base slab & warm teak wood planks */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[4.16, 0.12, 4.16]} />
        <meshStandardMaterial color="#5E4634" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.01, 4.0]} />
        <meshStandardMaterial color="#B5855A" roughness={0.78} />
      </mesh>

      {/* Left Wall (-X): warm tropical cream plaster with sage lower wainscoting */}
      <mesh position={[-2.08, 1.38, -0.04]} receiveShadow>
        <boxGeometry args={[0.16, 2.76, 4.24]} />
        <meshStandardMaterial color="#EFE7DA" roughness={0.88} />
      </mesh>
      <mesh position={[-1.99, 0.45, 0]} receiveShadow>
        <boxGeometry args={[0.02, 0.9, 4.0]} />
        <meshStandardMaterial color="#CBD6C7" roughness={0.88} />
      </mesh>
      <mesh position={[-1.98, 0.91, 0]}>
        <boxGeometry args={[0.04, 0.04, 4.0]} />
        <meshStandardMaterial color="#8A6546" roughness={0.8} />
      </mesh>

      {/* Back Wall (-Z) with tropical wooden window cutout (x = -1.10 .. +0.70, y = 0.95 .. 2.25) */}
      <mesh position={[0, 0.475, -2.08]} receiveShadow>
        <boxGeometry args={[4.16, 0.95, 0.16]} />
        <meshStandardMaterial color="#CBD6C7" roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.505, -2.08]} receiveShadow>
        <boxGeometry args={[4.16, 0.51, 0.16]} />
        <meshStandardMaterial color="#EFE7DA" roughness={0.88} />
      </mesh>
      <mesh position={[-1.59, 1.6, -2.08]} receiveShadow>
        <boxGeometry args={[0.98, 1.3, 0.16]} />
        <meshStandardMaterial color="#EFE7DA" roughness={0.88} />
      </mesh>
      <mesh position={[1.39, 1.6, -2.08]} receiveShadow>
        <boxGeometry args={[1.38, 1.3, 0.16]} />
        <meshStandardMaterial color="#EFE7DA" roughness={0.88} />
      </mesh>

      {/* Tropical Teak Window Frame + Louver Bars + Live Translucent Rain Glass */}
      <group name="kos-window" position={[-0.2, 1.6, -2.02]}>
        <mesh position={[0, 0.66, 0]} castShadow>
          <boxGeometry args={[1.88, 0.07, 0.18]} />
          <meshStandardMaterial color="#6D4B32" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.66, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.07, 0.22]} />
          <meshStandardMaterial color="#6D4B32" roughness={0.8} />
        </mesh>
        <mesh position={[-0.91, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 1.34, 0.18]} />
          <meshStandardMaterial color="#6D4B32" roughness={0.8} />
        </mesh>
        <mesh position={[0.91, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 1.34, 0.18]} />
          <meshStandardMaterial color="#6D4B32" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.05, 1.28, 0.08]} />
          <meshStandardMaterial color="#7C563B" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[1.76, 0.04, 0.06]} />
          <meshStandardMaterial color="#7C563B" roughness={0.8} />
        </mesh>
        <mesh name="Win_GlowPane_Kos" position={[0, 0, -0.02]}>
          <planeGeometry args={[1.76, 1.26]} />
          <meshStandardMaterial color="#DCEAF7" transparent opacity={0.16} roughness={0.1} />
        </mesh>
      </group>

      {/* Exterior Tropical Foliage & Warm Alley Roof Eave outside window */}
      <group position={[-0.2, 1.15, -2.95]}>
        <mesh position={[-0.75, 0.2, 0]}>
          <sphereGeometry args={[0.48, 12, 10]} />
          <meshStandardMaterial color="#3E6143" roughness={0.9} />
        </mesh>
        <mesh position={[0.8, 0.35, -0.15]}>
          <sphereGeometry args={[0.56, 12, 10]} />
          <meshStandardMaterial color="#345439" roughness={0.9} />
        </mesh>
        <mesh position={[0.0, -0.25, -0.35]}>
          <boxGeometry args={[3.4, 0.45, 0.2]} />
          <meshStandardMaterial color="#7A523B" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}
