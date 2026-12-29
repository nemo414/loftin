import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_THEMES } from '../../data/rooms.ts';
import { DEFAULT_DESK_CONTACT, detectCharacterDeskContact } from '../../lib/deskInteraction.ts';
import {
  CELL_SIZE,
  getDynamicChairTransform,
  getFootprintWorldCenter,
  getSurfaceGridsForRoom,
} from '../../lib/gridUtils.ts';
import { getPixelBackdropColor } from '../../lib/pixelRender.ts';
import { TIME_OF_DAY_PRESETS } from '../../lib/timeOfDay.ts';
import { captureError, trackStudyEvent } from '../../services/telemetry.ts';
import { selectActiveRoomSlot, useRoomStore } from '../../store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type {
  CharacterState,
  PixelPreset,
  RoomThemeId,
  RotationDeg,
  TimeOfDay,
  WallId,
} from '../../types/loftin.ts';
import { CameraRig } from './CameraRig.tsx';
import { Character } from './Character.tsx';
import { Pet, type PetMood } from './Pet.tsx';
import { Pixel2DCameraRig } from './Pixel2DCameraRig.tsx';
import { PixelPostProcessor } from './PixelPostProcessor.tsx';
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

const DUST_MOTES: readonly { x: number; y: number; z: number; phase: number }[] = [
  { x: -0.5, y: 1.35, z: -1.35, phase: 0.2 },
  { x: 0.25, y: 1.6, z: -1.45, phase: 1.5 },
  { x: -0.1, y: 1.05, z: -1.1, phase: 2.8 },
  { x: 0.45, y: 1.2, z: -1.5, phase: 4.1 },
  { x: -0.65, y: 1.55, z: -1.6, phase: 5.2 },
  { x: 0.05, y: 1.8, z: -1.7, phase: 0.9 },
];

interface SkyBackdropProps {
  timeOfDay: TimeOfDay;
  domeRadius?: number;
}

function SkyBackdrop({ timeOfDay, domeRadius = 48 }: SkyBackdropProps) {
  const topColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].skyTop));
  const horizonColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].skyHorizon));
  const bottomColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].skyBottom));
  const sunTargetPosRef = useRef(
    new THREE.Vector3(...TIME_OF_DAY_PRESETS[timeOfDay].sunDiscPosition),
  );
  const sunTargetColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].sunDiscColor));
  const cloudColorRef = useRef(new THREE.Color('#FFFFFF'));

  const cloudRefs = useRef<(THREE.Group | null)[]>([]);
  const moteRefs = useRef<(THREE.Mesh | null)[]>([]);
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

  const moteMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: '#FFEBC4',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
  }, []);

  const skyMaterial = useMemo(() => {
    const initial = TIME_OF_DAY_PRESETS[timeOfDay];
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(initial.skyTop) },
        uHorizonColor: { value: new THREE.Color(initial.skyHorizon) },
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
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(uBottomColor, uHorizonColor, smoothstep(-0.22, 0.08, h));
          col = mix(col, uTopColor, smoothstep(0.08, 0.58, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      starMaterial.dispose();
      cloudMaterial.dispose();
      moteMaterial.dispose();
    };
  }, [skyMaterial, starMaterial, cloudMaterial, moteMaterial]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 2.5);
    const elapsed = clock.elapsedTime;
    const preset = TIME_OF_DAY_PRESETS[timeOfDay];

    topColorRef.current.set(preset.skyTop);
    horizonColorRef.current.set(preset.skyHorizon);
    bottomColorRef.current.set(preset.skyBottom);
    skyMaterial.uniforms.uTopColor.value.lerp(topColorRef.current, t);
    skyMaterial.uniforms.uHorizonColor.value.lerp(horizonColorRef.current, t);
    skyMaterial.uniforms.uBottomColor.value.lerp(bottomColorRef.current, t);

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
        ? '#313C52'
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

    DUST_MOTES.forEach((mote, index) => {
      const mesh = moteRefs.current[index];
      if (!mesh) return;
      mesh.position.y = mote.y + Math.sin(elapsed * 0.7 + mote.phase) * 0.09;
      mesh.position.x = mote.x + Math.cos(elapsed * 0.5 + mote.phase) * 0.06;
    });
  });

  return (
    <group name="sky-backdrop">
      <mesh material={skyMaterial}>
        <sphereGeometry args={[domeRadius, 32, 24]} />
      </mesh>

      {/* Warm sun disc */}
      <mesh ref={sunMeshRef} position={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscPosition}>
        <circleGeometry args={[1.1, 32]} />
        <meshBasicMaterial
          ref={sunMatRef}
          color={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscColor}
          transparent
          opacity={TIME_OF_DAY_PRESETS[timeOfDay].sunDiscOpacity}
          depthWrite={false}
        />
      </mesh>

      {/* Cozy crescent moon */}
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

      {/* Night stars */}
      <group name="night-stars">
        {STAR_POSITIONS.map((pos, idx) => (
          <mesh key={idx} position={pos} material={starMaterial}>
            <sphereGeometry args={[idx % 3 === 0 ? 0.065 : 0.045, 8, 8]} />
          </mesh>
        ))}
      </group>

      {/* Drifting low-poly clouds */}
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

      {/* Cozy floating dust motes in the window light */}
      <group name="dust-motes">
        {DUST_MOTES.map((mote, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              moteRefs.current[idx] = el;
            }}
            position={[mote.x, mote.y, mote.z]}
            material={moteMaterial}
          >
            <sphereGeometry args={[0.012, 6, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

interface AtmosphereLightsProps {
  timeOfDay: TimeOfDay;
  batterySaver: boolean;
  gridSize: number;
  targetRef: MutableRefObject<THREE.Vector3>;
  isPixelMode: boolean;
  pixelPreset: PixelPreset;
}

function AtmosphereLights({
  timeOfDay,
  batterySaver,
  gridSize,
  targetRef,
  isPixelMode,
  pixelPreset,
}: AtmosphereLightsProps) {
  const { scene, invalidate } = useThree();
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const sunTargetObjRef = useRef(new THREE.Object3D());

  const bgTargetRef = useRef(
    new THREE.Color(
      isPixelMode
        ? getPixelBackdropColor(pixelPreset, timeOfDay)
        : TIME_OF_DAY_PRESETS[timeOfDay].bgColor,
    ),
  );
  const hemiSkyRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].hemiSkyColor));
  const hemiGroundRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].hemiGroundColor));
  const ambientColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].ambientColor));
  const sunColorRef = useRef(new THREE.Color(TIME_OF_DAY_PRESETS[timeOfDay].sunColor));
  const sunPosRef = useRef(new THREE.Vector3(...TIME_OF_DAY_PRESETS[timeOfDay].sunPosition));

  useEffect(() => {
    const targetHex = isPixelMode
      ? getPixelBackdropColor(pixelPreset, timeOfDay)
      : TIME_OF_DAY_PRESETS[timeOfDay].bgColor;
    bgTargetRef.current.set(targetHex);
    if (scene.background instanceof THREE.Color) {
      scene.background.set(targetHex);
    } else {
      scene.background = new THREE.Color(targetHex);
    }
    invalidate();
  }, [invalidate, isPixelMode, pixelPreset, scene, timeOfDay]);

  useEffect(() => {
    if (!scene.background) {
      scene.background = new THREE.Color(
        isPixelMode
          ? getPixelBackdropColor(pixelPreset, timeOfDay)
          : TIME_OF_DAY_PRESETS[timeOfDay].bgColor,
      );
    }
    const targetObj = sunTargetObjRef.current;
    scene.add(targetObj);
    if (sunRef.current) {
      sunRef.current.target = targetObj;
    }
    return () => {
      scene.remove(targetObj);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 2.8);
    const preset = TIME_OF_DAY_PRESETS[timeOfDay];

    bgTargetRef.current.set(
      isPixelMode ? getPixelBackdropColor(pixelPreset, timeOfDay) : preset.bgColor,
    );
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(bgTargetRef.current, isPixelMode ? 1 : t);
    }

    if (hemiRef.current) {
      hemiSkyRef.current.set(preset.hemiSkyColor);
      hemiGroundRef.current.set(preset.hemiGroundColor);
      hemiRef.current.color.lerp(hemiSkyRef.current, t);
      hemiRef.current.groundColor.lerp(hemiGroundRef.current, t);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        preset.hemiIntensity + (isPixelMode ? 0.38 : 0),
        t,
      );
    }

    if (ambientRef.current) {
      ambientColorRef.current.set(preset.ambientColor);
      ambientRef.current.color.lerp(ambientColorRef.current, t);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        preset.ambientIntensity + (isPixelMode ? 0.55 : 0),
        t,
      );
    }

    if (sunRef.current) {
      sunColorRef.current.set(preset.sunColor);
      sunRef.current.color.lerp(sunColorRef.current, t);
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        isPixelMode ? Math.min(preset.sunIntensity, 1.15) : preset.sunIntensity,
        t,
      );

      // On large rooms (>= 20x20), anchor the directional shadow frustum to the panned camera target
      const floorSpan = gridSize * CELL_SIZE;
      const anchorX = gridSize >= 20 ? targetRef.current.x : -2.0 + floorSpan / 2;
      const anchorZ = gridSize >= 20 ? targetRef.current.z : -2.0 + floorSpan / 2;
      sunTargetObjRef.current.position.set(anchorX, 0, anchorZ);
      sunTargetObjRef.current.updateMatrixWorld();

      if (isPixelMode) {
        // Front-top isometric key light illuminates both interior walls, desk, cat, and character face
        sunPosRef.current.set(anchorX + 7.5, 11.5, anchorZ + 5.5);
      } else {
        const offsetX = timeOfDay === 'morning' ? -0.8 : timeOfDay === 'afternoon' ? 0.85 : 0.35;
        const offsetY = timeOfDay === 'noon' ? 5.2 : 3.6;
        const offsetZ = -4.6;
        sunPosRef.current.set(anchorX + offsetX, offsetY, anchorZ + offsetZ);
      }
      sunRef.current.position.lerp(sunPosRef.current, t);

      const shadowHalf = gridSize >= 20 ? 7.2 : Math.max(3.8, floorSpan * 0.65);
      const cam = sunRef.current.shadow.camera;
      if (Math.abs(cam.right - shadowHalf) > 0.05) {
        cam.left = -shadowHalf;
        cam.right = shadowHalf;
        cam.top = shadowHalf;
        cam.bottom = -shadowHalf;
        cam.far = Math.max(25, shadowHalf * 4.2);
        cam.updateProjectionMatrix();
      }
    }
  });

  const initial = TIME_OF_DAY_PRESETS[timeOfDay];
  const shadowSize = batterySaver ? 512 : 1024;
  const initialHalf = gridSize >= 20 ? 7.2 : Math.max(3.8, gridSize * CELL_SIZE * 0.65);

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={[initial.hemiSkyColor, initial.hemiGroundColor, initial.hemiIntensity]}
      />
      <ambientLight
        ref={ambientRef}
        color={initial.ambientColor}
        intensity={initial.ambientIntensity}
      />
      <directionalLight
        ref={sunRef}
        color={initial.sunColor}
        intensity={initial.sunIntensity}
        position={[0.5, 4.2, -6.5]}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-radius={3}
        shadow-camera-left={-initialHalf}
        shadow-camera-right={initialHalf}
        shadow-camera-top={initialHalf}
        shadow-camera-bottom={-initialHalf}
        shadow-camera-near={0.5}
        shadow-camera-far={Math.max(25, initialHalf * 4.2)}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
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
    if (targetFps <= 0) {
      // Render one fresh frame if needed, then stay paused while fullscreen modal is open
      invalidate();
      return;
    }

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
  previewRoomId?: RoomThemeId | null;
  isCoffeeSteaming?: boolean;
  pendingItemId: string | null;
  pendingRotation: RotationDeg;
  selectedInstanceId: string | null;
  isMovingSelected: boolean;
  onPlaceOnCell: (gridX: number, gridZ: number) => void;
  onPlaceOnSurface: (surfaceId: string, surfaceX: number, surfaceZ: number) => void;
  onPlaceOnWall: (wallId: WallId, wallX: number, wallY: number) => void;
  onSelectInstance: (instanceId: string | null) => void;
  onPetted?: (petName: string) => void;
  isOverlayPaused?: boolean;
  isLiveModalOpen?: boolean;
}

export function Scene({
  timeOfDay,
  characterState,
  petMood,
  previewRoomId = null,
  isCoffeeSteaming = false,
  pendingItemId,
  pendingRotation,
  selectedInstanceId,
  isMovingSelected,
  onPlaceOnCell,
  onPlaceOnSurface,
  onPlaceOnWall,
  onSelectInstance,
  onPetted,
  isOverlayPaused = false,
  isLiveModalOpen = false,
}: SceneProps) {
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const activeSlot = useRoomStore(selectActiveRoomSlot);
  const activeSession = useSessionStore((s) => s.active);
  const isLockingIn = useSessionStore(selectIsLockingIn);
  const batterySaver = useUserStore((s) => s.batterySaver);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const pixelPreset = useUserStore((s) => s.pixelPreset ?? 'diorama');
  const pixelScale = useUserStore((s) => s.pixelScale ?? 3);
  const activeWeather = useUserStore((s) => s.activeWeather);
  const activePetId = useUserStore((s) => s.activePetId);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const effectiveRoomId = previewRoomId ?? activeRoomId;
  const activeCharacterId = useUserStore((s) => s.activeCharacterId) ?? 'vroid_student';
  const showCharacter = useUserStore((s) => s.showCharacter ?? true);
  const roomTheme = ROOM_THEMES[effectiveRoomId] ?? ROOM_THEMES.starter_room;
  const activeGridSize = Math.max(8, Math.min(50, activeSlot.gridSize || 8));
  const activeRoomBounds = useMemo(
    () => ({ cols: activeGridSize, rows: activeGridSize }),
    [activeGridSize],
  );
  const activeRoomItems = useMemo(
    () => placedItemsByRoom[effectiveRoomId] ?? [],
    [effectiveRoomId, placedItemsByRoom],
  );
  const floorSpan = activeGridSize * CELL_SIZE;
  const roomCenterX = -2.0 + floorSpan / 2;
  const roomCenterZ = -2.0 + floorSpan / 2;
  const cameraTargetRef = useRef(new THREE.Vector3(roomCenterX, 0.85, roomCenterZ));
  const effectivePetId = activeSlot.petConfig.enabled ? (activePetId ?? 'pet_cat') : activePetId;

  const [webglLost, setWebglLost] = useState(false);

  // Passive Living-World AI: if the player placed a Bouclé Cat Bed in this room, the pet curls up on it!
  const effectivePetPosition = useMemo<readonly [number, number, number]>(() => {
    const roomItems = placedItemsByRoom[effectiveRoomId] ?? [];
    const catBed = roomItems.find(
      (item) => item.itemId === 'furn_cat_bed' && item.gridX !== undefined && item.gridZ !== undefined,
    );
    if (catBed && catBed.gridX !== undefined && catBed.gridZ !== undefined) {
      const [wx, wz] = getFootprintWorldCenter(catBed.gridX, catBed.gridZ, [1, 1], catBed.rotation);
      return [wx, 0.085, wz];
    }
    return roomTheme.petPosition;
  }, [effectiveRoomId, placedItemsByRoom, roomTheme.petPosition]);

  const effectiveCharacterTransform = useMemo(() => {
    const roomItems = placedItemsByRoom[effectiveRoomId] ?? [];
    const dynamicChair = getDynamicChairTransform(roomItems);
    if (dynamicChair) {
      return {
        ...dynamicChair,
        poseMode: 'seated' as const,
      };
    }
    return {
      position: [roomCenterX, 0, roomCenterZ] as [number, number, number],
      rotationY: Math.PI * 0.75,
      seatStyle: 'task' as const,
      chairItemId: 'none',
      poseMode: 'standing' as const,
    };
  }, [effectiveRoomId, placedItemsByRoom, roomCenterX, roomCenterZ]);

  const deskContact = useMemo(() => {
    if (effectiveCharacterTransform.poseMode === 'standing') {
      return DEFAULT_DESK_CONTACT;
    }
    const roomItems = placedItemsByRoom[effectiveRoomId] ?? [];
    const surfaces = getSurfaceGridsForRoom(effectiveRoomId, roomItems);
    return detectCharacterDeskContact({
      characterPosition: effectiveCharacterTransform.position,
      characterRotationY: effectiveCharacterTransform.rotationY,
      surfaces,
      roomId: effectiveRoomId,
      placedItems: roomItems,
    });
  }, [
    effectiveCharacterTransform.poseMode,
    effectiveCharacterTransform.position,
    effectiveCharacterTransform.rotationY,
    effectiveRoomId,
    placedItemsByRoom,
  ]);

  const targetFps = isOverlayPaused
    ? 0
    : isLiveModalOpen
      ? 20
      : batterySaver || isLockingIn
        ? 28
        : 60;
  const isPixelMode = renderStyle === 'pixel';
  const dpr: number | [number, number] = batterySaver ? [1, 1] : [1, 1.5];

  return (
    <div className="relative h-full w-full">
      {webglLost && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#1E222B]/90 p-6 text-center text-[#F3EFE6]">
          <div className="max-w-xs space-y-3 rounded-2xl border border-white/10 bg-[#252A36] p-5 shadow-xl">
            <p className="text-sm font-semibold">3D Graphics Context Paused</p>
            <p className="text-xs text-[#B8B4AE]">
              Your GPU reset or went to sleep. Your timer and study data are completely safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-9 cursor-pointer rounded-full bg-accent-primary px-4 text-xs font-semibold text-white"
            >
              Restore 3D Room
            </button>
          </div>
        </div>
      )}
      <Canvas
        frameloop="demand"
        shadows
        dpr={dpr}
        camera={{ fov: 30, near: 0.1, far: 120, position: [5.35, 4.55, 5.35] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            captureError(new Error('WebGL context lost'), { room: effectiveRoomId });
            trackStudyEvent('webgl_context_lost', { room: effectiveRoomId });
            setWebglLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setWebglLost(false);
          });
        }}
      >
        <FrameLoopController targetFps={targetFps} />
        {/* Offline procedural studio Environment (low-res in Pixel Mode so metallic/dark surfaces never crush black) */}
        <Environment resolution={isPixelMode ? 64 : 128} frames={1}>
          <Lightformer
            form="rect"
            intensity={timeOfDay === 'night' ? 0.6 : 1.6}
            color={timeOfDay === 'night' ? '#8CA8DE' : '#FFF1D6'}
            position={[0.4, 2.2, -5]}
            scale={[5, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={timeOfDay === 'night' ? 1.4 : 0.9}
            color="#FFC87A"
            position={[-4, 1.8, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[4, 2.5, 1]}
          />
          <Lightformer
            form="ring"
            intensity={timeOfDay === 'night' ? 0.4 : 0.8}
            color="#F5EDE0"
            position={[0, 6, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={6}
          />
        </Environment>
        {!isPixelMode && (
          <SkyBackdrop timeOfDay={timeOfDay} domeRadius={Math.max(48, floorSpan * 3.5)} />
        )}
        {!isPixelMode && <WeatherEffects weather={activeWeather} />}
        <AtmosphereLights
          timeOfDay={timeOfDay}
          batterySaver={batterySaver}
          gridSize={activeGridSize}
          targetRef={cameraTargetRef}
          isPixelMode={isPixelMode}
          pixelPreset={pixelPreset}
        />
        {isPixelMode ? (
          <Pixel2DCameraRig
            roomCenterX={roomCenterX}
            roomCenterZ={roomCenterZ}
            gridSize={activeGridSize}
            targetRef={cameraTargetRef}
          />
        ) : (
          <CameraRig cameraMode={cameraMode} targetRef={cameraTargetRef} />
        )}
        <Room
          timeOfDay={timeOfDay}
          previewRoomId={previewRoomId}
          isCoffeeSteaming={isCoffeeSteaming}
          pendingItemId={pendingItemId}
          pendingRotation={pendingRotation}
          selectedInstanceId={selectedInstanceId}
          isMovingSelected={isMovingSelected}
          onPlaceOnCell={onPlaceOnCell}
          onPlaceOnSurface={onPlaceOnSurface}
          onPlaceOnWall={onPlaceOnWall}
          onSelectInstance={onSelectInstance}
        />
        {!isPixelMode && (
          <ContactShadows
            position={[roomCenterX, 0.003, roomCenterZ]}
            opacity={0.28}
            scale={Math.min(18, Math.max(5.2, floorSpan * 1.25))}
            blur={2.2}
            far={2.2}
            frames={1}
            resolution={256}
          />
        )}
        {/* Per-Room Point Lights */}
        {roomTheme.lights.map((light) => (
          <pointLight
            key={`${effectiveRoomId}-${light.id}`}
            position={[light.position[0], light.position[1], light.position[2]]}
            color={light.color}
            intensity={timeOfDay === 'night' ? light.nightIntensity : light.dayIntensity}
            distance={light.distance}
            decay={2}
          />
        ))}
        {showCharacter && (
          <Character
            characterId={activeCharacterId}
            state={characterState}
            position={effectiveCharacterTransform.position}
            rotationY={effectiveCharacterTransform.rotationY}
            poseMode={effectiveCharacterTransform.poseMode}
            wanderWhenStanding={effectiveCharacterTransform.poseMode === 'standing'}
            seatStyle={effectiveCharacterTransform.seatStyle}
            studyMethod={activeSession?.method ?? null}
            deskContact={deskContact}
            usePixelSprite={isPixelMode}
          />
        )}
        <Pet
          petId={effectivePetId}
          petName={activeSlot.petConfig.name}
          coatId={activeSlot.petConfig.coatId}
          mood={petMood}
          position={effectivePetPosition}
          rotationY={roomTheme.petRotationY}
          roomBounds={activeRoomBounds}
          placedItems={activeRoomItems}
          isPixelMode={isPixelMode}
          isFocusLocked={isLockingIn}
          onPetted={onPetted}
        />
        {isPixelMode && (
          <PixelPostProcessor
            timeOfDay={timeOfDay}
            preset={pixelPreset}
            pixelScale={pixelScale}
          />
        )}
      </Canvas>
    </div>
  );
}
