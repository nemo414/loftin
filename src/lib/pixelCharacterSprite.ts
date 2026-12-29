import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 32;
export const PIXEL_SPRITE_HEIGHT = 46;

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
      ? '#2A2C38'
      : ensureReadableColor(rawGlasses, 44);

  return {
    outline: '#161214',
    skin: '#FFD2A6',
    skinShade: '#E09D6E',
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
    eyeWhite: '#FFFFFF',
    eyeShine: '#FFFFFF',
    mouth: '#6B382A',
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
  seated?: boolean;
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
  const isSit = opts.seated ?? (pose === 'sit_idle' || pose === 'sit_typing');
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

  const hy = 7 + bob;
  const by = 20 + bob;

  // --- Organic Rounded 3/4 Head (rows 7..19, x = 10..23 with fuller back-hair curve) ---
  rect(13, hy, 7, 1, p.outline);
  rect(11, hy + 1, 11, 1, p.outline);
  rect(10, hy + 2, 13, 8, p.outline);
  rect(22, hy + 3, 2, 6, p.outline);
  rect(10, hy + 10, 12, 1, p.outline);
  rect(11, hy + 11, 10, 1, p.outline);
  rect(12, hy + 12, 8, 1, p.outline);

  if (isFront) {
    // Rounded hair volume + fuller back-hair sweep + right-side shading
    rect(12, hy + 1, 9, 1, p.hair);
    rect(11, hy + 2, 11, 8, p.hair);
    rect(21, hy + 4, 2, 4, p.hairShade);
    rect(11, hy + 10, 10, 1, p.hair);
    rect(12, hy + 11, 8, 1, p.hair);
    rect(19, hy + 2, 3, 7, p.hairShade);
    rect(18, hy + 8, 3, 3, p.hairShade);
    rect(17, hy + 11, 3, 1, p.hairShade);
    // 5px subtle top gloss highlight
    px(14, hy + 2, p.hairHighlight);
    px(15, hy + 2, p.hairHighlight);
    px(16, hy + 2, p.hairHighlight);
    px(13, hy + 3, p.hairHighlight);
    px(17, hy + 3, p.hairHighlight);

    // Warm peach 3/4 face with soft chin curve
    rect(11, hy + 5, 7, 6, p.skin);
    rect(11, hy + 6, 8, 4, p.skin);
    rect(12, hy + 11, 5, 1, p.skin);
    px(17, hy + 10, p.skinShade);
    rect(12, hy + 11, 2, 1, p.skinShade);
    px(16, hy + 11, p.skinShade);

    // Asymmetric diagonal sweeping side bangs (open forehead peek at 13..15)
    rect(11, hy + 3, 10, 1, p.hair);
    rect(11, hy + 4, 2, 1, p.hair);
    rect(13, hy + 4, 3, 1, p.skin);
    rect(16, hy + 4, 5, 1, p.hair);
    rect(18, hy + 5, 3, 1, p.hair);
    px(19, hy + 6, p.hairShade);

    // Trailing ear
    px(20, hy + 6, p.skin);
    px(20, hy + 7, p.skinShade);

    // Expressive open eyes (zero black-visor effect) or calm closed lids on blink
    if (blink) {
      rect(11, hy + 7, 2, 1, p.outline);
      rect(15, hy + 7, 2, 1, p.outline);
    } else if (style.glassesEnabled) {
      // Bright open 2x2 lenses: 3 bright pixels + 1 crisp dark pupil per lens
      px(11, hy + 6, p.skin);
      px(12, hy + 6, p.eyeWhite);
      px(11, hy + 7, p.eye);
      px(12, hy + 7, p.eyeWhite);
      px(15, hy + 6, p.skin);
      px(16, hy + 6, p.eyeWhite);
      px(15, hy + 7, p.eye);
      px(16, hy + 7, p.eyeWhite);
    } else {
      rect(11, hy + 5, 2, 1, p.hairShade);
      rect(15, hy + 5, 2, 1, p.hairShade);
      px(11, hy + 6, p.eye);
      px(11, hy + 7, p.eye);
      px(12, hy + 6, p.eyeWhite);
      px(15, hy + 6, p.eye);
      px(15, hy + 7, p.eye);
      px(16, hy + 6, p.eyeWhite);
    }

    // Sleek 1px glasses rims with single inner divider & peach nose gap below bridge
    if (style.glassesEnabled) {
      rect(11, hy + 5, 2, 1, p.glasses);
      rect(15, hy + 5, 2, 1, p.glasses);
      rect(11, hy + 8, 2, 1, p.glasses);
      rect(15, hy + 8, 2, 1, p.glasses);
      px(10, hy + 6, p.glasses);
      px(10, hy + 7, p.glasses);
      px(13, hy + 6, p.glasses);
      px(13, hy + 7, p.glasses);
      px(17, hy + 6, p.glasses);
      px(17, hy + 7, p.glasses);
      px(14, hy + 6, p.glasses);
      px(18, hy + 6, p.glasses);
      px(19, hy + 6, p.glasses);
    }

    // Soft 1px blush strictly inside the face outline (never breaks x=10 outline!)
    if (style.blushStyle !== 'none') {
      px(11, hy + 9, p.blush);
      px(17, hy + 8, p.blush);
    }

    // Joyful bright white Tuber Simulator grin with warm smile corners
    px(16, hy + 9, p.mouth);
    px(12, hy + 10, p.mouth);
    px(13, hy + 10, p.eyeWhite);
    px(14, hy + 10, p.eyeWhite);
    px(15, hy + 10, p.mouth);
  } else {
    // Back 3/4 view with rounded hair mass, fuller back curve, sheen arc, and 1px left ear peek
    rect(12, hy + 1, 9, 1, p.hair);
    rect(11, hy + 2, 11, 8, p.hair);
    rect(21, hy + 4, 2, 4, p.hairShade);
    rect(11, hy + 10, 10, 1, p.hairShade);
    rect(12, hy + 11, 8, 1, p.hairShade);
    rect(18, hy + 4, 4, 6, p.hairShade);
    rect(12, hy + 9, 9, 2, p.hairShade);
    px(14, hy + 2, p.hairHighlight);
    px(15, hy + 2, p.hairHighlight);
    px(16, hy + 2, p.hairHighlight);
    px(13, hy + 3, p.hairHighlight);
    px(17, hy + 3, p.hairHighlight);
    px(11, hy + 6, p.skin);
    px(11, hy + 7, p.skinShade);
  }

  // --- Crisp Outlined Headwear (rows 2..7, centered on x = 11..21) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(11, hy, 11, 2, p.outline);
      rect(12, hy, 9, 1, p.hatMain);
      rect(11, hy - 4, 4, 4, p.outline);
      rect(12, hy - 3, 2, 2, p.hatAccent);
      rect(12, hy - 1, 2, 1, p.hatMain);
      rect(18, hy - 4, 4, 4, p.outline);
      rect(19, hy - 3, 2, 2, p.hatAccent);
      rect(19, hy - 1, 2, 1, p.hatMain);
      break;
    case 'witch_hat':
      rect(9, hy + 1, 15, 2, p.outline);
      rect(10, hy + 1, 13, 1, p.hatMain);
      rect(12, hy - 1, 9, 2, p.outline);
      rect(13, hy - 1, 7, 2, p.hatMain);
      rect(14, hy - 3, 5, 2, p.outline);
      rect(15, hy - 3, 3, 2, p.hatMain);
      rect(16, hy - 5, 3, 2, p.outline);
      px(17, hy - 4, p.hatMain);
      rect(13, hy, 7, 1, p.hatAccent);
      break;
    case 'beret':
      rect(10, hy - 2, 13, 3, p.outline);
      rect(11, hy - 1, 11, 2, p.hatMain);
      px(18, hy - 3, p.outline);
      px(18, hy - 2, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(10, hy + 1, 13, 2, p.outline);
      rect(11, hy + 1, 11, 1, p.hatMain);
      rect(12, hy - 2, 9, 3, p.outline);
      rect(13, hy - 1, 7, 2, p.hatMain);
      rect(13, hy, 7, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(11, hy - 3, 3, 3, p.outline);
      px(12, hy - 2, p.hatMain);
      px(12, hy - 1, p.hatAccent);
      rect(19, hy - 3, 3, 3, p.outline);
      px(20, hy - 2, p.hatMain);
      px(20, hy - 1, p.hatAccent);
      rect(12, hy, 9, 1, p.hatMain);
      break;
    case 'headphones':
      rect(11, hy - 1, 11, 2, p.outline);
      rect(12, hy, 9, 1, p.hatMain);
      rect(8, hy + 5, 3, 5, p.outline);
      rect(9, hy + 6, 1, 3, p.hatAccent);
      rect(21, hy + 5, 3, 5, p.outline);
      rect(22, hy + 6, 1, 3, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(12, hy - 2, 4, 3, p.outline);
      rect(13, hy - 1, 2, 1, p.hatMain);
      rect(17, hy - 2, 4, 3, p.outline);
      rect(18, hy - 1, 2, 1, p.hatMain);
      rect(15, hy - 1, 3, 2, p.outline);
      px(16, hy - 1, p.hatAccent);
      break;
    case 'crown':
      // Crisp outlined 9px golden mini crown (x = 12..20, y = hy-4..hy)
      px(13, hy - 4, p.outline);
      px(16, hy - 4, p.outline);
      px(19, hy - 4, p.outline);
      rect(12, hy - 3, 9, 1, p.outline);
      px(13, hy - 3, p.hatMain);
      px(16, hy - 3, p.hatMain);
      px(19, hy - 3, p.hatMain);
      rect(12, hy - 2, 9, 2, p.outline);
      rect(13, hy - 2, 7, 2, p.hatMain);
      px(14, hy - 1, p.hatAccent);
      px(16, hy - 1, p.hatAccent);
      px(18, hy - 1, p.hatAccent);
      rect(12, hy, 9, 1, p.outline);
      break;
    case 'none':
      break;
  }

  // --- Slim Sloped 3/4 Cozy Sweater Torso (by = 20 + bob, rows 20..31) ---
  rect(13, by, 7, 1, p.outline);
  rect(14, by, 3, 1, p.skinShade);
  rect(12, by + 1, 9, 1, p.outline);
  rect(13, by + 1, 7, 1, p.sweater);
  rect(11, by + 2, 11, 1, p.outline);
  rect(12, by + 2, 9, 1, p.sweater);
  rect(10, by + 3, 13, 7, p.outline);
  rect(11, by + 3, 11, 7, p.sweater);
  px(10, by + 10, p.outline);
  rect(11, by + 10, 11, 1, p.sweaterShade);
  px(22, by + 10, p.outline);
  rect(11, by + 11, 11, 1, p.outline);

  // Soft 3-tone sweater shading (sunlit left shoulder/chest, shaded right flank)
  rect(13, by + 1, 2, 1, p.sweaterLight);
  rect(12, by + 2, 3, 1, p.sweaterLight);
  rect(11, by + 3, 4, 6, p.sweaterLight);
  rect(19, by + 2, 2, 1, p.sweaterShade);
  rect(19, by + 3, 3, 7, p.sweaterShade);

  if (isFront) {
    // Subtle curved neckline shadow (no stark white bib)
    rect(14, by + 1, 3, 1, p.sweaterShade);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(15, by + 2, 2, 6, p.neckMain);
      px(15, by + 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(13, by + 1, 5, 1, p.neckMain);
      px(15, by + 1, p.neckAccent);
    } else {
      rect(12, by + 1, 8, 2, p.neckMain);
      rect(14, by + 3, 2, 3, p.neckMain);
      px(15, by + 3, p.neckAccent);
    }
  }

  // --- Integrated Curved Arms & Pose Animation ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Far/left arm angling smoothly forward-left
    rect(8, by + 4, 3, 3, p.outline);
    rect(9, by + 4, 1, 2, p.sweaterLight);
    rect(5, by + 6 + typeA, 5, 3, p.outline);
    rect(6, by + 7 + typeA, 3, 1, p.sweaterLight);
    px(5, by + 7 + typeA, p.skin);
    px(6, by + 8 + typeA, p.skinShade);
    // Near/right arm curving across torso to forward typing hand
    rect(20, by + 4, 3, 4, p.outline);
    rect(20, by + 4, 2, 4, p.sweater);
    px(21, by + 5, p.sweaterShade);
    rect(15, by + 7 + typeB, 7, 3, p.outline);
    rect(16, by + 8 + typeB, 5, 1, p.sweater);
    px(20, by + 7 + typeB, p.sweaterShade);
    rect(12, by + 8 + typeB, 4, 3, p.outline);
    px(13, by + 9 + typeB, p.skin);
    px(14, by + 9 + typeB, p.skin);
  } else if (isCelebrate) {
    // Smooth upward-outward celebratory arms
    rect(8, by + 1, 3, 3, p.outline);
    rect(9, by + 2, 1, 1, p.sweaterLight);
    rect(6, by - 2, 3, 4, p.outline);
    rect(7, by - 1, 1, 2, p.sweaterLight);
    rect(5, by - 4, 3, 3, p.outline);
    px(6, by - 3, p.skin);

    rect(21, by + 1, 3, 3, p.outline);
    rect(21, by + 2, 1, 1, p.sweaterShade);
    rect(23, by - 2, 3, 4, p.outline);
    rect(24, by - 1, 1, 2, p.sweaterShade);
    rect(24, by - 4, 3, 3, p.outline);
    px(25, by - 3, p.skin);

    const sy = step % 2 === 0 ? 0 : 1;
    px(3, hy - sy, '#FFE066');
    px(4, hy - 1 - sy, '#FFE066');
    px(27, hy - 2 + sy, '#FFE066');
    px(26, hy - 1 + sy, '#FFE066');
  } else if (pose === 'sit_idle') {
    // Far/left arm hugging gently forward-left to lap
    px(9, by + 3, p.outline);
    px(10, by + 3, p.sweaterLight);
    px(8, by + 4, p.outline);
    px(9, by + 4, p.sweaterLight);
    px(10, by + 4, p.sweaterLight);
    rect(8, by + 5, 3, 4, p.outline);
    rect(9, by + 5, 1, 3, p.sweaterLight);
    px(10, by + 5, p.sweaterShade);
    rect(7, by + 9, 3, 2, p.outline);
    px(8, by + 9, p.skin);
    px(9, by + 9, p.skin);
    px(8, by + 10, p.skinShade);

    // Near/right arm curving organically from shoulder to lap hand
    px(21, by + 2, p.outline);
    px(22, by + 3, p.outline);
    rect(20, by + 3, 2, 1, p.sweater);
    rect(21, by + 4, 3, 4, p.outline);
    rect(21, by + 4, 2, 4, p.sweater);
    px(22, by + 4, p.sweaterShade);
    px(20, by + 5, p.sweaterShade);
    px(20, by + 6, p.sweaterShade);
    px(20, by + 7, p.outline);
    rect(18, by + 8, 5, 2, p.outline);
    rect(19, by + 8, 3, 1, p.sweater);
    rect(18, by + 9, 3, 1, p.sweaterShade);
    rect(16, by + 9, 3, 3, p.outline);
    px(17, by + 10, p.skin);
    px(18, by + 10, p.skin);
  } else {
    // Slim integrated standing/walking sleeves hugging the 13px torso
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    px(9, by + 2 + swing, p.outline);
    px(10, by + 2 + swing, p.sweaterLight);
    rect(8, by + 3 + swing, 3, 7, p.outline);
    rect(9, by + 3 + swing, 1, 5, p.sweaterLight);
    px(10, by + 4 + swing, p.sweaterShade);
    px(9, by + 8 + swing, p.skin);

    px(21, by + 2 - swing, p.outline);
    px(22, by + 2 - swing, p.outline);
    rect(21, by + 3 - swing, 3, 7, p.outline);
    px(21, by + 3 - swing, p.sweater);
    rect(22, by + 3 - swing, 1, 5, p.sweaterShade);
    px(22, by + 8 - swing, p.skinShade);
  }

  // --- True 3/4 Isometric Seated Legs (rows 32..43) or Slim Standing Legs (rows 32..45) ---
  if (isSit) {
    const ly = 32 + bob;
    // Hips & thighs angled down-left at a 2:1 isometric slope
    rect(10, ly, 12, 2, p.outline);
    rect(11, ly, 5, 1, p.pantsShade);
    rect(16, ly, 5, 1, p.pants);
    rect(9, ly + 1, 12, 2, p.outline);
    rect(10, ly + 1, 5, 1, p.pantsShade);
    rect(15, ly + 1, 5, 2, p.pants);
    rect(9, ly + 3, 10, 2, p.outline);
    rect(10, ly + 3, 4, 2, p.pantsShade);
    rect(14, ly + 3, 4, 2, p.pants);

    // Bent shins dropping over front-left edge of chair cushion
    rect(9, ly + 4, 4, 5, p.outline);
    rect(10, ly + 4, 2, 4, p.pantsShade);
    rect(13, ly + 5, 4, 5, p.outline);
    rect(14, ly + 5, 2, 4, p.pants);

    // Compact muted seated shoes with subtle toe highlights
    rect(7, ly + 8, 5, 3, p.outline);
    rect(8, ly + 9, 3, 1, p.shoeSole);
    px(8, ly + 9, p.shoes);
    rect(11, ly + 9, 5, 3, p.outline);
    rect(12, ly + 10, 3, 1, p.shoeSole);
    px(12, ly + 10, p.shoes);
  } else {
    const ly = 32;
    if (bob < 0) {
      // Keep waist connected to grounded legs during idle breath bob
      rect(11, 31, 10, 1, p.outline);
      rect(12, 31, 4, 1, p.pants);
      rect(16, 31, 4, 1, p.pantsShade);
    }
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    rect(11, ly + leftLift, 5, 11, p.outline);
    rect(12, ly + leftLift, 3, 10, p.pants);
    rect(10, ly + 11 + leftLift, 6, 3, p.outline);
    rect(11, ly + 12 + leftLift, 4, 1, p.shoes);
    rect(11, ly + 13 + leftLift, 4, 1, p.shoeSole);

    rect(16, ly + rightLift, 5, 11, p.outline);
    rect(17, ly + rightLift, 3, 10, p.pantsShade);
    rect(16, ly + 11 + rightLift, 6, 3, p.outline);
    rect(17, ly + 12 + rightLift, 4, 1, p.shoes);
    rect(17, ly + 13 + rightLift, 4, 1, p.shoeSole);
  }
}
