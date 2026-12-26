import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHARACTER_MODELS } from '../../data/rooms.ts';
import { DEFAULT_CHARACTER_STYLE, useUserStore } from '../../store/useUserStore.ts';
import type { CharacterId, CharacterState } from '../../types/loftin.ts';

const CHAIR_POSITION: readonly [number, number, number] = [-0.78, 0, 0.02];

interface CharErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface CharErrorBoundaryState {
  hasError: boolean;
}

class CharErrorBoundary extends Component<CharErrorBoundaryProps, CharErrorBoundaryState> {
  state: CharErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CharErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface AnimatedGlbCharacterProps {
  modelUrl: string;
  state: CharacterState;
  position: readonly [number, number, number];
  rotationY: number;
}

function AnimatedGlbCharacter({
  modelUrl,
  state,
  position,
  rotationY,
}: AnimatedGlbCharacterProps) {
  const gltf = useGLTF(modelUrl, '/draco/');
  const rootRef = useRef<THREE.Group>(null);
  const characterStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;

  const rig = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const sweaterMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
    const hairMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
    const glassesMats: THREE.MeshStandardMaterial[] = [];
    const glassesMeshes: THREE.Object3D[] = [];
    const eyeMeshes: THREE.Object3D[] = [];
    const clonedMats: THREE.Material[] = [];
    const createdGeos: THREE.BufferGeometry[] = [];

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (child.name.startsWith('Char_Glass')) {
          glassesMeshes.push(child);
        }
        if (child.name.startsWith('Char_Eye')) {
          eyeMeshes.push(child);
        }

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const nextMats = mats.map((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (mat.name === 'Girl_SweaterKnit' || mat.name === 'Girl_SweaterRib') {
              const c = mat.clone();
              clonedMats.push(c);
              sweaterMats.push({ mat: c, baseColor: c.color.clone() });
              return c;
            }
            if (mat.name === 'Girl_HairChestnut') {
              const c = mat.clone();
              clonedMats.push(c);
              hairMats.push({ mat: c, baseColor: c.color.clone() });
              return c;
            }
            if (mat.name === 'Girl_GlassesLavender') {
              const c = mat.clone();
              clonedMats.push(c);
              glassesMats.push(c);
              return c;
            }
          }
          return mat;
        });
        child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
      }
    });

    const torso = clone.getObjectByName('Char_Torso') ?? null;
    const head = clone.getObjectByName('Char_Head') ?? null;
    const armL = clone.getObjectByName('Char_ArmL') ?? null;
    const armR = clone.getObjectByName('Char_ArmR') ?? null;

    // Supplement facial features for minimalist GLB models missing brows/nose/mouth (e.g., Peter / nyc_guy)
    if (head && !clone.getObjectByName('Char_Mouth')) {
      for (const eyeName of [
        'Char_EyeWhite_L',
        'Char_EyeWhite_R',
        'Char_EyeIris_L',
        'Char_EyeIris_R',
        'Char_EyeShine_L',
        'Char_EyeShine_R',
      ]) {
        const eyeNode = clone.getObjectByName(eyeName);
        if (eyeNode) {
          eyeNode.position.x += 0.003;
        }
      }

      const faceGroup = new THREE.Group();
      faceGroup.name = 'Char_FaceSupplement';

      // Eyebrows
      const browGeo = new THREE.CapsuleGeometry(0.005, 0.028, 6, 8);
      const browMat = new THREE.MeshStandardMaterial({ color: '#261E1A', roughness: 0.85 });
      createdGeos.push(browGeo);
      clonedMats.push(browMat);
      const browL = new THREE.Mesh(browGeo, browMat);
      browL.position.set(-0.128, 0.214, 0.044);
      browL.rotation.set(Math.PI / 2 + 0.14, 0, 0);
      const browR = new THREE.Mesh(browGeo, browMat);
      browR.position.set(-0.128, 0.214, -0.044);
      browR.rotation.set(Math.PI / 2 - 0.14, 0, 0);
      faceGroup.add(browL, browR);

      // Subtle upper eyelid / lash arches to soften wide eyes
      const lashGeo = new THREE.CapsuleGeometry(0.0038, 0.026, 6, 8);
      createdGeos.push(lashGeo);
      const lashL = new THREE.Mesh(lashGeo, browMat);
      lashL.position.set(-0.136, 0.197, 0.044);
      lashL.rotation.set(Math.PI / 2, 0, 0);
      const lashR = new THREE.Mesh(lashGeo, browMat);
      lashR.position.set(-0.136, 0.197, -0.044);
      lashR.rotation.set(Math.PI / 2, 0, 0);
      faceGroup.add(lashL, lashR);

      // Stylized rounded nose
      const noseGeo = new THREE.SphereGeometry(0.0095, 12, 10);
      const noseMat = new THREE.MeshStandardMaterial({ color: '#DDA88B', roughness: 0.85 });
      createdGeos.push(noseGeo);
      clonedMats.push(noseMat);
      const nose = new THREE.Mesh(noseGeo, noseMat);
      nose.position.set(-0.141, 0.151, 0);
      nose.scale.set(0.75, 0.9, 1.0);
      faceGroup.add(nose);

      // Calm warm smile mouth
      const mouthGeo = new THREE.TorusGeometry(0.026, 0.004, 8, 16, Math.PI * 0.65);
      const mouthMat = new THREE.MeshStandardMaterial({ color: '#A96858', roughness: 0.8 });
      createdGeos.push(mouthGeo);
      clonedMats.push(mouthMat);
      const mouthWrapper = new THREE.Group();
      mouthWrapper.position.set(-0.13, 0.14, 0);
      mouthWrapper.rotation.set(0, Math.PI / 2, -0.22);
      const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
      mouthMesh.rotation.z = 1.175 * Math.PI;
      mouthWrapper.add(mouthMesh);
      faceGroup.add(mouthWrapper);

      // Soft warm cheek blush
      const blushGeo = new THREE.CircleGeometry(0.017, 16);
      const blushMat = new THREE.MeshStandardMaterial({
        color: '#E38F86',
        transparent: true,
        opacity: 0.28,
        roughness: 0.95,
        depthWrite: false,
      });
      createdGeos.push(blushGeo);
      clonedMats.push(blushMat);
      const blushL = new THREE.Mesh(blushGeo, blushMat);
      blushL.position.set(-0.122, 0.146, 0.062);
      blushL.rotation.y = -Math.PI / 2 + 0.52;
      const blushR = new THREE.Mesh(blushGeo, blushMat);
      blushR.position.set(-0.122, 0.146, -0.062);
      blushR.rotation.y = -Math.PI / 2 - 0.52;
      faceGroup.add(blushL, blushR);

      head.add(faceGroup);
    }

    return {
      scene: clone,
      torso,
      head,
      armL,
      armR,
      torsoBaseY: torso ? torso.position.y : 0.58,
      sweaterMats,
      hairMats,
      glassesMats,
      glassesMeshes,
      eyeMeshes,
      clonedMats,
      createdGeos,
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      for (const mat of rig.clonedMats) {
        mat.dispose();
      }
      for (const geo of rig.createdGeos) {
        geo.dispose();
      }
    };
  }, [rig]);

  // Apply live Wardrobe colors & glasses toggle (multiply against each material's baseColor)
  useEffect(() => {
    const sweaterTint = new THREE.Color(characterStyle.sweaterTint);
    for (const { mat, baseColor } of rig.sweaterMats) {
      mat.color.copy(baseColor).multiply(sweaterTint);
    }
    const hairTint = new THREE.Color(characterStyle.hairTint);
    for (const { mat, baseColor } of rig.hairMats) {
      mat.color.copy(baseColor).multiply(hairTint);
    }
    for (const m of rig.glassesMats) {
      m.color.set(characterStyle.glassesColor);
    }
    for (const mesh of rig.glassesMeshes) {
      mesh.visible = characterStyle.glassesEnabled;
    }
  }, [
    characterStyle.glassesColor,
    characterStyle.glassesEnabled,
    characterStyle.hairTint,
    characterStyle.sweaterTint,
    rig,
  ]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const breath = Math.sin(t * 1.55) * 0.007;

    if (rig.torso) {
      rig.torso.position.y = rig.torsoBaseY + breath;
      if (state === 'Sit_Focus') {
        rig.torso.rotation.z = 0.06 + Math.sin(t * 1.2) * 0.012;
        rig.torso.rotation.x = Math.sin(t * 0.9) * 0.01;
      } else if (state === 'Celebrate') {
        rig.torso.rotation.z = Math.sin(t * 5.5) * 0.05;
        rig.torso.rotation.x = 0;
      } else {
        // Gentle cozy sway during break / idle
        rig.torso.rotation.z = -0.02 + Math.sin(t * 0.8) * 0.014;
        rig.torso.rotation.x = Math.sin(t * 0.55) * 0.02;
      }
    }

    if (rig.head) {
      if (state === 'Sit_Focus') {
        rig.head.rotation.z = 0.08 + Math.sin(t * 0.9) * 0.025;
        rig.head.rotation.y = Math.sin(t * 0.5) * 0.06;
      } else if (state === 'Celebrate') {
        rig.head.rotation.z = -0.04;
        rig.head.rotation.y = Math.sin(t * 4.5) * 0.16;
      } else {
        rig.head.rotation.z = -0.02 + Math.sin(t * 0.55) * 0.028;
        rig.head.rotation.y = Math.sin(t * 0.35) * 0.2;
      }
    }

    // Natural eye blink every ~4.2s (140ms smooth shut)
    const blinkCycle = t % 4.2;
    const blinkScaleY =
      blinkCycle < 0.14 ? Math.max(0.08, Math.abs(Math.cos((blinkCycle / 0.14) * Math.PI))) : 1;
    for (const eye of rig.eyeMeshes) {
      eye.scale.y = blinkScaleY;
    }

    if (rig.armL) {
      if (state === 'Sit_Focus') {
        rig.armL.rotation.z = Math.sin(t * 7.2) * 0.032 + Math.sin(t * 14.4) * 0.01;
      } else if (state === 'Celebrate') {
        rig.armL.rotation.z = -0.55 + Math.sin(t * 6.5) * 0.18;
      } else {
        rig.armL.rotation.z = Math.sin(t * 1.1) * 0.018;
      }
    }

    if (rig.armR) {
      if (state === 'Sit_Focus') {
        rig.armR.rotation.z = Math.cos(t * 6.6) * 0.035 + Math.cos(t * 13.2) * 0.01;
      } else if (state === 'Celebrate') {
        rig.armR.rotation.z = -0.55 + Math.sin(t * 6.5 + Math.PI) * 0.18;
      } else {
        rig.armR.rotation.z = Math.cos(t * 1.0) * 0.018;
      }
    }

    if (rootRef.current) {
      rootRef.current.position.y =
        state === 'Celebrate' ? position[1] + Math.abs(Math.sin(t * 5.5)) * 0.05 : position[1];
    }
  });

  return (
    <group
      ref={rootRef}
      name="character-avatar"
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
    >
      <primitive object={rig.scene} />
    </group>
  );
}

function CharacterFallback({ position }: { position: readonly [number, number, number] }) {
  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.14, 0.3, 8, 12]} />
        <meshStandardMaterial color="#7A9A7E" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#EBC3A6" roughness={0.85} />
      </mesh>
    </group>
  );
}

interface CharacterProps {
  characterId?: CharacterId;
  state?: CharacterState;
  position?: readonly [number, number, number];
  rotationY?: number;
}

export function Character({
  characterId = 'anime_girl',
  state = 'Sit_Break',
  position = CHAIR_POSITION,
  rotationY = 0,
}: CharacterProps) {
  const modelUrl = CHARACTER_MODELS[characterId].modelUrl;
  return (
    <CharErrorBoundary fallback={<CharacterFallback position={position} />}>
      <Suspense fallback={<CharacterFallback position={position} />}>
        <AnimatedGlbCharacter
          key={characterId}
          modelUrl={modelUrl}
          state={state}
          position={position}
          rotationY={rotationY}
        />
      </Suspense>
    </CharErrorBoundary>
  );
}
