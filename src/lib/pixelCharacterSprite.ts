import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 18;
export const PIXEL_SPRITE_HEIGHT = 24;

export type PixelSpriteFacing =
  | 'frontLeft'
  | 'frontRight'
  | 'backLeft'
  | 'backRight';

export type PixelSpritePose =
  | 'sit_idle'
  | 'sit_typing'
  | 'stand_idle'
  | 'walk'
  | 'celebrate';

export interface PixelSpritePalette {
  outline: string;
  skin: string;
  skinShade: string;
  hair: string;
  hairHighlight: string;
  sweater: string;
  sweaterShade: string;
  collar: string;
  pants: string;
  shoes: string;
  eye: string;
  eyeShine: string;
  blush: string;
  glasses: string;
  hatMain: string;
  hatAccent: string;
  neckMain: string;
  neckAccent: string;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string, fallback: [number, number, number]): [number, number, number] {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return fallback;
  const num = parseInt(m[1]!, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const rh = clampByte(r).toString(16).padStart(2, '0');
  const gh = clampByte(g).toString(16).padStart(2, '0');
  const bh = clampByte(b).toString(16).padStart(2, '0');
  return `#${rh}${gh}${bh}`.toUpperCase();
}

function adjustColor(hex: string, factor: number, lift = 0): string {
  const [r, g, b] = parseHex(hex, [140, 130, 125]);
  return toHex(r * factor + lift, g * factor + lift, b * factor + lift);
}

function ensureReadableColor(hex: string, minLuma: number): string {
  const [r, g, b] = parseHex(hex, [90, 94, 110]);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma >= minLuma) return toHex(r, g, b);
  const boost = minLuma - luma;
  return toHex(r + boost * 0.92, g + boost * 0.95, b + boost * 1.12);
}

/**
 * Maps Loftin's character rotationY (forward = [-cos(rotY), +sin(rotY)])
 * against the locked 2D isometric camera at azimuth +45deg (+1, +1).
 */
export function resolvePixelSpriteFacing(rotationY: number): PixelSpriteFacing {
  const fwdX = -Math.cos(rotationY);
  const fwdZ = Math.sin(rotationY);
  const facingCamera = fwdX + fwdZ > 0.001;
  const facingRight = fwdX - fwdZ >= -0.001;
  if (facingCamera) {
    return facingRight ? 'frontRight' : 'frontLeft';
  }
  return facingRight ? 'backRight' : 'backLeft';
}

export function resolvePixelSpritePalette(
  style: CharacterStyle,
): PixelSpritePalette {
  const outfitOpt = OUTFIT_TONES.find(
    (o) => o.value.toUpperCase() === style.sweaterTint.toUpperCase(),
  );
  const rawSweater = outfitOpt
    ? outfitOpt.preview
    : style.sweaterTint === '#FFFFFF'
      ? '#D9CFC3'
      : style.sweaterTint;
  const sweater = ensureReadableColor(rawSweater, 74);
  const sweaterShade = adjustColor(sweater, 0.78);

  const hairOpt = HAIR_SHADES.find(
    (h) => h.value.toUpperCase() === style.hairTint.toUpperCase(),
  );
  const rawHair = hairOpt ? hairOpt.preview : '#3A353D';
  const hair = ensureReadableColor(rawHair, 58);
  const hairHighlight = adjustColor(hair, 1.25, 28);

  const hatOpt = HAT_OPTIONS.find((h) => h.id === style.hatId) ?? HAT_OPTIONS[0]!;
  const neckOpt = NECK_OPTIONS.find((n) => n.id === style.neckId) ?? NECK_OPTIONS[0]!;
  const blushSpec = getBlushSpec(style.blushStyle);

  const eye =
    style.eyeColor && style.eyeColor !== 'default'
      ? ensureReadableColor(style.eyeColor, 42)
      : '#2E2321';

  return {
    outline: '#1B1514',
    skin: '#F6D0B1',
    skinShade: '#E0AE8D',
    hair,
    hairHighlight,
    sweater,
    sweaterShade,
    collar: '#EFECE6',
    pants: '#584E49',
    shoes: '#E8E3DC',
    eye,
    eyeShine: '#FFFFFF',
    blush: blushSpec.color,
    glasses: ensureReadableColor(style.glassesColor || '#8C5B3E', 64),
    hatMain: ensureReadableColor(hatOpt.color, 64),
    hatAccent: ensureReadableColor(hatOpt.accent, 64),
    neckMain: ensureReadableColor(neckOpt.color, 60),
    neckAccent: ensureReadableColor(neckOpt.accent, 64),
  };
}

export interface DrawPixelCharacterOptions {
  palette: PixelSpritePalette;
  style: CharacterStyle;
  facing: PixelSpriteFacing;
  pose: PixelSpritePose;
  frame: number;
  blink: boolean;
}

export function drawPixelCharacterFrame(
  ctx: CanvasRenderingContext2D,
  opts: DrawPixelCharacterOptions,
): void {
  const { palette: p, style, facing, pose, frame, blink } = opts;
  ctx.clearRect(0, 0, PIXEL_SPRITE_WIDTH, PIXEL_SPRITE_HEIGHT);
  if ('imageSmoothingEnabled' in ctx) {
    ctx.imageSmoothingEnabled = false;
  }

  const isFront = facing === 'frontLeft' || facing === 'frontRight';
  const isRight = facing === 'frontRight' || facing === 'backRight';
  const step = ((frame % 4) + 4) % 4;
  const isWalk = pose === 'walk';
  const isSit = pose === 'sit_idle' || pose === 'sit_typing';
  const isCelebrate = pose === 'celebrate';
  const bob = isWalk
    ? step === 1 || step === 3
      ? -1
      : 0
    : pose === 'sit_idle' || pose === 'stand_idle'
      ? step === 2
        ? -1
        : 0
      : isCelebrate
        ? step % 2 === 0
          ? -1
          : 0
        : 0;

  const px = (x: number, y: number, color: string) => {
    const yy = Math.round(y);
    if (yy < 0 || yy >= PIXEL_SPRITE_HEIGHT) return;
    const xx = isRight ? PIXEL_SPRITE_WIDTH - 1 - Math.round(x) : Math.round(x);
    if (xx < 0 || xx >= PIXEL_SPRITE_WIDTH) return;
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

  const hy = 3 + bob;
  const by = 11 + bob;

  // --- Hair & Head Outline (canonical facing left) ---
  rect(4, hy, 10, 1, p.outline);
  rect(3, hy + 1, 12, 6, p.outline);
  rect(4, hy + 7, 10, 1, p.outline);

  if (isFront) {
    // Rounded chibi hair volume & bright top sheen
    rect(4, hy + 1, 10, 2, p.hair);
    rect(5, hy + 1, 6, 1, p.hairHighlight);
    rect(4, hy + 3, 2, 4, p.hair);
    rect(12, hy + 3, 2, 4, p.hair);
    // Warm face interior
    rect(5, hy + 3, 7, 4, p.skin);
    rect(6, hy + 6, 5, 1, p.skin);
    // Side fringe bangs for cozy silhouette
    px(5, hy + 3, p.hair);
    px(9, hy + 3, p.hair);
    px(11, hy + 3, p.hair);
    // Chin subtle shade on trailing cheek
    px(11, hy + 6, p.skinShade);

    // Expressive eyes (or cozy blink line)
    if (blink) {
      rect(6, hy + 5, 2, 1, p.outline);
      rect(9, hy + 5, 2, 1, p.outline);
    } else {
      px(6, hy + 4, p.eye);
      px(6, hy + 5, p.eye);
      px(7, hy + 4, p.eyeShine);
      px(9, hy + 4, p.eye);
      px(9, hy + 5, p.eye);
      px(10, hy + 4, p.eyeShine);
    }

    // Cheek blush
    if (style.blushStyle !== 'none') {
      px(5, hy + 5, p.blush);
      px(11, hy + 5, p.blush);
    }

    // Glasses rim across eyes
    if (style.glassesEnabled) {
      rect(5, hy + 4, 3, 1, p.glasses);
      px(8, hy + 4, p.glasses);
      rect(9, hy + 4, 3, 1, p.glasses);
      px(5, hy + 5, p.glasses);
      px(7, hy + 5, p.glasses);
      px(9, hy + 5, p.glasses);
      px(11, hy + 5, p.glasses);
    }
  } else {
    // Crisp back 3/4 view with bright hair highlight arc & tiny side ear peek
    rect(4, hy + 1, 10, 6, p.hair);
    rect(5, hy + 1, 7, 1, p.hairHighlight);
    rect(6, hy + 2, 5, 1, p.hairHighlight);
    // Tiny cheek/ear peek on the turned (left) side so facing reads unmistakably
    px(4, hy + 4, p.skin);
    px(4, hy + 5, p.skinShade);
    // Lower nape shadow
    rect(5, hy + 6, 8, 1, adjustColor(p.hair, 0.78));
  }

  // --- Headwear (optional) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(4, hy, 10, 2, p.hatMain);
      rect(5, hy - 2, 2, 2, p.hatMain);
      rect(10, hy - 2, 2, 2, p.hatMain);
      px(6, hy - 1, p.hatAccent);
      px(11, hy - 1, p.hatAccent);
      break;
    case 'witch_hat':
      rect(2, hy + 1, 14, 1, p.outline);
      rect(3, hy + 1, 12, 1, p.hatMain);
      rect(5, hy - 1, 8, 2, p.hatMain);
      rect(7, hy - 3, 4, 2, p.hatMain);
      rect(5, hy, 8, 1, p.hatAccent);
      break;
    case 'beret':
      rect(4, hy - 1, 10, 2, p.hatMain);
      rect(5, hy - 2, 7, 1, p.hatMain);
      px(9, hy - 3, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(3, hy + 1, 12, 1, p.hatMain);
      rect(5, hy - 1, 8, 2, p.hatMain);
      rect(5, hy, 8, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(4, hy - 2, 2, 2, p.hatMain);
      rect(12, hy - 2, 2, 2, p.hatMain);
      px(5, hy - 1, p.hatAccent);
      px(12, hy - 1, p.hatAccent);
      rect(5, hy, 8, 1, p.hatMain);
      break;
    case 'headphones':
      rect(4, hy - 1, 10, 1, p.hatMain);
      rect(3, hy + 3, 2, 3, p.hatMain);
      px(3, hy + 4, p.hatAccent);
      rect(13, hy + 3, 2, 3, p.hatMain);
      px(14, hy + 4, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(6, hy - 1, 2, 2, p.hatMain);
      rect(10, hy - 1, 2, 2, p.hatMain);
      rect(8, hy, 2, 1, p.hatAccent);
      break;
    case 'crown':
      rect(5, hy - 1, 8, 2, p.hatMain);
      px(5, hy - 2, p.hatMain);
      px(9, hy - 2, p.hatMain);
      px(12, hy - 2, p.hatMain);
      px(9, hy, p.hatAccent);
      break;
    case 'none':
      break;
  }

  // --- Torso & Sweater ---
  rect(4, by, 10, 7, p.outline);
  rect(5, by, 8, 6, p.sweater);
  rect(5, by + 5, 8, 1, p.sweaterShade);
  rect(11, by + 1, 2, 4, p.sweaterShade);
  if (isFront) {
    rect(7, by, 4, 1, p.collar);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(8, by + 1, 2, 4, p.neckMain);
      px(8, by + 1, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(7, by + 1, 4, 1, p.neckMain);
      px(8, by + 1, p.neckAccent);
    } else {
      rect(6, by + 1, 6, 1, p.neckMain);
      rect(7, by + 2, 2, 2, p.neckMain);
      px(8, by + 2, p.neckAccent);
    }
  }

  // --- Arms ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Left arm extended forward-left typing on desk
    rect(2, by + 2 + typeA, 3, 3, p.outline);
    rect(3, by + 2 + typeA, 2, 2, p.sweater);
    px(2, by + 3 + typeA, p.skin);
    // Right arm typing slightly offset
    rect(12, by + 2 + typeB, 3, 3, p.outline);
    rect(12, by + 2 + typeB, 2, 2, p.sweaterShade);
    px(14, by + 3 + typeB, p.skin);
  } else if (isCelebrate) {
    // Both arms raised joyfully + alternating gold sparkles
    rect(2, by - 3, 3, 5, p.outline);
    rect(3, by - 2, 1, 3, p.sweater);
    px(3, by - 3, p.skin);
    rect(13, by - 3, 3, 5, p.outline);
    rect(14, by - 2, 1, 3, p.sweater);
    px(14, by - 3, p.skin);
    if (step % 2 === 0) {
      px(2, hy - 1, '#FFE066');
      px(15, hy - 2, '#FFE066');
    } else {
      px(3, hy - 3, '#FFE066');
      px(15, hy, '#FFE066');
    }
  } else {
    const armSwing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    // Relaxed arms resting at sides / pockets
    rect(3, by + 1 + armSwing, 2, 5, p.outline);
    rect(4, by + 1 + armSwing, 1, 3, p.sweater);
    px(4, by + 4 + armSwing, p.skin);
    rect(13, by + 1 - armSwing, 2, 5, p.outline);
    rect(13, by + 1 - armSwing, 1, 3, p.sweaterShade);
    px(13, by + 4 - armSwing, p.skin);
  }

  // --- Legs & Sneakers ---
  if (isSit) {
    const ly = 17 + bob;
    rect(4, ly, 10, 4, p.outline);
    rect(5, ly, 3, 2, p.pants);
    rect(10, ly, 3, 2, p.pants);
    rect(8, ly, 2, 1, adjustColor(p.pants, 0.8));
    // Compact seated sneakers
    rect(4, ly + 2, 4, 2, p.outline);
    rect(5, ly + 2, 2, 1, p.shoes);
    rect(10, ly + 2, 4, 2, p.outline);
    rect(11, ly + 2, 2, 1, p.shoes);
  } else {
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    const ly = 17 + bob;
    // Left leg + sneaker
    rect(5, ly + leftLift, 3, 5, p.outline);
    rect(6, ly + leftLift, 1, 3, p.pants);
    rect(5, ly + 4 + leftLift, 3, 2, p.outline);
    rect(5, ly + 4 + leftLift, 2, 1, p.shoes);
    // Right leg + sneaker
    rect(10, ly + rightLift, 3, 5, p.outline);
    rect(11, ly + rightLift, 1, 3, p.pants);
    rect(10, ly + 4 + rightLift, 3, 2, p.outline);
    rect(10, ly + 4 + rightLift, 2, 1, p.shoes);
  }
}
