import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  PIXEL_SPRITE_FOOT_ROW,
  PIXEL_SPRITE_HEIGHT,
  PIXEL_SPRITE_SEAT_ROW,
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
 * Crisp 46x64 Tuber Simulator-grade pixel-art billboard sprite used in 2D Isometric Pixel Mode.
 * Uses native 1x1 virtual-texel scaling on Classic/Chunky (~1.5x balanced scale with zero mixels),
 * writes alpha=2.0 via a custom ShaderMaterial so PixelPostProcessor bypasses double-outline/dither,
 * and pins seated hips (row 44) to chair seat height (0.45m) using exact 30-degree projection math.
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

  const { canvas, texture, spriteMaterial } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = PIXEL_SPRITE_WIDTH;
    c.height = PIXEL_SPRITE_HEIGHT;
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
    return { canvas: c, texture: t, spriteMaterial: mat };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
      spriteMaterial.dispose();
    };
  }, [spriteMaterial, texture]);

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

    // Native 1x1 virtual-texel scaling on Classic/Chunky (2x only on Fine) for ~1.5x balanced size without mixels.
    let worldW = 0.89;
    let worldH = 1.24;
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
        poseMode === 'seated' ? 1.15 : 1.22,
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
    }

    const facing = resolvePixelSpriteFacing(activeRotY);
    const isFrontFacing = facing === 'frontLeft' || facing === 'frontRight';

    let baseY: number;
    if (poseMode === 'seated') {
      // Pin seated hips (PIXEL_SPRITE_SEAT_ROW) directly to the 0.45m chair seat cushion across all room sizes.
      const seatOffsetY =
        ((PIXEL_SPRITE_SEAT_ROW - PIXEL_SPRITE_HEIGHT / 2) / PIXEL_SPRITE_HEIGHT) *
        worldH *
        0.8660254;
      baseY = position[1] + 0.45 + seatOffsetY;

      // Center butt snugly on seat + apply orthographic camera-ray depth bias (0 screen shift)
      // when facing front so tall head/crown clears chair backrest while staying behind desks/monitors.
      const fwdX = -Math.cos(activeRotY);
      const fwdZ = Math.sin(activeRotY);
      activeX += fwdX * 0.02;
      activeZ += fwdZ * 0.02;
      if (isFrontFacing) {
        const depthBias = 0.16;
        activeX += 0.6123724 * depthBias;
        baseY += 0.5 * depthBias;
        activeZ += 0.6123724 * depthBias;
      }
    } else {
      const footOffsetY =
        ((PIXEL_SPRITE_FOOT_ROW - PIXEL_SPRITE_HEIGHT / 2) / PIXEL_SPRITE_HEIGHT) *
        worldH *
        0.8660254;
      baseY = position[1] + footOffsetY;
    }
    mesh.position.set(activeX, baseY, activeZ);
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

    const drawKey = `${facing}|${pose}|${poseMode}|${animFrame}|${blink ? 1 : 0}|${styleKey}`;
    if (drawKey !== lastDrawKeyRef.current) {
      lastDrawKeyRef.current = drawKey;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawPixelCharacterFrame(ctx, {
          palette,
          style: characterStyle,
          facing,
          pose,
          seated: poseMode === 'seated',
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
      position={[position[0], position[1] + (poseMode === 'seated' ? 0.65 : 0.51), position[2]]}
      scale={[0.89, 1.24, 1]}
      castShadow={false}
      receiveShadow={false}
    >
      <planeGeometry args={[1, 1]} />
      <primitive object={spriteMaterial} attach="material" />
    </mesh>
  );
}
