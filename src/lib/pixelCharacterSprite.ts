import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 26;
export const PIXEL_SPRITE_HEIGHT = 36;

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
    mouth: '#6E3D2E',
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

  const hy = 6 + bob;
  const by = 17 + bob;

  // --- Balanced Rounded 11x11 Head (rows 6..16, x = 8..18 including 1px outline, canonical facing left) ---
  rect(10, hy, 7, 1, p.outline);
  rect(9, hy + 1, 9, 1, p.outline);
  rect(8, hy + 2, 11, 7, p.outline);
  rect(9, hy + 9, 9, 1, p.outline);
  rect(10, hy + 10, 7, 1, p.outline);

  if (isFront) {
    // Full rounded hair mass
    rect(10, hy + 1, 7, 1, p.hair);
    rect(9, hy + 2, 9, 7, p.hair);
    rect(10, hy + 9, 7, 1, p.hair);
    // Subtle right-side hair shading
    rect(16, hy + 2, 2, 7, p.hairShade);
    px(15, hy + 9, p.hairShade);
    // 2 subtle crown highlight pixels
    px(11, hy + 2, p.hairHighlight);
    px(13, hy + 2, p.hairHighlight);

    // Warm golden-peach 3/4 face shifted slightly left
    rect(9, hy + 4, 6, 5, p.skin);
    rect(15, hy + 5, 1, 3, p.skin);
    rect(10, hy + 9, 5, 1, p.skin);
    // Sweeping diagonal bangs framing forehead
    rect(9, hy + 3, 7, 1, p.hair);
    px(9, hy + 4, p.hair);
    px(14, hy + 4, p.hair);
    px(15, hy + 4, p.hair);
    px(15, hy + 5, p.hair);
    // Soft jaw / cheek shade
    px(15, hy + 8, p.skinShade);
    px(14, hy + 9, p.skinShade);
    rect(10, hy + 9, 2, 1, p.skinShade);

    // Tiny ear peeking on trailing right side
    px(17, hy + 6, p.skin);
    px(17, hy + 7, p.skinShade);

    // Delicate 1x2 dark eyes + 1px sclera accent (or calm blink line)
    if (blink) {
      rect(10, hy + 6, 2, 1, p.outline);
      rect(13, hy + 6, 2, 1, p.outline);
    } else {
      px(10, hy + 5, p.eye);
      px(10, hy + 6, p.eye);
      px(11, hy + 6, p.eyeWhite);
      px(13, hy + 5, p.eye);
      px(13, hy + 6, p.eye);
      px(14, hy + 6, p.eyeWhite);
    }

    // Soft 1px blush cheeks
    if (style.blushStyle !== 'none') {
      px(9, hy + 7, p.blush);
      px(15, hy + 7, p.blush);
    }

    // Subtle 2px warm smile (#6E3D2E)
    px(11, hy + 8, p.mouth);
    px(12, hy + 8, p.mouth);

    // Ultra-thin 1px glasses rims around (10..11, hy+5..6) and (13..14, hy+5..6) + bridge (12, hy+5)
    if (style.glassesEnabled) {
      rect(10, hy + 4, 2, 1, p.glasses);
      rect(13, hy + 4, 2, 1, p.glasses);
      rect(10, hy + 7, 2, 1, p.glasses);
      rect(13, hy + 7, 2, 1, p.glasses);
      px(9, hy + 5, p.glasses);
      px(9, hy + 6, p.glasses);
      px(12, hy + 5, p.glasses);
      px(15, hy + 5, p.glasses);
      px(15, hy + 6, p.glasses);
      px(16, hy + 5, p.glasses);
    }
  } else {
    // Rounded back 3/4 view with 3px sheen arc, shaded lower nape, and 1px ear/cheek peek
    rect(10, hy + 1, 7, 1, p.hair);
    rect(9, hy + 2, 9, 7, p.hair);
    rect(10, hy + 9, 7, 1, p.hairShade);
    rect(15, hy + 4, 3, 5, p.hairShade);
    // Shaded lower nape
    rect(10, hy + 8, 6, 1, p.hairShade);
    // 3px sheen arc
    px(11, hy + 2, p.hairHighlight);
    px(12, hy + 2, p.hairHighlight);
    px(13, hy + 2, p.hairHighlight);
    // 1px side cheek/ear peek on left
    px(9, hy + 6, p.skin);
    px(9, hy + 7, p.skinShade);
  }

  // --- Compact Proportional Headwear (rows 1..7, max 7-9px wide) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(9, hy, 9, 2, p.outline);
      rect(10, hy, 7, 1, p.hatMain);
      rect(9, hy - 3, 3, 3, p.outline);
      px(10, hy - 2, p.hatAccent);
      px(10, hy - 1, p.hatMain);
      rect(14, hy - 3, 3, 3, p.outline);
      px(15, hy - 2, p.hatAccent);
      px(15, hy - 1, p.hatMain);
      break;
    case 'witch_hat':
      rect(9, hy + 1, 9, 1, p.outline);
      rect(10, hy + 1, 7, 1, p.hatMain);
      rect(10, hy - 1, 7, 2, p.hatMain);
      rect(11, hy - 3, 5, 2, p.hatMain);
      px(13, hy - 4, p.hatMain);
      rect(10, hy, 7, 1, p.hatAccent);
      break;
    case 'beret':
      rect(9, hy - 1, 9, 2, p.outline);
      rect(10, hy - 1, 7, 2, p.hatMain);
      px(15, hy - 2, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(9, hy + 1, 9, 1, p.hatMain);
      rect(10, hy - 1, 7, 2, p.hatMain);
      rect(10, hy, 7, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(9, hy - 2, 2, 2, p.outline);
      px(10, hy - 1, p.hatAccent);
      rect(15, hy - 2, 2, 2, p.outline);
      px(15, hy - 1, p.hatAccent);
      rect(10, hy, 7, 1, p.hatMain);
      break;
    case 'headphones':
      rect(9, hy, 9, 1, p.hatMain);
      rect(7, hy + 5, 2, 3, p.outline);
      px(7, hy + 6, p.hatAccent);
      rect(18, hy + 5, 2, 3, p.outline);
      px(19, hy + 6, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(10, hy - 1, 2, 2, p.hatMain);
      rect(14, hy - 1, 2, 2, p.hatMain);
      rect(12, hy, 2, 1, p.hatAccent);
      break;
    case 'crown':
      // Compact 7px mini crown
      px(10, hy - 2, p.hatMain);
      px(13, hy - 2, p.hatMain);
      px(16, hy - 2, p.hatMain);
      rect(10, hy - 1, 7, 1, p.hatMain);
      px(11, hy - 1, p.hatAccent);
      px(13, hy - 1, p.hatAccent);
      px(15, hy - 1, p.hatAccent);
      rect(10, hy, 7, 1, p.outline);
      break;
    case 'none':
      break;
  }

  // --- Full Prominent 3/4 Torso & Sweater (rows 17..26, 12x10 including outline, x = 7..18) ---
  rect(8, by, 10, 1, p.outline);
  rect(11, by, 3, 1, p.skinShade);
  rect(7, by + 1, 12, 8, p.outline);
  rect(8, by + 1, 10, 7, p.sweater);
  rect(8, by + 1, 3, 6, p.sweaterLight);
  rect(16, by + 1, 2, 7, p.sweaterShade);
  rect(8, by + 8, 10, 1, p.sweaterShade);
  rect(8, by + 9, 10, 1, p.outline);

  if (isFront) {
    // Tiny 2px clean neckline hint (no giant white bib)
    px(11, by + 1, p.collar);
    px(12, by + 1, p.collar);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(12, by + 2, 2, 4, p.neckMain);
      px(12, by + 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(10, by + 1, 5, 1, p.neckMain);
      px(12, by + 1, p.neckAccent);
    } else {
      rect(9, by + 1, 7, 1, p.neckMain);
      rect(10, by + 2, 2, 3, p.neckMain);
      px(11, by + 2, p.neckAccent);
    }
  }

  // --- Natural Arms & Pose Animation ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Left forearm extended forward typing (x = 4..7, y = 21..23)
    rect(4, by + 4 + typeA, 4, 3, p.outline);
    rect(5, by + 5 + typeA, 2, 1, p.sweaterLight);
    px(4, by + 5 + typeA, p.skin);
    // Right forearm gently tucked forward
    rect(17, by + 4 + typeB, 3, 3, p.outline);
    px(18, by + 5 + typeB, p.sweaterShade);
    px(19, by + 5 + typeB, p.skinShade);
  } else if (isCelebrate) {
    rect(4, by - 3, 3, 6, p.outline);
    rect(5, by - 1, 1, 3, p.sweaterLight);
    px(5, by - 2, p.skin);
    rect(19, by - 3, 3, 6, p.outline);
    rect(20, by - 1, 1, 3, p.sweaterShade);
    px(20, by - 2, p.skin);
    const sy = step % 2 === 0 ? 0 : 1;
    px(2, hy - sy, '#FFE066');
    px(3, hy - 1 - sy, '#FFE066');
    px(22, hy - 2 + sy, '#FFE066');
    px(21, hy - 1 + sy, '#FFE066');
  } else {
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    // Relaxed arms resting cleanly at sides / pockets
    rect(5, by + 1 + swing, 3, 6, p.outline);
    rect(6, by + 2 + swing, 1, 4, p.sweaterLight);
    px(6, by + 6 + swing, p.skin);
    rect(18, by + 1 - swing, 3, 6, p.outline);
    rect(19, by + 2 - swing, 1, 4, p.sweaterShade);
    px(19, by + 6 - swing, p.skinShade);
  }

  // --- Seated Lap/Knees (rows 27..32) or Standing Legs + Alternating Sneakers (rows 27..35) ---
  if (isSit) {
    const ly = 27 + bob;
    rect(7, ly, 11, 3, p.outline);
    rect(8, ly, 4, 2, p.pants);
    rect(13, ly, 4, 2, p.pantsShade);
    rect(7, ly + 3, 5, 3, p.outline);
    rect(8, ly + 4, 3, 1, p.shoes);
    rect(8, ly + 5, 3, 1, p.shoeSole);
    rect(13, ly + 3, 5, 3, p.outline);
    rect(14, ly + 4, 3, 1, p.shoes);
    rect(14, ly + 5, 3, 1, p.shoeSole);
  } else {
    const ly = 27;
    if (bob < 0) {
      // Keep waist connected to grounded legs during idle breath bob
      rect(8, 26, 9, 1, p.outline);
      rect(9, 26, 2, 1, p.pants);
      rect(14, 26, 2, 1, p.pantsShade);
    }
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    rect(8, ly + leftLift, 4, 6, p.outline);
    rect(9, ly + leftLift, 2, 5, p.pants);
    rect(7, ly + 6 + leftLift, 5, 3, p.outline);
    rect(8, ly + 7 + leftLift, 3, 1, p.shoes);
    rect(8, ly + 8 + leftLift, 3, 1, p.shoeSole);

    rect(13, ly + rightLift, 4, 6, p.outline);
    rect(14, ly + rightLift, 2, 5, p.pantsShade);
    rect(13, ly + 6 + rightLift, 5, 3, p.outline);
    rect(14, ly + 7 + rightLift, 3, 1, p.shoes);
    rect(14, ly + 8 + rightLift, 3, 1, p.shoeSole);
  }
}
