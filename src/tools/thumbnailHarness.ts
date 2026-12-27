import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CATALOG, COSMETIC_CATALOG } from '../data/catalog.ts';
import {
  createFloorFinishTexture,
  createWallFinishTexture,
  getFloorFinishSpec,
  getWallFinishSpec,
} from '../lib/surfaceFinishes.ts';

export interface ThumbnailSpec {
  id: string;
  kind: 'catalog' | 'cosmetic';
  layer?: string;
  category?: string;
  modelUrl?: string;
  color: string;
  footprint?: readonly [number, number];
  surfaceRole?: string;
  override?: {
    azimuthDeg?: number;
    elevationDeg?: number;
    padding?: number;
  };
}

const RENDER_SIZE = 320;
const OUTPUT_SIZE = 160;

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(RENDER_SIZE, RENDER_SIZE, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const outCanvas = document.createElement('canvas');
outCanvas.width = OUTPUT_SIZE;
outCanvas.height = OUTPUT_SIZE;
const outCtx = outCanvas.getContext('2d')!;

function createMonitorThumbTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 144);
  grad.addColorStop(0, '#4F5C8F');
  grad.addColorStop(0.55, '#9F748D');
  grad.addColorStop(1, '#F0B680');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 144);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(18, 22, 110, 80);
  ctx.fillRect(142, 22, 96, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const staticScreenTex = createMonitorThumbTex();

function buildProceduralItem(spec: ThumbnailSpec): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.65, metalness: 0.05 });

  if (spec.category === 'floor_finish' || spec.category === 'wall_finish') {
    const isFloor = spec.category === 'floor_finish';
    const tex = isFloor ? createFloorFinishTexture(spec.id) : createWallFinishTexture(spec.id);
    const meta = isFloor ? getFloorFinishSpec(spec.id) : getWallFinishSpec(spec.id);
    if (tex) {
      tex.repeat.set(1.2, 1.2);
    }
    const mat = new THREE.MeshStandardMaterial({
      color: tex ? '#FFFFFF' : meta.fallbackColor,
      map: tex ?? undefined,
      roughness: meta.roughness,
      metalness: meta.metalness,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: isFloor ? '#BFA98F' : '#CFC7BC',
      roughness: 0.85,
    });
    const geo = isFloor
      ? new THREE.BoxGeometry(1.0, 0.09, 1.0)
      : new THREE.BoxGeometry(1.0, 1.0, 0.1);
    const slab = new THREE.Mesh(geo, [edgeMat, edgeMat, mat, edgeMat, mat, edgeMat]);
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
    return group;
  }

  switch (spec.id) {
    case 'furn_desk_wood': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.05, 0.72), baseMat);
      top.position.set(0, 0.72, 0);
      group.add(top);
      const legMat = new THREE.MeshStandardMaterial({ color: '#9E7650', roughness: 0.72 });
      for (const [lx, lz] of [[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.7, 0.055), legMat);
        leg.position.set(lx, 0.35, lz);
        group.add(leg);
      }
      break;
    }
    case 'furn_chair_wood': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.44), baseMat);
      seat.position.set(0, 0.44, 0);
      group.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.04), baseMat);
      back.position.set(0, 0.67, 0.2);
      group.add(back);
      for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), baseMat);
        leg.position.set(lx, 0.22, lz);
        group.add(leg);
      }
      break;
    }
    case 'prop_notebook': {
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.32), new THREE.MeshStandardMaterial({ color: '#D96B43', roughness: 0.7 }));
      cover.position.set(0, 0.012, 0);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.3), new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.9 }));
      pages.position.set(0.008, 0.015, 0);
      group.add(cover, pages);
      break;
    }
    case 'wall_window_wood': {
      const frameMat = new THREE.MeshStandardMaterial({ color: '#C8A986', roughness: 0.68 });
      const glassMat = new THREE.MeshStandardMaterial({ color: '#CFE8FA', roughness: 0.08, transparent: true, opacity: 0.6 });
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.24, 0.04), glassMat);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.14), frameMat);
      top.position.y = 0.66;
      const bot = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.18), frameMat);
      bot.position.y = -0.66;
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.14), frameMat);
      left.position.x = -0.65;
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.14), frameMat);
      right.position.x = 0.65;
      const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.28, 0.09), frameMat);
      const mulH = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.09), frameMat);
      group.add(pane, top, bot, left, right, mulV, mulH);
      break;
    }
    case 'prop_laptop': {
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#D2D6DC', roughness: 0.35, metalness: 0.75 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.014, 0.25), bodyMat);
      base.position.set(0, 0.007, 0);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.23, 0.012), bodyMat);
      lid.position.set(0, 0.115, -0.14);
      lid.rotation.x = -0.18;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.2), new THREE.MeshBasicMaterial({ map: staticScreenTex }));
      scr.position.set(0, 0.115, -0.132);
      scr.rotation.x = -0.18;
      group.add(base, lid, scr);
      break;
    }
    case 'prop_clock_led': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.06), new THREE.MeshStandardMaterial({ color: '#26282E', roughness: 0.45 }));
      box.position.y = 0.038;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.05), new THREE.MeshStandardMaterial({ color: '#F0B66B', emissive: '#E69F4E', emissiveIntensity: 0.6 }));
      face.position.set(0, 0.038, 0.031);
      group.add(box, face);
      break;
    }
    case 'wall_poster_1': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.035), new THREE.MeshStandardMaterial({ color: '#4A3F35', roughness: 0.65 }));
      const art = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.04), new THREE.MeshStandardMaterial({ color: '#FAF4EA', roughness: 0.85 }));
      const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.044, 24), new THREE.MeshStandardMaterial({ color: '#D97B56', roughness: 0.8 }));
      sun.rotation.x = Math.PI / 2;
      sun.position.set(0, 0.06, 0);
      group.add(frame, art, sun);
      break;
    }
    case 'wall_clock': {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28), new THREE.MeshStandardMaterial({ color: '#4A3E36', roughness: 0.6 }));
      rim.rotation.x = Math.PI / 2;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.054, 28), new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.85 }));
      dial.rotation.x = Math.PI / 2;
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.1, 0.06), new THREE.MeshStandardMaterial({ color: '#2B2723' }));
      h1.position.set(0, 0.04, 0.005);
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.06), new THREE.MeshStandardMaterial({ color: '#B86B4B' }));
      h2.position.set(0.05, 0, 0.005);
      group.add(rim, dial, h1, h2);
      break;
    }
    case 'floor_rug_1':
    case 'prop_deskmat': {
      const w = spec.id === 'floor_rug_1' ? 1.4 : 0.72;
      const d = spec.id === 'floor_rug_1' ? 0.95 : 0.42;
      const mat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, d), new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.92 }));
      mat.position.y = 0.012;
      group.add(mat);
      break;
    }
    case 'weather_rain':
    case 'weather_snow':
    case 'weather_petals': {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), new THREE.MeshStandardMaterial({ color: '#E8EEF5', roughness: 0.8 }));
      cloud.scale.set(1.4, 0.8, 0.85);
      cloud.position.y = 0.18;
      group.add(cloud);
      const dropMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.35 });
      for (const [dx, dy] of [[-0.16, -0.08], [0, -0.14], [0.16, -0.06]]) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), dropMat);
        drop.position.set(dx, dy, 0.04);
        group.add(drop);
      }
      break;
    }
    case 'style_pixel': {
      const cubeMat = new THREE.MeshStandardMaterial({ color: '#7A9A7E', roughness: 0.5 });
      const accent = new THREE.MeshStandardMaterial({ color: '#D97B56', roughness: 0.5 });
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), (x + y) % 2 === 0 ? cubeMat : accent);
          b.position.set(x * 0.18, y * 0.18 + 0.25, 0);
          group.add(b);
        }
      }
      break;
    }
    default: {
      const w = (spec.footprint?.[0] ?? 1) * 0.42;
      const d = (spec.footprint?.[1] ?? 1) * 0.42;
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), baseMat);
      box.position.y = 0.21;
      group.add(box);
      break;
    }
  }
  return group;
}

async function loadObjectForSpec(spec: ThumbnailSpec): Promise<THREE.Object3D> {
  let url = spec.modelUrl;
  if (!url && spec.id === 'pet_cat') url = '/models/loftin_pet_cat.glb';
  if (!url && spec.id === 'pet_shiba') url = '/models/loftin_pet_shiba.glb';

  if (url) {
    const gltf = await gltfLoader.loadAsync(url);
    const root = gltf.scene;
    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.name.startsWith('WinGlass_Frosted')) {
        child.material = new THREE.MeshStandardMaterial({
          color: '#DCEAF4',
          roughness: 0.32,
          transparent: true,
          opacity: 0.72,
        });
      } else if (child.name.startsWith('WinGlass_')) {
        child.material = new THREE.MeshStandardMaterial({
          color: '#CBE4F7',
          roughness: 0.08,
          transparent: true,
          opacity: 0.42,
        });
      } else if (/screen/i.test(child.name)) {
        child.material = new THREE.MeshBasicMaterial({ map: staticScreenTex });
      }
    });
    return root;
  }

  return buildProceduralItem(spec);
}

function getCameraAngles(spec: ThumbnailSpec): { azDeg: number; elDeg: number; padding: number } {
  let azDeg = 45;
  let elDeg = 30;
  let padding = 1.14;

  if (spec.category === 'floor_finish') {
    azDeg = 35;
    elDeg = 38;
    padding = 1.12;
  } else if (spec.category === 'wall_finish') {
    azDeg = 24;
    elDeg = 16;
    padding = 1.12;
  } else if (spec.layer === 'wall') {
    azDeg = 22;
    elDeg = 14;
    padding = 1.15;
  } else if (spec.layer === 'flooring' || spec.surfaceRole === 'underlay') {
    azDeg = 45;
    elDeg = 52;
    padding = 1.14;
  }

  if (spec.override?.azimuthDeg !== undefined) azDeg = spec.override.azimuthDeg;
  if (spec.override?.elevationDeg !== undefined) elDeg = spec.override.elevationDeg;
  if (spec.override?.padding !== undefined) padding = spec.override.padding;
  return { azDeg, elDeg, padding };
}

async function renderThumbnail(spec: ThumbnailSpec): Promise<string> {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;

  const obj = await loadObjectForSpec(spec);
  scene.add(obj);
  obj.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(obj);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.15);

  // Soft contact shadow catcher under main & surface items
  if (spec.layer === 'main' || spec.layer === 'surface') {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(maxDim * 3.5, maxDim * 3.5),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(center.x, box.min.y - 0.002, center.z);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
  }

  // 3-point clean architectural lighting
  const amb = new THREE.AmbientLight('#FFF9F2', 0.55);
  const key = new THREE.DirectionalLight('#FFF8F0', 1.45);
  key.position.set(center.x + maxDim * 2.2, center.y + maxDim * 3.0, center.z + maxDim * 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.near = 0.1;
  key.shadow.camera.far = maxDim * 12;
  const sBounds = maxDim * 1.6;
  key.shadow.camera.left = -sBounds;
  key.shadow.camera.right = sBounds;
  key.shadow.camera.top = sBounds;
  key.shadow.camera.bottom = -sBounds;
  key.target.position.copy(center);
  scene.add(amb, key, key.target);

  const fill = new THREE.DirectionalLight('#E8F1FF', 0.65);
  fill.position.set(center.x - maxDim * 2.4, center.y + maxDim * 1.4, center.z + maxDim * 1.5);
  const rim = new THREE.DirectionalLight('#FFFFFF', 0.5);
  rim.position.set(center.x - maxDim * 1.5, center.y + maxDim * 2.0, center.z - maxDim * 2.5);
  scene.add(fill, rim);

  // Orthographic auto-framing via 8 Box3 corner projection
  const { azDeg, elDeg, padding } = getCameraAngles(spec);
  const az = THREE.MathUtils.degToRad(azDeg);
  const el = THREE.MathUtils.degToRad(elDeg);
  const dist = maxDim * 4.5;

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, maxDim * 20);
  cam.position.set(
    center.x + dist * Math.cos(el) * Math.sin(az),
    center.y + dist * Math.sin(el),
    center.z + dist * Math.cos(el) * Math.cos(az),
  );
  cam.lookAt(center);
  cam.updateMatrixWorld(true);

  const corners = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z),
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    c.applyMatrix4(cam.matrixWorldInverse);
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  const span = Math.max(maxX - minX, maxY - minY, 0.1);
  const half = span * 0.5 * padding;
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  cam.left = cx - half;
  cam.right = cx + half;
  cam.top = cy + half;
  cam.bottom = cy - half;
  cam.updateProjectionMatrix();

  renderer.clear();
  renderer.render(scene, cam);

  outCtx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(renderer.domElement, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  // Dispose geometries & materials to keep memory flat across 134 renders
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && m !== staticScreenTex) m.dispose?.();
      }
    }
  });

  return outCanvas.toDataURL('image/webp', 0.84);
}

declare global {
  interface Window {
    __LOFTIN_THUMB_SPECS__: ThumbnailSpec[];
    __renderThumbnail: (spec: ThumbnailSpec) => Promise<string>;
    __THUMB_HARNESS_READY__: boolean;
  }
}

window.__LOFTIN_THUMB_SPECS__ = [
  ...CATALOG.map((item) => ({
    id: item.id,
    kind: 'catalog' as const,
    layer: item.layer,
    modelUrl: item.modelUrl,
    color: item.color,
    footprint: item.footprint,
    surfaceRole: item.surfaceRole,
  })),
  ...COSMETIC_CATALOG.map((item) => ({
    id: item.id,
    kind: 'cosmetic' as const,
    category: item.category,
    color: item.color,
  })),
];
window.__renderThumbnail = renderThumbnail;
window.__THUMB_HARNESS_READY__ = true;
