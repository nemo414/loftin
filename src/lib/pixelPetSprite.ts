import { getPetCoatVariant } from '../config/economy.ts';
import type { PetCoatId } from '../types/loftin.ts';

export const PIXEL_PET_WIDTH = 28;
export const PIXEL_PET_HEIGHT = 26;
export const PIXEL_PET_FOOT_ROW = 24;

export type PixelPetPose = 'sit_idle' | 'walk' | 'vocalize' | 'sleep';

export interface PixelPetPalette {
  outline: string;
  fur: string;
  furLight: string;
  furShade: string;
  accent: string;
  earInner: string;
  eye: string;
  eyeShine: string;
  nose: string;
  mouth: string;
  collar: string;
  bell: string;
  zzz: string;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(
  hex: string,
  fallback: [number, number, number],
): [number, number, number] {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return fallback;
  const num = parseInt(m[1]!, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

function shadeHex(hex: string, factor: number, lift = 0): string {
  const [r, g, b] = parseHex(hex, [200, 185, 170]);
  return toHex(r * factor + lift, g * factor + lift, b * factor + lift);
}

function ensureReadableFur(hex: string, minLuma = 64): string {
  const [r, g, b] = parseHex(hex, [200, 185, 170]);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma >= minLuma) return toHex(r, g, b);
  const delta = minLuma - luma;
  return toHex(r + delta * 0.92, g + delta * 0.95, b + delta * 1.1);
}

export function resolvePixelPetPalette(
  petId: string,
  coatId: PetCoatId = 'cream_calico',
): PixelPetPalette {
  const isShiba = petId === 'pet_shiba';
  const variant = getPetCoatVariant(coatId);
  const rawFur = isShiba
    ? coatId === 'cream_calico'
      ? '#D68E4C'
      : variant.primaryColor
    : variant.primaryColor;
  const rawAccent = isShiba
    ? coatId === 'cream_calico'
      ? '#FAF3E6'
      : variant.accentColor
    : variant.accentColor;

  const fur = ensureReadableFur(rawFur, 64);
  const accent = ensureReadableFur(rawAccent, 72);

  return {
    outline: '#1B1514',
    fur,
    furLight: shadeHex(fur, 1.12, 12),
    furShade: shadeHex(fur, 0.78, -4),
    accent,
    earInner: '#EFA4A6',
    eye: '#1C1616',
    eyeShine: '#FFFFFF',
    nose: isShiba ? '#26201F' : '#E58A94',
    mouth: '#D96B77',
    collar: isShiba ? '#C84B31' : '#58816C',
    bell: '#F5C94C',
    zzz: '#D9ECFF',
  };
}

/**
 * Maps pet yaw (forward = [sin(rotY), cos(rotY)]) to left/right screen facing
 * against the locked 2D isometric camera at azimuth +45deg (+1, +1).
 */
export function resolvePixelPetFacingRight(rotationY: number): boolean {
  const fwdX = Math.sin(rotationY);
  const fwdZ = Math.cos(rotationY);
  // Screen-right axis for camera at (+1, +1) is (+1, -1)
  return fwdX - fwdZ >= 0;
}

export interface DrawPixelPetOptions {
  petId: string;
  palette: PixelPetPalette;
  pose: PixelPetPose;
  facingRight: boolean;
  frame: number;
  blink: boolean;
}

/**
 * Hand-crafted 28x26 PewDiePie's Tuber Simulator-grade pixel pet sprite (cat & Shiba Inu).
 * Canonical drawing faces LEFT; mirrored cleanly when facingRight is true.
 */
export function drawPixelPetFrame(
  ctx: CanvasRenderingContext2D,
  opts: DrawPixelPetOptions,
): void {
  const { petId, palette: p, pose, facingRight, frame, blink } = opts;
  ctx.clearRect(0, 0, PIXEL_PET_WIDTH, PIXEL_PET_HEIGHT);
  if ('imageSmoothingEnabled' in ctx) {
    ctx.imageSmoothingEnabled = false;
  }

  const isShiba = petId === 'pet_shiba';
  const step = ((frame % 4) + 4) % 4;

  const px = (x: number, y: number, color: string) => {
    const yy = Math.round(y);
    if (yy < 0 || yy >= PIXEL_PET_HEIGHT) return;
    const xx = facingRight ? PIXEL_PET_WIDTH - 1 - Math.round(x) : Math.round(x);
    if (xx < 0 || xx >= PIXEL_PET_WIDTH) return;
    ctx.fillStyle = color;
    ctx.fillRect(xx, yy, 1, 1);
  };

  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        px(x + dx, y + dy, color);
      }
    }
  };

  // --- Curled-up Cozy Sleeping Loaf (PTS sleeping cat/pup with floating z Z) ---
  if (pose === 'sleep') {
    const breath = step === 2 ? -1 : 0;
    const by = 15 + breath;

    // Rounded sleeping loaf body (rows 15..24)
    rect(7, by, 14, 1, p.outline);
    rect(5, by + 1, 18, 1, p.outline);
    rect(4, by + 2, 20, 6, p.outline);
    rect(5, by + 8, 18, 1, p.outline);
    rect(7, by + 9, 14, 1, p.outline);

    rect(7, by + 1, 14, 1, p.furLight);
    rect(5, by + 2, 18, 6, p.fur);
    rect(6, by + 2, 9, 2, p.furLight);
    rect(16, by + 3, 7, 5, p.furShade);
    rect(6, by + 7, 16, 1, p.furShade);
    rect(7, by + 8, 14, 1, p.furShade);

    // Curled tail tucked cleanly along front
    rect(13, by + 5, 8, 3, p.outline);
    rect(14, by + 6, 6, 1, p.accent);

    // Tucked head on left side with ears & closed sleepy eyes
    rect(6, by - 2, 3, 3, p.outline);
    px(7, by - 1, p.earInner);
    rect(11, by - 2, 3, 3, p.outline);
    px(12, by - 1, p.earInner);

    rect(6, by + 2, 7, 5, p.furLight);
    if (isShiba) {
      rect(6, by + 4, 6, 3, p.accent);
    }
    rect(7, by + 4, 2, 1, p.outline); // closed left eye
    rect(10, by + 4, 2, 1, p.outline); // closed right eye
    px(9, by + 5, p.nose);

    // Floating pixel "z Z" animation
    const zShift = step % 2;
    const zx = 12;
    const zy = 6 - zShift;
    rect(zx, zy, 3, 1, p.zzz);
    px(zx + 1, zy + 1, p.zzz);
    rect(zx, zy + 2, 3, 1, p.zzz);
    if (step >= 1) {
      const z2x = 16;
      const z2y = 2 - (step === 3 ? 1 : 0);
      rect(z2x, z2y, 4, 1, p.zzz);
      px(z2x + 2, z2y + 1, p.zzz);
      px(z2x + 1, z2y + 2, p.zzz);
      rect(z2x, z2y + 3, 4, 1, p.zzz);
    }
    return;
  }

  // --- Walking Trot Pose (4-frame animated legs + swishing tail) ---
  if (pose === 'walk') {
    const hop = step === 1 || step === 3 ? -1 : 0;
    const hy = 7 + hop;
    const by = 13 + hop;

    // Swishing tail on right
    const tailLift = step % 2 === 0 ? -1 : 0;
    if (isShiba) {
      // Curly Shiba tail
      rect(20, by - 3 + tailLift, 4, 5, p.outline);
      rect(21, by - 2 + tailLift, 2, 3, p.accent);
      px(22, by - 1 + tailLift, p.fur);
    } else {
      rect(21, by - 4 + tailLift, 3, 6, p.outline);
      rect(22, by - 3 + tailLift, 1, 4, p.fur);
      px(22, by - 3 + tailLift, p.accent);
    }

    // Trotting torso (x = 9..21, rows 13..20)
    rect(10, by, 11, 1, p.outline);
    rect(9, by + 1, 13, 6, p.outline);
    rect(10, by + 7, 11, 1, p.outline);
    rect(10, by + 1, 11, 6, p.fur);
    rect(10, by + 1, 6, 2, p.furLight);
    rect(16, by + 3, 5, 4, p.furShade);
    rect(10, by + 5, 5, 2, p.accent);

    // Collar + bell
    rect(9, by + 2, 4, 1, p.collar);
    px(10, by + 3, p.bell);

    // 4-frame alternating walking paws grounded at y = 24
    const frontShift = step === 1 ? -1 : step === 3 ? 1 : 0;
    const backShift = -frontShift;
    rect(9 + frontShift, 20, 3, 5, p.outline);
    rect(10 + frontShift, 20, 1, 3, p.fur);
    px(10 + frontShift, 23, p.accent);

    rect(13 + backShift, 20, 3, 5, p.outline);
    rect(14 + backShift, 20, 1, 3, p.furShade);
    px(14 + backShift, 23, p.accent);

    rect(17 + frontShift, 20, 3, 5, p.outline);
    rect(18 + frontShift, 20, 1, 3, p.furShade);
    px(18 + frontShift, 23, p.accent);

    // Cute head on left (x = 4..14, y = hy..hy+9)
    drawPetHead(px, rect, 4, hy, p, isShiba, blink, false);
    return;
  }

  // --- Sitting Idle or Meowing/Barking Pose ---
  const isVocal = pose === 'vocalize';
  const bob = isVocal ? (step % 2 === 0 ? -1 : 0) : step === 2 ? -1 : 0;
  const hy = 6 + bob;
  const by = 14 + bob;

  // Tail flicking on trailing right side
  const tailWag = isVocal ? (step % 2 === 0 ? -2 : 0) : step === 1 ? -1 : 0;
  if (isShiba) {
    rect(19, by + 1 + tailWag, 5, 5, p.outline);
    rect(20, by + 2 + tailWag, 3, 3, p.accent);
    px(21, by + 3 + tailWag, p.fur);
  } else {
    rect(20, by - 2 + tailWag, 3, 8, p.outline);
    rect(21, by - 1 + tailWag, 1, 6, p.fur);
    px(21, by - 1 + tailWag, p.accent);
    px(22, by - 2 + tailWag, p.outline);
  }

  // Cozy sitting body (x = 8..20, rows 14..24)
  rect(9, by, 10, 1, p.outline);
  rect(8, by + 1, 12, 8, p.outline);
  rect(9, by + 1, 10, 8, p.fur);
  rect(9, by + 1, 5, 3, p.furLight);
  rect(15, by + 2, 4, 7, p.furShade);
  // Fluffy chest ruff
  rect(9, by + 2, 5, 5, p.accent);
  // Collar + gold bell
  rect(9, by + 1, 6, 1, p.collar);
  px(11, by + 2, p.bell);

  // Seated front paws grounded neatly at y = 24
  rect(7, 21, 5, 4, p.outline);
  rect(8, 22, 3, 2, p.accent);
  rect(12, 21, 5, 4, p.outline);
  rect(13, 22, 3, 2, p.accent);
  rect(16, 21, 4, 4, p.outline);
  rect(17, 22, 2, 2, p.furShade);

  // Head perched above chest
  drawPetHead(px, rect, 6, hy, p, isShiba, blink && !isVocal, isVocal);
}

function drawPetHead(
  px: (x: number, y: number, color: string) => void,
  rect: (x: number, y: number, w: number, h: number, color: string) => void,
  hx: number,
  hy: number,
  p: PixelPetPalette,
  isShiba: boolean,
  blink: boolean,
  openMouth: boolean,
): void {
  // Pointed ears
  rect(hx + 1, hy - 2, 3, 3, p.outline);
  px(hx + 2, hy - 1, p.earInner);
  rect(hx + 7, hy - 2, 3, 3, p.outline);
  px(hx + 8, hy - 1, p.earInner);

  // Rounded 11x9 head
  rect(hx + 1, hy, 9, 1, p.outline);
  rect(hx, hy + 1, 11, 7, p.outline);
  rect(hx + 1, hy + 8, 9, 1, p.outline);

  rect(hx + 1, hy + 1, 9, 7, p.fur);
  rect(hx + 2, hy + 1, 5, 2, p.furLight);
  rect(hx + 8, hy + 2, 2, 6, p.furShade);

  // Shiba cream cheeks & eyebrow dots, or cozy cat muzzle patch
  if (isShiba) {
    rect(hx + 1, hy + 5, 7, 3, p.accent);
    px(hx + 2, hy + 2, p.accent);
    px(hx + 6, hy + 2, p.accent);
  } else {
    rect(hx + 2, hy + 5, 5, 3, p.accent);
  }

  // Expressive pixel eyes
  if (blink) {
    rect(hx + 2, hy + 4, 2, 1, p.outline);
    rect(hx + 6, hy + 4, 2, 1, p.outline);
  } else {
    rect(hx + 2, hy + 3, 2, 2, p.eye);
    px(hx + 3, hy + 3, p.eyeShine);
    rect(hx + 6, hy + 3, 2, 2, p.eye);
    px(hx + 7, hy + 3, p.eyeShine);
  }

  // Cute pink/black nose + open meowing/barking mouth
  px(hx + 4, hy + 5, p.nose);
  if (openMouth) {
    rect(hx + 3, hy + 6, 3, 2, p.outline);
    px(hx + 4, hy + 6, p.mouth);
    px(hx + 4, hy + 7, p.mouth);
  } else {
    px(hx + 3, hy + 6, p.outline);
    px(hx + 5, hy + 6, p.outline);
  }
}
