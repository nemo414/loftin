import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  PIXEL_SPRITE_HEIGHT,
  PIXEL_SPRITE_WIDTH,
  drawPixelCharacterFrame,
  resolvePixelSpriteFacing,
  resolvePixelSpritePalette,
  type PixelSpritePose,
} from '../../lib/pixelCharacterSprite.ts';
import {
  computePixelRenderResolution,
  computePixelSpriteWorldSize,
} from '../../lib/pixelRender.ts';
import {
  DEFAULT_CHARACTER_STYLE,
  normalizeCharacterStyle,
  useUserStore,
} from '../../store/useUserStore.ts';
import type { CharacterState, CharacterStyle } from '../../types/loftin.ts';

interface PixelCharacterSpriteProps {
  state: CharacterState;
  position: readonly [number, number, number];
  rotationY: number;
  poseMode: 'seated' | 'standing';
  wanderWhenStanding?: boolean;
  styleOverride?: CharacterStyle;
}

/**
 * Crisp 26x36 balanced pixel-art billboard sprite used in 2D Isometric Pixel Mode.
 * Uses native 1x1 virtual-texel scaling on Classic/Chunky so zero pixels are ever dropped,
 * blurred, or inflated into mixels, and marks userData.isPixelSprite so PixelPostProcessor
 * skips it during the normal pass.
 */
export function PixelCharacterSprite({
  state,
  position,
  rotationY,
  poseMode,
  wanderWhenStanding = false,
  styleOverride,
}: PixelCharacterSpriteProps) {
  const invalidate = useThree((s) => s.invalidate);
  const storeStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const pixelScale = useUserStore((s) => s.pixelScale ?? 3);
  const characterStyle = useMemo(
    () => normalizeCharacterStyle(styleOverride ?? storeStyle),
    [storeStyle, styleOverride],
  );
  const palette = useMemo(
    () => resolvePixelSpritePalette(characterStyle),
    [characterStyle],
  );
  const styleKey = useMemo(() => JSON.stringify(characterStyle), [characterStyle]);

  const meshRef = useRef<THREE.Mesh>(null);
  const drawBufRef = useRef(new THREE.Vector2());
  const lastDrawKeyRef = useRef('');
  const wanderRef = useRef({
    phase: 'look' as 'walk' | 'look',
    x: position[0],
    z: position[2],
    rotY: rotationY,
    targetX: position[0],
    targetZ: position[2],
    timer: 1.8,
    lookTime: 0,
    waypointIdx: 0,
  });

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = PIXEL_SPRITE_WIDTH;
    c.height = PIXEL_SPRITE_HEIGHT;
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useEffect(() => {
    lastDrawKeyRef.current = '';
    invalidate();
  }, [invalidate, pixelScale, poseMode, rotationY, state, styleKey]);

  useFrame(({ gl, camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;
    const mesh = meshRef.current;
    if (!mesh) return;

    // Keep billboard facing the locked 2D isometric camera.
    mesh.quaternion.copy(camera.quaternion);

    // Native 1x1 virtual-texel scaling on Classic/Chunky (2x only on Fine) to avoid fat mixels.
    let worldW = 0.50;
    let worldH = 0.70;
    if (camera instanceof THREE.OrthographicCamera) {
      gl.getDrawingBufferSize(drawBufRef.current);
      const { width: rtWidth } = computePixelRenderResolution(
        drawBufRef.current.x,
        drawBufRef.current.y,
        pixelScale,
        gl.getPixelRatio(),
      );
      const orthoWorldW = (camera.right - camera.left) / camera.zoom;
      const sized = computePixelSpriteWorldSize(
        PIXEL_SPRITE_WIDTH,
        PIXEL_SPRITE_HEIGHT,
        orthoWorldW,
        rtWidth,
        poseMode === 'seated' ? 0.78 : 0.86,
      );
      worldW = sized.worldW;
      worldH = sized.worldH;
    }
    mesh.scale.set(worldW, worldH, 1);

    let activeX = position[0];
    let activeZ = position[2];
    let activeRotY = rotationY;
    let isWalkingNow = false;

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
        // Look back and forth searching for a chair
        activeRotY = Math.sin(w.lookTime * 1.9) >= 0 ? Math.PI : Math.PI / 2;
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
          w.rotY = Math.atan2(dz, -dx);
          const speed = 0.58;
          const step = Math.min(dist, speed * dt);
          w.x += (dx / dist) * step;
          w.z += (dz / dist) * step;
          isWalkingNow = true;
        }
        activeRotY = w.rotY;
      }
      activeX = w.x;
      activeZ = w.z;
    } else {
      wanderRef.current.x = position[0];
      wanderRef.current.z = position[2];
      wanderRef.current.rotY = rotationY;
      // Forward clearance so the chair backrest & headrest never clip through the sprite
      if (poseMode === 'seated') {
        const fwdX = -Math.cos(activeRotY);
        const fwdZ = Math.sin(activeRotY);
        activeX += fwdX * 0.11;
        activeZ += fwdZ * 0.11;
      }
    }

    const baseY = poseMode === 'seated' ? position[1] + 0.80 : position[1] + worldH * 0.5;
    mesh.position.set(activeX, baseY, activeZ);

    const facing = resolvePixelSpriteFacing(activeRotY);
    const pose: PixelSpritePose =
      state === 'Celebrate'
        ? 'celebrate'
        : poseMode === 'standing'
          ? isWalkingNow
            ? 'walk'
            : 'stand_idle'
          : state === 'Sit_Focus'
            ? 'sit_typing'
            : 'sit_idle';
    const animFrame = Math.floor(t * 6) % 4;
    const blink = t % 4.2 > 4.02;

    const drawKey = `${facing}|${pose}|${animFrame}|${blink ? 1 : 0}|${styleKey}`;
    if (drawKey !== lastDrawKeyRef.current) {
      lastDrawKeyRef.current = drawKey;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawPixelCharacterFrame(ctx, {
          palette,
          style: characterStyle,
          facing,
          pose,
          frame: animFrame,
          blink,
        });
        texture.needsUpdate = true;
      }
    }
  });

  return (
    <mesh
      ref={meshRef}
      name="pixel-character-sprite"
      userData={{ isPixelSprite: true }}
      position={[position[0], position[1] + (poseMode === 'seated' ? 0.80 : 0.43), position[2]]}
      scale={[0.50, 0.70, 1]}
      castShadow={false}
      receiveShadow={false}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture}
        alphaTest={0.5}
        toneMapped={true}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
