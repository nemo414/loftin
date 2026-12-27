import * as THREE from 'three';
import { DEFAULT_FLOOR_ID, DEFAULT_WALL_ID } from '../data/catalog.ts';

export interface FloorFinishSpec {
  id: string;
  fallbackColor: string;
  roughness: number;
  metalness: number;
  tilesPerMeter: number;
}

export interface WallFinishSpec {
  id: string;
  fallbackColor: string;
  baseboardColor: string;
  roughness: number;
  metalness: number;
  tilesPerMeter: number;
}

export const FLOOR_FINISH_SPECS: Record<string, FloorFinishSpec> = {
  [DEFAULT_FLOOR_ID]: {
    id: DEFAULT_FLOOR_ID,
    fallbackColor: '#D4B28C',
    roughness: 0.68,
    metalness: 0.02,
    tilesPerMeter: 0.62,
  },
  floor_herringbone_walnut: {
    id: 'floor_herringbone_walnut',
    fallbackColor: '#7A4C2C',
    roughness: 0.56,
    metalness: 0.04,
    tilesPerMeter: 0.72,
  },
  floor_herringbone_ash: {
    id: 'floor_herringbone_ash',
    fallbackColor: '#5B5956',
    roughness: 0.62,
    metalness: 0.03,
    tilesPerMeter: 0.72,
  },
  floor_planks_espresso: {
    id: 'floor_planks_espresso',
    fallbackColor: '#422C1D',
    roughness: 0.5,
    metalness: 0.05,
    tilesPerMeter: 0.62,
  },
  floor_versailles_oak: {
    id: 'floor_versailles_oak',
    fallbackColor: '#8D5F39',
    roughness: 0.55,
    metalness: 0.04,
    tilesPerMeter: 0.75,
  },
  floor_versailles_dark: {
    id: 'floor_versailles_dark',
    fallbackColor: '#3B2518',
    roughness: 0.48,
    metalness: 0.06,
    tilesPerMeter: 0.75,
  },
  floor_basketweave_oak: {
    id: 'floor_basketweave_oak',
    fallbackColor: '#9C683D',
    roughness: 0.58,
    metalness: 0.03,
    tilesPerMeter: 0.78,
  },
  floor_checker_wood: {
    id: 'floor_checker_wood',
    fallbackColor: '#C7A97C',
    roughness: 0.54,
    metalness: 0.04,
    tilesPerMeter: 0.7,
  },
  floor_star_inlay: {
    id: 'floor_star_inlay',
    fallbackColor: '#94744B',
    roughness: 0.52,
    metalness: 0.05,
    tilesPerMeter: 0.72,
  },
  floor_rustic_barn: {
    id: 'floor_rustic_barn',
    fallbackColor: '#8C7A6B',
    roughness: 0.82,
    metalness: 0.01,
    tilesPerMeter: 0.68,
  },
  floor_marble_calacatta: {
    id: 'floor_marble_calacatta',
    fallbackColor: '#EFEAE0',
    roughness: 0.22,
    metalness: 0.08,
    tilesPerMeter: 0.5,
  },
  floor_marble_nero: {
    id: 'floor_marble_nero',
    fallbackColor: '#1A1C1E',
    roughness: 0.18,
    metalness: 0.12,
    tilesPerMeter: 0.5,
  },
  floor_marble_emerald: {
    id: 'floor_marble_emerald',
    fallbackColor: '#25423A',
    roughness: 0.2,
    metalness: 0.1,
    tilesPerMeter: 0.5,
  },
  floor_travertine_beige: {
    id: 'floor_travertine_beige',
    fallbackColor: '#C6B7A4',
    roughness: 0.42,
    metalness: 0.04,
    tilesPerMeter: 0.55,
  },
};

export const WALL_FINISH_SPECS: Record<string, WallFinishSpec> = {
  [DEFAULT_WALL_ID]: {
    id: DEFAULT_WALL_ID,
    fallbackColor: '#EDE4D8',
    baseboardColor: '#DFD3C3',
    roughness: 0.88,
    metalness: 0.01,
    tilesPerMeter: 0.55,
  },
  wall_brick_red: {
    id: 'wall_brick_red',
    fallbackColor: '#9E4B37',
    baseboardColor: '#4A362B',
    roughness: 0.86,
    metalness: 0.01,
    tilesPerMeter: 0.78,
  },
  wall_stone_stacked: {
    id: 'wall_stone_stacked',
    fallbackColor: '#7E7B74',
    baseboardColor: '#4B4945',
    roughness: 0.9,
    metalness: 0.01,
    tilesPerMeter: 0.82,
  },
  wall_concrete_raw: {
    id: 'wall_concrete_raw',
    fallbackColor: '#A5A7A9',
    baseboardColor: '#4C5055',
    roughness: 0.84,
    metalness: 0.02,
    tilesPerMeter: 0.62,
  },
  wall_timber_horizontal: {
    id: 'wall_timber_horizontal',
    fallbackColor: '#B87B43',
    baseboardColor: '#6C4727',
    roughness: 0.72,
    metalness: 0.02,
    tilesPerMeter: 0.72,
  },
  wall_cladding_slat: {
    id: 'wall_cladding_slat',
    fallbackColor: '#A97848',
    baseboardColor: '#2B2826',
    roughness: 0.66,
    metalness: 0.03,
    tilesPerMeter: 0.85,
  },
  wall_green_botanical: {
    id: 'wall_green_botanical',
    fallbackColor: '#3D623C',
    baseboardColor: '#293528',
    roughness: 0.9,
    metalness: 0.01,
    tilesPerMeter: 0.85,
  },
  wall_glass_curtain: {
    id: 'wall_glass_curtain',
    fallbackColor: '#466A7A',
    baseboardColor: '#222930',
    roughness: 0.24,
    metalness: 0.22,
    tilesPerMeter: 0.65,
  },
  wall_marble_carrara: {
    id: 'wall_marble_carrara',
    fallbackColor: '#ECECEB',
    baseboardColor: '#D6D4D0',
    roughness: 0.26,
    metalness: 0.07,
    tilesPerMeter: 0.52,
  },
  wall_marble_nero: {
    id: 'wall_marble_nero',
    fallbackColor: '#191B1E',
    baseboardColor: '#121417',
    roughness: 0.22,
    metalness: 0.12,
    tilesPerMeter: 0.52,
  },
  wall_marble_emerald: {
    id: 'wall_marble_emerald',
    fallbackColor: '#24453B',
    baseboardColor: '#172C26',
    roughness: 0.24,
    metalness: 0.1,
    tilesPerMeter: 0.52,
  },
  wall_marble_rose: {
    id: 'wall_marble_rose',
    fallbackColor: '#DFB7A5',
    baseboardColor: '#C59A87',
    roughness: 0.28,
    metalness: 0.06,
    tilesPerMeter: 0.52,
  },
};

export function getFloorFinishSpec(floorId: string | undefined): FloorFinishSpec {
  if (floorId && FLOOR_FINISH_SPECS[floorId]) {
    return FLOOR_FINISH_SPECS[floorId];
  }
  return FLOOR_FINISH_SPECS[DEFAULT_FLOOR_ID];
}

export function getWallFinishSpec(wallId: string | undefined): WallFinishSpec {
  if (wallId && WALL_FINISH_SPECS[wallId]) {
    return WALL_FINISH_SPECS[wallId];
  }
  return WALL_FINISH_SPECS[DEFAULT_WALL_ID];
}

/**
 * Creates a BoxGeometry whose UV coordinates are scaled in world-meter space
 * so textures tile seamlessly across dynamic wall cutouts and expandable floors.
 */
export function createWorldUvBoxGeometry(
  width: number,
  height: number,
  depth: number,
  originX: number,
  originY: number,
  originZ: number,
  tilesPerMeter: number,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + originX;
    const wy = pos.getY(i) + originY;
    const wz = pos.getZ(i) + originZ;
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));

    if (ny > 0.5) {
      // Top / bottom faces (floor slab)
      uv.setXY(i, wx * tilesPerMeter, wz * tilesPerMeter);
    } else if (nx > 0.5) {
      // Left / right faces (left wall inner surface faces +X)
      uv.setXY(i, wz * tilesPerMeter, wy * tilesPerMeter);
    } else {
      // Front / back faces (back wall inner surface faces +Z)
      uv.setXY(i, wx * tilesPerMeter, wy * tilesPerMeter);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return [canvas, ctx];
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawWoodPlanks(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: readonly string[],
  seamColor: string,
  grainDark: string,
  grainLight: string,
  seed: number,
  vertical = false,
  plankCount = 8,
): void {
  const rand = mulberry32(seed);
  ctx.save();
  if (vertical) {
    ctx.translate(size, 0);
    ctx.rotate(Math.PI / 2);
  }
  const plankH = size / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.fillRect(0, y, size, plankH);

    // Subtle tonal lengthwise variation
    const grad = ctx.createLinearGradient(0, y, size, y);
    grad.addColorStop(0, grainDark);
    grad.addColorStop(0.5, grainLight);
    grad.addColorStop(1, grainDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, plankH);

    // Organic wood grain lines
    for (let g = 0; g < 16; g++) {
      const gy = y + ((g + rand() * 0.7) / 16) * plankH;
      ctx.strokeStyle = g % 3 === 0 ? grainDark : grainLight;
      ctx.lineWidth = g % 4 === 0 ? 1.8 : 0.9;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33,
        gy + (rand() - 0.5) * 4,
        size * 0.66,
        gy + (rand() - 0.5) * 4,
        size,
        gy,
      );
      ctx.stroke();
    }

    // Staggered cross joint
    const jointX = Math.floor(((i * 173 + 80) % (size - 80)) + 40);
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();

    // Longitudinal plank seam
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHerringbone(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: readonly string[],
  seamColor: string,
  seed: number,
): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const colW = size / cols;
  const stepY = size / 8;

  for (let c = -1; c <= cols; c++) {
    const x0 = c * colW;
    const x1 = (c + 1) * colW;
    const slope = c % 2 === 0 ? stepY : -stepY;

    for (let r = -2; r <= 10; r++) {
      const y0 = r * stepY;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0 + slope);
      ctx.lineTo(x1, y0 + slope + stepY);
      ctx.lineTo(x0, y0 + stepY);
      ctx.closePath();
      ctx.fill();

      // Subtle bevel highlight
      ctx.strokeStyle = 'rgba(255, 240, 220, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + 2);
      ctx.lineTo(x1, y0 + slope + 2);
      ctx.stroke();

      // Plank border
      ctx.strokeStyle = seamColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
}

function drawVersailles(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: readonly string[],
  seamColor: string,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const panels = 2;
  const panelSize = size / panels;
  const border = panelSize * 0.11;

  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);

  for (let py = 0; py < panels; py++) {
    for (let px = 0; px < panels; px++) {
      const ox = px * panelSize;
      const oy = py * panelSize;

      // Inner diagonal lattice area
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox + border, oy + border, panelSize - border * 2, panelSize - border * 2);
      ctx.clip();

      ctx.fillStyle = palette[1];
      ctx.fillRect(ox, oy, panelSize, panelSize);

      // Diagonal woven strips
      const stripW = panelSize * 0.13;
      const cx = ox + panelSize / 2;
      const cy = oy + panelSize / 2;
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);

      for (let i = -4; i <= 4; i++) {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.fillRect(-panelSize, i * stripW * 1.45, panelSize * 2, stripW * 0.72);
        ctx.strokeStyle = seamColor;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-panelSize, i * stripW * 1.45, panelSize * 2, stripW * 0.72);
      }
      for (let i = -4; i <= 4; i++) {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.fillRect(i * stripW * 1.45, -panelSize, stripW * 0.72, panelSize * 2);
        ctx.strokeStyle = seamColor;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(i * stripW * 1.45, -panelSize, stripW * 0.72, panelSize * 2);
      }
      ctx.restore();

      // Outer mitered frame strips
      ctx.fillStyle = palette[2 % palette.length];
      ctx.fillRect(ox, oy, panelSize, border);
      ctx.fillRect(ox, oy + panelSize - border, panelSize, border);
      ctx.fillStyle = palette[3 % palette.length];
      ctx.fillRect(ox, oy + border, border, panelSize - border * 2);
      ctx.fillRect(ox + panelSize - border, oy + border, border, panelSize - border * 2);

      // Crisp panel borders
      ctx.strokeStyle = seamColor;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(ox + 1, oy + 1, panelSize - 2, panelSize - 2);
      ctx.strokeRect(ox + border, oy + border, panelSize - border * 2, panelSize - border * 2);
    }
  }
}

function drawBasketweave(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: readonly string[],
  seamColor: string,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const grid = 4;
  const cell = size / grid;
  const slats = 4;

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const ox = c * cell;
      const oy = r * cell;
      const horiz = (r + c) % 2 === 0;
      for (let s = 0; s < slats; s++) {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        if (horiz) {
          const sh = cell / slats;
          ctx.fillRect(ox, oy + s * sh, cell, sh);
          ctx.strokeStyle = seamColor;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(ox, oy + s * sh, cell, sh);
        } else {
          const sw = cell / slats;
          ctx.fillRect(ox + s * sw, oy, sw, cell);
          ctx.strokeStyle = seamColor;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(ox + s * sw, oy, sw, cell);
        }
      }
      ctx.strokeStyle = seamColor;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(ox, oy, cell, cell);
    }
  }
}

function drawCheckerWood(
  ctx: CanvasRenderingContext2D,
  size: number,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const grid = 6;
  const cell = size / grid;
  const lightTones = ['#DEC7A2', '#D4BA91', '#E4CFAF'];
  const darkTones = ['#5B3A23', '#4E311D', '#66432A'];

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const ox = c * cell;
      const oy = r * cell;
      const isLight = (r + c) % 2 === 0;
      const tones = isLight ? lightTones : darkTones;
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.fillRect(ox, oy, cell, cell);

      // Subtle wood grain inside each square
      ctx.strokeStyle = isLight ? 'rgba(130, 95, 55, 0.14)' : 'rgba(255, 225, 190, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 1; g <= 5; g++) {
        const offset = (g / 6) * cell;
        ctx.beginPath();
        if (isLight) {
          ctx.moveTo(ox, oy + offset);
          ctx.lineTo(ox + cell, oy + offset);
        } else {
          ctx.moveTo(ox + offset, oy);
          ctx.lineTo(ox + offset, oy + cell);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(40, 24, 14, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(ox, oy, cell, cell);
    }
  }
}

function drawStarInlay(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#A6865A';
  ctx.fillRect(0, 0, size, size);

  const half = size / 2;
  const centers = [
    [0, 0],
    [size, 0],
    [0, size],
    [size, size],
    [half, half],
    [half, 0],
    [half, size],
    [0, half],
    [size, half],
  ];

  // Diagonal grid framing
  ctx.strokeStyle = '#3C2718';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, half);
  ctx.lineTo(half, 0);
  ctx.lineTo(size, half);
  ctx.lineTo(half, size);
  ctx.closePath();
  ctx.stroke();

  // Inner subtle frame lines
  ctx.strokeStyle = '#D9BE94';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, half);
  ctx.lineTo(half, 12);
  ctx.lineTo(size - 12, half);
  ctx.lineTo(half, size - 12);
  ctx.closePath();
  ctx.stroke();

  // Subtle wood grain across the whole tile
  for (let i = 0; i < 40; i++) {
    const y = rand() * size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(65, 40, 20, 0.08)' : 'rgba(255, 232, 198, 0.07)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // 8-point marquetry star medallion
  const drawStar = (cx: number, cy: number, rOuter: number, rInner: number) => {
    ctx.fillStyle = '#3A2517';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      const rad = i % 2 === 0 ? rOuter : rInner;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  for (const [cx, cy] of centers.slice(0, 5)) {
    drawStar(cx, cy, 34, 13);
  }
}

function drawMarble(
  ctx: CanvasRenderingContext2D,
  size: number,
  baseColor: string,
  cloudColors: readonly string[],
  veinPrimary: string,
  veinAccent: string,
  seed: number,
  tileGrid = false,
): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy mineral depth
  for (let i = 0; i < 36; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 45 + rand() * 115;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, cloudColors[i % cloudColors.length]);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Flowing diagonal veins (wrapped across edges for seamless tiling)
  const drawVein = (stroke: string, width: number, offsetY: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    const x1 = size * (0.25 + rand() * 0.15);
    const y1 = offsetY + (rand() - 0.5) * 90;
    const x2 = size * (0.65 + rand() * 0.15);
    const y2 = offsetY + (rand() - 0.5) * 90;
    for (const dy of [-size, 0, size]) {
      ctx.beginPath();
      ctx.moveTo(0, offsetY + dy);
      ctx.bezierCurveTo(x1, y1 + dy, x2, y2 + dy, size, offsetY + dy);
      ctx.stroke();
    }
  };

  for (let v = 0; v < 7; v++) {
    drawVein(veinPrimary, 2.2 + rand() * 3.8, rand() * size);
  }
  for (let v = 0; v < 5; v++) {
    drawVein(veinAccent, 0.9 + rand() * 1.6, rand() * size);
  }

  if (tileGrid) {
    // Subtle architectural slab grout lines (2x2 large marble tiles)
    ctx.strokeStyle = 'rgba(128, 128, 128, 0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  }
}

function drawBrickWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#C6B8A8';
  ctx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 4.5;
  const bricks = ['#9E4935', '#AB533C', '#8F402E', '#B35B43', '#964431'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      ctx.fillStyle = bricks[Math.floor(rand() * bricks.length)];
      ctx.fillRect(bx, by, bw, bh);

      ctx.fillStyle = 'rgba(255, 222, 195, 0.1)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(38, 14, 8, 0.18)';
      ctx.fillRect(bx, by + bh - 3, bw, 3);
    }
  }
}

function drawStackedStoneWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#4A4742';
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  const tones = ['#8B8780', '#79766F', '#9A958B', '#6D6B65', '#A59E92', '#827E76'];

  for (let r = 0; r < rows; r++) {
    let x = -(rand() * 40);
    const y = r * rowH;
    while (x < size) {
      const w = 48 + rand() * 68;
      const pad = 3;
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, w - pad * 2, rowH - pad * 2, 7);
      ctx.fill();

      // Top highlight and bottom shadow for 3D relief feel
      ctx.fillStyle = 'rgba(255, 250, 240, 0.14)';
      ctx.fillRect(x + pad + 4, y + pad + 1, w - pad * 2 - 8, 3);
      ctx.fillStyle = 'rgba(20, 18, 16, 0.24)';
      ctx.fillRect(x + pad + 4, y + rowH - pad - 4, w - pad * 2 - 8, 3);
      x += w;
    }
  }
}

function drawConcreteWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#A8AAAD';
  ctx.fillRect(0, 0, size, size);

  // Cloudy troweled concrete variation
  for (let i = 0; i < 45; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 35 + rand() * 85;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(235, 238, 242, 0.11)' : 'rgba(85, 88, 92, 0.1)',
    );
    grad.addColorStop(1, 'rgba(168, 170, 173, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70,72,76,0.06)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }

  // Architectural formwork panel seams (2x2 panels)
  const half = size / 2;
  ctx.strokeStyle = 'rgba(65, 68, 72, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  // Form-tie dimple holes in each panel corner
  const offsets = [
    [34, 34],
    [half - 34, 34],
    [34, half - 34],
    [half - 34, half - 34],
  ];
  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      for (const [dx, dy] of offsets) {
        const cx = px * half + dx;
        const cy = py * half + dy;
        ctx.fillStyle = 'rgba(55, 58, 62, 0.45)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(230, 234, 238, 0.25)';
        ctx.beginPath();
        ctx.arc(cx + 1, cy + 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawAcousticSlatsWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  // Dark acoustic felt backing
  ctx.fillStyle = '#232120';
  ctx.fillRect(0, 0, size, size);

  const slats = 14;
  const pitch = size / slats;
  const slatW = pitch * 0.64;
  const tones = ['#BA8752', '#B17E4A', '#C3905A', '#A87644'];

  for (let i = 0; i < slats; i++) {
    const x = i * pitch + (pitch - slatW) * 0.5;
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.fillRect(x, 0, slatW, size);

    // 3D edge shading on each vertical slat
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0, 'rgba(255, 238, 212, 0.22)');
    grad.addColorStop(0.25, 'rgba(255, 238, 212, 0)');
    grad.addColorStop(0.8, 'rgba(30, 18, 10, 0.06)');
    grad.addColorStop(1, 'rgba(24, 14, 8, 0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatW, size);
  }
}

function drawGreenBotanicalWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#1E3320';
  ctx.fillRect(0, 0, size, size);

  const leafColors = ['#2A4B2B', '#355E34', '#44723F', '#568549', '#254227', '#679452', '#7EA35E'];
  for (let i = 0; i < 420; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 8 + rand() * 18;
    const ry = 5 + rand() * 11;
    const angle = rand() * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = leafColors[Math.floor(rand() * leafColors.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny leaf vein highlight
    ctx.strokeStyle = 'rgba(215, 240, 180, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(rx * 0.7, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGlassCurtainWall(ctx: CanvasRenderingContext2D, size: number): void {
  // Architectural sky-tinted curtain glass panes with dark steel mullions
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#5D8799');
  grad.addColorStop(0.5, '#426B7D');
  grad.addColorStop(1, '#315364');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const cols = 3;
  const rows = 3;
  const cw = size / cols;
  const rh = size / rows;

  // Subtle diagonal glass reflections per pane
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = c * cw;
      const oy = r * rh;
      const sheen = ctx.createLinearGradient(ox, oy, ox + cw, oy + rh);
      sheen.addColorStop(0, 'rgba(225, 245, 255, 0.24)');
      sheen.addColorStop(0.45, 'rgba(225, 245, 255, 0.04)');
      sheen.addColorStop(1, 'rgba(15, 32, 42, 0.18)');
      ctx.fillStyle = sheen;
      ctx.fillRect(ox + 6, oy + 6, cw - 12, rh - 12);
    }
  }

  // Crisp steel mullions
  ctx.strokeStyle = '#252B31';
  ctx.lineWidth = 10;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, size);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(size, r * rh);
    ctx.stroke();
  }
}

function drawPlasterWall(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const rand = mulberry32(seed);
  ctx.fillStyle = '#EFE6D8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 40; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 45 + rand() * 95;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(255, 249, 238, 0.1)' : 'rgba(186, 162, 136, 0.07)',
    );
    grad.addColorStop(1, 'rgba(239, 230, 216, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}

export function createFloorFinishTexture(floorId: string): THREE.CanvasTexture | null {
  const pair = createCanvas(512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  switch (floorId) {
    case 'floor_herringbone_walnut':
      drawHerringbone(ctx, 512, ['#7E4D2B', '#6F4224', '#8B5834', '#633A1F'], 'rgba(35,18,8,0.42)', 101);
      break;
    case 'floor_herringbone_ash':
      drawHerringbone(ctx, 512, ['#62605C', '#565450', '#6E6B67', '#4B4946'], 'rgba(24,24,24,0.45)', 102);
      break;
    case 'floor_planks_espresso':
      drawWoodPlanks(
        ctx,
        512,
        ['#432D1E', '#3A2619', '#4B3423', '#332116'],
        'rgba(18,10,6,0.52)',
        'rgba(18,10,6,0.14)',
        'rgba(165,120,85,0.08)',
        103,
      );
      break;
    case 'floor_versailles_oak':
      drawVersailles(ctx, 512, ['#95643B', '#875832', '#A17045', '#7C4F2C'], 'rgba(46,28,14,0.48)', 104);
      break;
    case 'floor_versailles_dark':
      drawVersailles(ctx, 512, ['#422A1B', '#372215', '#4B3120', '#2E1C11'], 'rgba(16,9,5,0.58)', 105);
      break;
    case 'floor_basketweave_oak':
      drawBasketweave(ctx, 512, ['#A57042', '#956137', '#B27C4D', '#885630'], 'rgba(46,26,12,0.42)', 106);
      break;
    case 'floor_checker_wood':
      drawCheckerWood(ctx, 512, 107);
      break;
    case 'floor_star_inlay':
      drawStarInlay(ctx, 512, 108);
      break;
    case 'floor_rustic_barn':
      drawWoodPlanks(
        ctx,
        512,
        ['#8E7D6E', '#7F6F61', '#998879', '#756659', '#877668'],
        'rgba(34,26,20,0.48)',
        'rgba(40,30,22,0.14)',
        'rgba(238,225,210,0.1)',
        109,
        true,
        10,
      );
      break;
    case 'floor_marble_calacatta':
      drawMarble(
        ctx,
        512,
        '#F2EDE4',
        ['rgba(218, 200, 172, 0.22)', 'rgba(255, 252, 246, 0.3)'],
        'rgba(176, 146, 104, 0.42)',
        'rgba(142, 128, 114, 0.28)',
        110,
        true,
      );
      break;
    case 'floor_marble_nero':
      drawMarble(
        ctx,
        512,
        '#181A1D',
        ['rgba(50, 54, 60, 0.25)', 'rgba(10, 11, 13, 0.3)'],
        'rgba(235, 238, 242, 0.52)',
        'rgba(204, 166, 104, 0.42)',
        111,
        true,
      );
      break;
    case 'floor_marble_emerald':
      drawMarble(
        ctx,
        512,
        '#203D35',
        ['rgba(46, 86, 74, 0.28)', 'rgba(14, 30, 26, 0.3)'],
        'rgba(210, 232, 224, 0.44)',
        'rgba(146, 186, 170, 0.3)',
        112,
        true,
      );
      break;
    case 'floor_travertine_beige':
      drawMarble(
        ctx,
        512,
        '#C9B9A5',
        ['rgba(176, 158, 136, 0.25)', 'rgba(232, 220, 204, 0.24)'],
        'rgba(146, 128, 108, 0.34)',
        'rgba(238, 228, 212, 0.3)',
        113,
        true,
      );
      break;
    case DEFAULT_FLOOR_ID:
    default:
      drawWoodPlanks(
        ctx,
        512,
        ['#D6B48E', '#CFA981', '#DCBC98', '#C9A279', '#D3B089'],
        'rgba(110, 76, 44, 0.28)',
        'rgba(110, 76, 44, 0.08)',
        'rgba(255, 238, 214, 0.09)',
        100,
      );
      break;
  }

  return finalizeTexture(canvas);
}

export function createWallFinishTexture(wallId: string): THREE.CanvasTexture | null {
  const pair = createCanvas(512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  switch (wallId) {
    case 'wall_brick_red':
      drawBrickWall(ctx, 512, 201);
      break;
    case 'wall_stone_stacked':
      drawStackedStoneWall(ctx, 512, 202);
      break;
    case 'wall_concrete_raw':
      drawConcreteWall(ctx, 512, 203);
      break;
    case 'wall_timber_horizontal':
      drawWoodPlanks(
        ctx,
        512,
        ['#BD8046', '#B1753D', '#C6894E', '#A86D37'],
        'rgba(62, 34, 14, 0.42)',
        'rgba(62, 34, 14, 0.1)',
        'rgba(255, 226, 186, 0.09)',
        204,
        false,
        9,
      );
      break;
    case 'wall_cladding_slat':
      drawAcousticSlatsWall(ctx, 512, 205);
      break;
    case 'wall_green_botanical':
      drawGreenBotanicalWall(ctx, 512, 206);
      break;
    case 'wall_glass_curtain':
      drawGlassCurtainWall(ctx, 512);
      break;
    case 'wall_marble_carrara':
      drawMarble(
        ctx,
        512,
        '#F0F0EE',
        ['rgba(210, 214, 218, 0.22)', 'rgba(255, 255, 255, 0.28)'],
        'rgba(148, 154, 162, 0.42)',
        'rgba(182, 186, 192, 0.3)',
        208,
        false,
      );
      break;
    case 'wall_marble_nero':
      drawMarble(
        ctx,
        512,
        '#17191C',
        ['rgba(46, 50, 56, 0.24)', 'rgba(10, 11, 13, 0.28)'],
        'rgba(232, 236, 240, 0.5)',
        'rgba(205, 168, 106, 0.4)',
        209,
        false,
      );
      break;
    case 'wall_marble_emerald':
      drawMarble(
        ctx,
        512,
        '#214138',
        ['rgba(48, 92, 78, 0.26)', 'rgba(14, 30, 24, 0.28)'],
        'rgba(210, 234, 226, 0.42)',
        'rgba(142, 184, 168, 0.28)',
        210,
        false,
      );
      break;
    case 'wall_marble_rose':
      drawMarble(
        ctx,
        512,
        '#E4C2B2',
        ['rgba(204, 152, 132, 0.26)', 'rgba(255, 244, 236, 0.28)'],
        'rgba(168, 112, 92, 0.42)',
        'rgba(248, 232, 222, 0.34)',
        211,
        false,
      );
      break;
    case DEFAULT_WALL_ID:
    default:
      drawPlasterWall(ctx, 512, 200);
      break;
  }

  return finalizeTexture(canvas);
}
