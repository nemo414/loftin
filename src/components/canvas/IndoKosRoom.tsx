import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface IndoKosRoomProps {
  onPrepare?: (group: THREE.Group) => void;
  occupiedSlots?: ReadonlySet<string>;
}

/**
 * Kamar Kos Hujan (Cozy Indo Pack) — stylized Indonesian boarding room inspired by
 * Warung Life Simulator's cozy local warmth: tropical wooden louver window, spinning
 * desk fan, blue water gallon dispenser, single bed with iconic Indonesian bolster
 * ("guling"), wall calendar, warm study lamp, and live Loftin OS laptop screen.
 */
export function IndoKosRoom({ onPrepare, occupiedSlots }: IndoKosRoomProps) {
  const rootRef = useRef<THREE.Group>(null);
  const fanBladesRef = useRef<THREE.Group>(null);
  const hasUltrawide = occupiedSlots?.has('desk_back_center') ?? false;
  const hasBackLeftProp = occupiedSlots?.has('desk_back_left') ?? false;
  const hasDeskMat = occupiedSlots?.has('desk_mat') ?? false;

  useEffect(() => {
    if (rootRef.current && onPrepare) {
      onPrepare(rootRef.current);
    }
  }, [onPrepare]);

  useFrame((_, delta) => {
    if (fanBladesRef.current) {
      fanBladesRef.current.rotation.z -= Math.min(delta, 0.1) * 7.5;
    }
  });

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

      {/* Woven pandan / cream floor rug under study area */}
      <mesh position={[-0.25, 0.014, -0.35]} receiveShadow>
        <boxGeometry args={[1.9, 0.01, 1.5]} />
        <meshStandardMaterial color="#E6DAC6" roughness={0.95} />
      </mesh>
      <mesh position={[-0.25, 0.016, -0.35]} receiveShadow>
        <boxGeometry args={[1.74, 0.01, 1.34]} />
        <meshStandardMaterial color="#D6C6AC" roughness={0.95} />
      </mesh>

      {/* Left Wall (-X) — warm tropical cream plaster with sage lower wainscoting */}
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

      {/* Back Wall (-Z) with true tropical wooden window cutout (x = -1.10 .. +0.70, y = 0.95 .. 2.25) */}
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
        {/* Outer wooden frame */}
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
        {/* Center vertical & horizontal wooden mullions */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.05, 1.28, 0.08]} />
          <meshStandardMaterial color="#7C563B" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[1.76, 0.04, 0.06]} />
          <meshStandardMaterial color="#7C563B" roughness={0.8} />
        </mesh>
        {/* Live translucent glass pane (converted by Room.tsx handlePrepareStudio) */}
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

      {/* Teak Study Desk along -Z wall (matches nyc_apartment & indo_kos_rain surface slots) */}
      <group name="kos-study-desk" position={[-0.2, 0, -1.42]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.56, 0.045, 0.72]} />
          <meshStandardMaterial color="#8E6240" roughness={0.78} />
        </mesh>
        {[
          [-0.72, -0.3],
          [0.72, -0.3],
          [-0.72, 0.3],
          [0.72, 0.3],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.36, lz]} castShadow>
            <boxGeometry args={[0.055, 0.72, 0.055]} />
            <meshStandardMaterial color="#6D4B32" roughness={0.82} />
          </mesh>
        ))}

        {/* Desk Mat */}
        <mesh position={[0, 0.746, 0.08]} receiveShadow visible={!hasDeskMat}>
          <boxGeometry args={[0.78, 0.008, 0.34]} />
          <meshStandardMaterial color="#4D5752" roughness={0.92} />
        </mesh>

        {/* Live Loftin OS Laptop / Monitor (auto-hidden when Ultrawide Monitor placed) */}
        <group position={[0, 0.745, -0.14]} visible={!hasUltrawide}>
          <mesh position={[0, 0.01, 0.06]} castShadow>
            <boxGeometry args={[0.42, 0.018, 0.26]} />
            <meshStandardMaterial color="#333740" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.16, -0.08]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.46, 0.3, 0.018]} />
            <meshStandardMaterial color="#2A2D35" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.16, -0.069]} rotation={[-0.12, 0, 0]} userData={{ proceduralScreen: true }}>
            <planeGeometry args={[0.43, 0.27]} />
            <meshStandardMaterial
              name="Mat_MonitorScreen"
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={0.85}
              roughness={0.45}
            />
          </mesh>
        </group>

        {/* Mini Digital Desk Clock (live CanvasTexture!) */}
        <group position={[-0.36, 0.78, -0.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.07, 0.055]} />
            <meshStandardMaterial color="#2D2B2A" roughness={0.8} />
          </mesh>
          <mesh name="Desk_MiniClockFace" position={[0, 0, 0.029]} userData={{ proceduralScreen: true }}>
            <planeGeometry args={[0.12, 0.05]} />
            <meshStandardMaterial
              name="Mat_DeskClockScreen"
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>

        {/* Iconic Indonesian Spinning Desk Fan (Kipas Angin Meja) */}
        <group position={[0.56, 0.745, -0.06]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.03, 16]} />
            <meshStandardMaterial color="#E6EFEA" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.11, -0.01]} castShadow>
            <cylinderGeometry args={[0.018, 0.022, 0.17, 12]} />
            <meshStandardMaterial color="#D5E3DC" roughness={0.7} />
          </mesh>
          {/* Fan cage ring */}
          <mesh position={[0, 0.22, 0.01]} castShadow>
            <torusGeometry args={[0.11, 0.008, 8, 24]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.65} />
          </mesh>
          {/* Spinning blades */}
          <group ref={fanBladesRef} position={[0, 0.22, 0.01]}>
            <mesh>
              <cylinderGeometry args={[0.024, 0.024, 0.025, 12]} />
              <meshStandardMaterial color="#7A9A7E" roughness={0.6} />
            </mesh>
            {[0, 1, 2].map((b) => (
              <mesh
                key={b}
                rotation={[0, 0, (b * Math.PI * 2) / 3]}
                position={[
                  Math.cos((b * Math.PI * 2) / 3) * 0.05,
                  Math.sin((b * Math.PI * 2) / 3) * 0.05,
                  0,
                ]}
              >
                <boxGeometry args={[0.085, 0.028, 0.006]} />
                <meshStandardMaterial color="#A8C7AB" roughness={0.65} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Warm Study Lamp on left side of desk (auto-hidden when desk_back_left is occupied) */}
        <group position={[-0.6, 0.745, -0.14]} visible={!hasBackLeftProp}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.068, 0.03, 16]} />
            <meshStandardMaterial color="#D96B43" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.15, -0.02]} rotation={[0.12, 0, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.28, 10]} />
            <meshStandardMaterial color="#C89E68" roughness={0.65} />
          </mesh>
          <mesh name="DeskLamp_Glow" position={[0, 0.28, 0.03]} rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.095, 0.12, 16, 1, true]} />
            <meshStandardMaterial
              color="#FFF0CE"
              emissive="#FFBE6B"
              emissiveIntensity={1.4}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Warm Tea/Coffee Glass */}
        <group position={[-0.48, 0.745, 0.16]}>
          <mesh position={[0, 0.045, 0]} castShadow>
            <cylinderGeometry args={[0.034, 0.03, 0.09, 14]} />
            <meshStandardMaterial color="#F2EDE4" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.082, 0]}>
            <cylinderGeometry args={[0.029, 0.029, 0.008, 14]} />
            <meshStandardMaterial color="#6B3E22" roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* Default Kos Study Chair (tagged Chair_* so Ergonomic Chair swaps cleanly) */}
      <group position={[-0.2, 0, -0.78]}>
        <mesh name="Chair_Seat" position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.05, 0.42]} />
          <meshStandardMaterial color="#8A5E3E" roughness={0.82} />
        </mesh>
        <mesh name="Chair_Back" position={[0, 0.72, 0.19]} castShadow>
          <boxGeometry args={[0.42, 0.5, 0.045]} />
          <meshStandardMaterial color="#7C5336" roughness={0.82} />
        </mesh>
        {[
          [-0.18, -0.17],
          [0.18, -0.17],
          [-0.18, 0.17],
          [0.18, 0.17],
        ].map(([cx, cz], idx) => (
          <mesh key={idx} name={`Chair_Leg_${idx}`} position={[cx, 0.22, cz]} castShadow>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color="#6B472E" roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Iconic Indonesian Blue Water Gallon & Mini Dispenser (Galon Air) in Left Corner */}
      <group name="kos-water-dispenser" position={[-1.58, 0, -1.52]}>
        {/* Small wooden stand */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.56, 0.42]} />
          <meshStandardMaterial color="#9A6D49" roughness={0.82} />
        </mesh>
        {/* White tabletop dispenser */}
        <mesh position={[0, 0.73, 0]} castShadow>
          <boxGeometry args={[0.3, 0.34, 0.3]} />
          <meshStandardMaterial color="#F5F3EE" roughness={0.7} />
        </mesh>
        {/* Hot/cold taps */}
        <mesh position={[-0.05, 0.68, 0.16]}>
          <boxGeometry args={[0.03, 0.04, 0.03]} />
          <meshStandardMaterial color="#D9534F" roughness={0.6} />
        </mesh>
        <mesh position={[0.05, 0.68, 0.16]}>
          <boxGeometry args={[0.03, 0.04, 0.03]} />
          <meshStandardMaterial color="#4A90D9" roughness={0.6} />
        </mesh>
        {/* Iconic translucent aqua-blue 19L water gallon */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <cylinderGeometry args={[0.135, 0.135, 0.42, 18]} />
          <meshStandardMaterial
            color="#68B5E8"
            transparent
            opacity={0.78}
            roughness={0.18}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0, 1.33, 0]}>
          <sphereGeometry args={[0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#7BC4F2"
            transparent
            opacity={0.75}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Cozy Single Kos Bed with Iconic Indonesian Bolster ("Guling") on Right Side */}
      <group name="kos-bed" position={[1.28, 0, 0.22]}>
        {/* Wooden platform frame */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.2, 1.82]} />
          <meshStandardMaterial color="#8A6040" roughness={0.82} />
        </mesh>
        {/* Mattress with warm cream sheet */}
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.02, 0.18, 1.74]} />
          <meshStandardMaterial color="#F4EEE3" roughness={0.92} />
        </mesh>
        {/* Cozy sage duvet */}
        <mesh position={[0, 0.35, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.16, 1.18]} />
          <meshStandardMaterial color="#7A9A7E" roughness={0.92} />
        </mesh>
        {/* Regular pillow */}
        <mesh position={[0.04, 0.45, -0.62]} castShadow>
          <boxGeometry args={[0.56, 0.11, 0.34]} />
          <meshStandardMaterial color="#EAE0CE" roughness={0.92} />
        </mesh>
        {/* Iconic Indonesian Bolster ("Guling")! */}
        <mesh position={[-0.24, 0.46, 0.02]} rotation={[Math.PI / 2, 0, 0.08]} castShadow>
          <capsuleGeometry args={[0.095, 0.68, 8, 14]} />
          <meshStandardMaterial color="#E6D5BE" roughness={0.92} />
        </mesh>
      </group>

      {/* Wall Calendar & Cozy Posters on Left Wall (-X) */}
      <group position={[-1.97, 1.65, -0.35]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.5, 0.018]} />
          <meshStandardMaterial color="#FAF6EE" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.17, 0.011]}>
          <planeGeometry args={[0.34, 0.12]} />
          <meshStandardMaterial color="#D96B43" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.06, 0.011]}>
          <planeGeometry args={[0.32, 0.28]} />
          <meshStandardMaterial color="#EFE7DA" roughness={0.9} />
        </mesh>
      </group>

      {/* Cozy Kos Bookshelf & Snack Boxes on Left Wall (-X) */}
      <group position={[-1.76, 0, 0.68]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 1.12, 0.84]} />
          <meshStandardMaterial color="#8E6240" roughness={0.82} />
        </mesh>
        {/* Colorful books & snack box on top */}
        <mesh position={[0.02, 1.18, -0.22]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.24]} />
          <meshStandardMaterial color="#D96B43" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, 1.24, 0.14]} castShadow>
          <boxGeometry args={[0.16, 0.22, 0.06]} />
          <meshStandardMaterial color="#7A9A7E" roughness={0.85} />
        </mesh>
        <mesh position={[0.02, 1.22, 0.21]} castShadow>
          <boxGeometry args={[0.16, 0.18, 0.05]} />
          <meshStandardMaterial color="#5E738A" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}
