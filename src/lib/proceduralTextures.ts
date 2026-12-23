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

// Warm honey-oak planked wood floor texture with natural grain and plank seams
export function createWoodFloorTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(512, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#C99663';
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankH = 512 / plankCount;
  const plankTones = [
    '#C99562',
    '#BF8955',
    '#D19E6B',
    '#C48E5B',
    '#CC9865',
    '#BA8450',
    '#CE9A67',
    '#C28C59',
  ];

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    ctx.fillStyle = plankTones[i % plankTones.length];
    ctx.fillRect(0, y, 512, plankH);

    // Subtle wood grain fibers
    for (let g = 0; g < 18; g++) {
      const gy = y + ((g + 0.5) / 18) * plankH;
      ctx.strokeStyle =
        g % 3 === 0 ? 'rgba(92, 56, 26, 0.10)' : 'rgba(255, 224, 186, 0.08)';
      ctx.lineWidth = g % 4 === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        170,
        gy + Math.sin(i * 1.7 + g) * 2.5,
        340,
        gy - Math.cos(i * 1.3 + g) * 2.5,
        512,
        gy,
      );
      ctx.stroke();
    }

    // Staggered vertical plank joint
    const jointX = ((i * 173 + 95) % 420) + 46;
    ctx.strokeStyle = 'rgba(72, 44, 20, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();

    // Horizontal plank seam
    ctx.strokeStyle = 'rgba(68, 42, 18, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

// Rich dark-terracotta exposed brick pillar texture with light mortar joints
export function createBrickPillarTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(256, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Warm cream-taupe mortar base
  ctx.fillStyle = '#B8A89A';
  ctx.fillRect(0, 0, 256, 512);

  const rows = 20;
  const cols = 3;
  const rowH = 512 / rows;
  const colW = 256 / cols;
  const mortar = 3.2;

  const brickColors = ['#6E3B2B', '#7B4432', '#623325', '#844A36', '#693728'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      const colorIdx = Math.abs(r * 7 + c * 3) % brickColors.length;
      ctx.fillStyle = brickColors[colorIdx];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle top highlight & bottom shade on each brick
      ctx.fillStyle = 'rgba(255, 200, 165, 0.08)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(25, 10, 6, 0.14)';
      ctx.fillRect(bx, by + bh - 3, bw, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Soft micro-textured warm cream plaster wall
export function createPlasterTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(256, 256);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#EFE6D8';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(180, 155, 128, 0.06)' : 'rgba(255, 252, 245, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// Cozy sunset desktop UI texture for the curved ultrawide monitor
export function createMonitorScreenTexture(): THREE.CanvasTexture | null {
  const pair = createCanvas(512, 224);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Sunset mountain gradient wallpaper
  const grad = ctx.createLinearGradient(0, 0, 512, 224);
  grad.addColorStop(0, '#59619E');
  grad.addColorStop(0.45, '#B67B93');
  grad.addColorStop(0.8, '#F2AE78');
  grad.addColorStop(1, '#FFD89C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 224);

  // Soft stylized sunset mountains
  ctx.fillStyle = '#53456B';
  ctx.beginPath();
  ctx.moveTo(0, 224);
  ctx.lineTo(0, 165);
  ctx.lineTo(95, 128);
  ctx.lineTo(190, 168);
  ctx.lineTo(310, 118);
  ctx.lineTo(430, 156);
  ctx.lineTo(512, 132);
  ctx.lineTo(512, 224);
  ctx.closePath();
  ctx.fill();

  // Floating translucent clock & calendar dashboard widgets
  ctx.fillStyle = 'rgba(255, 250, 244, 0.72)';
  ctx.fillRect(185, 22, 118, 42);
  ctx.fillRect(185, 72, 118, 86);
  ctx.fillRect(312, 22, 92, 62);
  ctx.fillRect(312, 92, 92, 66);

  // Clock digits
  ctx.fillStyle = '#2C2A29';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('10:24', 214, 49);

  // Mini calendar grid dots
  ctx.fillStyle = '#59619E';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      ctx.fillRect(198 + c * 15, 92 + r * 14, 9, 7);
    }
  }

  // Bottom dock pill
  ctx.fillStyle = 'rgba(30, 34, 43, 0.55)';
  ctx.fillRect(136, 192, 240, 20);
  const dockColors = ['#D96B43', '#7A9A7E', '#F2C864', '#8CA8DE', '#E8A7B5', '#EFE6D8'];
  dockColors.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(166 + idx * 36, 202, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
