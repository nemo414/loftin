import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  STARTER_WINDOW_ID,
  getCatalogItem,
  isChairItemId,
  isWindowItemId,
} from '../../data/catalog.ts';
import { getChairTuckOffset } from '../../lib/gridUtils.ts';
import { getPixelWindowSkyColor } from '../../lib/pixelRender.ts';
import { getPixelWindowTexture } from '../../lib/pixelSurfaceTextures.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';
import { GlbModel } from './GlbModel.tsx';

const WINDOW_GLASS_TINT: Record<TimeOfDay, { color: string; opacity: number }> = {
  morning: { color: '#FFEED4', opacity: 0.14 },
  noon: { color: '#E8F4FF', opacity: 0.11 },
  afternoon: { color: '#FFD2A6', opacity: 0.16 },
  night: { color: '#4B6391', opacity: 0.2 },
};

interface LiveScreenOverlay {
  pos: readonly [number, number, number];
  rot?: readonly [number, number, number];
  size: readonly [number, number];
  intensity?: number;
}

const LIVE_MONITOR_SCREEN_OVERLAYS: Record<string, readonly LiveScreenOverlay[]> = {
  prop_monitor_studio: [
    { pos: [-0.0071, 0.2369, -0.1185], size: [0.635, 0.242], intensity: 0.92 },
  ],
  prop_monitor_triple: [
    { pos: [-0.0111, 0.1855, -0.121], size: [0.338, 0.186], intensity: 0.92 },
  ],
  prop_monitor_single: [
    { pos: [0.0, 0.255, -0.0962], size: [0.3437, 0.1928], intensity: 0.92 },
  ],
  prop_monitor_dual: [
    { pos: [-0.1547, 0.235, -0.0923], rot: [0.0, 0.1047, 0], size: [0.2621, 0.1548], intensity: 0.92 },
    { pos: [0.1547, 0.235, -0.0923], rot: [0.0, -0.1047, 0], size: [0.2621, 0.1548], intensity: 0.76 },
  ],
  prop_monitor_dev: [
    { pos: [-0.105, 0.245, -0.0962], size: [0.3293, 0.1833], intensity: 0.92 },
  ],
  prop_monitor_hex: [
    { pos: [0.0, 0.195, -0.1132], size: [0.2275, 0.1302], intensity: 0.92 },
    { pos: [0.0, 0.362, -0.1132], size: [0.2275, 0.1302], intensity: 0.76 },
    { pos: [-0.2636, 0.195, -0.0611], rot: [0.0, 0.384, 0], size: [0.2275, 0.1302], intensity: 0.76 },
    { pos: [-0.2636, 0.362, -0.0611], rot: [0.0, 0.384, 0], size: [0.2275, 0.1302], intensity: 0.76 },
    { pos: [0.2636, 0.195, -0.0611], rot: [0.0, -0.384, 0], size: [0.2275, 0.1302], intensity: 0.76 },
    { pos: [0.2636, 0.362, -0.0611], rot: [0.0, -0.384, 0], size: [0.2275, 0.1302], intensity: 0.76 },
  ],
  prop_monitor_stacked_laptop: [
    { pos: [0.0, 0.1003, -0.0206], rot: [-0.2793, 0.0, 0], size: [0.2803, 0.1492], intensity: 0.76 },
    { pos: [0.0, 0.355, -0.0862], size: [0.3437, 0.1833], intensity: 0.92 },
  ],
  prop_monitor_tie: [
    { pos: [0.0, 0.235, -0.0962], size: [0.3245, 0.1786], intensity: 0.92 },
  ],
  prop_monitor_dual_arm: [
    { pos: [0.0, 0.435, -0.0412], size: [0.3821, 0.2071], intensity: 0.92 },
    { pos: [0.0, 0.1735, 0.0959], rot: [-0.6632, 0.0, 0], size: [0.3821, 0.2023], intensity: 0.76 },
  ],
};

interface FurnitureItemProps {
  itemId: string;
  position: [number, number, number];
  rotationY?: number;
  isSelected?: boolean;
  isEditMode?: boolean;
  monitorTexture?: THREE.CanvasTexture | null;
  clockTexture?: THREE.CanvasTexture | null;
  useErgoChairVisual?: boolean;
  timeOfDay?: TimeOfDay;
  isCoffeeSteaming?: boolean;
  onSelect?: () => void;
}

function GlbWindowModel({
  url,
  fallback,
  timeOfDay,
  isPixelMode = false,
}: {
  url: string;
  fallback: ReactNode;
  timeOfDay: TimeOfDay;
  isPixelMode?: boolean;
}) {
  const clearMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const frostedMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const applyTint = useCallback((tod: TimeOfDay, pixelMode: boolean) => {
    const tint = WINDOW_GLASS_TINT[tod];
    const pixelSky = getPixelWindowSkyColor(tod);
    const pixelTex = pixelMode ? getPixelWindowTexture(tod) : null;
    for (const mat of clearMatsRef.current) {
      if (pixelMode) {
        mat.map = pixelTex;
        mat.emissiveMap = pixelTex;
        mat.color.set(pixelTex ? '#FFFFFF' : pixelSky);
        mat.emissive.set(pixelTex ? '#FFFFFF' : pixelSky);
        mat.emissiveIntensity = 0.55;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
      } else {
        mat.map = null;
        mat.emissiveMap = null;
        mat.color.set(tint.color);
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        mat.transparent = true;
        mat.opacity = tint.opacity;
        mat.depthWrite = false;
      }
      mat.needsUpdate = true;
    }
    for (const mat of frostedMatsRef.current) {
      if (pixelMode) {
        mat.map = pixelTex;
        mat.emissiveMap = pixelTex;
        mat.color.set(pixelTex ? '#FFFFFF' : pixelSky);
        mat.emissive.set(pixelTex ? '#FFFFFF' : pixelSky);
        mat.emissiveIntensity = 0.55;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
      } else {
        mat.map = null;
        mat.emissiveMap = null;
        mat.color.set(tint.color);
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        mat.transparent = true;
        mat.opacity = Math.min(0.56, tint.opacity + 0.3);
        mat.depthWrite = false;
      }
      mat.needsUpdate = true;
    }
  }, []);

  const handlePrepare = useCallback(
    (group: THREE.Group) => {
      for (const m of clearMatsRef.current) m.dispose();
      for (const m of frostedMatsRef.current) m.dispose();
      const clears: THREE.MeshStandardMaterial[] = [];
      const frosteds: THREE.MeshStandardMaterial[] = [];

      group.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (!child.name.startsWith('WinGlass')) return;
        child.castShadow = false;
        child.receiveShadow = false;
        const isFrosted = child.name.startsWith('WinGlass_Frosted');
        const tint = WINDOW_GLASS_TINT[timeOfDay];
        const pixelSky = getPixelWindowSkyColor(timeOfDay);
        const pixelTex = isPixelMode ? getPixelWindowTexture(timeOfDay) : null;
        const mat = new THREE.MeshStandardMaterial({
          map: pixelTex,
          emissiveMap: pixelTex,
          color: isPixelMode ? (pixelTex ? '#FFFFFF' : pixelSky) : tint.color,
          emissive: isPixelMode ? (pixelTex ? '#FFFFFF' : pixelSky) : '#000000',
          emissiveIntensity: isPixelMode ? 0.55 : 0,
          transparent: !isPixelMode,
          opacity: isPixelMode
            ? 1
            : isFrosted
              ? Math.min(0.56, tint.opacity + 0.3)
              : tint.opacity,
          roughness: isFrosted ? 0.42 : 0.08,
          metalness: isFrosted ? 0.04 : 0.06,
          depthWrite: isPixelMode,
          side: THREE.DoubleSide,
        });
        child.material = mat;
        if (isFrosted) {
          frosteds.push(mat);
        } else {
          clears.push(mat);
        }
      });

      clearMatsRef.current = clears;
      frostedMatsRef.current = frosteds;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    applyTint(timeOfDay, isPixelMode);
  }, [applyTint, isPixelMode, timeOfDay]);

  useEffect(() => {
    return () => {
      for (const m of clearMatsRef.current) m.dispose();
      for (const m of frostedMatsRef.current) m.dispose();
      clearMatsRef.current = [];
      frostedMatsRef.current = [];
    };
  }, []);

  return <GlbModel url={url} fallback={fallback} onPrepare={handlePrepare} />;
}

function SpinningDeskFanMesh() {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z -= Math.min(delta, 0.1) * 7.5;
    }
  });

  return (
    <group name="mesh-prop-fan-kos">
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.03, 16]} />
        <meshStandardMaterial color="#E6EFEA" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.11, -0.01]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 0.17, 12]} />
        <meshStandardMaterial color="#D5E3DC" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.22, 0.01]} castShadow>
        <torusGeometry args={[0.11, 0.008, 8, 24]} />
        <meshStandardMaterial color="#7A9A7E" roughness={0.65} />
      </mesh>
      <group ref={bladesRef} position={[0, 0.22, 0.01]}>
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
  );
}

function CoffeeSteamMesh({ offset = [0, 0.12, 0] }: { offset?: readonly [number, number, number] }) {
  const wispRefs = useRef<(THREE.Mesh | null)[]>([]);
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < 3; i++) {
      const mesh = wispRefs.current[i];
      const mat = matRefs.current[i];
      if (!mesh || !mat) continue;
      const cycle = (t * 0.55 + i * 0.33) % 1;
      mesh.position.set(
        offset[0] + Math.sin(t * 1.4 + i * 2.1) * 0.018,
        offset[1] + cycle * 0.22,
        offset[2] + Math.cos(t * 1.1 + i * 1.7) * 0.012,
      );
      const scale = 0.7 + cycle * 0.9;
      mesh.scale.setScalar(scale);
      mat.opacity = Math.sin(cycle * Math.PI) * 0.38;
    }
  });

  return (
    <group name="coffee-steam-wisps">
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            wispRefs.current[idx] = el;
          }}
          position={[offset[0], offset[1] + idx * 0.06, offset[2]]}
        >
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color="#FFF7EA"
            transparent
            opacity={0.25}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function WallClockMesh() {
  const hourRef = useRef<THREE.Group>(null);
  const minuteRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const syncHands = () => {
      const now = new Date();
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const hours = now.getHours() % 12;
      if (minuteRef.current) {
        minuteRef.current.rotation.z = -((minutes + seconds / 60) * Math.PI * 2) / 60;
      }
      if (hourRef.current) {
        hourRef.current.rotation.z = -((hours + minutes / 60) * Math.PI * 2) / 12;
      }
    };
    syncHands();
    const id = window.setInterval(syncHands, 10_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <group name="mesh-wall-clock-live">
      <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.036, 24]} />
        <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[0, 0, 0.037]}>
        <circleGeometry args={[0.165, 24]} />
        <meshStandardMaterial color="#F5F1E8" roughness={0.85} metalness={0.02} />
      </mesh>
      {/* Hour tick dots (12, 3, 6, 9) */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.135, Math.cos(a) * 0.135, 0.039]}>
            <circleGeometry args={[0.01, 10]} />
            <meshStandardMaterial color="#756D65" roughness={0.8} />
          </mesh>
        );
      })}
      {/* Hour hand */}
      <group ref={hourRef} position={[0, 0, 0.041]}>
        <mesh position={[0, 0.042, 0]}>
          <boxGeometry args={[0.014, 0.088, 0.005]} />
          <meshStandardMaterial color="#2C2A29" roughness={0.85} metalness={0.05} />
        </mesh>
      </group>
      {/* Minute hand */}
      <group ref={minuteRef} position={[0, 0, 0.044]}>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.01, 0.125, 0.004]} />
          <meshStandardMaterial color="#2C2A29" roughness={0.85} metalness={0.05} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.048]}>
        <sphereGeometry args={[0.014, 10, 10]} />
        <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
      </mesh>
    </group>
  );
}

export function ErgonomicChairMesh() {
  return (
    <group name="mesh-furn-chair-ergo">
      {/* 5-star caster base */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const angle = (idx * Math.PI * 2) / 5;
        return (
          <group key={idx} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.045, 0.12]} castShadow receiveShadow>
              <boxGeometry args={[0.032, 0.024, 0.24]} />
              <meshStandardMaterial color="#2C303A" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
            <mesh position={[0, 0.02, 0.22]} castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.025, 10]} />
              <meshStandardMaterial color="#1F222A" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
          </group>
        );
      })}
      {/* Gas lift cylinder */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.034, 0.34, 14]} />
        <meshStandardMaterial color="#2C303A" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      {/* Seat cushion (top at y = 0.44) */}
      <mesh position={[0, 0.415, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.052, 0.42]} />
        <meshStandardMaterial color="#3A404D" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      {/* Armrests */}
      <mesh position={[-0.23, 0.51, 0.02]} castShadow>
        <boxGeometry args={[0.03, 0.16, 0.04]} />
        <meshStandardMaterial color="#2C303A" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[-0.23, 0.59, -0.02]} castShadow>
        <boxGeometry args={[0.055, 0.025, 0.22]} />
        <meshStandardMaterial color="#464D5C" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[0.23, 0.51, 0.02]} castShadow>
        <boxGeometry args={[0.03, 0.16, 0.04]} />
        <meshStandardMaterial color="#2C303A" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      <mesh position={[0.23, 0.59, -0.02]} castShadow>
        <boxGeometry args={[0.055, 0.025, 0.22]} />
        <meshStandardMaterial color="#464D5C" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      {/* Mesh backrest (+Z side so chair faces -Z) */}
      <mesh position={[0, 0.69, 0.19]} rotation={[0.08, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.41, 0.46, 0.045]} />
        <meshStandardMaterial color="#464D5C" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      {/* Lumbar accent bar */}
      <mesh position={[0, 0.57, 0.165]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[0.34, 0.06, 0.03]} />
        <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
      {/* Headrest */}
      <mesh position={[0, 0.99, 0.21]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.24, 0.11, 0.045]} />
        <meshStandardMaterial color="#3A404D" roughness={0.85} metalness={0.05} flatShading={false} />
      </mesh>
    </group>
  );
}

function ProceduralMesh({
  itemId,
  monitorTexture,
  clockTexture,
  useErgoChairVisual = false,
  timeOfDay = 'morning',
  isPixelMode = false,
}: {
  itemId: string;
  monitorTexture?: THREE.CanvasTexture | null;
  clockTexture?: THREE.CanvasTexture | null;
  useErgoChairVisual?: boolean;
  timeOfDay?: TimeOfDay;
  isPixelMode?: boolean;
}) {
  switch (itemId) {
    case 'furn_desk_wood':
      return (
        <group name="mesh-furn-desk-wood">
          {/* Tabletop (1.48m x 0.75m, top exact y = 0.7425, centered at z = -0.05 inside 3x2 floor footprint) */}
          <mesh position={[0, 0.72, -0.05]} castShadow receiveShadow>
            <boxGeometry args={[1.48, 0.045, 0.75]} />
            <meshStandardMaterial color="#C69D72" roughness={0.62} />
          </mesh>
          {(
            [
              [-0.67, -0.35],
              [0.67, -0.35],
              [-0.67, 0.25],
              [0.67, 0.25],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.35, lz]} castShadow receiveShadow>
              <boxGeometry args={[0.05, 0.7, 0.05]} />
              <meshStandardMaterial color="#B0875E" roughness={0.68} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_chair_wood':
      if (useErgoChairVisual) {
        return (
          <group position={[0, 0, -0.12]}>
            <GlbModel
              url="/models/loftin_chair_ergo.glb"
              fallback={<ErgonomicChairMesh />}
            />
          </group>
        );
      }
      return (
        <group name="mesh-furn-chair-wood" position={[0, 0, -0.12]}>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.045, 0.4]} />
            <meshStandardMaterial color="#C69D72" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.72, 0.18]} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.32, 0.04]} />
            <meshStandardMaterial color="#C69D72" roughness={0.68} />
          </mesh>
          {(
            [
              [-0.17, -0.16],
              [0.17, -0.16],
              [-0.17, 0.16],
              [0.17, 0.16],
            ] as const
          ).map(([cx, cz], i) => (
            <mesh key={i} position={[cx, 0.22, cz]} castShadow>
              <boxGeometry args={[0.04, 0.44, 0.04]} />
              <meshStandardMaterial color="#B0875E" roughness={0.72} />
            </mesh>
          ))}
        </group>
      );

    case 'prop_notebook':
      return (
        <group>
          <mesh position={[0, 0.009, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.17, 0.018, 0.21]} />
            <meshStandardMaterial color="#FAF6F0" roughness={0.9} metalness={0.02} />
          </mesh>
          <mesh position={[-0.078, 0.01, 0]}>
            <boxGeometry args={[0.018, 0.02, 0.212]} />
            <meshStandardMaterial color="#D96B43" roughness={0.78} metalness={0.02} />
          </mesh>
          {/* Minimal wooden pencil resting beside notebook */}
          <mesh position={[0.098, 0.006, 0.01]} rotation={[Math.PI / 2, 0, 0.14]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.16, 8]} />
            <meshStandardMaterial color="#E6B85C" roughness={0.65} />
          </mesh>
        </group>
      );

    case 'prop_clock_led':
      return (
        <group>
          <mesh position={[0, 0.036, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.15, 0.072, 0.046]} />
            <meshStandardMaterial color="#2B2927" roughness={0.55} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.036, 0.024]}>
            <planeGeometry args={[0.132, 0.054]} />
            <meshStandardMaterial
              color={clockTexture ? '#FFFFFF' : '#1E222B'}
              map={clockTexture ?? undefined}
              emissive={clockTexture ? '#FFFFFF' : '#FFCA7A'}
              emissiveMap={clockTexture ?? undefined}
              emissiveIntensity={clockTexture ? 0.92 : 0.3}
              roughness={0.22}
              metalness={0.02}
            />
          </mesh>
        </group>
      );

    case 'prop_laptop': {
      const proceduralLaptop = (
        <group>
          {/* Brushed aluminum base */}
          <mesh position={[0, 0.008, 0.02]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.016, 0.22]} />
            <meshStandardMaterial color="#D5D7DC" roughness={0.35} metalness={0.45} />
          </mesh>
          {/* Dark keyboard deck */}
          <mesh position={[0, 0.017, 0.0]}>
            <boxGeometry args={[0.33, 0.004, 0.115]} />
            <meshStandardMaterial color="#2C2F36" roughness={0.75} />
          </mesh>
          {/* Trackpad */}
          <mesh position={[0, 0.017, 0.088]}>
            <boxGeometry args={[0.095, 0.003, 0.052]} />
            <meshStandardMaterial color="#C2C5CC" roughness={0.4} metalness={0.3} />
          </mesh>
          {/* Tilted lid */}
          <group position={[0, 0.116, -0.092]} rotation={[-0.18, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.38, 0.22, 0.012]} />
              <meshStandardMaterial color="#D5D7DC" roughness={0.35} metalness={0.45} />
            </mesh>
          </group>
        </group>
      );
      return (
        <group>
          <GlbModel url="/models/loftin_laptop.glb" fallback={proceduralLaptop} />
          {/* Live Loftin OS screen overlay tilted cleanly in front of GLB lid */}
          <group position={[0, 0.116, -0.092]} rotation={[-0.18, 0, 0]}>
            <mesh position={[0, 0, 0.0075]}>
              <planeGeometry args={[0.35, 0.195]} />
              <meshStandardMaterial
                color={monitorTexture ? '#FFFFFF' : '#262C3D'}
                map={monitorTexture ?? undefined}
                emissive={monitorTexture ? '#FFFFFF' : '#6476A8'}
                emissiveMap={monitorTexture ?? undefined}
                emissiveIntensity={monitorTexture ? 0.92 : 0.35}
                roughness={0.25}
                metalness={0.02}
              />
            </mesh>
          </group>
        </group>
      );
    }
    case 'prop_mug':
      return (
        <group>
          <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.038, 0.035, 0.09, 16]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.084, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.008, 16]} />
            <meshStandardMaterial color="#4A3222" roughness={0.75} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.042, 0.046, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <torusGeometry args={[0.022, 0.006, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      );

    case 'prop_books':
      return (
        <group>
          <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.034, 0.115]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.006, 0.05, -0.004]} rotation={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.145, 0.03, 0.105]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.004, 0.078, 0.005]} rotation={[0, -0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.13, 0.026, 0.095]} />
            <meshStandardMaterial color="#E5D9C8" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      );

    case 'prop_cactus':
      return (
        <group>
          <mesh position={[0, 0.042, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.048, 0.036, 0.084, 14]} />
            <meshStandardMaterial color="#C86A4B" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.082, 0]}>
            <cylinderGeometry args={[0.043, 0.043, 0.008, 14]} />
            <meshStandardMaterial color="#5A4636" roughness={0.9} metalness={0.02} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.135, 0]} castShadow>
            <capsuleGeometry args={[0.026, 0.075, 8, 12]} />
            <meshStandardMaterial color="#6C946B" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.028, 0.14, 0]} rotation={[0, 0, -0.5]} castShadow>
            <capsuleGeometry args={[0.015, 0.032, 6, 10]} />
            <meshStandardMaterial color="#6C946B" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.198, 0]}>
            <sphereGeometry args={[0.01, 10, 10]} />
            <meshStandardMaterial color="#F2C864" roughness={0.8} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      );

    case 'wall_poster_1':
      return (
        <group>
          <mesh position={[0, 0, 0.011]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.46, 0.022]} />
            <meshStandardMaterial color="#A8845E" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[0.35, 0.39]} />
            <meshStandardMaterial color="#F5EFE4" roughness={0.85} metalness={0.02} flatShading={false} />
          </mesh>
          {/* Minimalist sun & arch artwork */}
          <mesh position={[0, 0.06, 0.026]}>
            <circleGeometry args={[0.075, 24]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.02} />
          </mesh>
          <mesh position={[0, -0.08, 0.026]}>
            <planeGeometry args={[0.21, 0.14]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.02} />
          </mesh>
        </group>
      );

    case STARTER_WINDOW_ID: {
      const tint = WINDOW_GLASS_TINT[timeOfDay];
      return (
        <group name="mesh-wall-window-wood">
          {/* Top rail flush through 0.16m wall slab (local z = -0.015..-0.175) */}
          <mesh position={[0, 0.7, -0.095]} castShadow>
            <boxGeometry args={[1.48, 0.06, 0.18]} />
            <meshStandardMaterial color="#C8A986" roughness={0.65} />
          </mesh>
          {/* Protruding bottom windowsill */}
          <mesh position={[0, -0.7, -0.075]} castShadow receiveShadow>
            <boxGeometry args={[1.54, 0.06, 0.22]} />
            <meshStandardMaterial color="#C8A986" roughness={0.65} />
          </mesh>
          {/* Left jamb */}
          <mesh position={[-0.71, 0, -0.095]} castShadow>
            <boxGeometry args={[0.06, 1.4, 0.18]} />
            <meshStandardMaterial color="#C8A986" roughness={0.65} />
          </mesh>
          {/* Right jamb */}
          <mesh position={[0.71, 0, -0.095]} castShadow>
            <boxGeometry args={[0.06, 1.4, 0.18]} />
            <meshStandardMaterial color="#C8A986" roughness={0.65} />
          </mesh>
          {/* Center mullion */}
          <mesh position={[0, 0, -0.095]} castShadow>
            <boxGeometry args={[0.04, 1.36, 0.08]} />
            <meshStandardMaterial color="#D4B796" roughness={0.65} />
          </mesh>
          {/* Translucent live-sky glass pane synced to time of day (opaque pixel sky in 2D Pixel Mode) */}
          <mesh position={[0, 0, -0.095]}>
            <planeGeometry args={[1.38, 1.34]} />
            {isPixelMode ? (
              <meshBasicMaterial
                color={getPixelWindowTexture(timeOfDay) ? '#FFFFFF' : getPixelWindowSkyColor(timeOfDay)}
                map={getPixelWindowTexture(timeOfDay) ?? undefined}
                side={THREE.DoubleSide}
              />
            ) : (
              <meshStandardMaterial
                color={tint.color}
                transparent
                opacity={tint.opacity}
                roughness={0.1}
                metalness={0.05}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            )}
          </mesh>
        </group>
      );
    }

    case 'wall_clock':
      return <WallClockMesh />;

    case 'prop_lamp':
      return (
        <group>
          {/* Weighted brass base */}
          <mesh position={[0, 0.014, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.052, 0.058, 0.028, 20]} />
            <meshStandardMaterial color="#C8984C" roughness={0.42} metalness={0.55} flatShading={false} />
          </mesh>
          {/* Lower stem & swivel joint */}
          <mesh position={[0, 0.082, -0.01]} rotation={[0.14, 0, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.13, 12]} />
            <meshStandardMaterial color="#D8A95B" roughness={0.38} metalness={0.6} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.145, -0.02]} castShadow>
            <sphereGeometry args={[0.016, 12, 12]} />
            <meshStandardMaterial color="#B9873E" roughness={0.35} metalness={0.65} />
          </mesh>
          {/* Upper arm */}
          <mesh position={[0, 0.19, 0.01]} rotation={[-0.45, 0, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.011, 0.1, 12]} />
            <meshStandardMaterial color="#D8A95B" roughness={0.38} metalness={0.6} flatShading={false} />
          </mesh>
          {/* Dome shade */}
          <mesh position={[0, 0.21, 0.04]} castShadow>
            <sphereGeometry args={[0.082, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#FFF0D2"
              emissive="#FFCA7A"
              emissiveIntensity={timeOfDay === 'night' ? 1.4 : 0.68}
              roughness={0.55}
              metalness={0.05}
              side={THREE.DoubleSide}
              flatShading={false}
            />
          </mesh>
          {/* Inner warm bulb */}
          <mesh position={[0, 0.205, 0.04]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial
              color="#FFF8E6"
              emissive="#FFD28A"
              emissiveIntensity={timeOfDay === 'night' ? 2.2 : 1.0}
              roughness={0.3}
            />
          </mesh>
        </group>
      );

    case 'floor_rug_1':
      return (
        <group>
          <mesh position={[0, 0.006, 0]} receiveShadow>
            <boxGeometry args={[1.44, 0.012, 0.94]} />
            <meshStandardMaterial color="#B8B5AE" roughness={0.95} metalness={0.0} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.28, 0.78]} />
            <meshStandardMaterial color="#CCC8C0" roughness={0.95} metalness={0.0} flatShading={false} />
          </mesh>
        </group>
      );

    case 'prop_deskmat':
      return (
        <mesh position={[0, 0.003, 0]} receiveShadow>
          <boxGeometry args={[0.62, 0.006, 0.4]} />
          <meshStandardMaterial color="#5C616B" roughness={0.92} metalness={0.02} flatShading={false} />
        </mesh>
      );

    case 'furn_stool':
      return (
        <group>
          {[
            [-0.12, -0.12],
            [0.12, -0.12],
            [-0.12, 0.12],
            [0.12, 0.12],
          ].map(([x, z], idx) => (
            <mesh key={idx} position={[x, 0.19, z]} castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.38, 10]} />
              <meshStandardMaterial color="#B58B62" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
          ))}
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.18, 0.175, 0.075, 20]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      );

    case 'wall_guitar':
      return (
        <group rotation={[0, 0, 0.16]}>
          {/* Wall mount bracket */}
          <mesh position={[0, 0.36, 0.012]}>
            <boxGeometry args={[0.075, 0.045, 0.024]} />
            <meshStandardMaterial color="#3A3532" roughness={0.6} metalness={0.4} />
          </mesh>
          {/* Contoured double-bout body */}
          <mesh position={[0, -0.2, 0.035]} scale={[1.12, 0.9, 1]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.042, 20]} />
            <meshStandardMaterial color="#C85A38" roughness={0.48} metalness={0.08} flatShading={false} />
          </mesh>
          <mesh position={[0, -0.05, 0.035]} scale={[0.92, 0.85, 1]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.042, 18]} />
            <meshStandardMaterial color="#C85A38" roughness={0.48} metalness={0.08} flatShading={false} />
          </mesh>
          {/* Cream pickguard */}
          <mesh position={[0.026, -0.14, 0.058]}>
            <boxGeometry args={[0.125, 0.175, 0.005]} />
            <meshStandardMaterial color="#F3EFE6" roughness={0.65} metalness={0.02} />
          </mesh>
          {/* Metallic bridge & pickups */}
          <mesh position={[0, -0.22, 0.06]}>
            <boxGeometry args={[0.075, 0.024, 0.009]} />
            <meshStandardMaterial color="#BFC3CC" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, -0.12, 0.06]}>
            <boxGeometry args={[0.068, 0.014, 0.008]} />
            <meshStandardMaterial color="#2C3038" roughness={0.5} metalness={0.3} />
          </mesh>
          {/* Neck & fretboard inlays */}
          <mesh position={[0, 0.2, 0.034]} castShadow>
            <boxGeometry args={[0.044, 0.42, 0.024]} />
            <meshStandardMaterial color="#8F6340" roughness={0.7} metalness={0.04} flatShading={false} />
          </mesh>
          {[0.08, 0.16, 0.24, 0.32].map((y) => (
            <mesh key={y} position={[0, y, 0.047]}>
              <circleGeometry args={[0.005, 8]} />
              <meshStandardMaterial color="#EAE3D5" roughness={0.4} />
            </mesh>
          ))}
          {/* Headstock + tuning pegs */}
          <mesh position={[0.012, 0.44, 0.034]} castShadow>
            <boxGeometry args={[0.072, 0.105, 0.024]} />
            <meshStandardMaterial color="#A8845E" roughness={0.65} metalness={0.05} flatShading={false} />
          </mesh>
          {[0.415, 0.442, 0.468].map((y) => (
            <mesh key={y} position={[-0.032, y, 0.036]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshStandardMaterial color="#C8CDD6" roughness={0.3} metalness={0.75} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_plant_lg':
      return (
        <group>
          {/* Terracotta saucer */}
          <mesh position={[0, 0.016, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.165, 0.148, 0.032, 20]} />
            <meshStandardMaterial color="#C87556" roughness={0.82} metalness={0.04} flatShading={false} />
          </mesh>
          {/* Ribbed ceramic planter pot */}
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.158, 0.125, 0.32, 20]} />
            <meshStandardMaterial color="#EDE6D8" roughness={0.82} metalness={0.04} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.156, 0.014, 8, 22]} />
            <meshStandardMaterial color="#DFD6C5" roughness={0.8} />
          </mesh>
          {/* Dark soil mound */}
          <mesh position={[0, 0.332, 0]}>
            <cylinderGeometry args={[0.142, 0.142, 0.018, 16]} />
            <meshStandardMaterial color="#4D3B2C" roughness={0.94} metalness={0.02} />
          </mesh>
          {[
            { pos: [-0.1, 0.56, 0.06] as [number, number, number], rot: [0.38, 0.35, 0.48] as [number, number, number], scale: 1.0 },
            { pos: [0.1, 0.64, -0.05] as [number, number, number], rot: [-0.32, -0.5, -0.42] as [number, number, number], scale: 1.08 },
            { pos: [0.03, 0.78, 0.09] as [number, number, number], rot: [0.46, 0.12, -0.18] as [number, number, number], scale: 0.95 },
            { pos: [-0.07, 0.86, -0.07] as [number, number, number], rot: [-0.38, 0.42, 0.25] as [number, number, number], scale: 1.02 },
            { pos: [0.0, 0.96, 0.01] as [number, number, number], rot: [0.18, 0.2, 0.06] as [number, number, number], scale: 0.9 },
          ].map((leaf, idx) => (
            <group key={idx} position={leaf.pos} rotation={leaf.rot} scale={leaf.scale}>
              <mesh position={[0, -0.13, 0]} castShadow>
                <cylinderGeometry args={[0.007, 0.01, 0.3, 8]} />
                <meshStandardMaterial color="#48694A" roughness={0.85} metalness={0.04} />
              </mesh>
              <mesh castShadow receiveShadow scale={[1.05, 1, 1.2]}>
                <cylinderGeometry args={[0.095, 0.088, 0.012, 10]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? '#557B58' : '#6A926D'}
                  roughness={0.78}
                  metalness={0.04}
                  flatShading={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'furn_chair_ergo':
      return <ErgonomicChairMesh />;

    case 'prop_monitor_uw': {
      const proceduralFrame = (
        <group>
          {/* Base plate */}
          <mesh position={[0, 0.008, -0.11]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.016, 0.13]} />
            <meshStandardMaterial color="#2B2F38" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Stand pillar */}
          <mesh position={[0, 0.11, -0.135]} castShadow>
            <boxGeometry args={[0.045, 0.2, 0.035]} />
            <meshStandardMaterial color="#2B2F38" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Ultrawide display bezel centered inside 3x2 (0.75m x 0.50m) footprint */}
          <mesh position={[0, 0.25, -0.1]} castShadow receiveShadow>
            <boxGeometry args={[0.66, 0.25, 0.026]} />
            <meshStandardMaterial color="#252932" roughness={0.8} metalness={0.08} flatShading={false} />
          </mesh>
          {/* Compact wireless mechanical keyboard in front of monitor */}
          <mesh position={[0, 0.01, 0.12]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.016, 0.12]} />
            <meshStandardMaterial color="#2C303A" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.019, 0.12]}>
            <boxGeometry args={[0.3, 0.004, 0.095]} />
            <meshStandardMaterial color="#E6E1D8" roughness={0.8} />
          </mesh>
        </group>
      );
      return (
        <group>
          <GlbModel url="/models/loftin_monitor_uw.glb" fallback={proceduralFrame} />
          {/* Live Loftin OS screen overlay kept in front of GLB bezel (front face at z = -0.087) */}
          <mesh position={[0, 0.25, -0.084]}>
            <planeGeometry args={[0.62, 0.22]} />
            <meshStandardMaterial
              color={monitorTexture ? '#FFFFFF' : '#262C3D'}
              map={monitorTexture ?? undefined}
              emissive={monitorTexture ? '#FFFFFF' : '#6476A8'}
              emissiveMap={monitorTexture ?? undefined}
              emissiveIntensity={monitorTexture ? 0.92 : 0.35}
              roughness={0.28}
              metalness={0.02}
            />
          </mesh>
        </group>
      );
    }

    case 'furn_shelf':
      return (
        <group>
          {/* Outer frame (2x1 = 0.94m x 1.26m x 0.36m, stays below 1.5m) */}
          <mesh position={[-0.45, 0.63, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.04, 1.26, 0.36]} />
            <meshStandardMaterial color="#F2EDE4" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.45, 0.63, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.04, 1.26, 0.36]} />
            <meshStandardMaterial color="#F2EDE4" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.63, -0.165]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 1.26, 0.03]} />
            <meshStandardMaterial color="#E8E1D5" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Warm oak top cap */}
          <mesh position={[0, 1.275, 0.005]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.03, 0.38]} />
            <meshStandardMaterial color="#C69D72" roughness={0.68} metalness={0.04} />
          </mesh>
          {[0.03, 0.43, 0.83, 1.24].map((y) => (
            <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.04, 0.36]} />
              <meshStandardMaterial color="#F2EDE4" roughness={0.85} metalness={0.05} flatShading={false} />
            </mesh>
          ))}
          {/* Woven storage basket on bottom shelf */}
          <mesh position={[0.16, 0.16, 0.02]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.22, 0.26]} />
            <meshStandardMaterial color="#C7A984" roughness={0.92} metalness={0.02} />
          </mesh>
          <mesh position={[0.16, 0.17, 0.155]}>
            <boxGeometry args={[0.11, 0.03, 0.015]} />
            <meshStandardMaterial color="#8A6A4A" roughness={0.85} />
          </mesh>
          {/* Decorative books on middle shelf (one leaning) */}
          <mesh position={[-0.26, 0.56, 0.02]} castShadow>
            <boxGeometry args={[0.055, 0.22, 0.2]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[-0.19, 0.55, 0.02]} castShadow>
            <boxGeometry args={[0.05, 0.2, 0.2]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[-0.11, 0.545, 0.02]} rotation={[0, 0, -0.2]} castShadow>
            <boxGeometry args={[0.045, 0.19, 0.19]} />
            <meshStandardMaterial color="#E5D9C8" roughness={0.85} metalness={0.04} />
          </mesh>
          {/* Top shelf books + mini ceramic vase */}
          <mesh position={[0.2, 0.96, 0.02]} castShadow>
            <boxGeometry args={[0.06, 0.22, 0.2]} />
            <meshStandardMaterial color="#5E6E85" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.27, 0.94, 0.02]} castShadow>
            <boxGeometry args={[0.055, 0.18, 0.2]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[-0.24, 0.93, 0.02]} castShadow>
            <cylinderGeometry args={[0.042, 0.056, 0.16, 14]} />
            <meshStandardMaterial color="#E8E1D5" roughness={0.72} />
          </mesh>
          <mesh position={[-0.24, 1.04, 0.02]} castShadow>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#6A926D" roughness={0.84} />
          </mesh>
        </group>
      );

    case 'furn_bed_mod':
      return (
        <group>
          {/* 4 corner wooden legs */}
          {(
            [
              [-0.41, -0.66],
              [0.41, -0.66],
              [-0.41, 0.66],
              [0.41, 0.66],
            ] as const
          ).map(([lx, lz], idx) => (
            <mesh key={idx} position={[lx, 0.04, lz]} castShadow receiveShadow>
              <cylinderGeometry args={[0.028, 0.022, 0.08, 10]} />
              <meshStandardMaterial color="#A87E56" roughness={0.78} />
            </mesh>
          ))}
          {/* Low wooden platform frame (2x3 = 0.94m x 1.44m) */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.14, 1.44]} />
            <meshStandardMaterial color="#C69C72" roughness={0.82} metalness={0.04} flatShading={false} />
          </mesh>
          {/* Headboard with slatted accents */}
          <mesh position={[0, 0.45, -0.68]} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.66, 0.07]} />
            <meshStandardMaterial color="#B58B62" roughness={0.8} metalness={0.04} flatShading={false} />
          </mesh>
          {[-0.32, -0.16, 0, 0.16, 0.32].map((sx) => (
            <mesh key={sx} position={[sx, 0.46, -0.64]}>
              <boxGeometry args={[0.025, 0.56, 0.015]} />
              <meshStandardMaterial color="#9E744C" roughness={0.82} />
            </mesh>
          ))}
          {/* Mattress */}
          <mesh position={[0, 0.285, 0.02]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.17, 1.34]} />
            <meshStandardMaterial color="#F5F0E6" roughness={0.9} metalness={0.02} flatShading={false} />
          </mesh>
          {/* Sage cozy duvet + cream fold */}
          <mesh position={[0, 0.31, 0.24]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.155, 0.9]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.9} metalness={0.02} flatShading={false} />
          </mesh>
          <mesh position={[0, 0.388, -0.18]} castShadow>
            <boxGeometry args={[0.905, 0.028, 0.12]} />
            <meshStandardMaterial color="#EFE7DA" roughness={0.92} />
          </mesh>
          {/* Folded terracotta throw blanket across foot */}
          <mesh position={[0, 0.385, 0.52]} castShadow>
            <boxGeometry args={[0.91, 0.032, 0.28]} />
            <meshStandardMaterial color="#D96B43" roughness={0.88} />
          </mesh>
          {/* Two rounded pillows */}
          <mesh position={[-0.21, 0.415, -0.45]} castShadow receiveShadow scale={[1, 0.55, 0.72]}>
            <sphereGeometry args={[0.17, 14, 10]} />
            <meshStandardMaterial color="#E5D9C8" roughness={0.9} metalness={0.02} flatShading={false} />
          </mesh>
          <mesh position={[0.21, 0.415, -0.45]} castShadow receiveShadow scale={[1, 0.55, 0.72]}>
            <sphereGeometry args={[0.17, 14, 10]} />
            <meshStandardMaterial color="#E5D9C8" roughness={0.9} metalness={0.02} flatShading={false} />
          </mesh>
        </group>
      );

    case 'floor_rug_round':
      return (
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.012, 24]} />
          <meshStandardMaterial color="#D9CEBE" roughness={0.95} />
        </mesh>
      );

    case 'furn_sofa_cozy':
      return (
        <group>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.34, 0.82]} />
            <meshStandardMaterial color="#7C5A46" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.52, -0.28]} castShadow receiveShadow>
            <boxGeometry args={[1.32, 0.36, 0.22]} />
            <meshStandardMaterial color="#6D4E3D" roughness={0.76} />
          </mesh>
        </group>
      );

    case 'furn_togo_chair':
      return (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.28, 0.82]} />
            <meshStandardMaterial color="#9A928C" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.42, -0.26]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.74, 0.44, 0.22]} />
            <meshStandardMaterial color="#8A827C" roughness={0.9} />
          </mesh>
        </group>
      );

    case 'furn_drawer_nightstand':
      return (
        <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.52, 0.4]} />
          <meshStandardMaterial color="#ECE6DC" roughness={0.75} />
        </mesh>
      );

    case 'furn_coffee_table':
      return (
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.32, 0.44]} />
          <meshStandardMaterial color="#3A3836" roughness={0.68} />
        </mesh>
      );

    case 'furn_vinyl_stand':
      return (
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.64, 0.36]} />
          <meshStandardMaterial color="#B58456" roughness={0.72} />
        </mesh>
      );

    case 'prop_studio_speaker':
      return (
        <mesh position={[0, 0.105, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.145, 0.21, 0.17]} />
          <meshStandardMaterial color="#313540" roughness={0.6} />
        </mesh>
      );

    case 'prop_podcast_mic':
      return (
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.045, 0.24, 12]} />
          <meshStandardMaterial color="#2B2E36" roughness={0.5} />
        </mesh>
      );

    case 'prop_pc_tower':
      return (
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.21, 0.4, 0.42]} />
          <meshStandardMaterial color="#252830" roughness={0.5} />
        </mesh>
      );

    case 'prop_headphone_stand':
      return (
        <mesh position={[0, 0.11, 0]} castShadow>
          <boxGeometry args={[0.18, 0.22, 0.12]} />
          <meshStandardMaterial color="#C69D72" roughness={0.7} />
        </mesh>
      );

    case 'wall_pegboard':
      return (
        <mesh position={[0, 0, 0.015]} castShadow>
          <boxGeometry args={[0.78, 0.68, 0.03]} />
          <meshStandardMaterial color="#C89A6C" roughness={0.76} />
        </mesh>
      );

    case 'wall_slat_panel':
      return (
        <mesh position={[0, 0, 0.015]} castShadow>
          <boxGeometry args={[0.86, 0.86, 0.03]} />
          <meshStandardMaterial color="#A9784E" roughness={0.74} />
        </mesh>
      );

    case 'wall_ac_unit':
      return (
        <mesh position={[0, 0, 0.095]} castShadow>
          <boxGeometry args={[0.78, 0.24, 0.19]} />
          <meshStandardMaterial color="#F2EFEA" roughness={0.48} />
        </mesh>
      );

    case 'wall_floating_shelf':
      return (
        <mesh position={[0, -0.06, 0.095]} castShadow>
          <boxGeometry args={[0.82, 0.04, 0.19]} />
          <meshStandardMaterial color="#C69D72" roughness={0.7} />
        </mesh>
      );

    case 'wall_gallery_art':
      return (
        <mesh position={[0, 0, 0.015]} castShadow>
          <boxGeometry args={[0.76, 0.72, 0.025]} />
          <meshStandardMaterial color="#E2B993" roughness={0.82} />
        </mesh>
      );

    // Kamar Kos Hujan modular items (9 procedural / animated)
    case 'furn_desk_kos':
      return (
        <group name="mesh-furn-desk-kos">
          <mesh position={[0, 0.72, -0.05]} castShadow receiveShadow>
            <boxGeometry args={[1.48, 0.045, 0.72]} />
            <meshStandardMaterial color="#8E6240" roughness={0.78} />
          </mesh>
          {(
            [
              [-0.68, -0.35],
              [0.68, -0.35],
              [-0.68, 0.25],
              [0.68, 0.25],
            ] as const
          ).map(([lx, lz], idx) => (
            <mesh key={idx} position={[lx, 0.36, lz]} castShadow>
              <boxGeometry args={[0.055, 0.72, 0.055]} />
              <meshStandardMaterial color="#6D4B32" roughness={0.82} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_chair_kos':
      if (useErgoChairVisual) {
        return (
          <group position={[0, 0, -0.12]}>
            <GlbModel
              url="/models/loftin_chair_ergo.glb"
              fallback={<ErgonomicChairMesh />}
            />
          </group>
        );
      }
      return (
        <group name="mesh-furn-chair-kos" position={[0, 0, -0.12]}>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.05, 0.42]} />
            <meshStandardMaterial color="#8A5E3E" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.72, 0.19]} castShadow>
            <boxGeometry args={[0.42, 0.5, 0.045]} />
            <meshStandardMaterial color="#7C5336" roughness={0.82} />
          </mesh>
          {(
            [
              [-0.18, -0.17],
              [0.18, -0.17],
              [-0.18, 0.17],
              [0.18, 0.17],
            ] as const
          ).map(([cx, cz], idx) => (
            <mesh key={idx} position={[cx, 0.22, cz]} castShadow>
              <boxGeometry args={[0.04, 0.44, 0.04]} />
              <meshStandardMaterial color="#6B472E" roughness={0.82} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_bed_kos':
      return (
        <group name="mesh-furn-bed-kos">
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.2, 1.44]} />
            <meshStandardMaterial color="#8A6040" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.18, 1.38]} />
            <meshStandardMaterial color="#F4EEE3" roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.35, 0.2]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.16, 0.94]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.92} />
          </mesh>
          <mesh position={[0.02, 0.45, -0.46]} castShadow>
            <boxGeometry args={[0.52, 0.11, 0.3]} />
            <meshStandardMaterial color="#EAE0CE" roughness={0.92} />
          </mesh>
          {/* Bolster (guling) */}
          <mesh position={[-0.22, 0.46, 0.02]} rotation={[Math.PI / 2, 0, 0.08]} castShadow>
            <capsuleGeometry args={[0.085, 0.56, 8, 14]} />
            <meshStandardMaterial color="#E6D5BE" roughness={0.92} />
          </mesh>
        </group>
      );

    case 'furn_dispenser_galon':
      return (
        <group name="mesh-furn-dispenser-galon">
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.56, 0.42]} />
            <meshStandardMaterial color="#9A6D49" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.73, 0]} castShadow>
            <boxGeometry args={[0.3, 0.34, 0.3]} />
            <meshStandardMaterial color="#F5F3EE" roughness={0.7} />
          </mesh>
          <mesh position={[-0.05, 0.68, 0.16]}>
            <boxGeometry args={[0.03, 0.04, 0.03]} />
            <meshStandardMaterial color="#D9534F" roughness={0.6} />
          </mesh>
          <mesh position={[0.05, 0.68, 0.16]}>
            <boxGeometry args={[0.03, 0.04, 0.03]} />
            <meshStandardMaterial color="#4A90D9" roughness={0.6} />
          </mesh>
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
      );

    case 'furn_shelf_kos':
      return (
        <group name="mesh-furn-shelf-kos">
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.84, 1.12, 0.36]} />
            <meshStandardMaterial color="#8E6240" roughness={0.82} />
          </mesh>
          <mesh position={[-0.22, 1.18, 0.02]} castShadow>
            <boxGeometry args={[0.24, 0.12, 0.2]} />
            <meshStandardMaterial color="#D96B43" roughness={0.8} />
          </mesh>
          <mesh position={[0.14, 1.24, 0.02]} castShadow>
            <boxGeometry args={[0.06, 0.22, 0.16]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} />
          </mesh>
          <mesh position={[0.21, 1.22, 0.02]} castShadow>
            <boxGeometry args={[0.05, 0.18, 0.16]} />
            <meshStandardMaterial color="#5E738A" roughness={0.85} />
          </mesh>
        </group>
      );

    case 'floor_rug_pandan':
      return (
        <group name="mesh-floor-rug-pandan">
          <mesh position={[0, 0.008, 0]} receiveShadow>
            <boxGeometry args={[1.44, 0.01, 0.94]} />
            <meshStandardMaterial color="#E6DAC6" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.01, 0]} receiveShadow>
            <boxGeometry args={[1.3, 0.01, 0.8]} />
            <meshStandardMaterial color="#D6C6AC" roughness={0.95} />
          </mesh>
        </group>
      );

    case 'prop_fan_kos':
      return <SpinningDeskFanMesh />;

    case 'prop_lamp_kos':
      return (
        <group name="mesh-prop-lamp-kos">
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.068, 0.03, 16]} />
            <meshStandardMaterial color="#D96B43" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.15, -0.02]} rotation={[0.12, 0, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.28, 10]} />
            <meshStandardMaterial color="#C89E68" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.28, 0.03]} rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.095, 0.12, 16, 1, true]} />
            <meshStandardMaterial
              color="#FFF0CE"
              emissive="#FFBE6B"
              emissiveIntensity={timeOfDay === 'night' ? 1.8 : 0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      );

    case 'wall_calendar_kos':
      return (
        <group name="mesh-wall-calendar-kos" position={[0, 0, 0.012]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.44, 0.018]} />
            <meshStandardMaterial color="#FAF6EE" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.145, 0.011]}>
            <planeGeometry args={[0.34, 0.11]} />
            <meshStandardMaterial color="#D96B43" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.055, 0.011]}>
            <planeGeometry args={[0.32, 0.25]} />
            <meshStandardMaterial color="#EFE7DA" roughness={0.9} />
          </mesh>
        </group>
      );

    // Fallbacks for extracted Walnut Studio & NYC Apartment GLB items
    case 'furn_desk_walnut':
      return (
        <mesh position={[0, 0.72, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.94, 0.045, 0.72]} />
          <meshStandardMaterial color="#B88456" roughness={0.7} />
        </mesh>
      );
    case 'furn_desk_nyc':
      return (
        <mesh position={[0, 0.72, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.48, 0.045, 0.72]} />
          <meshStandardMaterial color="#8C6E52" roughness={0.7} />
        </mesh>
      );
    case 'furn_chair_walnut':
    case 'furn_chair_nyc':
      return <ErgonomicChairMesh />;
    case 'furn_credenza_walnut':
      return (
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.76, 0.44]} />
          <meshStandardMaterial color="#9F6D45" roughness={0.75} />
        </mesh>
      );
    case 'furn_alcove_shelf':
      return (
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 2.0, 0.36]} />
          <meshStandardMaterial color="#A87951" roughness={0.75} />
        </mesh>
      );
    case 'floor_rug_cream':
      return (
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <boxGeometry args={[1.44, 0.01, 0.94]} />
          <meshStandardMaterial color="#EDE5D8" roughness={0.95} />
        </mesh>
      );
    case 'furn_plant_terracotta':
      return (
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.13, 0.5, 14]} />
          <meshStandardMaterial color="#5F845A" roughness={0.85} />
        </mesh>
      );
    case 'prop_monitor_studio':
      return (
        <mesh position={[0, 0.22, -0.1]} castShadow>
          <boxGeometry args={[0.64, 0.26, 0.04]} />
          <meshStandardMaterial color="#2B2E36" roughness={0.6} />
        </mesh>
      );
    case 'prop_lamp_walnut':
    case 'prop_lamp_mushroom':
      return (
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.06, 0.28, 16]} />
          <meshStandardMaterial color="#F2C57C" roughness={0.6} />
        </mesh>
      );
    case 'prop_plant_snake':
    case 'prop_plant_nyc':
      return (
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.06, 0.24, 12]} />
          <meshStandardMaterial color="#5E8561" roughness={0.85} />
        </mesh>
      );
    case 'wall_shelf_walnut':
      return (
        <mesh position={[0, 0, 0.1]} castShadow>
          <boxGeometry args={[1.4, 0.88, 0.2]} />
          <meshStandardMaterial color="#B58355" roughness={0.75} />
        </mesh>
      );
    case 'furn_bed_nyc':
      return (
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.56, 1.46]} />
          <meshStandardMaterial color="#4E5B73" roughness={0.88} />
        </mesh>
      );
    case 'furn_dresser_nyc':
      return (
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.88, 0.46]} />
          <meshStandardMaterial color="#B89872" roughness={0.75} />
        </mesh>
      );
    case 'furn_bench_nyc':
      return (
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.68, 0.46]} />
          <meshStandardMaterial color="#7E5D42" roughness={0.78} />
        </mesh>
      );
    case 'furn_armchair_nyc':
      return (
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 0.8, 0.78]} />
          <meshStandardMaterial color="#5C6470" roughness={0.88} />
        </mesh>
      );
    case 'prop_monitor_triple':
      return (
        <mesh position={[0, 0.2, -0.1]} castShadow>
          <boxGeometry args={[0.84, 0.24, 0.04]} />
          <meshStandardMaterial color="#252932" roughness={0.6} />
        </mesh>
      );
    case 'prop_laptop_red':
      return (
        <mesh position={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.34, 0.16, 0.24]} />
          <meshStandardMaterial color="#B8443A" roughness={0.55} />
        </mesh>
      );
    case 'wall_sconce_nyc':
      return (
        <mesh position={[0, 0, 0.07]} castShadow>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#E8B364" emissive="#FFBA6A" emissiveIntensity={0.9} />
        </mesh>
      );
    case 'wall_collage_nyc':
      return (
        <mesh position={[0, 0, 0.015]} castShadow>
          <boxGeometry args={[0.86, 0.86, 0.02]} />
          <meshStandardMaterial color="#E8DEC8" roughness={0.9} />
        </mesh>
      );
    case 'wall_bookshelf_nyc':
      return (
        <mesh position={[0, 0, 0.14]} castShadow>
          <boxGeometry args={[0.46, 1.4, 0.28]} />
          <meshStandardMaterial color="#6C513D" roughness={0.78} />
        </mesh>
      );

    case 'furn_desk_compact':
      return (
        <group name="mesh-furn-desk-compact">
          <mesh position={[0, 0.724, -0.08]} castShadow receiveShadow>
            <boxGeometry args={[0.98, 0.04, 0.66]} />
            <meshStandardMaterial color="#D8C2A6" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.659, -0.08]} castShadow>
            <boxGeometry args={[0.82, 0.09, 0.54]} />
            <meshStandardMaterial color="#E6DCCE" roughness={0.68} />
          </mesh>
          {(
            [
              [-0.4, -0.34],
              [0.4, -0.34],
              [-0.4, 0.18],
              [0.4, 0.18],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.32, lz]} castShadow>
              <cylinderGeometry args={[0.024, 0.017, 0.64, 8]} />
              <meshStandardMaterial color="#C2A37E" roughness={0.65} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_desk_exec_curve':
      return (
        <group name="mesh-furn-desk-exec-curve">
          <mesh position={[0, 0.722, -0.05]} castShadow receiveShadow>
            <boxGeometry args={[1.94, 0.044, 0.76]} />
            <meshStandardMaterial color="#9C6D46" roughness={0.54} />
          </mesh>
          {([-0.8, 0.8] as const).map((lx, i) => (
            <group key={i} position={[lx, 0, -0.05]}>
              <mesh position={[0, 0.02, 0]} castShadow>
                <boxGeometry args={[0.075, 0.04, 0.6]} />
                <meshStandardMaterial color="#2C2F36" roughness={0.5} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0.36, -0.08]} castShadow>
                <boxGeometry args={[0.068, 0.66, 0.088]} />
                <meshStandardMaterial color="#2C2F36" roughness={0.5} metalness={0.55} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'furn_desk_l_left':
      return (
        <group name="mesh-furn-desk-l-left">
          <mesh position={[0, 0.723, -0.36]} castShadow receiveShadow>
            <boxGeometry args={[1.96, 0.042, 0.72]} />
            <meshStandardMaterial color="#B5895D" roughness={0.58} />
          </mesh>
          <mesh position={[0.72, 0.723, 0.36]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.042, 0.72]} />
            <meshStandardMaterial color="#B5895D" roughness={0.58} />
          </mesh>
          <mesh position={[0.72, 0.35, 0.36]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.7, 0.56]} />
            <meshStandardMaterial color="#2E3036" roughness={0.62} />
          </mesh>
          {([-0.88, -0.88] as const).map((lx, i) => (
            <mesh key={i} position={[lx, 0.35, i === 0 ? -0.62 : -0.1]} castShadow>
              <boxGeometry args={[0.045, 0.7, 0.045]} />
              <meshStandardMaterial color="#2C2F36" roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_desk_l_right':
      return (
        <group name="mesh-furn-desk-l-right">
          <mesh position={[0, 0.723, -0.36]} castShadow receiveShadow>
            <boxGeometry args={[1.96, 0.042, 0.72]} />
            <meshStandardMaterial color="#B5895D" roughness={0.58} />
          </mesh>
          <mesh position={[-0.72, 0.723, 0.36]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.042, 0.72]} />
            <meshStandardMaterial color="#B5895D" roughness={0.58} />
          </mesh>
          <mesh position={[-0.72, 0.35, 0.36]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.7, 0.56]} />
            <meshStandardMaterial color="#2E3036" roughness={0.62} />
          </mesh>
          {([0.88, 0.88] as const).map((lx, i) => (
            <mesh key={i} position={[lx, 0.35, i === 0 ? -0.62 : -0.1]} castShadow>
              <boxGeometry args={[0.045, 0.7, 0.045]} />
              <meshStandardMaterial color="#2C2F36" roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_desk_corner':
      return (
        <group name="mesh-furn-desk-corner">
          <mesh position={[0, 0.723, -0.37]} castShadow receiveShadow>
            <boxGeometry args={[1.48, 0.042, 0.7]} />
            <meshStandardMaterial color="#C7A078" roughness={0.58} />
          </mesh>
          <mesh position={[-0.45, 0.723, 0.36]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.042, 0.72]} />
            <meshStandardMaterial color="#C7A078" roughness={0.58} />
          </mesh>
          <mesh position={[-0.45, 0.195, 0.4]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.026, 0.48]} />
            <meshStandardMaterial color="#C7A078" roughness={0.6} />
          </mesh>
          {(
            [
              [-0.65, -0.63],
              [0.65, -0.63],
              [0.65, -0.12],
              [-0.65, 0.63],
              [-0.25, 0.63],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.35, lz]} castShadow>
              <cylinderGeometry args={[0.028, 0.02, 0.7, 8]} />
              <meshStandardMaterial color="#AD855D" roughness={0.62} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_desk_command':
      return (
        <group name="mesh-furn-desk-command">
          <mesh position={[0, 0.723, -0.36]} castShadow receiveShadow>
            <boxGeometry args={[1.96, 0.042, 0.68]} />
            <meshStandardMaterial color="#7A4E2D" roughness={0.5} />
          </mesh>
          <mesh position={[-0.72, 0.723, 0.3]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.042, 0.8]} />
            <meshStandardMaterial color="#7A4E2D" roughness={0.5} />
          </mesh>
          <mesh position={[0.72, 0.723, 0.3]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.042, 0.8]} />
            <meshStandardMaterial color="#7A4E2D" roughness={0.5} />
          </mesh>
          <mesh position={[-0.73, 0.35, 0.26]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.7, 0.62]} />
            <meshStandardMaterial color="#25282E" roughness={0.56} metalness={0.3} />
          </mesh>
          <mesh position={[0.73, 0.35, 0.26]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.7, 0.62]} />
            <meshStandardMaterial color="#25282E" roughness={0.56} metalness={0.3} />
          </mesh>
        </group>
      );

    case 'prop_monitor_single':
      return (
        <group name="mesh-prop-monitor-single">
          <mesh position={[0, 0.007, -0.11]} castShadow receiveShadow>
            <boxGeometry args={[0.145, 0.014, 0.115]} />
            <meshStandardMaterial color="#23262C" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.13, -0.148]} castShadow>
            <boxGeometry args={[0.038, 0.24, 0.026]} />
            <meshStandardMaterial color="#23262C" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.255, -0.11]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.225, 0.022]} />
            <meshStandardMaterial color="#2B2F38" roughness={0.52} />
          </mesh>
        </group>
      );

    case 'prop_monitor_dual':
      return (
        <group name="mesh-prop-monitor-dual">
          {([-0.156, 0.156] as const).map((mx, i) => (
            <group key={i} position={[mx, 0, -0.105]} rotation={[0, i === 0 ? 0.1 : -0.1, 0]}>
              <mesh position={[0, 0.007, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.125, 0.014, 0.105]} />
                <meshStandardMaterial color="#C8CBD2" roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.235, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.295, 0.185, 0.02]} />
                <meshStandardMaterial color="#E5E7EB" roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'prop_monitor_dev':
      return (
        <group name="mesh-prop-monitor-dev">
          <mesh position={[-0.105, 0.245, -0.11]} castShadow receiveShadow>
            <boxGeometry args={[0.365, 0.215, 0.022]} />
            <meshStandardMaterial color="#2D323C" roughness={0.52} />
          </mesh>
          <mesh position={[0.195, 0.25, -0.095]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.195, 0.355, 0.022]} />
            <meshStandardMaterial color="#2D323C" roughness={0.52} />
          </mesh>
        </group>
      );

    case 'prop_monitor_hex':
      return (
        <group name="mesh-prop-monitor-hex">
          {(
            [
              { x: 0, z: -0.125, rotY: 0, c: '#2B2F38' },
              { x: -0.268, z: -0.072, rotY: 0.384, c: '#D8DBE2' },
              { x: 0.268, z: -0.072, rotY: -0.384, c: '#2B2F38' },
            ] as const
          ).map((col, idx) => (
            <group key={idx} position={[col.x, 0, col.z]} rotation={[0, col.rotY, 0]}>
              <mesh position={[0, 0.195, 0]} castShadow>
                <boxGeometry args={[0.255, 0.155, 0.018]} />
                <meshStandardMaterial color={col.c} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.362, 0]} castShadow>
                <boxGeometry args={[0.255, 0.155, 0.018]} />
                <meshStandardMaterial color={idx === 2 ? '#2B2F38' : '#E5E7EB'} roughness={0.48} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'prop_monitor_stacked_laptop':
      return (
        <group name="mesh-prop-monitor-stacked-laptop">
          <mesh position={[0, 0.007, 0.09]} castShadow receiveShadow>
            <boxGeometry args={[0.31, 0.014, 0.19]} />
            <meshStandardMaterial color="#343944" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.098, -0.028]} rotation={[-0.2793, 0, 0]} castShadow>
            <boxGeometry args={[0.31, 0.175, 0.01]} />
            <meshStandardMaterial color="#343944" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.355, -0.1]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.215, 0.022]} />
            <meshStandardMaterial color="#282C35" roughness={0.5} />
          </mesh>
        </group>
      );

    case 'prop_monitor_tie':
      return (
        <group name="mesh-prop-monitor-tie">
          <mesh position={[0, 0.235, -0.11]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.21, 0.022]} />
            <meshStandardMaterial color="#282C35" roughness={0.52} />
          </mesh>
          <mesh position={[-0.295, 0.255, -0.085]} rotation={[0, 0.175, 0]} castShadow>
            <boxGeometry args={[0.185, 0.36, 0.022]} />
            <meshStandardMaterial color="#282C35" roughness={0.52} />
          </mesh>
          <mesh position={[0.295, 0.255, -0.085]} rotation={[0, -0.175, 0]} castShadow>
            <boxGeometry args={[0.185, 0.36, 0.022]} />
            <meshStandardMaterial color="#282C35" roughness={0.52} />
          </mesh>
        </group>
      );

    case 'prop_monitor_dual_arm':
      return (
        <group name="mesh-prop-monitor-dual-arm">
          <mesh position={[-0.11, 0.04, -0.18]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.09]} />
            <meshStandardMaterial color="#1F2228" roughness={0.48} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.435, -0.055]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.24, 0.022]} />
            <meshStandardMaterial color="#24272E" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.165, 0.085]} rotation={[-0.6632, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.235, 0.022]} />
            <meshStandardMaterial color="#24272E" roughness={0.48} />
          </mesh>
        </group>
      );

    case 'wall_window_awning':
    case 'wall_window_glass_block':
    case 'wall_window_round':
    case 'wall_window_casement':
    case 'wall_window_lunette':
    case 'wall_window_arch':
    case 'wall_window_french':
    case 'wall_window_garden':
    case 'wall_window_picture':
    case 'wall_window_bay': {
      const cat = getCatalogItem(itemId);
      const [fw, fh] = cat?.footprint ?? [3, 2];
      const w = fw * 0.5 - 0.02;
      const h = fh * 0.5 - 0.06;
      const frameColor = cat?.color ?? '#262930';
      const tint = WINDOW_GLASS_TINT[timeOfDay];
      const isFrosted = itemId === 'wall_window_glass_block';
      return (
        <group name={`mesh-${itemId}`}>
          <mesh position={[0, h / 2 - 0.03, -0.095]} castShadow>
            <boxGeometry args={[w, 0.06, 0.18]} />
            <meshStandardMaterial color={frameColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, -h / 2 + 0.03, -0.075]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.04, 0.06, 0.22]} />
            <meshStandardMaterial color={frameColor} roughness={0.62} />
          </mesh>
          <mesh position={[-w / 2 + 0.03, 0, -0.095]} castShadow>
            <boxGeometry args={[0.06, h, 0.18]} />
            <meshStandardMaterial color={frameColor} roughness={0.62} />
          </mesh>
          <mesh position={[w / 2 - 0.03, 0, -0.095]} castShadow>
            <boxGeometry args={[0.06, h, 0.18]} />
            <meshStandardMaterial color={frameColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0, -0.095]}>
            <planeGeometry args={[w - 0.1, h - 0.1]} />
            {isPixelMode ? (
              <meshBasicMaterial
                color={getPixelWindowTexture(timeOfDay) ? '#FFFFFF' : getPixelWindowSkyColor(timeOfDay)}
                map={getPixelWindowTexture(timeOfDay) ?? undefined}
                side={THREE.DoubleSide}
              />
            ) : (
              <meshStandardMaterial
                color={tint.color}
                transparent
                opacity={isFrosted ? Math.min(0.56, tint.opacity + 0.3) : tint.opacity}
                roughness={isFrosted ? 0.42 : 0.1}
                metalness={0.05}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            )}
          </mesh>
        </group>
      );
    }

    case 'furn_chair_boss':
      return (
        <group name="mesh-furn-chair-boss">
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.045, 0.34, 12]} />
            <meshStandardMaterial color="#23262C" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.405, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.072, 0.5]} />
            <meshStandardMaterial color="#6B4226" roughness={0.56} />
          </mesh>
          <mesh position={[0, 0.72, 0.24]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.54, 0.075]} />
            <meshStandardMaterial color="#6B4226" roughness={0.56} />
          </mesh>
          <mesh position={[0, 1.04, 0.25]} castShadow>
            <boxGeometry args={[0.4, 0.14, 0.085]} />
            <meshStandardMaterial color="#58341C" roughness={0.56} />
          </mesh>
          {([-0.315, 0.315] as const).map((ax, i) => (
            <mesh key={i} position={[ax, 0.615, -0.02]} castShadow>
              <boxGeometry args={[0.07, 0.04, 0.32]} />
              <meshStandardMaterial color="#4D2C17" roughness={0.58} />
            </mesh>
          ))}
        </group>
      );

    case 'furn_chair_walnut_tuft':
    case 'furn_chair_exec_cream':
    case 'furn_chair_retro_office':
    case 'furn_chair_eames': {
      const cat = getCatalogItem(itemId);
      const seatColor = cat?.color ?? '#DFD2C0';
      return (
        <group name={`mesh-${itemId}`}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.032, 0.36, 10]} />
            <meshStandardMaterial color="#2C303A" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.41, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.43, 0.06, 0.41]} />
            <meshStandardMaterial color={seatColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.64, 0.19]} castShadow>
            <boxGeometry args={[0.42, 0.38, 0.05]} />
            <meshStandardMaterial color={seatColor} roughness={0.68} />
          </mesh>
        </group>
      );
    }

    case 'furn_chair_ball':
      return (
        <group name="mesh-furn-chair-ball">
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.26, 0.28, 16]} />
            <meshStandardMaterial color="#EDE8E0" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow>
            <sphereGeometry args={[0.4, 16, 12]} />
            <meshStandardMaterial color="#EDE8E0" roughness={0.45} />
          </mesh>
        </group>
      );

    case 'furn_chair_egg':
      return (
        <group name="mesh-furn-chair-egg">
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.28, 10]} />
            <meshStandardMaterial color="#BFC4CC" roughness={0.32} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.56, 0.12, 0.48]} />
            <meshStandardMaterial color="#3B6E8C" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.68, -0.22]} castShadow>
            <boxGeometry args={[0.54, 0.58, 0.1]} />
            <meshStandardMaterial color="#3B6E8C" roughness={0.7} />
          </mesh>
        </group>
      );

    case 'furn_chair_papasan':
      return (
        <group name="mesh-furn-chair-papasan">
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.3, 0.36, 12]} />
            <meshStandardMaterial color="#2C2F36" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.44, 0]} rotation={[0.42, 0, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.36, 0.16, 18]} />
            <meshStandardMaterial color="#E5AE4E" roughness={0.78} />
          </mesh>
        </group>
      );

    case 'furn_partition_wall':
      return (
        <group name="mesh-furn-partition-wall">
          {/* Full-height interior architectural partition wall (2 tiles wide = 1.0m) */}
          <mesh position={[0, 1.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 2.68, 0.14]} />
            <meshStandardMaterial color="#EDE4D8" roughness={0.86} />
          </mesh>
          {/* Baseboard trim on both sides */}
          <mesh position={[0, 0.055, 0]} receiveShadow>
            <boxGeometry args={[1.004, 0.11, 0.165]} />
            <meshStandardMaterial color="#D5C7B6" roughness={0.78} />
          </mesh>
          {/* Subtle top plaster cap */}
          <mesh position={[0, 2.685, 0]} receiveShadow>
            <boxGeometry args={[1.004, 0.02, 0.155]} />
            <meshStandardMaterial color="#DFD5C7" roughness={0.8} />
          </mesh>
        </group>
      );

    case 'furn_partition_half':
      return (
        <group name="mesh-furn-partition-half">
          {/* Half-height room divider wall with warm oak top ledge */}
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 1.2, 0.14]} />
            <meshStandardMaterial color="#E5DACB" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.055, 0]} receiveShadow>
            <boxGeometry args={[1.004, 0.11, 0.165]} />
            <meshStandardMaterial color="#CEBFA9" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.02, 0.04, 0.18]} />
            <meshStandardMaterial color="#C69D72" roughness={0.62} />
          </mesh>
        </group>
      );

    case 'furn_partition_glass':
      return (
        <group name="mesh-furn-partition-glass">
          {/* Solid lower wainscot */}
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.84, 0.12]} />
            <meshStandardMaterial color="#E5DACB" roughness={0.84} />
          </mesh>
          {/* Warm oak perimeter frame & vertical mullions */}
          <mesh position={[0, 0.855, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.04, 0.14]} />
            <meshStandardMaterial color="#B98D61" roughness={0.62} />
          </mesh>
          <mesh position={[0, 2.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.06, 0.14]} />
            <meshStandardMaterial color="#B98D61" roughness={0.62} />
          </mesh>
          {([-0.48, 0, 0.48] as const).map((mx, idx) => (
            <mesh key={idx} position={[mx, 1.75, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, 1.76, 0.13]} />
              <meshStandardMaterial color="#B98D61" roughness={0.62} />
            </mesh>
          ))}
          {/* Frosted architectural glass panes */}
          <mesh position={[0, 1.75, 0]}>
            <boxGeometry args={[0.92, 1.72, 0.024]} />
            <meshStandardMaterial
              color="#EAF2F8"
              transparent
              opacity={0.34}
              roughness={0.18}
              metalness={0.08}
            />
          </mesh>
        </group>
      );

    default:
      return (
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
      );
  }
}

export function FurnitureItem({
  itemId,
  position,
  rotationY = 0,
  isSelected = false,
  isEditMode = false,
  monitorTexture = null,
  clockTexture = null,
  useErgoChairVisual = false,
  timeOfDay = 'morning',
  isCoffeeSteaming = false,
  onSelect,
}: FurnitureItemProps) {
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!isEditMode || !onSelect) return;
    event.stopPropagation();
    onSelect();
  };

  const isPixelMode = useUserStore((s) => s.renderStyle === 'pixel');
  const catalogItem = getCatalogItem(itemId);
  const procedural = (
    <ProceduralMesh
      itemId={itemId}
      monitorTexture={monitorTexture}
      clockTexture={clockTexture}
      useErgoChairVisual={useErgoChairVisual}
      timeOfDay={timeOfDay}
      isPixelMode={isPixelMode}
    />
  );

  const isWallLayer = catalogItem?.layer === 'wall';
  const isGlbChair = isChairItemId(itemId) && Boolean(catalogItem?.modelUrl);

  const renderContent = () => {
    if (isChairItemId(itemId) && useErgoChairVisual) {
      return (
        <group position={[0, 0, -0.12]}>
          <GlbModel
            url="/models/loftin_chair_ergo.glb"
            fallback={<ErgonomicChairMesh />}
          />
        </group>
      );
    }
    if (isGlbChair && catalogItem?.modelUrl) {
      const chairTuck = getChairTuckOffset(itemId);
      return (
        <group position={[0, 0, -chairTuck]}>
          <GlbModel url={catalogItem.modelUrl} fallback={procedural} />
        </group>
      );
    }
    const screenOverlays = LIVE_MONITOR_SCREEN_OVERLAYS[itemId];
    if (screenOverlays && catalogItem?.modelUrl) {
      return (
        <group>
          <GlbModel url={catalogItem.modelUrl} fallback={procedural} />
          {screenOverlays.map((ov, idx) => (
            <mesh
              key={idx}
              position={[ov.pos[0], ov.pos[1], ov.pos[2]]}
              rotation={ov.rot ? [ov.rot[0], ov.rot[1], ov.rot[2]] : undefined}
            >
              <planeGeometry args={[ov.size[0], ov.size[1]]} />
              <meshStandardMaterial
                color={monitorTexture ? '#FFFFFF' : '#262C3D'}
                map={monitorTexture ?? undefined}
                emissive={monitorTexture ? '#FFFFFF' : '#6476A8'}
                emissiveMap={monitorTexture ?? undefined}
                emissiveIntensity={monitorTexture ? (ov.intensity ?? 0.92) : 0.35}
                roughness={0.28}
                metalness={0.02}
              />
            </mesh>
          ))}
        </group>
      );
    }
    if (isWindowItemId(itemId) && catalogItem?.modelUrl) {
      return (
        <GlbWindowModel
          url={catalogItem.modelUrl}
          fallback={procedural}
          timeOfDay={timeOfDay}
          isPixelMode={isPixelMode}
        />
      );
    }
    if (catalogItem?.modelUrl) {
      return <GlbModel url={catalogItem.modelUrl} fallback={procedural} />;
    }
    return procedural;
  };

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
    >
      {renderContent()}
      {isCoffeeSteaming && (itemId === 'prop_mug' || itemId === 'prop_coffee_station') && (
        <CoffeeSteamMesh offset={itemId === 'prop_coffee_station' ? [0.06, 0.24, 0.02] : [0, 0.11, 0]} />
      )}
      {isSelected && (
        <mesh
          position={isWallLayer ? [0, 0, 0.04] : [0, 0.015, 0]}
          rotation={isWallLayer ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.26, 0.32, 24]} />
          <meshBasicMaterial color="#D96B43" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
