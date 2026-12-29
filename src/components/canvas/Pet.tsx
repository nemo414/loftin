import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getPetCoatVariant } from '../../config/economy.ts';
import {
  buildBlockedPetCellKeys,
  clampPetToRoomBounds,
  getPetVocalLabel,
  pickPetWanderTarget,
  type PetBehaviorPhase,
} from '../../lib/petBehavior.ts';
import {
  PIXEL_PET_FOOT_ROW,
  PIXEL_PET_HEIGHT,
  PIXEL_PET_WIDTH,
  drawPixelPetFrame,
  resolvePixelPetFacingRight,
  resolvePixelPetPalette,
  type PixelPetPose,
} from '../../lib/pixelPetSprite.ts';
import {
  computePixelRenderResolution,
  computePixelSpriteWorldSize,
} from '../../lib/pixelRender.ts';
import {
  playPetBarkSound,
  playPetMeowSound,
  playPetPurrChime,
} from '../../lib/soundEffects.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { PetCoatId, PlacedItem, RoomGridBounds } from '../../types/loftin.ts';

export type PetMood = 'sleep' | 'awake' | 'celebrate';

const PET_CAT_GLB_URL = '/models/loftin_pet_cat.glb';
const PET_SHIBA_GLB_URL = '/models/loftin_pet_shiba.glb';
const DEFAULT_ROOM_BOUNDS: RoomGridBounds = { cols: 8, rows: 8 };
const EMPTY_ITEMS: readonly PlacedItem[] = [];

function normalizeAngleDelta(from: number, to: number): number {
  let delta = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

interface PetErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface PetErrorBoundaryState {
  hasError: boolean;
}

class PetErrorBoundary extends Component<PetErrorBoundaryProps, PetErrorBoundaryState> {
  state: PetErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PetErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function drawSpeechBubbleCanvas(canvas: HTMLCanvasElement, text: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;

  // Crisp pixel-friendly rounded speech bubble + pointer tail
  const bx = 4;
  const by = 4;
  const bw = w - 8;
  const bh = h - 14;

  // Dark outer outline
  ctx.fillStyle = '#1E1715';
  ctx.fillRect(bx + 2, by, bw - 4, bh);
  ctx.fillRect(bx, by + 2, bw, bh - 4);
  // Tail outline
  ctx.fillRect(Math.floor(w / 2) - 5, by + bh - 1, 10, 4);
  ctx.fillRect(Math.floor(w / 2) - 3, by + bh + 3, 6, 3);
  ctx.fillRect(Math.floor(w / 2) - 1, by + bh + 6, 2, 2);

  // Cream interior fill
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(bx + 4, by + 2, bw - 8, bh - 4);
  ctx.fillRect(bx + 2, by + 4, bw - 4, bh - 8);
  ctx.fillRect(Math.floor(w / 2) - 3, by + bh - 2, 6, 4);
  ctx.fillRect(Math.floor(w / 2) - 1, by + bh + 2, 2, 3);

  // Warm soft bottom tint inside pill
  ctx.fillStyle = '#F2E7D8';
  ctx.fillRect(bx + 4, by + bh - 5, bw - 8, 3);

  ctx.fillStyle = '#2A1E1B';
  ctx.font = 'bold 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, by + bh / 2);
}

function PetSpeechBubble({
  text,
  until,
  isPixelMode,
}: {
  text: string;
  until: number;
  isPixelMode: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const { canvas, texture, pixelMaterial } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 112;
    c.height = 44;
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.NoColorSpace;

    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: t } },
      transparent: false,
      blending: THREE.NoBlending,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.5) discard;
          gl_FragColor = vec4(tex.rgb, 2.0);
        }
      `,
    });
    return { canvas: c, texture: t, pixelMaterial: mat };
  }, []);

  useEffect(() => {
    drawSpeechBubbleCanvas(canvas, text);
    texture.needsUpdate = true;
  }, [canvas, text, texture]);

  useEffect(() => {
    return () => {
      texture.dispose();
      pixelMaterial.dispose();
    };
  }, [pixelMaterial, texture]);

  const parentQuatRef = useRef(new THREE.Quaternion());

  useFrame(({ camera, clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const remaining = until - Date.now();
    const visible = remaining > 0;
    mesh.visible = visible;
    if (!visible) return;

    if (mesh.parent) {
      mesh.parent.getWorldQuaternion(parentQuatRef.current);
      mesh.quaternion.copy(parentQuatRef.current).invert().multiply(camera.quaternion);
    } else {
      mesh.quaternion.copy(camera.quaternion);
    }
    const t = clock.elapsedTime;
    const bob = Math.sin(t * 7.5) * 0.018;
    const pop = Math.min(1, (2200 - Math.min(2200, remaining)) / 140);
    const fade = Math.min(1, remaining / 220);
    const scaleFactor = Math.max(0.01, Math.min(pop, fade));
    mesh.position.set(0, 0.56 + bob, 0);
    mesh.scale.set(0.56 * scaleFactor, 0.22 * scaleFactor, 1);
  });

  return (
    <mesh
      ref={meshRef}
      name="pet-speech-bubble"
      userData={{ isPixelSprite: true }}
      visible={false}
      position={[0, 0.56, 0]}
      castShadow={false}
      receiveShadow={false}
    >
      <planeGeometry args={[1, 1]} />
      {isPixelMode ? (
        <primitive object={pixelMaterial} attach="material" />
      ) : (
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.25}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      )}
    </mesh>
  );
}

function PetSparkles({ burstUntil }: { burstUntil: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const offsets: readonly [number, number, number][] = [
    [-0.08, 0.36, 0.04],
    [0.06, 0.42, -0.02],
    [0.0, 0.38, 0.08],
  ];

  useFrame(({ clock }) => {
    const now = Date.now();
    const remaining = Math.max(0, burstUntil - now);
    const active = remaining > 0;
    const progress = 1 - remaining / 1600;
    const t = clock.elapsedTime;

    refs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.visible = active;
      if (!active) return;
      const [ox, oy, oz] = offsets[idx]!;
      mesh.position.set(
        ox + Math.sin(t * 4 + idx * 2) * 0.03,
        oy + progress * 0.28 + idx * 0.03,
        oz,
      );
      const s = Math.sin(progress * Math.PI) * (idx === 1 ? 1.15 : 0.9);
      mesh.scale.setScalar(Math.max(0.01, s));
      mesh.rotation.y = t * 3 + idx;
    });
  });

  return (
    <group name="pet-sparkles">
      {offsets.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.028, 0]} />
          <meshStandardMaterial
            color={idx === 1 ? '#FFD28E' : '#F48CA3'}
            emissive={idx === 1 ? '#FFBE72' : '#E86B88'}
            emissiveIntensity={1.2}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

interface PetAutonomyState {
  phase: PetBehaviorPhase;
  x: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  timer: number;
  walkCycle: number;
  vocalElapsed: number;
  stepSeed: number;
}

function usePetAutonomy({
  petId,
  mood,
  position,
  rotationY,
  roomBounds,
  placedItems,
  isFocusLocked,
  billboard2D = false,
}: {
  petId: string;
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  roomBounds: RoomGridBounds;
  placedItems: readonly PlacedItem[];
  isFocusLocked: boolean;
  billboard2D?: boolean;
}) {
  const moveGroupRef = useRef<THREE.Group>(null);
  const gaitGroupRef = useRef<THREE.Group>(null);
  const [speech, setSpeech] = useState<{ text: string; until: number }>({
    text: petId === 'pet_shiba' ? 'Woof!' : 'Meow~',
    until: 0,
  });

  const blockedKeys = useMemo(() => buildBlockedPetCellKeys(placedItems), [placedItems]);

  const aiRef = useRef<PetAutonomyState>({
    phase: 'idle',
    x: position[0],
    z: position[2],
    rotY: rotationY,
    targetX: position[0],
    targetZ: position[2],
    timer: 3.4,
    walkCycle: 0,
    vocalElapsed: 0,
    stepSeed: 1,
  });

  // Clamp pet cleanly inside room bounds whenever walls expand/shrink or home anchor moves
  useEffect(() => {
    const ai = aiRef.current;
    const clamped = clampPetToRoomBounds(ai.x, ai.z, roomBounds);
    ai.x = clamped.x;
    ai.z = clamped.z;
    const clampedTarget = clampPetToRoomBounds(ai.targetX, ai.targetZ, roomBounds);
    ai.targetX = clampedTarget.x;
    ai.targetZ = clampedTarget.z;
  }, [roomBounds.cols, roomBounds.rows]);

  const triggerVocalize = useCallback(
    (isPetted: boolean) => {
      const ai = aiRef.current;
      const label = getPetVocalLabel(petId, ai.stepSeed, isPetted);
      setSpeech({ text: label, until: Date.now() + (isPetted ? 2000 : 2200) });
      if (isPetted) {
        playPetPurrChime();
        ai.phase = 'idle';
        ai.timer = 3.2;
      } else if (!isFocusLocked) {
        if (petId === 'pet_shiba') {
          playPetBarkSound();
        } else {
          playPetMeowSound();
        }
      }
    },
    [isFocusLocked, petId],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const ai = aiRef.current;
    const moveGroup = moveGroupRef.current;
    const gaitGroup = gaitGroupRef.current;
    if (!moveGroup || !gaitGroup) return;

    const canWander = mood !== 'sleep' && !isFocusLocked;

    if (!canWander) {
      ai.phase = 'idle';
      ai.timer = 3.6;
      gaitGroup.position.y = THREE.MathUtils.lerp(gaitGroup.position.y, 0, Math.min(1, dt * 8));
      gaitGroup.rotation.z = THREE.MathUtils.lerp(gaitGroup.rotation.z, 0, Math.min(1, dt * 8));
      gaitGroup.rotation.x = THREE.MathUtils.lerp(gaitGroup.rotation.x, 0, Math.min(1, dt * 8));
      moveGroup.position.set(ai.x, position[1], ai.z);
      moveGroup.rotation.y = billboard2D ? 0 : ai.rotY;
      return;
    }

    if (ai.phase === 'idle') {
      ai.timer -= dt;
      gaitGroup.position.y = THREE.MathUtils.lerp(gaitGroup.position.y, 0, Math.min(1, dt * 8));
      gaitGroup.rotation.z = THREE.MathUtils.lerp(gaitGroup.rotation.z, 0, Math.min(1, dt * 8));
      gaitGroup.rotation.x = THREE.MathUtils.lerp(gaitGroup.rotation.x, 0, Math.min(1, dt * 8));
      if (ai.timer <= 0) {
        ai.stepSeed += 1;
        const next = pickPetWanderTarget(
          ai.x,
          ai.z,
          roomBounds,
          blockedKeys,
          ai.stepSeed,
          { x: position[0], z: position[2] },
        );
        ai.targetX = next.x;
        ai.targetZ = next.z;
        ai.phase = 'walk';
      }
    } else if (ai.phase === 'walk') {
      const dx = ai.targetX - ai.x;
      const dz = ai.targetZ - ai.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        ai.phase = 'vocalize';
        ai.timer = 2.2;
        ai.vocalElapsed = 0;
        ai.stepSeed += 1;
        triggerVocalize(false);
      } else {
        const desiredRotY = Math.atan2(dx, dz);
        ai.rotY += normalizeAngleDelta(ai.rotY, desiredRotY) * Math.min(1, dt * 7.5);
        const speed = 0.56;
        const step = Math.min(dist, speed * dt);
        ai.x += (dx / dist) * step;
        ai.z += (dz / dist) * step;
        ai.walkCycle += dt * 11.5;

        // Cute bouncy pet trot gait (3D models tilt; 2D pixel sprite stays upright & crisp)
        if (billboard2D) {
          gaitGroup.position.y = Math.abs(Math.sin(ai.walkCycle)) * 0.014;
          gaitGroup.rotation.z = 0;
          gaitGroup.rotation.x = 0;
        } else {
          gaitGroup.position.y = Math.abs(Math.sin(ai.walkCycle)) * 0.032;
          gaitGroup.rotation.z = Math.sin(ai.walkCycle) * 0.075;
          gaitGroup.rotation.x = Math.sin(ai.walkCycle * 2) * 0.04;
        }
      }
    } else {
      // 'vocalize' phase: curious head-tilt bounce while meowing/barking
      ai.timer -= dt;
      ai.vocalElapsed += dt;
      const chirpBounce =
        ai.vocalElapsed < 0.7 ? Math.abs(Math.sin(ai.vocalElapsed * Math.PI * 3)) * 0.038 : 0;
      const lookUp = billboard2D ? 0 : ai.vocalElapsed < 0.9 ? -0.11 : 0;
      gaitGroup.position.y = THREE.MathUtils.lerp(gaitGroup.position.y, chirpBounce, Math.min(1, dt * 14));
      gaitGroup.rotation.z = THREE.MathUtils.lerp(gaitGroup.rotation.z, 0, Math.min(1, dt * 10));
      gaitGroup.rotation.x = THREE.MathUtils.lerp(gaitGroup.rotation.x, lookUp, Math.min(1, dt * 10));
      if (ai.timer <= 0) {
        ai.phase = 'idle';
        ai.timer = 4.6 + (ai.stepSeed % 4) * 0.85;
      }
    }

    moveGroup.position.set(ai.x, position[1], ai.z);
    moveGroup.rotation.y = billboard2D ? 0 : ai.rotY;
  });

  return {
    moveGroupRef,
    gaitGroupRef,
    aiRef,
    speech,
    triggerVocalize,
  };
}

function AnimatedGlbPet({
  petId,
  url,
  groupName,
  mood,
  coatId = 'cream_calico',
  position,
  rotationY,
  roomBounds,
  placedItems,
  isPixelMode,
  isFocusLocked,
  onPet,
}: {
  petId: string;
  url: string;
  groupName: string;
  mood: PetMood;
  coatId?: PetCoatId;
  position: readonly [number, number, number];
  rotationY: number;
  roomBounds: RoomGridBounds;
  placedItems: readonly PlacedItem[];
  isPixelMode: boolean;
  isFocusLocked: boolean;
  onPet: () => void;
}) {
  const gltf = useGLTF(url, '/draco/');
  const [burstUntil, setBurstUntil] = useState(0);
  const activePetActionRef = useRef<THREE.AnimationAction | null>(null);
  const { moveGroupRef, gaitGroupRef, aiRef, speech, triggerVocalize } = usePetAutonomy({
    petId,
    mood,
    position,
    rotationY,
    roomBounds,
    placedItems,
    isFocusLocked,
  });

  const rig = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const coatMats: { mat: THREE.MeshStandardMaterial; isAccent: boolean; baseColor: THREE.Color }[] = [];
    const clonedMats: THREE.Material[] = [];

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const nextMats = mats.map((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            const name = mat.name.toLowerCase();
            if (!name.includes('eye') && !name.includes('nose') && !name.includes('collar') && !name.includes('bell')) {
              const c = mat.clone();
              clonedMats.push(c);
              coatMats.push({
                mat: c,
                isAccent: name.includes('accent') || name.includes('chest') || name.includes('belly') || name.includes('paw') || name.includes('patch'),
                baseColor: c.color.clone(),
              });
              return c;
            }
          }
          return mat;
        });
        child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
      }
    });
    const body = clone.getObjectByName('Pet_Body') ?? null;
    const head = clone.getObjectByName('Pet_Head') ?? null;
    const tail = clone.getObjectByName('Pet_Tail') ?? null;
    const hasClips = gltf.animations.length > 0;
    const mixer = hasClips ? new THREE.AnimationMixer(clone) : null;
    const actions = new Map<string, THREE.AnimationAction>();
    if (mixer) {
      for (const clip of gltf.animations) {
        actions.set(clip.name, mixer.clipAction(clip));
      }
    }
    return {
      scene: clone,
      body,
      head,
      tail,
      hasClips,
      mixer,
      actions,
      coatMats,
      clonedMats,
      headBaseY: head ? head.position.y : 0.255,
    };
  }, [gltf.animations, gltf.scene]);

  useEffect(() => {
    return () => {
      rig.mixer?.stopAllAction();
      for (const m of rig.clonedMats) m.dispose();
    };
  }, [rig]);

  const targetPetClip =
    Date.now() < burstUntil || mood === 'celebrate'
      ? 'Pet_Happy'
      : mood === 'sleep'
        ? 'Pet_Sleep_Curled'
        : 'Pet_Idle_Sit';

  useEffect(() => {
    if (!rig.hasClips || !rig.mixer) return;
    const next =
      rig.actions.get(targetPetClip) ??
      rig.actions.get('Pet_Idle_Sit') ??
      Array.from(rig.actions.values())[0];
    if (!next) return;
    const prev = activePetActionRef.current;
    if (prev && prev !== next) {
      prev.fadeOut(0.2);
    }
    next.reset().fadeIn(prev ? 0.2 : 0.01).play();
    activePetActionRef.current = next;
  }, [rig, targetPetClip, burstUntil]);

  useEffect(() => {
    const variant = getPetCoatVariant(coatId);
    const primary = new THREE.Color(variant.primaryColor);
    const accent = new THREE.Color(variant.accentColor);
    for (const entry of rig.coatMats) {
      if (coatId === 'cream_calico') {
        entry.mat.color.copy(entry.baseColor);
      } else {
        entry.mat.color.copy(entry.isAccent ? accent : primary);
      }
    }
  }, [coatId, rig]);

  useFrame(({ clock }, delta) => {
    if (rig.hasClips && rig.mixer) {
      rig.mixer.update(Math.min(delta, 0.1));
      return;
    }
    const t = clock.elapsedTime;
    const isPetted = Date.now() < burstUntil;
    const isWalking = aiRef.current.phase === 'walk';
    const isVocalizing = aiRef.current.phase === 'vocalize';
    const effectiveMood: PetMood = isPetted ? 'celebrate' : mood;

    if (rig.body) {
      if (effectiveMood === 'celebrate') {
        rig.body.position.y = Math.abs(Math.sin(t * 7.2)) * 0.095;
        rig.body.scale.set(1, 1, 1);
      } else if (effectiveMood === 'sleep') {
        const breath = 1 + Math.sin(t * 1.5) * 0.04;
        rig.body.position.y = 0;
        rig.body.scale.set(1.06, 0.8 * breath, 1.06);
      } else {
        rig.body.position.y = Math.sin(t * 1.8) * 0.004;
        rig.body.scale.set(1, 1, 1);
      }
    }

    if (rig.head) {
      if (effectiveMood === 'sleep') {
        rig.head.position.y = rig.headBaseY - 0.05;
        rig.head.rotation.z = -0.22;
        rig.head.rotation.y = 0.15;
      } else if (effectiveMood === 'celebrate' || isVocalizing) {
        rig.head.position.y = rig.headBaseY + (isVocalizing ? 0.012 : 0);
        rig.head.rotation.z = isVocalizing ? 0.08 : 0.12;
        rig.head.rotation.y = Math.sin(t * 5.2) * 0.24;
      } else if (isWalking) {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = Math.sin(t * 8) * 0.06;
        rig.head.rotation.y = 0;
      } else {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = Math.sin(t * 0.7) * 0.04;
        rig.head.rotation.y = Math.sin(t * 0.65) * 0.24;
      }
    }

    if (rig.tail) {
      const wagSpeed =
        effectiveMood === 'celebrate' || isWalking || isVocalizing
          ? 11
          : effectiveMood === 'awake'
            ? 3.8
            : 0.7;
      const wagAmp =
        effectiveMood === 'celebrate' || isWalking || isVocalizing
          ? 0.42
          : effectiveMood === 'awake'
            ? 0.2
            : 0.04;
      rig.tail.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    triggerVocalize(true);
    onPet();
  };

  return (
    <group
      ref={moveGroupRef}
      name={groupName}
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={gaitGroupRef}>
        <primitive object={rig.scene} />
      </group>
      <PetSparkles burstUntil={burstUntil} />
      <PetSpeechBubble text={speech.text} until={speech.until} isPixelMode={isPixelMode} />
    </group>
  );
}

function ProceduralPetFallback({
  petId,
  mood,
  position,
  rotationY,
  roomBounds,
  placedItems,
  isPixelMode,
  isFocusLocked,
  onPet,
}: {
  petId: string;
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  roomBounds: RoomGridBounds;
  placedItems: readonly PlacedItem[];
  isPixelMode: boolean;
  isFocusLocked: boolean;
  onPet: () => void;
}) {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const [burstUntil, setBurstUntil] = useState(0);
  const { moveGroupRef, gaitGroupRef, aiRef, speech, triggerVocalize } = usePetAutonomy({
    petId,
    mood,
    position,
    rotationY,
    roomBounds,
    placedItems,
    isFocusLocked,
  });

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const effectiveMood: PetMood = Date.now() < burstUntil ? 'celebrate' : mood;
    const isWalking = aiRef.current.phase === 'walk';
    if (bodyGroupRef.current) {
      if (effectiveMood === 'celebrate') {
        bodyGroupRef.current.position.y = 0.055 + Math.abs(Math.sin(t * 6.5)) * 0.12;
        bodyGroupRef.current.scale.set(1, 1, 1);
      } else if (effectiveMood === 'sleep') {
        const breath = 1 + Math.sin(t * 1.6) * 0.04;
        bodyGroupRef.current.position.y = 0.045;
        bodyGroupRef.current.scale.set(1.06, 0.78 * breath, 1.06);
      } else {
        bodyGroupRef.current.position.y = 0.055 + Math.sin(t * 2) * 0.005;
        bodyGroupRef.current.scale.set(1, 1, 1);
      }
    }
    if (headGroupRef.current) {
      headGroupRef.current.rotation.y = isWalking ? 0 : Math.sin(t * 0.8) * 0.22;
    }
    if (tailRef.current) {
      tailRef.current.rotation.z =
        Math.sin(t * (effectiveMood === 'celebrate' || isWalking ? 10 : 4)) * 0.25;
    }
  });

  const isCat = petId === 'pet_cat';
  const furPrimary = isCat ? '#CFC8C0' : '#C9824B';
  const furAccent = '#F3ECE2';

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    triggerVocalize(true);
    onPet();
  };

  return (
    <group
      ref={moveGroupRef}
      name="room-pet-fallback"
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={gaitGroupRef}>
        <group ref={bodyGroupRef} position={[0, 0.055, 0]}>
          {/* Main plush torso */}
          <mesh position={[0, 0.095, -0.01]} scale={[1.0, 0.92, 1.18]} castShadow receiveShadow>
            <sphereGeometry args={[0.125, 18, 16]} />
            <meshStandardMaterial color={furPrimary} roughness={0.86} />
          </mesh>
          {/* Soft cream chest ruff & belly */}
          <mesh position={[0, 0.085, 0.075]} scale={[0.78, 0.85, 0.72]}>
            <sphereGeometry args={[0.1, 14, 12]} />
            <meshStandardMaterial color={furAccent} roughness={0.9} />
          </mesh>
          {/* Front sitting paws */}
          <mesh position={[-0.055, 0.018, 0.095]} scale={[1, 0.75, 1.35]} castShadow>
            <sphereGeometry args={[0.032, 12, 10]} />
            <meshStandardMaterial color={furAccent} roughness={0.88} />
          </mesh>
          <mesh position={[0.055, 0.018, 0.095]} scale={[1, 0.75, 1.35]} castShadow>
            <sphereGeometry args={[0.032, 12, 10]} />
            <meshStandardMaterial color={furAccent} roughness={0.88} />
          </mesh>
          {/* Hind tucked legs */}
          <mesh position={[-0.088, 0.038, -0.04]} scale={[0.85, 0.72, 1.2]} castShadow>
            <sphereGeometry args={[0.048, 12, 10]} />
            <meshStandardMaterial color={furPrimary} roughness={0.88} />
          </mesh>
          <mesh position={[0.088, 0.038, -0.04]} scale={[0.85, 0.72, 1.2]} castShadow>
            <sphereGeometry args={[0.048, 12, 10]} />
            <meshStandardMaterial color={furPrimary} roughness={0.88} />
          </mesh>
          {/* Cozy red collar & tiny brass bell */}
          <mesh position={[0, 0.165, 0.055]} rotation={[0.35, 0, 0]}>
            <torusGeometry args={[0.072, 0.012, 8, 20]} />
            <meshStandardMaterial color="#C84B31" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.145, 0.125]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshStandardMaterial color="#E6B85C" roughness={0.4} metalness={0.55} />
          </mesh>
          {/* Curly Shiba tail */}
          <mesh
            ref={tailRef}
            position={[0, 0.145, -0.145]}
            rotation={[0.2, Math.PI / 2, 0.45]}
            castShadow
          >
            <torusGeometry args={[0.052, 0.022, 10, 18, Math.PI * 1.45]} />
            <meshStandardMaterial color={furAccent} roughness={0.88} />
          </mesh>

          {/* Sculpted Shiba head */}
          <group ref={headGroupRef} position={[0, 0.235, 0.068]}>
            <mesh scale={[1.08, 0.96, 1.0]} castShadow receiveShadow>
              <sphereGeometry args={[0.1, 18, 16]} />
              <meshStandardMaterial color={furPrimary} roughness={0.86} />
            </mesh>
            {/* Cream cheeks */}
            <mesh position={[-0.046, -0.024, 0.068]} scale={[1.0, 0.85, 0.72]}>
              <sphereGeometry args={[0.048, 12, 10]} />
              <meshStandardMaterial color={furAccent} roughness={0.9} />
            </mesh>
            <mesh position={[0.046, -0.024, 0.068]} scale={[1.0, 0.85, 0.72]}>
              <sphereGeometry args={[0.048, 12, 10]} />
              <meshStandardMaterial color={furAccent} roughness={0.9} />
            </mesh>
            {/* Snout & black nose */}
            <mesh position={[0, -0.022, 0.105]} scale={[1.05, 0.78, 0.95]}>
              <sphereGeometry args={[0.038, 12, 10]} />
              <meshStandardMaterial color={furAccent} roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.006, 0.138]}>
              <sphereGeometry args={[0.014, 10, 10]} />
              <meshStandardMaterial color="#242120" roughness={0.35} />
            </mesh>
            {/* Dark glossy eyes + Shiba cream eyebrow dots */}
            <mesh position={[-0.042, 0.018, 0.088]}>
              <sphereGeometry args={[0.013, 10, 10]} />
              <meshStandardMaterial color="#1E1B19" roughness={0.25} />
            </mesh>
            <mesh position={[0.042, 0.018, 0.088]}>
              <sphereGeometry args={[0.013, 10, 10]} />
              <meshStandardMaterial color="#1E1B19" roughness={0.25} />
            </mesh>
            <mesh position={[-0.038, 0.044, 0.084]} scale={[1.2, 0.7, 0.6]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial color={furAccent} roughness={0.9} />
            </mesh>
            <mesh position={[0.038, 0.044, 0.084]} scale={[1.2, 0.7, 0.6]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial color={furAccent} roughness={0.9} />
            </mesh>
            {/* Pointed Shiba ears */}
            <mesh position={[-0.064, 0.095, -0.005]} rotation={[0.12, 0.18, 0.28]} castShadow>
              <coneGeometry args={[0.038, 0.078, 4]} />
              <meshStandardMaterial color={furPrimary} roughness={0.86} />
            </mesh>
            <mesh position={[0.064, 0.095, -0.005]} rotation={[0.12, -0.18, -0.28]} castShadow>
              <coneGeometry args={[0.038, 0.078, 4]} />
              <meshStandardMaterial color={furPrimary} roughness={0.86} />
            </mesh>
            <mesh position={[-0.062, 0.092, 0.006]} rotation={[0.12, 0.18, 0.28]}>
              <coneGeometry args={[0.022, 0.052, 4]} />
              <meshStandardMaterial color="#E6B8AA" roughness={0.9} />
            </mesh>
            <mesh position={[0.062, 0.092, 0.006]} rotation={[0.12, -0.18, -0.28]}>
              <coneGeometry args={[0.022, 0.052, 4]} />
              <meshStandardMaterial color="#E6B8AA" roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>
      <PetSparkles burstUntil={burstUntil} />
      <PetSpeechBubble text={speech.text} until={speech.until} isPixelMode={isPixelMode} />
    </group>
  );
}

function PixelPetMesh({
  petId,
  coatId = 'cream_calico',
  mood,
  position,
  rotationY,
  roomBounds,
  placedItems,
  isFocusLocked,
  onPet,
}: {
  petId: string;
  coatId?: PetCoatId;
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  roomBounds: RoomGridBounds;
  placedItems: readonly PlacedItem[];
  isFocusLocked: boolean;
  onPet: () => void;
}) {
  const spriteRef = useRef<THREE.Mesh>(null);
  const drawBufRef = useRef(new THREE.Vector2());
  const lastKeyRef = useRef('');
  const [burstUntil, setBurstUntil] = useState(0);
  const pixelScale = useUserStore((s) => s.pixelScale ?? 3);
  const palette = useMemo(() => resolvePixelPetPalette(petId, coatId), [coatId, petId]);

  const { moveGroupRef, gaitGroupRef, aiRef, speech, triggerVocalize } = usePetAutonomy({
    petId,
    mood,
    position,
    rotationY,
    roomBounds,
    placedItems,
    isFocusLocked,
    billboard2D: true,
  });

  const { canvas, ctx, texture, material } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = PIXEL_PET_WIDTH;
    c.height = PIXEL_PET_HEIGHT;
    const context = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;

    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex } },
      transparent: false,
      blending: THREE.NoBlending,
      depthTest: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.5) discard;
          gl_FragColor = vec4(tex.rgb, 2.0);
        }
      `,
    });
    return { canvas: c, ctx: context, texture: tex, material: mat };
  }, []);

  useEffect(() => {
    if (!ctx) return;
    drawPixelPetFrame(ctx, {
      petId,
      palette,
      pose: mood === 'sleep' || isFocusLocked ? 'sleep' : 'sit_idle',
      facingRight: resolvePixelPetFacingRight(rotationY),
      frame: 0,
      blink: false,
    });
    texture.needsUpdate = true;
    lastKeyRef.current = '';
  }, [ctx, isFocusLocked, mood, palette, petId, rotationY, texture]);

  useEffect(() => {
    return () => {
      texture.dispose();
      material.dispose();
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [canvas, material, texture]);

  useFrame(({ camera, clock, gl }) => {
    const mesh = spriteRef.current;
    if (!mesh) return;

    mesh.quaternion.copy(camera.quaternion);

    let worldW = 0.52;
    let worldH = 0.48;
    if (camera instanceof THREE.OrthographicCamera) {
      gl.getDrawingBufferSize(drawBufRef.current);
      const { width: rtWidth } = computePixelRenderResolution(
        drawBufRef.current.x,
        drawBufRef.current.y,
        pixelScale,
        gl.getPixelRatio(),
      );
      const orthoWorldW = (camera.right - camera.left) / Math.max(camera.zoom, 0.01);
      const dims = computePixelSpriteWorldSize(
        PIXEL_PET_WIDTH,
        PIXEL_PET_HEIGHT,
        orthoWorldW,
        rtWidth,
        0.48,
      );
      worldW = dims.worldW;
      worldH = dims.worldH;
    }

    // Pin PIXEL_PET_FOOT_ROW cleanly onto the floor plane at 30deg orthographic pitch
    const footOffsetY =
      ((PIXEL_PET_FOOT_ROW - PIXEL_PET_HEIGHT / 2) / PIXEL_PET_HEIGHT) * worldH * 0.8660254;
    mesh.position.set(0, footOffsetY, 0);
    mesh.scale.set(worldW, worldH, 1);

    if (!ctx) return;
    const t = clock.elapsedTime;
    const ai = aiRef.current;
    const isPetted = Date.now() < burstUntil;
    const pose: PixelPetPose =
      mood === 'sleep' || isFocusLocked
        ? 'sleep'
        : ai.phase === 'walk'
          ? 'walk'
          : ai.phase === 'vocalize' || isPetted || mood === 'celebrate'
            ? 'vocalize'
            : 'sit_idle';

    const frame =
      pose === 'walk'
        ? Math.floor(t * 7.5) % 4
        : pose === 'sleep'
          ? Math.floor(t * 1.4) % 4
          : Math.floor(t * 2.6) % 4;
    const blinkCycle = t % 4.4;
    const blink = pose !== 'sleep' && blinkCycle > 4.22;
    const facingRight = resolvePixelPetFacingRight(ai.rotY);

    const drawKey = `${petId}:${coatId}:${pose}:${facingRight ? 1 : 0}:${frame}:${blink ? 1 : 0}`;
    if (drawKey !== lastKeyRef.current) {
      lastKeyRef.current = drawKey;
      drawPixelPetFrame(ctx, {
        petId,
        palette,
        pose,
        facingRight,
        frame,
        blink,
      });
      texture.needsUpdate = true;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    triggerVocalize(true);
    onPet();
  };

  return (
    <group
      ref={moveGroupRef}
      name={`room-pet-pixel-${petId}`}
      position={[position[0], position[1], position[2]]}
      onClick={handleClick}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={gaitGroupRef}>
        <mesh
          ref={spriteRef}
          name="pixel-pet-sprite"
          userData={{ isPixelSprite: true }}
          position={[0, 0.18, 0]}
          castShadow={false}
          receiveShadow={false}
        >
          <planeGeometry args={[1, 1]} />
          <primitive object={material} attach="material" />
        </mesh>
      </group>
      <PetSparkles burstUntil={burstUntil} />
      <PetSpeechBubble text={speech.text} until={speech.until} isPixelMode={true} />
    </group>
  );
}

interface PetProps {
  petId: string | null;
  petName?: string;
  coatId?: PetCoatId;
  mood: PetMood;
  position?: readonly [number, number, number];
  rotationY?: number;
  roomBounds?: RoomGridBounds;
  placedItems?: readonly PlacedItem[];
  isPixelMode?: boolean;
  isFocusLocked?: boolean;
  onPetted?: (petName: string) => void;
}

export function Pet({
  petId,
  petName,
  coatId = 'cream_calico',
  mood,
  position = [-0.22, 0.012, 0.58],
  rotationY = -0.45,
  roomBounds = DEFAULT_ROOM_BOUNDS,
  placedItems = EMPTY_ITEMS,
  isPixelMode = false,
  isFocusLocked = false,
  onPetted,
}: PetProps) {
  if (!petId) return null;

  const resolvedName = petName?.trim() || (petId === 'pet_shiba' ? 'Kuro' : 'Mochi');
  const notify = () => onPetted?.(resolvedName);

  if (isPixelMode) {
    return (
      <PixelPetMesh
        petId={petId}
        coatId={coatId}
        mood={mood}
        position={position}
        rotationY={rotationY}
        roomBounds={roomBounds}
        placedItems={placedItems}
        isFocusLocked={isFocusLocked}
        onPet={notify}
      />
    );
  }

  if (petId === 'pet_cat' || petId === 'pet_shiba') {
    const modelUrl = petId === 'pet_shiba' ? PET_SHIBA_GLB_URL : PET_CAT_GLB_URL;
    const groupName = petId === 'pet_shiba' ? 'room-pet-shiba' : 'room-pet-cat';
    return (
      <PetErrorBoundary
        fallback={
          <ProceduralPetFallback
            petId={petId}
            mood={mood}
            position={position}
            rotationY={rotationY}
            roomBounds={roomBounds}
            placedItems={placedItems}
            isPixelMode={isPixelMode}
            isFocusLocked={isFocusLocked}
            onPet={notify}
          />
        }
      >
        <Suspense
          fallback={
            <ProceduralPetFallback
              petId={petId}
              mood={mood}
              position={position}
              rotationY={rotationY}
              roomBounds={roomBounds}
              placedItems={placedItems}
              isPixelMode={isPixelMode}
              isFocusLocked={isFocusLocked}
              onPet={notify}
            />
          }
        >
          <AnimatedGlbPet
            petId={petId}
            url={modelUrl}
            groupName={groupName}
            mood={mood}
            coatId={coatId}
            position={position}
            rotationY={rotationY}
            roomBounds={roomBounds}
            placedItems={placedItems}
            isPixelMode={isPixelMode}
            isFocusLocked={isFocusLocked}
            onPet={notify}
          />
        </Suspense>
      </PetErrorBoundary>
    );
  }

  return (
    <ProceduralPetFallback
      petId={petId}
      mood={mood}
      position={position}
      rotationY={rotationY}
      roomBounds={roomBounds}
      placedItems={placedItems}
      isPixelMode={isPixelMode}
      isFocusLocked={isFocusLocked}
      onPet={notify}
    />
  );
}
