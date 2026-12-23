import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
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

// Warm honey-oak planked wood floor texture with organic grain and plank seams
export function createWoodFloorTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(1024, 1024);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  const rand = mulberry32(404);

  ctx.fillStyle = '#C99663';
  ctx.fillRect(0, 0, 1024, 1024);

  const plankCount = 10;
  const plankH = 1024 / plankCount;
  const plankTones = [
    '#C99562',
    '#BF8A57',
    '#D09D6A',
    '#C38E5B',
    '#CB9764',
    '#BC8754',
    '#CD9966',
    '#C18C59',
    '#C89461',
    '#C5915E',
  ];

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    ctx.fillStyle = plankTones[i % plankTones.length];
    ctx.fillRect(0, y, 1024, plankH);

    // Soft longitudinal tonal gradient along each plank
    const plankGrad = ctx.createLinearGradient(0, y, 1024, y);
    plankGrad.addColorStop(0, 'rgba(90, 52, 22, 0.06)');
    plankGrad.addColorStop(0.5, 'rgba(255, 228, 194, 0.05)');
    plankGrad.addColorStop(1, 'rgba(90, 52, 22, 0.06)');
    ctx.fillStyle = plankGrad;
    ctx.fillRect(0, y, 1024, plankH);

    // Organic flowing wood grain fibers
    for (let g = 0; g < 26; g++) {
      const gy = y + ((g + rand() * 0.6) / 26) * plankH;
      ctx.strokeStyle =
        g % 3 === 0 ? 'rgba(92, 56, 26, 0.08)' : 'rgba(255, 226, 188, 0.06)';
      ctx.lineWidth = g % 5 === 0 ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        340,
        gy + (rand() - 0.5) * 6,
        680,
        gy + (rand() - 0.5) * 6,
        1024,
        gy,
      );
      ctx.stroke();
    }

    // Staggered vertical plank joint
    const jointX = Math.floor(140 + rand() * 740);
    ctx.strokeStyle = 'rgba(72, 44, 20, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();

    // Horizontal plank seam
    ctx.strokeStyle = 'rgba(68, 42, 18, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.35, 1.35);
  tex.anisotropy = 8;
  return tex;
}

// Rich dark-terracotta exposed brick pillar texture with light mortar joints
export function createBrickPillarTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(512, 1024);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  const rand = mulberry32(707);

  ctx.fillStyle = '#B9A99B';
  ctx.fillRect(0, 0, 512, 1024);

  const rows = 20;
  const cols = 3;
  const rowH = 1024 / rows;
  const colW = 512 / cols;
  const mortar = 6;

  const brickColors = ['#6E3B2B', '#7B4432', '#623325', '#844A36', '#6A3829'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      const colorIdx = Math.floor(rand() * brickColors.length);
      ctx.fillStyle = brickColors[colorIdx];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle bevel & organic brick speckle
      ctx.fillStyle = 'rgba(255, 205, 170, 0.08)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = 'rgba(24, 10, 6, 0.16)';
      ctx.fillRect(bx, by + bh - 4, bw, 4);

      for (let s = 0; s < 14; s++) {
        ctx.fillStyle =
          s % 2 === 0 ? 'rgba(255, 220, 195, 0.05)' : 'rgba(25, 10, 6, 0.08)';
        ctx.fillRect(bx + rand() * bw, by + rand() * bh, 4, 3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// Smooth organic warm cream plaster wall texture (zero repeating diagonal artifacts)
export function createPlasterTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(512, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;
  const rand = mulberry32(909);

  ctx.fillStyle = '#EFE6D8';
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy stucco tonal variation
  for (let i = 0; i < 45; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 45 + rand() * 95;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const warm = i % 2 === 0;
    grad.addColorStop(
      0,
      warm ? 'rgba(255, 249, 238, 0.09)' : 'rgba(186, 162, 136, 0.06)',
    );
    grad.addColorStop(1, 'rgba(239, 230, 216, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Ultra-fine natural matte grain
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(170, 148, 124, 0.035)' : 'rgba(255, 252, 246, 0.045)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

// Cozy sunset desktop UI texture for the curved ultrawide monitor
export function createMonitorScreenTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(1024, 448);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  const grad = ctx.createLinearGradient(0, 0, 1024, 448);
  grad.addColorStop(0, '#535B96');
  grad.addColorStop(0.45, '#B2768F');
  grad.addColorStop(0.78, '#F2AC76');
  grad.addColorStop(1, '#FFD99E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 448);

  // Soft sunset sun glow
  const sunGlow = ctx.createRadialGradient(840, 260, 12, 840, 260, 210);
  sunGlow.addColorStop(0, 'rgba(255, 245, 214, 0.85)');
  sunGlow.addColorStop(1, 'rgba(255, 215, 158, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(620, 40, 404, 408);

  // Layered distant mountains
  ctx.fillStyle = 'rgba(72, 60, 96, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, 448);
  ctx.lineTo(0, 315);
  ctx.lineTo(220, 248);
  ctx.lineTo(430, 322);
  ctx.lineTo(660, 232);
  ctx.lineTo(890, 305);
  ctx.lineTo(1024, 265);
  ctx.lineTo(1024, 448);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#44385B';
  ctx.beginPath();
  ctx.moveTo(0, 448);
  ctx.lineTo(0, 360);
  ctx.lineTo(185, 308);
  ctx.lineTo(395, 368);
  ctx.lineTo(615, 294);
  ctx.lineTo(840, 355);
  ctx.lineTo(1024, 326);
  ctx.lineTo(1024, 448);
  ctx.closePath();
  ctx.fill();

  // Frosted dashboard widgets
  ctx.fillStyle = 'rgba(255, 250, 244, 0.78)';
  fillRoundedRect(ctx, 360, 46, 240, 84, 18);
  fillRoundedRect(ctx, 360, 146, 240, 174, 18);
  fillRoundedRect(ctx, 618, 46, 186, 124, 18);
  fillRoundedRect(ctx, 618, 186, 186, 134, 18);

  ctx.fillStyle = '#2C2A29';
  ctx.font = '600 40px "JetBrains Mono", monospace';
  ctx.fillText('10:24', 418, 102);

  ctx.fillStyle = '#5B6499';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      fillRoundedRect(ctx, 388 + c * 31, 184 + r * 28, 18, 14, 4);
    }
  }

  // Mini task lines inside right widgets
  ctx.fillStyle = 'rgba(44, 42, 41, 0.22)';
  fillRoundedRect(ctx, 640, 80, 120, 12, 6);
  fillRoundedRect(ctx, 640, 106, 95, 10, 5);
  fillRoundedRect(ctx, 640, 130, 136, 10, 5);
  fillRoundedRect(ctx, 640, 218, 130, 12, 6);
  fillRoundedRect(ctx, 640, 244, 110, 10, 5);
  fillRoundedRect(ctx, 640, 270, 125, 10, 5);

  // Bottom translucent dock
  ctx.fillStyle = 'rgba(26, 30, 40, 0.58)';
  fillRoundedRect(ctx, 272, 382, 480, 42, 21);
  const dockColors = ['#D96B43', '#7A9A7E', '#F2C864', '#8CA8DE', '#E8A7B5', '#EFE6D8'];
  dockColors.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(332 + idx * 72, 403, 12, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
