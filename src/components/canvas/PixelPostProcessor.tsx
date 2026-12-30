import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import {
  computePixelRenderResolution,
  getPixelShaderConfig,
} from '../../lib/pixelRender.ts';
import type { PixelPreset, PixelScale, TimeOfDay } from '../../types/loftin.ts';

interface PixelPostProcessorProps {
  timeOfDay: TimeOfDay;
  preset: PixelPreset;
  pixelScale: PixelScale;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  #include <packing>

  uniform sampler2D tDiffuse;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec4 uResolution;
  uniform float uCameraNear;
  uniform float uCameraFar;
  uniform float uIsOrtho;
  uniform float uOrthoPixelWorldSize;
  uniform float uDepthEdgeStrength;
  uniform float uNormalEdgeStrength;
  uniform float uCreaseStrength;
  uniform float uColorSteps;
  uniform float uDitherStrength;
  uniform float uSaturationBoost;
  uniform vec3 uOutlineColor;
  uniform vec3 uSpriteTint;
  uniform float uToneMappingExposure;

  varying vec2 vUv;

  float readLinearDepth(float rawZ) {
    if (uIsOrtho > 0.5) {
      return mix(uCameraNear, uCameraFar, rawZ);
    }
    return -perspectiveDepthToViewZ(rawZ, uCameraNear, uCameraFar);
  }

  vec3 readNormal(vec2 sampleUv) {
    return texture2D(tNormal, sampleUv).rgb * 2.0 - 1.0;
  }

  // Matches Three.js ACESFilmicToneMapping without double-tonemapping.
  vec3 acesFilmic(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  // Ordered 4x4 Bayer threshold matrix in [0, 1).
  float bayer4x4(vec2 coord) {
    int x = int(mod(coord.x, 4.0));
    int y = int(mod(coord.y, 4.0));
    int idx = x + y * 4;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    vec2 pixelCoord = floor(vUv * uResolution.xy);
    vec2 uv = (pixelCoord + 0.5) * uResolution.zw;

    vec4 beautySample = texture2D(tDiffuse, uv);
    vec3 linearColor = beautySample.rgb;
    float rawDepth = texture2D(tDepth, uv).x;

    // Hand-authored 2D pixel sprites (alpha > 1.5) preserve exact pixel colors
    // with subtle time-of-day tinting and zero double-outline or Bayer dithering.
    if (beautySample.a > 1.5) {
      gl_FragColor = vec4(clamp(linearColor, 0.0, 1.0) * uSpriteTint, 1.0);
      return;
    }

    // Cozy checkerboard studio backdrop in 2D orthographic mode (Tuber Simulator framing)
    if (uIsOrtho > 0.5 && rawDepth >= 0.9999) {
      vec3 bgCol = acesFilmic(max(linearColor * uToneMappingExposure, vec3(0.0)));
      bgCol = pow(clamp(bgCol, 0.0, 1.0), vec3(1.0 / 2.2));
      vec2 tile = floor(pixelCoord / 32.0);
      float checker = mod(tile.x + tile.y, 2.0);
      bgCol *= mix(0.92, 1.05, checker);
      gl_FragColor = vec4(clamp(bgCol, 0.0, 1.0), 1.0);
      return;
    }

    float centerDepth = readLinearDepth(rawDepth);
    vec3 centerNormal = readNormal(uv);

    float dei = 0.0;
    float nei = 0.0;
    float cei = 0.0;

    if (uIsOrtho > 0.5 || centerDepth < uCameraFar * 0.65) {
      vec2 stepUv = uResolution.zw;
      vec2 offsets[4];
      offsets[0] = vec2(stepUv.x, 0.0);
      offsets[1] = vec2(-stepUv.x, 0.0);
      offsets[2] = vec2(0.0, stepUv.y);
      offsets[3] = vec2(0.0, -stepUv.y);

      float isSilhouette = 0.0;
      float depthDiff = 0.0;
      float convex = 0.0;
      float concave = 0.0;
      float normalDepthTol = uIsOrtho > 0.5 ? max(0.16, uOrthoPixelWorldSize * 6.5) : max(0.18, centerDepth * 0.03);
      vec3 lightBias = normalize(vec3(0.7, 1.0, 0.7));

      for (int i = 0; i < 4; i++) {
        vec2 nUv = clamp(uv + offsets[i], vec2(0.0), vec2(1.0));
        float nRawDepth = texture2D(tDepth, nUv).x;
        if (uIsOrtho > 0.5 && nRawDepth >= 0.9999) {
          isSilhouette = 1.0;
          continue;
        }
        float nDepth = readLinearDepth(nRawDepth);
        depthDiff += max(0.0, nDepth - centerDepth);

        if (abs(nDepth - centerDepth) < normalDepthTol) {
          vec3 nNormal = readNormal(nUv);
          float ndot = 1.0 - max(0.0, dot(centerNormal, nNormal));
          float biasDot = dot(centerNormal - nNormal, lightBias);
          if (biasDot > 0.03 && nDepth >= centerDepth - 0.04) {
            convex += ndot;
          } else if (biasDot < -0.03 || ndot > 0.42) {
            concave += ndot;
          }
        }
      }

      float thresh = uIsOrtho > 0.5 ? max(0.13, uOrthoPixelWorldSize * 5.5) : max(0.14, centerDepth * 0.022);
      dei = max(isSilhouette, smoothstep(thresh, thresh * 1.65, depthDiff));
      nei = step(0.16, convex);
      cei = step(0.22, concave);
    }

    // Tone map & convert to perceptual sRGB before saturation, hue shift, dither & quantization.
    vec3 c = acesFilmic(max(linearColor * uToneMappingExposure, vec3(0.0)));
    c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));

    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = clamp(mix(vec3(luma), c, uSaturationBoost), 0.0, 1.0);

    // Subtle cool shadow / warm highlight hue shift typical of cozy 2D pixel dioramas.
    float shadowMask = clamp(1.0 - luma * 1.4, 0.0, 1.0);
    c = mix(c, c * vec3(0.92, 0.94, 1.08), shadowMask * 0.25);

    // Gate Bayer dithering smoothly by luminance so dark pixels never sparkle with RGB confetti.
    float ditherFade = smoothstep(0.08, 0.28, luma);
    float dither = (bayer4x4(pixelCoord) - 0.5) * (uDitherStrength / uColorSteps) * ditherFade;
    c = floor(clamp(c + dither, 0.0, 1.0) * uColorSteps + 0.5) / uColorSteps;

    // Lift deep shadows slightly before ink outlines so dark materials stay rich matte charcoal.
    c = max(c, vec3(0.085, 0.085, 0.1));

    if (dei > 0.05) {
      vec3 inkColor = mix(uOutlineColor, c * 0.22, 0.15);
      c = mix(c, inkColor, clamp(dei * uDepthEdgeStrength, 0.0, 1.0));
    } else if (cei > 0.5) {
      c = mix(c, uOutlineColor, uCreaseStrength * 0.48);
    } else if (nei > 0.5) {
      c = clamp(c + vec3(uNormalEdgeStrength * 0.18), 0.0, 1.0);
    }

    gl_FragColor = vec4(c, 1.0);
  }
`;

export function PixelPostProcessor({
  timeOfDay,
  preset,
  pixelScale,
}: PixelPostProcessorProps) {
  const { gl, scene, camera, invalidate } = useThree();
  const drawBufRef = useRef(new THREE.Vector2());
  const rtSizeRef = useRef({ width: 0, height: 0 });
  const outlineColorRef = useRef(new THREE.Color('#1F1815'));
  const spriteTintRef = useRef(new THREE.Color('#FFFFFF'));
  const hiddenSpritesRef = useRef<THREE.Object3D[]>([]);

  useEffect(() => {
    invalidate();
  }, [invalidate, pixelScale, preset, timeOfDay]);

  const resources = useMemo(() => {
    // Explicitly enable float/half-float color buffer extensions before creating HalfFloatType RTs
    // (required by WebGL2 spec on iOS Safari & Android GPUs to prevent incomplete framebuffers).
    const supportsHalfFloatRT = Boolean(
      gl.extensions.get('EXT_color_buffer_half_float') ||
        gl.extensions.get('EXT_color_buffer_float'),
    );
    const rtType = supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const beautyRT = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      type: rtType,
      depthBuffer: true,
      stencilBuffer: false,
    });
    beautyRT.depthTexture = new THREE.DepthTexture(1, 1);

    const normalRT = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      type: rtType,
      depthBuffer: true,
      stencilBuffer: false,
    });

    const normalMaterial = new THREE.MeshNormalMaterial({
      side: THREE.FrontSide,
    });

    const pixelMaterial = new THREE.ShaderMaterial({
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: beautyRT.texture },
        tDepth: { value: beautyRT.depthTexture },
        tNormal: { value: normalRT.texture },
        uResolution: { value: new THREE.Vector4(1, 1, 1, 1) },
        uCameraNear: { value: 0.1 },
        uCameraFar: { value: 120 },
        uIsOrtho: { value: 1.0 },
        uOrthoPixelWorldSize: { value: 0.016 },
        uDepthEdgeStrength: { value: 0.86 },
        uNormalEdgeStrength: { value: 0.24 },
        uCreaseStrength: { value: 0.34 },
        uColorSteps: { value: 12 },
        uDitherStrength: { value: 0.16 },
        uSaturationBoost: { value: 1.12 },
        uOutlineColor: { value: new THREE.Color('#1F1815') },
        uSpriteTint: { value: new THREE.Color('#FFFFFF') },
        uToneMappingExposure: { value: 1.08 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
    });

    const fsQuad = new FullScreenQuad(pixelMaterial);

    return { beautyRT, normalRT, normalMaterial, pixelMaterial, fsQuad };
  }, [gl]);

  useEffect(() => {
    return () => {
      gl.setRenderTarget(null);
      resources.beautyRT.depthTexture?.dispose();
      resources.beautyRT.dispose();
      resources.normalRT.dispose();
      resources.normalMaterial.dispose();
      resources.pixelMaterial.dispose();
      resources.fsQuad.dispose();
    };
  }, [gl, resources]);

  // Priority 1 takes over rendering solely while PixelPostProcessor is mounted.
  useFrame(() => {
    gl.getDrawingBufferSize(drawBufRef.current);
    const dpr = gl.getPixelRatio();
    const { width, height } = computePixelRenderResolution(
      drawBufRef.current.x,
      drawBufRef.current.y,
      pixelScale,
      dpr,
    );

    if (width !== rtSizeRef.current.width || height !== rtSizeRef.current.height) {
      rtSizeRef.current.width = width;
      rtSizeRef.current.height = height;
      resources.beautyRT.setSize(width, height);
      resources.normalRT.setSize(width, height);
      resources.pixelMaterial.uniforms.uResolution.value.set(
        width,
        height,
        1 / width,
        1 / height,
      );
    }

    const cfg = getPixelShaderConfig(preset, timeOfDay);
    outlineColorRef.current.set(cfg.outlineColor);
    const spriteTintHex =
      timeOfDay === 'night'
        ? '#D8DFF2'
        : timeOfDay === 'afternoon'
          ? '#FFF4E8'
          : '#FFFFFF';
    spriteTintRef.current.set(spriteTintHex);

    const uniforms = resources.pixelMaterial.uniforms;
    const isOrtho = camera instanceof THREE.OrthographicCamera;
    uniforms.uIsOrtho.value = isOrtho ? 1.0 : 0.0;
    if (isOrtho) {
      const orthoWorldW = (camera.right - camera.left) / Math.max(0.001, camera.zoom);
      uniforms.uOrthoPixelWorldSize.value = Math.max(0.015, orthoWorldW / Math.max(64, width));
    }
    uniforms.uCameraNear.value =
      camera instanceof THREE.PerspectiveCamera || isOrtho
        ? camera.near
        : 0.1;
    uniforms.uCameraFar.value =
      camera instanceof THREE.PerspectiveCamera || isOrtho
        ? camera.far
        : 120;
    uniforms.uDepthEdgeStrength.value = cfg.depthEdgeStrength;
    uniforms.uNormalEdgeStrength.value = cfg.normalEdgeStrength;
    uniforms.uCreaseStrength.value = cfg.creaseStrength;
    uniforms.uColorSteps.value = cfg.colorSteps;
    uniforms.uDitherStrength.value = cfg.ditherStrength;
    uniforms.uSaturationBoost.value = cfg.saturationBoost;
    uniforms.uOutlineColor.value.copy(outlineColorRef.current);
    uniforms.uSpriteTint.value.copy(spriteTintRef.current);
    uniforms.uToneMappingExposure.value = gl.toneMappingExposure;

    // 1. Beauty pass (captures linear HDR color + hardware depth)
    gl.setRenderTarget(resources.beautyRT);
    gl.clear();
    gl.render(scene, camera);

    // 2. Normal pass (exclude BackSide sky dome and alpha-cutout 2D pixel sprites
    //    so MeshNormalMaterial never draws a bounding-box outline around the sprite plane)
    const prevOverride = scene.overrideMaterial;
    const prevBg = scene.background;
    const hidden = hiddenSpritesRef.current;
    hidden.length = 0;
    scene.traverse((obj) => {
      if (obj.userData?.isPixelSprite === true && obj.visible) {
        obj.visible = false;
        hidden.push(obj);
      }
    });
    try {
      scene.overrideMaterial = resources.normalMaterial;
      scene.background = null;
      gl.setRenderTarget(resources.normalRT);
      gl.clear();
      gl.render(scene, camera);
    } finally {
      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      for (let i = 0; i < hidden.length; i++) {
        hidden[i]!.visible = true;
      }
      hidden.length = 0;
    }

    // 3. Pixel art composite pass straight to native screen buffer
    gl.setRenderTarget(null);
    resources.fsQuad.render(gl);
  }, 1);

  return null;
}
