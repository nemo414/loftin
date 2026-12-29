import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 22;
export const PIXEL_SPRITE_HEIGHT = 28;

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
  hairShade: string;
  sweater: string;
  sweaterLight: string;
  sweaterShade: string;
  collar: string;
  pants: string;
  pantsShade: string;
  shoes: string;
  shoeSole: string;
  eye: string;
  eyeWhite: string;
  eyeShine: string;
  mouth: string;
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
  const sweater = ensureReadableColor(rawSweater, 66);
  const sweaterLight = adjustColor(sweater, 1.16, 16);
  const sweaterShade = adjustColor(sweater, 0.74);

  const hairOpt = HAIR_SHADES.find(
    (h) => h.value.toUpperCase() === style.hairTint.toUpperCase(),
  );
  const rawHair = hairOpt ? hairOpt.preview : '#343038';
  const hair = ensureReadableColor(rawHair, 52);
  const hairHighlight = adjustColor(hair, 1.28, 26);
  const hairShade = adjustColor(hair, 0.72);

  const hatOpt = HAT_OPTIONS.find((h) => h.id === style.hatId) ?? HAT_OPTIONS[0]!;
  const neckOpt = NECK_OPTIONS.find((n) => n.id === style.neckId) ?? NECK_OPTIONS[0]!;
  const blushSpec = getBlushSpec(style.blushStyle);

  const eye =
    style.eyeColor && style.eyeColor !== 'default'
      ? ensureReadableColor(style.eyeColor, 34)
      : '#261A16';

  const rawGlasses = (style.glassesColor || '').trim();
  const [gr, gg, gb] = parseHex(rawGlasses, [27, 29, 36]);
  const glassesLuma = 0.2126 * gr + 0.7152 * gg + 0.0722 * gb;
  const glasses =
    !rawGlasses || glassesLuma < 80
      ? '#1B1D24'
      : ensureReadableColor(rawGlasses, 40);

  return {
    outline: '#141010',
    skin: '#FFCEA0',
    skinShade: '#E29E70',
    hair,
    hairHighlight,
    hairShade,
    sweater,
    sweaterLight,
    sweaterShade,
    collar: '#ECE8E1',
    pants: '#584E48',
    pantsShade: '#403733',
    shoes: '#ECE7DF',
    shoeSole: '#ABA298',
    eye,
    eyeWhite: '#FAF8F5',
    eyeShine: '#FFFFFF',
    mouth: '#4A2B21',
    blush: blushSpec.color,
    glasses,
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

  const hy = 5 + bob;
  const by = 17 + bob;

  // --- Rounded 3/4 Chibi Head Silhouette (canonical facing left, Tuber Simulator style) ---
  rect(8, hy, 7, 1, p.outline);
  rect(6, hy + 1, 11, 1, p.outline);
  rect(5, hy + 2, 13, 2, p.outline);
  rect(4, hy + 4, 14, 5, p.outline);
  rect(5, hy + 9, 13, 2, p.outline);
  rect(6, hy + 11, 10, 1, p.outline);
  rect(8, hy + 12, 6, 1, p.outline);

  if (isFront) {
    // Full rounded hair mass
    rect(8, hy + 1, 7, 1, p.hair);
    rect(6, hy + 2, 10, 2, p.hair);
    rect(5, hy + 4, 12, 5, p.hair);
    rect(6, hy + 9, 10, 2, p.hair);
    rect(14, hy + 4, 3, 6, p.hairShade);
    // Subtle 3px crown gloss accent (never a thick bar across forehead)
    px(8, hy + 2, p.hairHighlight);
    px(9, hy + 2, p.hairHighlight);
    px(11, hy + 3, p.hairHighlight);

    // Warm golden-peach 3/4 face shifted slightly left
    rect(6, hy + 5, 7, 6, p.skin);
    rect(5, hy + 6, 9, 4, p.skin);
    rect(7, hy + 10, 6, 2, p.skin);
    rect(8, hy + 11, 5, 1, p.skin);
    // Trailing cheek / chin shade
    px(13, hy + 9, p.skinShade);
    rect(8, hy + 11, 5, 1, p.skinShade);

    // Tiny ear peeking on trailing side
    px(15, hy + 7, p.outline);
    px(14, hy + 7, p.skin);
    px(14, hy + 8, p.skinShade);

    // Sweeping diagonal side bangs framing forehead
    rect(5, hy + 3, 10, 2, p.hair);
    px(5, hy + 5, p.hair);
    px(12, hy + 5, p.hair);
    px(13, hy + 5, p.hair);
    px(13, hy + 6, p.hair);

    // Thin eyebrows
    px(6, hy + 4, p.hairShade);
    px(7, hy + 4, p.hairShade);
    px(10, hy + 4, p.hairShade);
    px(11, hy + 4, p.hairShade);

    // Crisp 2x2 expressive eyes (dark pupil + white sclera) or cozy blink
    if (blink) {
      rect(6, hy + 6, 2, 1, p.outline);
      rect(10, hy + 6, 2, 1, p.outline);
    } else {
      px(6, hy + 5, p.eye);
      px(7, hy + 5, p.eyeWhite);
      px(6, hy + 6, p.eye);
      px(7, hy + 6, p.eye);
      px(10, hy + 5, p.eye);
      px(11, hy + 5, p.eyeWhite);
      px(10, hy + 6, p.eye);
      px(11, hy + 6, p.eye);
    }

    // Soft blush pixels on cheeks
    if (style.blushStyle !== 'none') {
      px(5, hy + 8, p.blush);
      px(12, hy + 8, p.blush);
    }

    // Clear readable warm smile (Tuber 3/4 smirk/smile)
    px(7, hy + 9, p.mouth);
    px(8, hy + 9, p.mouth);
    px(9, hy + 9, p.mouth);
    px(10, hy + 8, p.mouth);

    // Sleek 1px thin glasses frames hugging the 2x2 eyes + bridge
    if (style.glassesEnabled) {
      rect(6, hy + 4, 2, 1, p.glasses);
      rect(6, hy + 7, 2, 1, p.glasses);
      px(5, hy + 5, p.glasses);
      px(5, hy + 6, p.glasses);
      px(8, hy + 5, p.glasses);
      px(8, hy + 6, p.glasses);
      px(9, hy + 5, p.glasses);
      rect(10, hy + 4, 2, 1, p.glasses);
      rect(10, hy + 7, 2, 1, p.glasses);
      px(9, hy + 6, p.glasses);
      px(12, hy + 5, p.glasses);
      px(12, hy + 6, p.glasses);
      px(13, hy + 6, p.glasses);
    }
  } else {
    // Crisp back 3/4 view with rounded hair volume, glossy sheen arc & side ear peek
    rect(8, hy + 1, 7, 1, p.hair);
    rect(6, hy + 2, 10, 2, p.hair);
    rect(5, hy + 4, 12, 5, p.hair);
    rect(6, hy + 9, 10, 2, p.hair);
    rect(8, hy + 11, 6, 1, p.hairShade);
    rect(13, hy + 5, 4, 5, p.hairShade);
    // Subtle curved top sheen
    px(8, hy + 2, p.hairHighlight);
    px(9, hy + 2, p.hairHighlight);
    px(10, hy + 2, p.hairHighlight);
    px(12, hy + 3, p.hairHighlight);
    // Side ear/cheek peek on turned (left) side
    px(5, hy + 7, p.skin);
    px(5, hy + 8, p.skinShade);
  }

  // --- Headwear (optional, crisp 22x28 crown-aligned shapes) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(7, hy, 9, 2, p.outline);
      rect(8, hy, 7, 1, p.hatMain);
      rect(7, hy - 3, 3, 3, p.outline);
      px(8, hy - 2, p.hatAccent);
      px(8, hy - 1, p.hatMain);
      rect(12, hy - 3, 3, 3, p.outline);
      px(13, hy - 2, p.hatAccent);
      px(13, hy - 1, p.hatMain);
      break;
    case 'witch_hat':
      rect(4, hy + 1, 14, 1, p.outline);
      rect(5, hy + 1, 12, 1, p.hatMain);
      rect(7, hy - 1, 8, 2, p.hatMain);
      rect(9, hy - 3, 5, 2, p.hatMain);
      px(11, hy - 4, p.hatMain);
      rect(7, hy, 8, 1, p.hatAccent);
      break;
    case 'beret':
      rect(6, hy - 1, 11, 2, p.outline);
      rect(7, hy - 1, 9, 2, p.hatMain);
      px(12, hy - 2, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(5, hy + 1, 12, 1, p.hatMain);
      rect(7, hy - 1, 8, 2, p.hatMain);
      rect(7, hy, 8, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(7, hy - 2, 2, 2, p.outline);
      px(7, hy - 1, p.hatAccent);
      rect(13, hy - 2, 2, 2, p.outline);
      px(14, hy - 1, p.hatAccent);
      rect(8, hy, 6, 1, p.hatMain);
      break;
    case 'headphones':
      rect(6, hy, 10, 1, p.hatMain);
      rect(4, hy + 5, 2, 4, p.outline);
      px(4, hy + 6, p.hatAccent);
      px(4, hy + 7, p.hatAccent);
      rect(16, hy + 5, 2, 4, p.outline);
      px(17, hy + 6, p.hatAccent);
      px(17, hy + 7, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(8, hy - 1, 2, 2, p.hatMain);
      rect(12, hy - 1, 2, 2, p.hatMain);
      rect(10, hy, 2, 1, p.hatAccent);
      break;
    case 'crown':
      rect(7, hy - 2, 8, 3, p.outline);
      rect(8, hy - 1, 6, 2, p.hatMain);
      px(8, hy - 2, p.hatMain);
      px(11, hy - 2, p.hatMain);
      px(13, hy - 2, p.hatMain);
      px(11, hy - 1, p.hatAccent);
      break;
    case 'none':
      break;
  }

  // --- Neck (compact, shaded) ---
  rect(9, hy + 12, 3, 1, p.skinShade);

  // --- Natural Rounded 3/4 Torso & Sweater (no giant white bib!) ---
  rect(7, by, 8, 1, p.outline);
  rect(6, by + 1, 10, 5, p.outline);
  rect(7, by + 1, 8, 4, p.sweater);
  rect(7, by + 1, 3, 3, p.sweaterLight);
  rect(13, by + 1, 2, 4, p.sweaterShade);
  rect(7, by + 5, 8, 1, p.sweaterShade);

  if (isFront) {
    // Tiny subtle neckline hint
    px(10, by + 1, p.collar);
    px(11, by + 1, p.collar);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(10, by + 2, 2, 3, p.neckMain);
      px(10, by + 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(8, by + 1, 5, 1, p.neckMain);
      px(10, by + 1, p.neckAccent);
    } else {
      rect(8, by + 1, 6, 1, p.neckMain);
      rect(9, by + 2, 2, 2, p.neckMain);
      px(10, by + 2, p.neckAccent);
    }
  }

  // --- Expressive Arms & Pose Animation ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Left arm extended forward-left typing on desk
    rect(3, by + 2 + typeA, 4, 3, p.outline);
    rect(4, by + 3 + typeA, 2, 1, p.sweaterLight);
    px(3, by + 3 + typeA, p.skin);
    // Right arm tucked gently forward
    rect(15, by + 2 + typeB, 3, 3, p.outline);
    px(16, by + 3 + typeB, p.sweaterShade);
    px(17, by + 3 + typeB, p.skinShade);
  } else if (isCelebrate) {
    rect(3, by - 3, 3, 6, p.outline);
    rect(4, by - 1, 1, 3, p.sweaterLight);
    px(4, by - 2, p.skin);
    rect(16, by - 3, 3, 6, p.outline);
    rect(17, by - 1, 1, 3, p.sweaterShade);
    px(17, by - 2, p.skin);
    const sy = step % 2 === 0 ? 0 : 1;
    px(2, hy - sy, '#FFE066');
    px(3, hy - 1 - sy, '#FFE066');
    px(19, hy - 2 + sy, '#FFE066');
    px(18, hy - 1 + sy, '#FFE066');
  } else {
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    // Relaxed arms resting cleanly at sides / pockets
    rect(4, by + 1 + swing, 3, 5, p.outline);
    rect(5, by + 2 + swing, 1, 3, p.sweaterLight);
    px(5, by + 5 + swing, p.skin);
    rect(15, by + 1 - swing, 3, 5, p.outline);
    rect(16, by + 2 - swing, 1, 3, p.sweaterShade);
    px(16, by + 5 - swing, p.skinShade);
  }

  // --- Seated Knees or Standing Legs + Crisp Sneakers ---
  const ly = 23 + bob;
  if (isSit) {
    rect(6, ly, 10, 3, p.outline);
    rect(7, ly, 3, 2, p.pants);
    rect(12, ly, 3, 2, p.pantsShade);
    rect(6, ly + 2, 4, 2, p.outline);
    rect(7, ly + 2, 2, 1, p.shoes);
    rect(12, ly + 2, 4, 2, p.outline);
    rect(13, ly + 2, 2, 1, p.shoes);
  } else {
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    rect(7, ly + leftLift, 3, 4, p.outline);
    rect(8, ly + leftLift, 1, 2, p.pants);
    rect(6, ly + 3 + leftLift, 4, 2, p.outline);
    rect(7, ly + 3 + leftLift, 2, 1, p.shoes);

    rect(12, ly + rightLift, 3, 4, p.outline);
    rect(13, ly + rightLift, 1, 2, p.pantsShade);
    rect(12, ly + 3 + rightLift, 4, 2, p.outline);
    rect(13, ly + 3 + rightLift, 2, 1, p.shoes);
  }
}
