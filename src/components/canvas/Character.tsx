import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHARACTER_MODELS } from '../../data/rooms.ts';
import { getBlushSpec } from '../../data/avatarCatalog.ts';
import {
  buildHatAttachment,
  buildNeckAttachment,
  type ProceduralAttachmentBundle,
} from '../../lib/avatarAccessories3d.ts';
import {
  DEFAULT_DESK_CONTACT,
  computeDeskArmBaseRotZ,
  type ArmSupportPoint,
  type DeskContactInfo,
} from '../../lib/deskInteraction.ts';
import {
  DEFAULT_CHARACTER_STYLE,
  normalizeCharacterStyle,
  useUserStore,
} from '../../store/useUserStore.ts';
import type { CharacterId, CharacterState, CharacterStyle } from '../../types/loftin.ts';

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
  deskContact: DeskContactInfo;
  styleOverride?: CharacterStyle;
}

function sampleArmLowerEnvelope(armNode: THREE.Object3D | null): ArmSupportPoint[] {
  if (!armNode) {
    return [{ relX: -0.44, relY: -0.15 }];
  }

  const armWorldInv = armNode.matrixWorld.clone().invert();
  const toArmLocal = new THREE.Matrix4();
  const vertex = new THREE.Vector3();
  const buckets = new Map<number, ArmSupportPoint>();

  armNode.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const posAttr = child.geometry.getAttribute('position');
    if (!posAttr) return;
    toArmLocal.multiplyMatrices(armWorldInv, child.matrixWorld);
    for (let i = 0; i < posAttr.count; i++) {
      vertex.fromBufferAttribute(posAttr, i).applyMatrix4(toArmLocal);
      if (vertex.x < -0.56 || vertex.x > -0.16) continue;
      const bucket = Math.floor(vertex.x / 0.04);
      const current = buckets.get(bucket);
      if (!current || vertex.y < current.relY) {
        buckets.set(bucket, { relX: vertex.x, relY: vertex.y });
      }
    }
  });

  if (buckets.size === 0) {
    return [{ relX: -0.44, relY: -0.15 }];
  }
  return Array.from(buckets.values()).sort((a, b) => b.relX - a.relX);
}

function AnimatedGlbCharacter({
  modelUrl,
  state,
  position,
  rotationY,
  deskContact,
  styleOverride,
}: AnimatedGlbCharacterProps) {
  const gltf = useGLTF(modelUrl, '/draco/');
  const rootRef = useRef<THREE.Group>(null);
  const hasInitPoseRef = useRef(false);
  const storeStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const characterStyle = useMemo(
    () => normalizeCharacterStyle(styleOverride ?? storeStyle),
    [storeStyle, styleOverride],
  );
  const hatBundleRef = useRef<ProceduralAttachmentBundle | null>(null);
  const neckBundleRef = useRef<ProceduralAttachmentBundle | null>(null);

  const rig = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const sweaterMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
    const hairMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
    const eyeIrisMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
    const lipMats: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];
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

        const isIrisMesh = child.name.includes('EyeIris');
        const isMouthMesh = child.name.includes('Mouth') || child.name.includes('Lip');

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const nextMats = mats.map((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            const mName = mat.name;
            if (
              mName === 'Girl_SweaterKnit' ||
              mName === 'Girl_SweaterRib' ||
              /sweater|hoodie|shirt|jacket|coat|top/i.test(mName)
            ) {
              const c = mat.clone();
              clonedMats.push(c);
              sweaterMats.push({ mat: c, baseColor: c.color.clone() });
              return c;
            }
            if (mName === 'Girl_HairChestnut' || /hair/i.test(mName)) {
              const c = mat.clone();
              clonedMats.push(c);
              hairMats.push({ mat: c, baseColor: c.color.clone() });
              return c;
            }
            if (mName === 'Girl_GlassesLavender' || /glass/i.test(mName)) {
              const c = mat.clone();
              clonedMats.push(c);
              glassesMats.push(c);
              return c;
            }
            if (isIrisMesh || /iris/i.test(mName)) {
              const c = mat.clone();
              clonedMats.push(c);
              eyeIrisMats.push({ mat: c, baseColor: c.color.clone() });
              return c;
            }
            if (isMouthMesh || /mouth|lip/i.test(mName)) {
              const c = mat.clone();
              clonedMats.push(c);
              lipMats.push({ mat: c, baseColor: c.color.clone() });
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
    if (head && !clone.getObjectByName('Char_Mouth') && !clone.getObjectByName('Char_Face')) {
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
      lipMats.push({ mat: mouthMat, baseColor: mouthMat.color.clone() });
      const mouthWrapper = new THREE.Group();
      mouthWrapper.position.set(-0.13, 0.14, 0);
      mouthWrapper.rotation.set(0, Math.PI / 2, -0.22);
      const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
      mouthMesh.rotation.z = 1.175 * Math.PI;
      mouthWrapper.add(mouthMesh);
      faceGroup.add(mouthWrapper);

      head.add(faceGroup);
    }

    // Customizable Makeup Layer (Blush + Freckles) attached to Char_Head for all avatars
    const isVroid = Boolean(clone.getObjectByName('Char_Face'));
    let blushMat: THREE.MeshStandardMaterial | null = null;
    let frecklesGroup: THREE.Group | null = null;
    if (head) {
      const blushGeo = new THREE.CircleGeometry(isVroid ? 0.014 : 0.022, 18);
      blushMat = new THREE.MeshStandardMaterial({
        color: '#EE9A8A',
        transparent: true,
        opacity: 0.32,
        roughness: 0.95,
        depthWrite: false,
      });
      createdGeos.push(blushGeo);
      clonedMats.push(blushMat);

      const bx = isVroid ? -0.092 : -0.126;
      const by = isVroid ? 0.062 : 0.145;
      const bz = isVroid ? 0.044 : 0.062;

      const blushL = new THREE.Mesh(blushGeo, blushMat);
      blushL.name = 'Char_MakeupBlush_L';
      blushL.position.set(bx, by, bz);
      blushL.rotation.y = -Math.PI / 2 + 0.48;
      const blushR = new THREE.Mesh(blushGeo, blushMat);
      blushR.name = 'Char_MakeupBlush_R';
      blushR.position.set(bx, by, -bz);
      blushR.rotation.y = -Math.PI / 2 - 0.48;
      head.add(blushL, blushR);

      frecklesGroup = new THREE.Group();
      frecklesGroup.name = 'Char_MakeupFreckles';
      const freckleGeo = new THREE.SphereGeometry(isVroid ? 0.0022 : 0.0028, 6, 6);
      const freckleMat = new THREE.MeshStandardMaterial({ color: '#9C6248', roughness: 0.9 });
      createdGeos.push(freckleGeo);
      clonedMats.push(freckleMat);
      const dotPositions: [number, number, number][] = isVroid
        ? [
            [-0.1, 0.068, 0.03],
            [-0.096, 0.062, 0.04],
            [-0.103, 0.065, 0.02],
            [-0.1, 0.068, -0.03],
            [-0.096, 0.062, -0.04],
            [-0.103, 0.065, -0.02],
          ]
        : [
            [-0.132, 0.156, 0.045],
            [-0.129, 0.151, 0.056],
            [-0.134, 0.153, 0.036],
            [-0.132, 0.156, -0.045],
            [-0.129, 0.151, -0.056],
            [-0.134, 0.153, -0.036],
          ];
      for (const [fx, fy, fz] of dotPositions) {
        const dot = new THREE.Mesh(freckleGeo, freckleMat);
        dot.position.set(fx, fy, fz);
        frecklesGroup.add(dot);
      }
      frecklesGroup.visible = false;
      head.add(frecklesGroup);
    }

    clone.updateMatrixWorld(true);
    const supportPoints = sampleArmLowerEnvelope(armL);
    const torsoBaseX = torso ? torso.position.x : 0.02;
    const torsoBaseY = torso ? torso.position.y : 0.58;
    const armLocalX = armL ? armL.position.x : -0.01;
    const armLocalY = armL ? armL.position.y : 0.31;
    const isArmChildOfTorso = Boolean(armL && torso && armL.parent === torso);

    return {
      scene: clone,
      isVroid,
      torso,
      head,
      armL,
      armR,
      torsoBaseX,
      torsoBaseY,
      armLocalX,
      armLocalY,
      isArmChildOfTorso,
      supportPoints,
      sweaterMats,
      hairMats,
      eyeIrisMats,
      lipMats,
      blushMat,
      frecklesGroup,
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

  // Apply live Wardrobe & Makeup colors, eye/lip/blush/freckles, and glasses toggle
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
    for (const { mat, baseColor } of rig.eyeIrisMats) {
      if (characterStyle.eyeColor === 'default') {
        mat.color.copy(baseColor);
      } else {
        mat.color.set(characterStyle.eyeColor);
      }
    }
    for (const { mat, baseColor } of rig.lipMats) {
      if (characterStyle.lipColor === 'default') {
        mat.color.copy(baseColor);
      } else {
        mat.color.set(characterStyle.lipColor);
      }
    }
    if (rig.blushMat) {
      const blush = getBlushSpec(characterStyle.blushStyle);
      rig.blushMat.color.set(blush.color);
      rig.blushMat.opacity = blush.opacity;
      rig.blushMat.visible = blush.opacity > 0;
    }
    if (rig.frecklesGroup) {
      rig.frecklesGroup.visible = characterStyle.frecklesEnabled;
    }
  }, [characterStyle, rig]);

  // Mount / swap 3D headwear on Char_Head cleanly
  useEffect(() => {
    const cleanup = () => {
      if (hatBundleRef.current) {
        hatBundleRef.current.group.removeFromParent();
        for (const g of hatBundleRef.current.disposables.geometries) g.dispose();
        for (const m of hatBundleRef.current.disposables.materials) m.dispose();
        hatBundleRef.current = null;
      }
    };
    cleanup();
    if (rig.head && characterStyle.hatId !== 'none') {
      const bundle = buildHatAttachment(characterStyle.hatId);
      if (bundle) {
        if (rig.isVroid) {
          bundle.group.position.set(0.015, -0.11, 0);
          bundle.group.scale.setScalar(0.95);
        }
        rig.head.add(bundle.group);
        hatBundleRef.current = bundle;
      }
    }
    return cleanup;
  }, [characterStyle.hatId, rig.head, rig.isVroid]);

  // Mount / swap 3D neckwear on Char_Torso cleanly
  useEffect(() => {
    const cleanup = () => {
      if (neckBundleRef.current) {
        neckBundleRef.current.group.removeFromParent();
        for (const g of neckBundleRef.current.disposables.geometries) g.dispose();
        for (const m of neckBundleRef.current.disposables.materials) m.dispose();
        neckBundleRef.current = null;
      }
    };
    cleanup();
    if (rig.torso && characterStyle.neckId !== 'none') {
      const bundle = buildNeckAttachment(characterStyle.neckId);
      if (bundle) {
        if (rig.isVroid) {
          bundle.group.position.set(-0.015, 0.05, 0);
          bundle.group.scale.setScalar(0.84);
        }
        rig.torso.add(bundle.group);
        neckBundleRef.current = bundle;
      }
    }
    return cleanup;
  }, [characterStyle.neckId, rig.torso, rig.isVroid]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.1);
    const breath = Math.sin(t * 1.55) * 0.007;
    const isFirstFrame = !hasInitPoseRef.current;

    let targetTorsoZ = -0.02 + Math.sin(t * 0.8) * 0.012;
    let targetTorsoX = Math.sin(t * 0.55) * 0.018;
    if (state === 'Sit_Focus' && deskContact.isAtDesk) {
      targetTorsoZ = 0.05 + Math.sin(t * 1.2) * 0.01;
      targetTorsoX = Math.sin(t * 0.9) * 0.01;
    } else if (state === 'Sit_Focus') {
      targetTorsoZ = 0.01 + Math.sin(t * 1.1) * 0.008;
      targetTorsoX = Math.sin(t * 0.7) * 0.008;
    } else if (state === 'Celebrate') {
      targetTorsoZ = Math.sin(t * 5.5) * 0.05;
      targetTorsoX = 0;
    }

    if (rig.torso) {
      rig.torso.position.y = rig.torsoBaseY + breath;
      if (isFirstFrame) {
        rig.torso.rotation.z = targetTorsoZ;
        rig.torso.rotation.x = targetTorsoX;
      } else {
        rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, targetTorsoZ, 8, dt);
        rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, targetTorsoX, 8, dt);
      }
    }

    let targetHeadZ = -0.02 + Math.sin(t * 0.55) * 0.028;
    let targetHeadY =
      (deskContact.isAtDesk ? deskContact.lateralOffset * 0.08 : 0) +
      Math.sin(t * 0.35) * 0.2;
    if (state === 'Sit_Focus' && deskContact.isAtDesk) {
      targetHeadZ = 0.08 + Math.sin(t * 0.9) * 0.025;
      targetHeadY = deskContact.lateralOffset * 0.12 + Math.sin(t * 0.5) * 0.06;
    } else if (state === 'Sit_Focus') {
      targetHeadZ = 0.02 + Math.sin(t * 0.7) * 0.02;
      targetHeadY = Math.sin(t * 0.4) * 0.12;
    } else if (state === 'Celebrate') {
      targetHeadZ = -0.04;
      targetHeadY = Math.sin(t * 4.5) * 0.16;
    }

    if (rig.head) {
      if (isFirstFrame) {
        rig.head.rotation.z = targetHeadZ;
        rig.head.rotation.y = targetHeadY;
      } else {
        rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, targetHeadZ, 8, dt);
        rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, targetHeadY, 8, dt);
      }
    }

    // Natural eye blink every ~4.2s (140ms smooth shut)
    const blinkCycle = t % 4.2;
    const blinkScaleY =
      blinkCycle < 0.14 ? Math.max(0.08, Math.abs(Math.cos((blinkCycle / 0.14) * Math.PI))) : 1;
    for (const eye of rig.eyeMeshes) {
      eye.scale.y = blinkScaleY;
    }

    const baseArmRotZ = computeDeskArmBaseRotZ({
      torsoBaseX: rig.torsoBaseX,
      torsoBaseY: rig.torsoBaseY,
      armLocalX: rig.armLocalX,
      armLocalY: rig.armLocalY,
      isArmChildOfTorso: rig.isArmChildOfTorso,
      supportPoints: rig.supportPoints,
      torsoTiltZ: rig.torso ? rig.torso.rotation.z : 0,
      breathOffset: breath,
      deskContact,
    });

    let targetArmLZ = baseArmRotZ + Math.sin(t * 1.1) * 0.014;
    let targetArmRZ = baseArmRotZ + Math.cos(t * 1.0) * 0.014;
    let targetArmLY = 0;
    let targetArmRY = 0;

    if (state === 'Celebrate') {
      targetArmLZ = -0.55 + Math.sin(t * 6.5) * 0.18;
      targetArmRZ = -0.55 + Math.sin(t * 6.5 + Math.PI) * 0.18;
    } else if (deskContact.isAtDesk) {
      if (state === 'Sit_Focus' && deskContact.activity === 'typing') {
        // Strictly upward-only taps so hands never clip beneath deskSurfaceY.
        const tapL =
          -Math.abs(Math.sin(t * 6.8)) * 0.036 -
          Math.abs(Math.sin(t * 13.6 + 0.5)) * 0.01;
        const tapR =
          -Math.abs(Math.cos(t * 6.4)) * 0.036 -
          Math.abs(Math.cos(t * 12.8 + 0.3)) * 0.01;
        targetArmLZ = baseArmRotZ + tapL;
        targetArmRZ = baseArmRotZ + tapR;
        targetArmLY = -0.04 + Math.sin(t * 2.1) * 0.015;
        targetArmRY = 0.04 + Math.cos(t * 1.9) * 0.015;
      } else if (state === 'Sit_Focus' && deskContact.activity === 'writing') {
        const tapL = -0.004 * (0.5 + 0.5 * Math.sin(t * 1.4));
        const tapR = -0.012 - Math.abs(Math.sin(t * 4.2)) * 0.016;
        targetArmLZ = baseArmRotZ + tapL;
        targetArmRZ = baseArmRotZ + tapR;
        targetArmLY = -0.04;
        targetArmRY = 0.05 + Math.sin(t * 3.1) * 0.045;
      } else if (state === 'Sit_Focus') {
        targetArmLZ = baseArmRotZ - Math.abs(Math.sin(t * 1.8)) * 0.008;
        targetArmRZ = baseArmRotZ - Math.abs(Math.cos(t * 1.6)) * 0.008;
        targetArmLY = -0.02;
        targetArmRY = 0.02;
      } else {
        targetArmLZ = baseArmRotZ;
        targetArmRZ = baseArmRotZ;
        targetArmLY = -0.02;
        targetArmRY = 0.02;
      }
    }

    const armLambda = state === 'Sit_Focus' && deskContact.isAtDesk ? 12 : 8;
    if (rig.armL) {
      if (isFirstFrame) {
        rig.armL.rotation.z = targetArmLZ;
        rig.armL.rotation.y = targetArmLY;
      } else {
        rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, targetArmLZ, armLambda, dt);
        rig.armL.rotation.y = THREE.MathUtils.damp(rig.armL.rotation.y, targetArmLY, armLambda, dt);
      }
    }
    if (rig.armR) {
      if (isFirstFrame) {
        rig.armR.rotation.z = targetArmRZ;
        rig.armR.rotation.y = targetArmRY;
      } else {
        rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, targetArmRZ, armLambda, dt);
        rig.armR.rotation.y = THREE.MathUtils.damp(rig.armR.rotation.y, targetArmRY, armLambda, dt);
      }
    }

    if (rootRef.current) {
      rootRef.current.position.y =
        state === 'Celebrate' ? position[1] + Math.abs(Math.sin(t * 5.5)) * 0.05 : position[1];
    }
    hasInitPoseRef.current = true;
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
  deskContact?: DeskContactInfo;
  styleOverride?: CharacterStyle;
  poseMode?: 'seated' | 'standing';
}

export function Character({
  characterId = 'vroid_student',
  state = 'Sit_Break',
  position = CHAIR_POSITION,
  rotationY = 0,
  deskContact = DEFAULT_DESK_CONTACT,
  styleOverride,
  poseMode = 'seated',
}: CharacterProps) {
  const charMeta = CHARACTER_MODELS[characterId] ?? CHARACTER_MODELS.vroid_student;
  const modelUrl =
    poseMode === 'standing' && charMeta.standModelUrl ? charMeta.standModelUrl : charMeta.modelUrl;
  return (
    <CharErrorBoundary fallback={<CharacterFallback position={position} />}>
      <Suspense fallback={<CharacterFallback position={position} />}>
        <AnimatedGlbCharacter
          key={`${characterId}-${poseMode}`}
          modelUrl={modelUrl}
          state={state}
          position={position}
          rotationY={rotationY}
          deskContact={deskContact}
          styleOverride={styleOverride}
        />
      </Suspense>
    </CharErrorBoundary>
  );
}
