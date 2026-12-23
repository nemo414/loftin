import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TIME_OF_DAY_PRESETS } from '../../lib/timeOfDay.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CharacterState, RotationDeg, TimeOfDay } from '../../types/loftin.ts';
import { CameraRig } from './CameraRig.tsx';
import { Character } from './Character.tsx';
import { Pet, type PetMood } from './Pet.tsx';
import { Room } from './Room.tsx';
import { WeatherEffects } from './WeatherEffects.tsx';

const STAR_POSITIONS: readonly [number, number, number][] = [
  [-5.2, 6.2, -17.5],
  [-3.8, 5.1, -18.2],
  [-2.6, 6.6, -17.2],
  [-1.1, 4.9, -18.6],
  [0.2, 6.1, -17.8],
  [1.4, 4.7, -18.0],
  [3.9, 6.0, -17.6],
  [5.1, 5.3, -18.2],
  [-4.4, 3.8, -18.0],
  [4.3, 3.9, -18.1],
  [-0.4, 3.4, -18.5],
  [2.0, 6.9, -17.4],
];

const INITIAL_CLOUDS = [
  { x: -3.8, y: 4.1, z: -15.5, scale: 1.0, speed: 0.16 },
  { x: 1.6, y: 5.0, z: -16.8, scale: 1.25, speed: 0.11 },
  { x: 5.4, y: 3.4, z: -14.8, scale: 0.85, speed: 0.2 },
] as const;

interface SkyBackdropProps {
  timeOfDay: TimeOfDay;
}

function SkyBackdrop({ timeOfDay }: SkyBackdropProps) {
  const topColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].skyTop));
  const bottomColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].skyBottom));
  const sunTargetPosRef = useRef(
    new THREE.Vector3(...TIME_OF_DAY_PRESETS[timeOfDay].sunDiscPosition),
  );
  const sunTargetColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].sunDiscColor));
  const cloudColorRef = useRef(new THREE.Color('#FFFFFF'));
  const nightFactorRef = useRef(TIME_OF_DAY_PRESETS[timeOfDay].nightFactor);

  const cloudRefs = useRef<(THREE.Group | null)[]>([]);
  const sunMeshRef = useRef<THREE.Mesh>(null);
  const sunMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const moonDiscMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const moonCutMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const starMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: '#FFF6D8',
      transparent: true,
      opacity: TIME_OF_DAY_PRESETS[timeOfDay].nightFactor * 0.9,
      depthWrite: false,
    });
    // Intentionally created once; opacity is smoothly lerped in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cloudMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#FAF6F0',
      roughness: 0.95,
      metalness: 0.0,
      flatShading: false,
    });
  }, []);

  const skyMaterial = useMemo(() => {
    const initial = TIME_OF_DAY_PRESETS[timeOfDay];
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(initial.skyTop) },
        uBottomColor: { value: new THREE.Color(initial.skyBottom) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.18, 0.55, h);
          vec3 col = mix(uBottomColor, uTopColor, t);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    // Intentionally created once; uniforms are smoothly lerped in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      starMaterial.dispose();
      cloudMaterial.dispose();
    };
  }, [skyMaterial, starMaterial, cloudMaterial]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 2.5);
    const preset = TIME_OF_DAY_PRESETS[timeOfDay];

    topColorRef.current.set(preset.skyTop);
    bottomColorRef.current.set(preset.skyBottom);
    skyMaterial.uniforms.uTopColor.value.lerp(topColorRef.current, t);
    skyMaterial.uniforms.uBottomColor.value.lerp(bottomColorRef.current, t);

    nightFactorRef.current = THREE.MathUtils.lerp(nightFactorRef.current, preset.nightFactor, t);

    if (sunMeshRef.current && sunMatRef.current) {
      sunTargetPosRef.current.set(...preset.sunDiscPosition);
      sunMeshRef.current.position.lerp(sunTargetPosRef.current, t);
      sunTargetColorRef.current.set(preset.sunDiscColor);
      sunMatRef.current.color.lerp(sunTargetColorRef.current, t);
      sunMatRef.current.opacity = THREE.MathUtils.lerp(
        sunMatRef.current.opacity,
        preset.sunDiscOpacity,
        t,
      );
      sunMeshRef.current.visible = sunMatRef.current.opacity > 0.02;
    }

    if (moonGroupRef.current && moonDiscMatRef.current && moonCutMatRef.current) {
      moonDiscMatRef.current.opacity = THREE.MathUtils.lerp(
        moonDiscMatRef.current.opacity,
        preset.nightFactor,
        t,
      );
      moonCutMatRef.current.opacity = moonDiscMatRef.current.opacity;
      moonCutMatRef.current.color.copy(skyMaterial.uniforms.uTopColor.value);
      moonGroupRef.current.visible = moonDiscMatRef.current.opacity > 0.02;
    }

    starMaterial.opacity = THREE.MathUtils.lerp(
      starMaterial.opacity,
      preset.nightFactor * 0.9,
      t,
    );

    const targetCloud =
      timeOfDay === 'night'
        ? '#364156'
        : timeOfDay === 'afternoon'
          ? '#F6DFC7'
          : '#FAF6F0';
    cloudColorRef.current.set(targetCloud);
    cloudMaterial.color.lerp(cloudColorRef.current, t);

    INITIAL_CLOUDS.forEach((cfg, index) => {
      const cloud = cloudRefs.current[index];
      if (!cloud) return;
      cloud.position.x += cfg.speed * dt;
      if (cloud.position.x > 8.5) {
        cloud.position.x = -8.5;
      }
    });
  });

  return (
    <group name="sky-backdrop">
      <mesh material={skyMaterial}>
        <sphereGeometry args={[42, 32, 24]} />
      </mesh>

      {/* Warm sun disc visible outside the back window */}
      <mesh ref={sunMeshRef} position={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscPosition}>
        <circleGeometry args={[1.05, 32]} />
        <meshBasicMaterial
          ref={sunMatRef}
          color={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscColor}
          transparent
          opacity={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscOpacity}
          depthWrite={false}
        />
      </mesh>

      {/* Cozy crescent moon for night sky */}
      <group ref={moonGroupRef} position={[2.3, 4.9, -16.2]}>
        <mesh>
          <circleGeometry args={[0.85, 32]} />
          <meshBasicMaterial
            ref={moonDiscMatRef}
            color="#FFF2BD"
            transparent
            opacity={TIME_OF_DAY_PRESETS[timeOfDay].nightFactor}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.32, 0.2, 0.02]}>
          <circleGeometry args={[0.72, 32]} />
          <meshBasicMaterial
            ref={moonCutMatRef}
            color={TIME_OF_DAY_PRESETS[timeOfDay].skyTop}
            transparent
            opacity={TIME_OF_DAY_PRESETS[timeOfDay].nightFactor}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Subtle night stars outside the window */}
      <group name="night-stars">
        {STAR_POSITIONS.map((pos, idx) => (
          <mesh key={idx} position={pos} material={starMaterial}>
            <sphereGeometry args={[idx % 3 === 0 ? 0.065 : 0.045, 8, 8]} />
          </mesh>
        ))}
      </group>

      {/* Stylized drifting low-poly clouds */}
      <group name="drifting-clouds">
        {INITIAL_CLOUDS.map((cloud, idx) => (
          <group
            key={idx}
            ref={(el) => {
              cloudRefs.current[idx] = el;
            }}
            position={[cloud.x, cloud.y, cloud.z]}
            scale={cloud.scale}
          >
            <mesh position={[-0.65, -0.08, 0]} material={cloudMaterial}>
              <icosahedronGeometry args={[0.45, 2]} />
            </mesh>
            <mesh position={[0, 0.14, 0]} material={cloudMaterial}>
              <icosahedronGeometry args={[0.62, 2]} />
            </mesh>
            <mesh position={[0.72, -0.1, 0]} material={cloudMaterial}>
              <icosahedronGeometry args={[0.48, 2]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

interface AtmosphereLightsProps {
  timeOfDay: TimeOfDay;
}

function AtmosphereLights({ timeOfDay }: AtmosphereLightsProps) {
  const { scene } = useThree();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const lampRef = useRef<THREE.PointLight>(null);

  const bgTargetRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].bgColor));
  const ambientColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].ambientColor));
  const sunColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].sunColor));
  const lampColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].lampColor));
  const sunPosRef = useRef(new THREE.Vector3(...TIME_OF_DAY_PRESETS[timeOfDay].sunPosition));

  useEffect(() => {
    if (!scene.background) {
      scene.background = new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].bgColor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 2.8);
    const preset = TIME_OF_DAY_PRESETS[timeOfDay];

    bgTargetRef.current.set(preset.bgColor);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(bgTargetRef.current, t);
    }

    if (ambientRef.current) {
      ambientColorRef.current.set(preset.ambientColor);
      ambientRef.current.color.lerp(ambientColorRef.current, t);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        preset.ambientIntensity,
        t,
      );
    }

    if (sunRef.current) {
      sunColorRef.current.set(preset.sunColor);
      sunRef.current.color.lerp(sunColorRef.current, t);
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        preset.sunIntensity,
        t,
      );
      sunPosRef.current.set(...preset.sunPosition);
      sunRef.current.position.lerp(sunPosRef.current, t);
    }

    if (lampRef.current) {
      lampColorRef.current.set(preset.lampColor);
      lampRef.current.color.lerp(lampColorRef.current, t);
      lampRef.current.intensity = THREE.MathUtils.lerp(
        lampRef.current.intensity,
        preset.lampIntensity,
        t,
      );
    }
  });

  const initial = TIME_OF_DAY_PRESETS[timeOfDay];

  return (
    <>
      <ambientLight
        ref={ambientRef}
        color={initial.ambientColor}
        intensity={initial.ambientIntensity}
      />
      <directionalLight
        ref={sunRef}
        color={initial.sunColor}
        intensity={initial.sunIntensity}
        position={initial.sunPosition}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-camera-near={0.5}
        shadow-camera-far={25}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <pointLight
        ref={lampRef}
        position={[0.35, 1.06, -1.78]}
        color={initial.lampColor}
        intensity={initial.lampIntensity}
        distance={4.2}
        decay={2}
      />
    </>
  );
}

interface FrameLoopControllerProps {
  targetFps: number;
}

function FrameLoopController({ targetFps }: FrameLoopControllerProps) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let rafId: number | null = null;
    let lastFrameTime = 0;
    const frameIntervalMs = 1000 / Math.max(1, targetFps);

    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = null;
        return;
      }

      if (now - lastFrameTime >= frameIntervalMs - 1) {
        lastFrameTime = now;
        invalidate();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (document.visibilityState === 'hidden' || rafId !== null) return;
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        startLoop();
      }
    };

    startLoop();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [invalidate, targetFps]);

  return null;
}

interface SceneProps {
  timeOfDay: TimeOfDay;
  characterState: CharacterState;
  petMood: PetMood;
  pendingItemId: string | null;
  pendingRotation: RotationDeg;
  selectedInstanceId: string | null;
  isMovingSelected: boolean;
  onPlaceOnCell: (gridX: number, gridZ: number) => void;
  onPlaceOnSlot: (slotId: string) => void;
  onSelectInstance: (instanceId: string | null) => void;
}

export function Scene({
  timeOfDay,
  characterState,
  petMood,
  pendingItemId,
  pendingRotation,
  selectedInstanceId,
  isMovingSelected,
  onPlaceOnCell,
  onPlaceOnSlot,
  onSelectInstance,
}: SceneProps) {
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const isLockingIn = useSessionStore(selectIsLockingIn);
  const batterySaver = useUserStore((s) => s.batterySaver);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const activeWeather = useUserStore((s) => s.activeWeather);
  const activePetId = useUserStore((s) => s.activePetId);

  const targetFps = batterySaver || isLockingIn ? 28 : 60;
  const isPixelMode = renderStyle === 'pixel';
  const dpr: number | [number, number] = isPixelMode
    ? 0.28
    : batterySaver
      ? [1, 1]
      : [1, 1.5];

  return (
    <div className={`h-full w-full ${isPixelMode ? 'pixel-canvas' : ''}`}>
      <Canvas
        frameloop="demand"
        shadows
        dpr={dpr}
        camera={{ fov: 32, near: 0.1, far: 120, position: [5.8, 5.2, 5.8] }}
        gl={{ antialias: !isPixelMode }}
      >
        <FrameLoopController targetFps={targetFps} />
        <SkyBackdrop timeOfDay={timeOfDay} />
        <WeatherEffects weather={activeWeather} />
        <AtmosphereLights timeOfDay={timeOfDay} />
        <CameraRig cameraMode={cameraMode} />
        <Room
          timeOfDay={timeOfDay}
          pendingItemId={pendingItemId}
          pendingRotation={pendingRotation}
          selectedInstanceId={selectedInstanceId}
          isMovingSelected={isMovingSelected}
          onPlaceOnCell={onPlaceOnCell}
          onPlaceOnSlot={onPlaceOnSlot}
          onSelectInstance={onSelectInstance}
        />
        <Character state={characterState} />
        <Pet petId={activePetId} mood={petMood} />
      </Canvas>
    </div>
  );
}
