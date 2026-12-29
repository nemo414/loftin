import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinnedScene } from 'three/examples/jsm/utils/SkeletonUtils.js';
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
import { solveTwoBoneArmIK } from '../../lib/armIk.ts';
import { PixelCharacterSprite } from './PixelCharacterSprite.tsx';
import {
  DEFAULT_CHARACTER_STYLE,
  normalizeCharacterStyle,
  useUserStore,
} from '../../store/useUserStore.ts';
import type {
  ChairSeatStyle,
  CharacterId,
  CharacterState,
  CharacterStyle,
  StudyMethod,
} from '../../types/loftin.ts';

export type AvatarReactionClip = 'Stand_React_Outfit' | 'Stand_React_Hat';

const CHAIR_POSITION: readonly [number, number, number] = [-0.78, 0, 0.02];

const _ikTargetL = new THREE.Vector3();
const _ikTargetR = new THREE.Vector3();
const _ikPoleL = new THREE.Vector3();
const _ikPoleR = new THREE.Vector3();
const _footTargetL = new THREE.Vector3();
const _footTargetR = new THREE.Vector3();
const _kneePoleL = new THREE.Vector3();
const _kneePoleR = new THREE.Vector3();
const _headLookEuler = new THREE.Euler();
const _headLookQuat = new THREE.Quaternion();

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

function resolveTargetClipName(opts: {
  poseMode: 'seated' | 'standing';
  state: CharacterState;
  seatStyle: ChairSeatStyle;
  studyMethod?: StudyMethod | null;
  reactionClip?: AvatarReactionClip | null;
}): string {
  if (opts.poseMode === 'standing') {
    if (opts.reactionClip) return opts.reactionClip;
    return 'Stand_Idle';
  }
  if (opts.seatStyle === 'lounge') {
    return 'Sit_Lounge';
  }
  if (opts.state === 'Sit_Focus') {
    if (opts.studyMethod === 'sq3r' || opts.studyMethod === 'feynman') {
      return 'Sit_Reading';
    }
    return 'Sit_Typing';
  }
  if (opts.state === 'Celebrate') {
    return 'Stand_React_Outfit';
  }
  return 'Sit_Idle_Stretch';
}

interface AnimatedGlbCharacterProps {
  modelUrl: string;
  state: CharacterState;
  position: readonly [number, number, number];
  rotationY: number;
  deskContact: DeskContactInfo;
  styleOverride?: CharacterStyle;
  poseMode: 'seated' | 'standing';
  wanderWhenStanding?: boolean;
  seatStyle: ChairSeatStyle;
  studyMethod?: StudyMethod | null;
  reactionClip?: AvatarReactionClip | null;
  reactionNonce?: number;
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
  poseMode,
  wanderWhenStanding = false,
  seatStyle,
  studyMethod = null,
  reactionClip = null,
  reactionNonce = 0,
}: AnimatedGlbCharacterProps) {
  const gltf = useGLTF(modelUrl, '/draco/');
  const rootRef = useRef<THREE.Group>(null);
  const hasInitPoseRef = useRef(false);
  const wanderRef = useRef({
    phase: 'look' as 'walk' | 'look',
    x: position[0],
    z: position[2],
    rotY: rotationY,
    targetX: position[0],
    targetZ: position[2],
    timer: 1.6,
    walkCycle: 0,
    lookTime: 0,
    waypointIdx: 0,
  });
  const storeStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const characterStyle = useMemo(
    () => normalizeCharacterStyle(styleOverride ?? storeStyle),
    [storeStyle, styleOverride],
  );
  const hatBundleRef = useRef<ProceduralAttachmentBundle | null>(null);
  const neckBundleRef = useRef<ProceduralAttachmentBundle | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const rig = useMemo(() => {
    const clone = cloneSkinnedScene(gltf.scene);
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
      if (child instanceof THREE.SkinnedMesh && /hair/i.test(child.name)) {
        const headIdx = child.skeleton.bones.findIndex((b) => b.name === 'J_Bip_C_Head');
        if (headIdx >= 0) {
          const geo = child.geometry.clone();
          const skinIndex = geo.getAttribute('skinIndex');
          const skinWeight = geo.getAttribute('skinWeight');
          if (skinIndex && skinWeight) {
            for (let i = 0; i < skinIndex.count; i++) {
              skinIndex.setXYZW(i, headIdx, 0, 0, 0);
              skinWeight.setXYZW(i, 1, 0, 0, 0);
            }
            skinIndex.needsUpdate = true;
            skinWeight.needsUpdate = true;
          }
          child.geometry = geo;
          createdGeos.push(geo);
        }
      }
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // Prevent frustum culling flicker on animated skinned meshes
        child.frustumCulled = false;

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
              /sweater|hoodie|shirt|jacket|coat|top|cloth|knit|tops/i.test(mName)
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

    const headBone = clone.getObjectByName('J_Bip_C_Head') ?? null;
    const chestBone =
      clone.getObjectByName('J_Bip_C_UpperChest') ??
      clone.getObjectByName('J_Bip_C_Chest') ??
      null;
    const hasSkeletalClips = gltf.animations.length > 0 && Boolean(headBone);
    if (hasSkeletalClips) {
      // Rigged VRM Armature faces +X in glTF; align to Loftin's -X character forward convention
      // so seated rotation matches chair forward and Avatar Studio faces the camera.
      clone.rotation.y = Math.PI;
    }

    const torso = chestBone ?? clone.getObjectByName('Char_Torso') ?? null;
    const head = headBone ?? clone.getObjectByName('Char_Head') ?? null;
    const armL = clone.getObjectByName('Char_ArmL') ?? null;
    const armR = clone.getObjectByName('Char_ArmR') ?? null;
    const upperArmL = clone.getObjectByName('J_Bip_L_UpperArm') ?? null;
    const lowerArmL = clone.getObjectByName('J_Bip_L_LowerArm') ?? null;
    const handL = clone.getObjectByName('J_Bip_L_Hand') ?? null;
    const upperArmR = clone.getObjectByName('J_Bip_R_UpperArm') ?? null;
    const lowerArmR = clone.getObjectByName('J_Bip_R_LowerArm') ?? null;
    const handR = clone.getObjectByName('J_Bip_R_Hand') ?? null;
    const upperLegL = clone.getObjectByName('J_Bip_L_UpperLeg') ?? null;
    const lowerLegL = clone.getObjectByName('J_Bip_L_LowerLeg') ?? null;
    const footL = clone.getObjectByName('J_Bip_L_Foot') ?? null;
    const upperLegR = clone.getObjectByName('J_Bip_R_UpperLeg') ?? null;
    const lowerLegR = clone.getObjectByName('J_Bip_R_LowerLeg') ?? null;
    const footR = clone.getObjectByName('J_Bip_R_Foot') ?? null;

    const isVroid = Boolean(headBone || clone.getObjectByName('Char_Face') || clone.getObjectByName('Face'));
    let blushMat: THREE.MeshStandardMaterial | null = null;
    let frecklesGroup: THREE.Group | null = null;

    if (head) {
      const blushGeo = new THREE.CircleGeometry(isVroid ? 0.013 : 0.022, 16);
      blushMat = new THREE.MeshStandardMaterial({
        color: '#EE9A8A',
        transparent: true,
        opacity: 0.32,
        roughness: 0.95,
        depthWrite: false,
      });
      createdGeos.push(blushGeo);
      clonedMats.push(blushMat);

      if (headBone) {
        // Bone-space local coordinates for VRM J_Bip_C_Head (faces +Z in bone space)
        const blushL = new THREE.Mesh(blushGeo, blushMat);
        blushL.name = 'Char_MakeupBlush_L';
        blushL.position.set(0.036, 0.058, 0.088);
        blushL.rotation.y = 0.36;
        const blushR = new THREE.Mesh(blushGeo, blushMat);
        blushR.name = 'Char_MakeupBlush_R';
        blushR.position.set(-0.036, 0.058, 0.088);
        blushR.rotation.y = -0.36;
        headBone.add(blushL, blushR);

        frecklesGroup = new THREE.Group();
        frecklesGroup.name = 'Char_MakeupFreckles';
        const freckleGeo = new THREE.SphereGeometry(0.002, 6, 6);
        const freckleMat = new THREE.MeshStandardMaterial({ color: '#9C6248', roughness: 0.9 });
        createdGeos.push(freckleGeo);
        clonedMats.push(freckleMat);
        const dots: [number, number, number][] = [
          [0.025, 0.064, 0.094],
          [0.035, 0.058, 0.091],
          [0.018, 0.06, 0.096],
          [-0.025, 0.064, 0.094],
          [-0.035, 0.058, 0.091],
          [-0.018, 0.06, 0.096],
        ];
        for (const [fx, fy, fz] of dots) {
          const dot = new THREE.Mesh(freckleGeo, freckleMat);
          dot.position.set(fx, fy, fz);
          frecklesGroup.add(dot);
        }
        frecklesGroup.visible = false;
        headBone.add(frecklesGroup);
      } else {
        const bx = isVroid ? -0.092 : -0.126;
        const by = isVroid ? 0.062 : 0.145;
        const bz = isVroid ? 0.044 : 0.062;
        const blushL = new THREE.Mesh(blushGeo, blushMat);
        blushL.position.set(bx, by, bz);
        blushL.rotation.y = -Math.PI / 2 + 0.48;
        const blushR = new THREE.Mesh(blushGeo, blushMat);
        blushR.position.set(bx, by, -bz);
        blushR.rotation.y = -Math.PI / 2 - 0.48;
        head.add(blushL, blushR);
      }
    }

    const mixer = hasSkeletalClips ? new THREE.AnimationMixer(clone) : null;
    const actions = new Map<string, THREE.AnimationAction>();
    if (mixer) {
      for (const rawClip of gltf.animations) {
        const clip = rawClip.clone();
        if (clip.name.startsWith('Sit_')) {
          for (const track of clip.tracks) {
            if (track.name === 'J_Bip_C_Hips.position' && track.values.length >= 3) {
              const vals = track.values;
              for (let i = 0; i < vals.length; i += 3) {
                const y = vals[i + 1] ?? 0;
                const z = vals[i + 2] ?? 0;
                // Fix swapped Blender Z-up vs bone-local Y-up hip drop on seated clips
                if (y > 0.9 && z < -0.2) {
                  vals[i + 1] = 0.56 + (y - 1.0458);
                  vals[i + 2] = 0.02;
                }
              }
            }
          }
        }
        const action = mixer.clipAction(clip);
        actions.set(clip.name, action);
      }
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
      hasSkeletalClips,
      headBone,
      chestBone,
      mixer,
      actions,
      torso,
      head,
      armL,
      armR,
      upperArmL,
      lowerArmL,
      handL,
      upperArmR,
      lowerArmR,
      handR,
      upperLegL,
      lowerLegL,
      footL,
      upperLegR,
      lowerLegR,
      footR,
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
  }, [gltf.animations, gltf.scene]);

  useEffect(() => {
    return () => {
      rig.mixer?.stopAllAction();
      for (const mat of rig.clonedMats) mat.dispose();
      for (const geo of rig.createdGeos) geo.dispose();
    };
  }, [rig]);

  // Smooth 0.2s crossfade between the 7 skeletal animation clips
  const targetClipName = resolveTargetClipName({
    poseMode,
    state,
    seatStyle,
    studyMethod,
    reactionClip,
  });

  useEffect(() => {
    if (!rig.hasSkeletalClips || !rig.mixer) return;
    const nextAction =
      rig.actions.get(targetClipName) ??
      rig.actions.get(poseMode === 'standing' ? 'Stand_Idle' : 'Sit_Idle_Stretch') ??
      Array.from(rig.actions.values())[0];
    if (!nextAction) return;

    const prevAction = activeActionRef.current;
    const isOneShot =
      targetClipName === 'Stand_React_Outfit' || targetClipName === 'Stand_React_Hat';
    if (prevAction && prevAction !== nextAction) {
      prevAction.fadeOut(0.2);
    }
    nextAction.reset();
    nextAction.setLoop(
      isOneShot ? THREE.LoopOnce : THREE.LoopRepeat,
      isOneShot ? 1 : Infinity,
    );
    nextAction.clampWhenFinished = isOneShot;
    nextAction.fadeIn(prevAction ? 0.2 : 0.01).play();
    activeActionRef.current = nextAction;
  }, [poseMode, reactionNonce, rig, targetClipName]);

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

  // Mount / swap 3D headwear directly on J_Bip_C_Head (or Char_Head fallback)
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
    const anchor = rig.headBone ?? rig.head;
    if (anchor && characterStyle.hatId !== 'none') {
      const bundle = buildHatAttachment(characterStyle.hatId);
      if (bundle) {
        if (rig.headBone) {
          bundle.group.rotation.y = Math.PI / 2;
          bundle.group.position.set(0, -0.055, 0.005);
          bundle.group.scale.setScalar(0.84);
        } else if (rig.isVroid) {
          bundle.group.position.set(0.015, -0.11, 0);
          bundle.group.scale.setScalar(0.95);
        }
        anchor.add(bundle.group);
        hatBundleRef.current = bundle;
      }
    }
    return cleanup;
  }, [characterStyle.hatId, rig.head, rig.headBone, rig.isVroid]);

  // Mount / swap 3D neckwear directly on J_Bip_C_UpperChest (or Char_Torso fallback)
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
    const anchor = rig.chestBone ?? rig.torso;
    if (anchor && characterStyle.neckId !== 'none') {
      const bundle = buildNeckAttachment(characterStyle.neckId);
      if (bundle) {
        if (rig.chestBone) {
          bundle.group.rotation.y = Math.PI / 2;
          bundle.group.position.set(0, 0.02, 0.015);
          bundle.group.scale.setScalar(0.76);
        } else if (rig.isVroid) {
          bundle.group.position.set(-0.015, 0.05, 0);
          bundle.group.scale.setScalar(0.84);
        }
        anchor.add(bundle.group);
        neckBundleRef.current = bundle;
      }
    }
    return cleanup;
  }, [characterStyle.neckId, rig.chestBone, rig.isVroid, rig.torso]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;

    if (rig.hasSkeletalClips && rig.mixer) {
      rig.mixer.update(dt);
      if (rootRef.current) {
        if (poseMode === 'standing' && wanderWhenStanding) {
          const w = wanderRef.current;
          const waypoints: readonly [number, number][] = [
            [position[0] - 0.85, position[2] + 0.55],
            [position[0] + 0.75, position[2] + 0.65],
            [position[0] + 0.65, position[2] - 0.55],
            [position[0] - 0.75, position[2] - 0.45],
            [position[0], position[2] + 0.15],
          ];

          if (w.phase === 'look') {
            w.timer -= dt;
            w.lookTime += dt;
            if (w.timer <= 0) {
              w.waypointIdx = (w.waypointIdx + 1) % waypoints.length;
              const [nx, nz] = waypoints[w.waypointIdx]!;
              w.targetX = nx;
              w.targetZ = nz;
              w.phase = 'walk';
            }
          } else {
            const dx = w.targetX - w.x;
            const dz = w.targetZ - w.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.08) {
              w.phase = 'look';
              w.timer = 2.6 + (w.waypointIdx % 3) * 0.45;
              w.lookTime = 0;
            } else {
              const targetRotY = Math.atan2(dz, -dx);
              let diff = targetRotY - w.rotY;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              w.rotY += diff * Math.min(1, dt * 5.2);
              const speed = 0.58;
              const step = Math.min(dist, speed * dt);
              w.x += (dx / dist) * step;
              w.z += (dz / dist) * step;
              w.walkCycle += dt * 6.4;
            }
          }

          const walkBounce =
            w.phase === 'walk' ? Math.abs(Math.sin(w.walkCycle)) * 0.024 : 0;
          rootRef.current.position.set(w.x, position[1] + walkBounce, w.z);
          rootRef.current.rotation.y = w.rotY;
          rootRef.current.updateMatrixWorld(true);

          // Curious look-around (celengak-celenguk) searching for a chair
          if (rig.headBone) {
            const yaw =
              w.phase === 'look'
                ? Math.sin(w.lookTime * 2.1) * 0.55
                : Math.sin(w.walkCycle * 0.35) * 0.16;
            const tilt =
              w.phase === 'look' ? Math.sin(w.lookTime * 1.05) * 0.07 : 0;
            _headLookEuler.set(0, yaw, tilt, 'YXZ');
            _headLookQuat.setFromEuler(_headLookEuler);
            rig.headBone.quaternion.multiply(_headLookQuat);
            rig.headBone.updateMatrixWorld(true);
          }

          // 2-bone leg walk cycle while wandering
          if (
            w.phase === 'walk' &&
            rig.upperLegL &&
            rig.lowerLegL &&
            rig.footL &&
            rig.upperLegR &&
            rig.lowerLegR &&
            rig.footR
          ) {
            const stride = Math.sin(w.walkCycle) * 0.19;
            const liftL = Math.max(0, Math.cos(w.walkCycle)) * 0.075;
            const liftR = Math.max(0, -Math.cos(w.walkCycle)) * 0.075;
            _footTargetL.set(-stride, 0.06 + liftL, 0.095);
            _footTargetR.set(stride, 0.06 + liftR, -0.095);
            _kneePoleL.set(-0.45, 0.45, 0.095);
            _kneePoleR.set(-0.45, 0.45, -0.095);
            rootRef.current.localToWorld(_footTargetL);
            rootRef.current.localToWorld(_footTargetR);
            rootRef.current.localToWorld(_kneePoleL);
            rootRef.current.localToWorld(_kneePoleR);
            solveTwoBoneArmIK(
              rig.upperLegL,
              rig.lowerLegL,
              rig.footL,
              _footTargetL,
              _kneePoleL,
            );
            solveTwoBoneArmIK(
              rig.upperLegR,
              rig.lowerLegR,
              rig.footR,
              _footTargetR,
              _kneePoleR,
            );
          }
        } else {
          // Sync seated/studio transform and reset wander origin for next time
          wanderRef.current.x = position[0];
          wanderRef.current.z = position[2];
          wanderRef.current.rotY = rotationY;
          rootRef.current.position.set(
            position[0],
            state === 'Celebrate'
              ? position[1] + Math.abs(Math.sin(t * 5.5)) * 0.04
              : position[1],
            position[2],
          );
          rootRef.current.rotation.y = rotationY;
        }

        const hasArmBones = Boolean(
          rig.upperArmL &&
            rig.lowerArmL &&
            rig.handL &&
            rig.upperArmR &&
            rig.lowerArmR &&
            rig.handR,
        );

        if (poseMode === 'standing' && state !== 'Celebrate' && hasArmBones) {
          // Relaxed hands tucked casually into pockets / at hips (never zombie T-pose)
          rootRef.current.updateMatrixWorld(true);
          const sway =
            wanderWhenStanding && wanderRef.current.phase === 'walk'
              ? Math.sin(wanderRef.current.walkCycle) * 0.022
              : Math.sin(t * 1.4) * 0.006;
          _ikTargetL.set(-0.04 + sway, 0.87, 0.165);
          _ikTargetR.set(-0.04 - sway, 0.87, -0.165);
          _ikPoleL.set(0.12, 1.04, 0.34);
          _ikPoleR.set(0.12, 1.04, -0.34);
          rootRef.current.localToWorld(_ikTargetL);
          rootRef.current.localToWorld(_ikTargetR);
          rootRef.current.localToWorld(_ikPoleL);
          rootRef.current.localToWorld(_ikPoleR);
          solveTwoBoneArmIK(
            rig.upperArmL!,
            rig.lowerArmL!,
            rig.handL!,
            _ikTargetL,
            _ikPoleL,
          );
          solveTwoBoneArmIK(
            rig.upperArmR!,
            rig.lowerArmR!,
            rig.handR!,
            _ikTargetR,
            _ikPoleR,
          );
        } else if (poseMode === 'seated' && state !== 'Celebrate' && hasArmBones) {
          rootRef.current.updateMatrixWorld(true);
          if (deskContact.isAtDesk && deskContact.deskSurfaceY !== null) {
            const handY = deskContact.deskSurfaceY - position[1] + 0.032;
            const frontDist = deskContact.deskFrontEdgeDist ?? 0.24;
            const handForward = -Math.max(0.3, Math.min(0.42, frontDist + 0.14));
            const typingFreq = state === 'Sit_Focus' ? 8.5 : 3.4;
            const typingAmp = state === 'Sit_Focus' ? 0.011 : 0.005;
            const bobL = Math.max(0, Math.sin(t * typingFreq)) * typingAmp;
            const bobR = Math.max(0, Math.sin(t * typingFreq + 2.1)) * typingAmp;
            const swayL = Math.sin(t * typingFreq * 0.55) * 0.009;
            const swayR = Math.cos(t * typingFreq * 0.55) * 0.009;

            _ikTargetL.set(handForward + swayL, handY + bobL, 0.135);
            _ikTargetR.set(handForward + swayR, handY + bobR, -0.135);
            _ikPoleL.set(0.18, handY - 0.34, 0.34);
            _ikPoleR.set(0.18, handY - 0.34, -0.34);
          } else {
            // Seated without a desk in front: rest hands naturally on lap
            _ikTargetL.set(-0.2, 0.59, 0.14);
            _ikTargetR.set(-0.2, 0.59, -0.14);
            _ikPoleL.set(0.16, 0.42, 0.32);
            _ikPoleR.set(0.16, 0.42, -0.32);
          }

          rootRef.current.localToWorld(_ikTargetL);
          rootRef.current.localToWorld(_ikTargetR);
          rootRef.current.localToWorld(_ikPoleL);
          rootRef.current.localToWorld(_ikPoleR);

          solveTwoBoneArmIK(
            rig.upperArmL!,
            rig.lowerArmL!,
            rig.handL!,
            _ikTargetL,
            _ikPoleL,
          );
          solveTwoBoneArmIK(
            rig.upperArmR!,
            rig.lowerArmR!,
            rig.handR!,
            _ikTargetR,
            _ikPoleR,
          );
        }
      }
      return;
    }

    // Legacy non-skeletal procedural fallback
    const breath = Math.sin(t * 1.55) * 0.007;
    const isFirstFrame = !hasInitPoseRef.current;

    let targetTorsoZ = -0.02 + Math.sin(t * 0.8) * 0.012;
    let targetTorsoX = Math.sin(t * 0.55) * 0.018;
    if (state === 'Sit_Focus' && deskContact.isAtDesk) {
      targetTorsoZ = 0.05 + Math.sin(t * 1.2) * 0.01;
      targetTorsoX = Math.sin(t * 0.9) * 0.01;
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
    if (rig.armL) rig.armL.rotation.z = baseArmRotZ;
    if (rig.armR) rig.armR.rotation.z = baseArmRotZ;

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
        <meshStandardMaterial color="#4E6E5D" roughness={0.85} />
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
  wanderWhenStanding?: boolean;
  seatStyle?: ChairSeatStyle;
  studyMethod?: StudyMethod | null;
  reactionClip?: AvatarReactionClip | null;
  reactionNonce?: number;
  usePixelSprite?: boolean;
}

export function Character({
  characterId = 'vroid_student',
  state = 'Sit_Break',
  position = CHAIR_POSITION,
  rotationY = 0,
  deskContact = DEFAULT_DESK_CONTACT,
  styleOverride,
  poseMode = 'seated',
  wanderWhenStanding = false,
  seatStyle = 'task',
  studyMethod = null,
  reactionClip = null,
  reactionNonce = 0,
  usePixelSprite = false,
}: CharacterProps) {
  if (usePixelSprite) {
    return (
      <PixelCharacterSprite
        state={state}
        position={position}
        rotationY={rotationY}
        poseMode={poseMode}
        wanderWhenStanding={wanderWhenStanding}
        styleOverride={styleOverride}
      />
    );
  }
  const charMeta = CHARACTER_MODELS[characterId] ?? CHARACTER_MODELS.vroid_student;
  return (
    <CharErrorBoundary fallback={<CharacterFallback position={position} />}>
      <Suspense fallback={<CharacterFallback position={position} />}>
        <AnimatedGlbCharacter
          key={characterId}
          modelUrl={charMeta.modelUrl}
          state={state}
          position={position}
          rotationY={rotationY}
          deskContact={deskContact}
          styleOverride={styleOverride}
          poseMode={poseMode}
          wanderWhenStanding={wanderWhenStanding}
          seatStyle={seatStyle}
          studyMethod={studyMethod}
          reactionClip={reactionClip}
          reactionNonce={reactionNonce}
        />
      </Suspense>
    </CharErrorBoundary>
  );
}
