import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getPetCoatVariant } from '../../config/economy.ts';
import { playPetPurrChime } from '../../lib/soundEffects.ts';
import type { PetCoatId } from '../../types/loftin.ts';

export type PetMood = 'sleep' | 'awake' | 'celebrate';

const PET_CAT_GLB_URL = '/models/loftin_pet_cat.glb';
const PET_SHIBA_GLB_URL = '/models/loftin_pet_shiba.glb';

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
      const [ox, oy, oz] = offsets[idx];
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

function AnimatedGlbPet({
  url,
  groupName,
  mood,
  coatId = 'cream_calico',
  position,
  rotationY,
  onPet,
}: {
  url: string;
  groupName: string;
  mood: PetMood;
  coatId?: PetCoatId;
  position: readonly [number, number, number];
  rotationY: number;
  onPet: () => void;
}) {
  const gltf = useGLTF(url, '/draco/');
  const [burstUntil, setBurstUntil] = useState(0);
  const activePetActionRef = useRef<THREE.AnimationAction | null>(null);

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
      } else if (effectiveMood === 'celebrate') {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = 0.12;
        rig.head.rotation.y = Math.sin(t * 5.2) * 0.28;
      } else {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = Math.sin(t * 0.7) * 0.04;
        rig.head.rotation.y = Math.sin(t * 0.65) * 0.24;
      }
    }

    if (rig.tail) {
      const wagSpeed = effectiveMood === 'celebrate' ? 11 : effectiveMood === 'awake' ? 3.8 : 0.7;
      const wagAmp = effectiveMood === 'celebrate' ? 0.42 : effectiveMood === 'awake' ? 0.2 : 0.04;
      rig.tail.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    playPetPurrChime();
    onPet();
  };

  return (
    <group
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
      <primitive object={rig.scene} />
      <PetSparkles burstUntil={burstUntil} />
    </group>
  );
}

function ProceduralPetFallback({
  petId,
  mood,
  position,
  rotationY,
  onPet,
}: {
  petId: string;
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  onPet: () => void;
}) {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const [burstUntil, setBurstUntil] = useState(0);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const effectiveMood: PetMood = Date.now() < burstUntil ? 'celebrate' : mood;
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
      headGroupRef.current.rotation.y = Math.sin(t * 0.8) * 0.22;
    }
    if (tailRef.current) {
      tailRef.current.rotation.z =
        Math.sin(t * (effectiveMood === 'celebrate' ? 10 : 4)) * 0.25;
    }
  });

  const isCat = petId === 'pet_cat';
  const furPrimary = isCat ? '#CFC8C0' : '#C9824B';
  const furAccent = '#F3ECE2';

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    playPetPurrChime();
    onPet();
  };

  return (
    <group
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
      <PetSparkles burstUntil={burstUntil} />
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
  onPetted?: (petName: string) => void;
}

export function Pet({
  petId,
  petName,
  coatId = 'cream_calico',
  mood,
  position = [-0.22, 0.012, 0.58],
  rotationY = -0.45,
  onPetted,
}: PetProps) {
  if (!petId) return null;

  const resolvedName = petName?.trim() || (petId === 'pet_shiba' ? 'Kuro' : 'Mochi');
  const notify = () => onPetted?.(resolvedName);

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
              onPet={notify}
            />
          }
        >
          <AnimatedGlbPet
            url={modelUrl}
            groupName={groupName}
            mood={mood}
            coatId={coatId}
            position={position}
            rotationY={rotationY}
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
      onPet={notify}
    />
  );
}
