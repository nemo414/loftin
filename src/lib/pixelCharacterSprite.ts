import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 46;
export const PIXEL_SPRITE_HEIGHT = 64;
export const PIXEL_SPRITE_SEAT_ROW = 44;
export const PIXEL_SPRITE_FOOT_ROW = 62;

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

  const hy = 9 + bob;
  const by = 26 + bob;

  // --- Organic Rounded 3/4 Head (18x17, rows 9..25, x = 15..34, canonical facing down-left) ---
  rect(19, hy, 11, 1, p.outline);
  rect(17, hy + 1, 15, 1, p.outline);
  rect(16, hy + 2, 17, 1, p.outline);
  rect(15, hy + 3, 19, 10, p.outline);
  // Fuller rounded back-hair / bob sweep
  rect(32, hy + 5, 3, 8, p.outline);
  rect(16, hy + 13, 17, 1, p.outline);
  rect(17, hy + 14, 15, 1, p.outline);
  rect(18, hy + 15, 12, 1, p.outline);
  rect(20, hy + 16, 8, 1, p.outline);

  if (isFront) {
    // Full rounded hair mass + 3-tone shading
    rect(19, hy + 1, 11, 1, p.hair);
    rect(17, hy + 2, 15, 1, p.hair);
    rect(16, hy + 3, 17, 10, p.hair);
    rect(32, hy + 6, 2, 6, p.hairShade);
    rect(17, hy + 13, 15, 1, p.hair);
    rect(18, hy + 14, 12, 1, p.hair);
    // Right-side & lower hair shading
    rect(29, hy + 3, 4, 10, p.hairShade);
    rect(27, hy + 12, 5, 2, p.hairShade);
    rect(26, hy + 14, 4, 1, p.hairShade);
    // Curved glossy top highlight arc
    rect(20, hy + 2, 6, 1, p.hairHighlight);
    rect(18, hy + 3, 3, 1, p.hairHighlight);
    rect(25, hy + 3, 2, 1, p.hairHighlight);

    // Spacious warm peach 3/4 face (x = 16..28, y = hy+6..hy+15)
    rect(16, hy + 6, 13, 7, p.skin);
    rect(17, hy + 13, 11, 2, p.skin);
    rect(20, hy + 15, 7, 1, p.skin);
    // Soft jaw & chin shading
    rect(27, hy + 12, 2, 2, p.skinShade);
    rect(25, hy + 14, 3, 1, p.skinShade);
    rect(19, hy + 15, 8, 1, p.skinShade);

    // Asymmetric diagonal sweeping bangs framing forehead (open peek at 19..22)
    rect(16, hy + 4, 15, 2, p.hair);
    rect(16, hy + 6, 3, 1, p.hair);
    px(16, hy + 7, p.hair);
    rect(23, hy + 6, 8, 1, p.hair);
    rect(26, hy + 7, 6, 1, p.hair);
    rect(28, hy + 8, 3, 4, p.hairShade);

    // Rounded trailing ear with inner shade
    rect(30, hy + 8, 3, 4, p.outline);
    rect(30, hy + 9, 2, 2, p.skin);
    px(31, hy + 10, p.skinShade);

    // Expressive eyebrows
    rect(17, hy + 6, 3, 1, p.hairShade);
    rect(23, hy + 6, 3, 1, p.hairShade);

    // Crystal-clear 2x3 eyes with white sclera & specular shine, or happy blink
    if (blink) {
      rect(17, hy + 9, 3, 1, p.outline);
      rect(23, hy + 9, 3, 1, p.outline);
    } else {
      // Far (left) eye
      rect(17, hy + 8, 2, 3, p.eye);
      rect(19, hy + 8, 1, 3, p.eyeWhite);
      px(18, hy + 8, p.eyeShine);
      // Near (right) eye
      rect(23, hy + 8, 2, 3, p.eye);
      rect(25, hy + 8, 1, 3, p.eyeWhite);
      px(24, hy + 8, p.eyeShine);
    }

    // Spacious sleek 1px glasses framing wide open 3x3 lenses (zero black visor!)
    if (style.glassesEnabled) {
      rect(17, hy + 7, 3, 1, p.glasses);
      rect(23, hy + 7, 3, 1, p.glasses);
      rect(17, hy + 11, 3, 1, p.glasses);
      rect(23, hy + 11, 3, 1, p.glasses);
      rect(16, hy + 8, 1, 3, p.glasses);
      rect(20, hy + 8, 1, 3, p.glasses);
      rect(22, hy + 8, 1, 3, p.glasses);
      rect(26, hy + 8, 1, 3, p.glasses);
      // Sleek 1px bridge leaving peach nose cleanly open below
      px(21, hy + 8, p.glasses);
      // Temple arm back to ear
      rect(27, hy + 8, 3, 1, p.glasses);
    }

    // Delicate cheek blush strictly inside face outline
    if (style.blushStyle !== 'none') {
      px(17, hy + 12, p.blush);
      px(26, hy + 12, p.blush);
    }

    // Joyful Tuber Simulator bright white smile with warm corners
    px(24, hy + 12, p.mouth);
    px(19, hy + 13, p.mouth);
    rect(20, hy + 13, 3, 1, p.eyeWhite);
    px(23, hy + 13, p.mouth);
    rect(20, hy + 14, 3, 1, p.skinShade);
  } else {
    // Back 3/4 view with rounded hair volume, glossy sheen arc, shaded nape, and left ear peek
    rect(19, hy + 1, 11, 1, p.hair);
    rect(17, hy + 2, 15, 1, p.hair);
    rect(16, hy + 3, 17, 10, p.hair);
    rect(32, hy + 6, 2, 6, p.hairShade);
    rect(17, hy + 13, 15, 1, p.hairShade);
    rect(18, hy + 14, 12, 1, p.hairShade);
    rect(27, hy + 5, 6, 8, p.hairShade);
    rect(17, hy + 11, 14, 3, p.hairShade);
    rect(20, hy + 2, 6, 1, p.hairHighlight);
    rect(18, hy + 3, 3, 1, p.hairHighlight);
    rect(25, hy + 3, 2, 1, p.hairHighlight);
    rect(16, hy + 8, 2, 3, p.skin);
    px(16, hy + 11, p.skinShade);
  }

  // --- Crisp Outlined Headwear (rows 2..9, centered on x = 17..30) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(17, hy, 15, 2, p.outline);
      rect(18, hy, 13, 1, p.hatMain);
      rect(17, hy - 6, 5, 6, p.outline);
      rect(18, hy - 5, 3, 4, p.hatMain);
      rect(19, hy - 4, 1, 2, p.hatAccent);
      rect(27, hy - 6, 5, 6, p.outline);
      rect(28, hy - 5, 3, 4, p.hatMain);
      rect(29, hy - 4, 1, 2, p.hatAccent);
      break;
    case 'witch_hat':
      rect(13, hy + 1, 23, 2, p.outline);
      rect(14, hy + 1, 21, 1, p.hatMain);
      rect(18, hy - 2, 13, 3, p.outline);
      rect(19, hy - 1, 11, 2, p.hatMain);
      rect(20, hy - 4, 9, 2, p.outline);
      rect(21, hy - 3, 7, 2, p.hatMain);
      rect(22, hy - 6, 5, 2, p.outline);
      rect(23, hy - 5, 3, 2, p.hatMain);
      rect(24, hy - 7, 3, 2, p.outline);
      px(25, hy - 6, p.hatMain);
      rect(19, hy, 11, 1, p.hatAccent);
      break;
    case 'beret':
      rect(15, hy - 3, 18, 4, p.outline);
      rect(16, hy - 2, 16, 2, p.hatMain);
      rect(26, hy - 5, 3, 2, p.outline);
      px(27, hy - 4, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(15, hy + 1, 19, 2, p.outline);
      rect(16, hy + 1, 17, 1, p.hatMain);
      rect(18, hy - 3, 13, 4, p.outline);
      rect(19, hy - 2, 11, 3, p.hatMain);
      rect(19, hy, 11, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(17, hy - 4, 4, 4, p.outline);
      rect(18, hy - 3, 2, 2, p.hatMain);
      px(18, hy - 2, p.hatAccent);
      rect(28, hy - 4, 4, 4, p.outline);
      rect(29, hy - 3, 2, 2, p.hatMain);
      px(29, hy - 2, p.hatAccent);
      rect(18, hy, 13, 1, p.hatMain);
      break;
    case 'headphones':
      rect(17, hy - 2, 15, 3, p.outline);
      rect(18, hy - 1, 13, 1, p.hatMain);
      rect(13, hy + 6, 3, 7, p.outline);
      rect(14, hy + 7, 1, 5, p.hatAccent);
      rect(32, hy + 6, 3, 7, p.outline);
      rect(33, hy + 7, 1, 5, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(17, hy - 3, 6, 4, p.outline);
      rect(18, hy - 2, 4, 2, p.hatMain);
      rect(26, hy - 3, 6, 4, p.outline);
      rect(27, hy - 2, 4, 2, p.hatMain);
      rect(22, hy - 2, 5, 3, p.outline);
      rect(23, hy - 1, 3, 1, p.hatAccent);
      break;
    case 'crown':
      // Crisp 13px bright golden mini crown (x = 18..30, y = hy-6..hy)
      rect(19, hy - 6, 2, 1, p.outline);
      rect(23, hy - 6, 3, 1, p.outline);
      rect(28, hy - 6, 2, 1, p.outline);
      rect(18, hy - 5, 13, 2, p.outline);
      rect(19, hy - 5, 2, 2, p.hatMain);
      rect(23, hy - 5, 3, 2, p.hatMain);
      rect(28, hy - 5, 2, 2, p.hatMain);
      rect(18, hy - 3, 13, 3, p.outline);
      rect(19, hy - 3, 11, 3, p.hatMain);
      px(19, hy - 3, p.eyeWhite);
      rect(21, hy - 2, 2, 2, p.hatAccent);
      rect(24, hy - 2, 2, 2, p.hatAccent);
      rect(27, hy - 2, 2, 2, p.hatAccent);
      rect(18, hy, 13, 1, p.outline);
      break;
    case 'none':
      break;
  }

  // --- Cozy Sloped 3/4 Sweater Torso (by = 26 + bob, rows 26..41, x = 16..32) ---
  rect(20, by, 8, 2, p.outline);
  rect(21, by, 5, 2, p.skinShade);
  rect(19, by + 1, 11, 1, p.outline);
  rect(21, by + 1, 5, 1, p.skinShade);
  rect(17, by + 2, 15, 1, p.outline);
  rect(18, by + 2, 13, 1, p.sweater);
  rect(16, by + 3, 17, 11, p.outline);
  rect(17, by + 3, 15, 11, p.sweater);
  rect(17, by + 14, 15, 2, p.outline);
  rect(18, by + 14, 13, 1, p.sweaterShade);
  rect(17, by + 15, 15, 1, p.outline);

  // Clean 3-tone Tuber cel-shading on sweater
  rect(18, by + 2, 4, 1, p.sweaterLight);
  rect(17, by + 3, 5, 10, p.sweaterLight);
  rect(28, by + 2, 3, 1, p.sweaterShade);
  rect(28, by + 3, 4, 11, p.sweaterShade);
  rect(18, by + 13, 13, 1, p.sweaterShade);

  if (isFront) {
    // Clean curved sweater neckline (zero white bib)
    rect(21, by + 2, 5, 1, p.sweaterShade);
    rect(22, by + 3, 3, 1, p.sweaterShade);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(22, by + 3, 3, 8, p.neckMain);
      rect(22, by + 3, 3, 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(19, by + 2, 9, 1, p.neckMain);
      rect(23, by + 2, 2, 1, p.neckAccent);
    } else {
      rect(19, by + 2, 10, 2, p.neckMain);
      rect(21, by + 4, 3, 4, p.neckMain);
      rect(22, by + 4, 2, 2, p.neckAccent);
    }
  }

  // --- Natural Integrated 3/4 Arms ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Far/left arm extending forward-left typing on keyboard
    rect(14, by + 4, 3, 5, p.outline);
    rect(15, by + 4, 2, 4, p.sweaterLight);
    rect(9, by + 8 + typeA, 8, 4, p.outline);
    rect(10, by + 9 + typeA, 6, 2, p.sweaterLight);
    rect(8, by + 9 + typeA, 4, 3, p.outline);
    rect(9, by + 10 + typeA, 2, 2, p.skin);
    // Near/right arm curving across chest to forward typing hand
    rect(29, by + 4, 5, 7, p.outline);
    rect(29, by + 4, 4, 6, p.sweater);
    rect(31, by + 5, 2, 5, p.sweaterShade);
    rect(21, by + 10 + typeB, 12, 4, p.outline);
    rect(22, by + 11 + typeB, 10, 2, p.sweater);
    rect(22, by + 12 + typeB, 9, 1, p.sweaterShade);
    rect(17, by + 11 + typeB, 5, 3, p.outline);
    rect(18, by + 12 + typeB, 3, 2, p.skin);
  } else if (isCelebrate) {
    // Joyful raised arms angled up-outward
    rect(13, by + 1, 4, 5, p.outline);
    rect(14, by + 2, 2, 3, p.sweaterLight);
    rect(11, by - 4, 4, 6, p.outline);
    rect(12, by - 3, 2, 4, p.sweaterLight);
    rect(9, by - 7, 4, 4, p.outline);
    rect(10, by - 6, 2, 2, p.skin);

    rect(31, by + 1, 4, 5, p.outline);
    rect(31, by + 2, 2, 3, p.sweaterShade);
    rect(33, by - 4, 4, 6, p.outline);
    rect(34, by - 3, 2, 4, p.sweaterShade);
    rect(34, by - 7, 4, 4, p.outline);
    rect(35, by - 6, 2, 2, p.skin);

    const sy = step % 2 === 0 ? 0 : 1;
    rect(5, hy - sy, 3, 1, '#FFE066');
    rect(6, hy - 1 - sy, 1, 3, '#FFE066');
    rect(38, hy - 2 + sy, 3, 1, '#FFE066');
    rect(39, hy - 3 + sy, 1, 3, '#FFE066');
  } else if (pose === 'sit_idle') {
    // Far/left arm hugging smoothly forward-left toward armrest/lap
    rect(14, by + 4, 3, 7, p.outline);
    rect(15, by + 4, 2, 6, p.sweaterLight);
    rect(13, by + 7, 4, 5, p.outline);
    rect(14, by + 8, 2, 3, p.sweaterLight);
    rect(12, by + 11, 4, 3, p.outline);
    rect(13, by + 12, 2, 2, p.skin);

    // Near/right arm curving gracefully from right shoulder onto lap
    rect(30, by + 3, 4, 8, p.outline);
    rect(30, by + 3, 3, 7, p.sweater);
    rect(31, by + 4, 2, 6, p.sweaterShade);
    rect(29, by + 6, 1, 4, p.sweaterShade);
    rect(29, by + 10, 1, 1, p.outline);
    rect(24, by + 11, 9, 4, p.outline);
    rect(25, by + 12, 7, 2, p.sweater);
    rect(25, by + 13, 6, 1, p.sweaterShade);
    rect(21, by + 12, 4, 3, p.outline);
    rect(22, by + 13, 2, 2, p.skin);
  } else {
    // Natural integrated standing/walking sleeves hugging the 17px torso
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    rect(13, by + 3 + swing, 4, 11, p.outline);
    rect(14, by + 3 + swing, 2, 8, p.sweaterLight);
    rect(16, by + 5 + swing, 1, 5, p.sweaterShade);
    rect(14, by + 11 + swing, 2, 2, p.skin);

    rect(31, by + 3 - swing, 4, 11, p.outline);
    rect(32, by + 3 - swing, 2, 8, p.sweaterShade);
    rect(31, by + 4 - swing, 1, 5, p.sweater);
    rect(32, by + 11 - swing, 2, 2, p.skinShade);
  }

  // --- True 2:1 Isometric Seated Legs (rows 41..61, hips pinned at row 44) or Grounded Standing Legs (rows 41..62) ---
  if (isSit) {
    const ly = 41 + bob;
    // Hips & thighs resting deeply on chair cushion and sloping forward-left at 2:1 angle
    rect(16, ly, 16, 3, p.outline);
    rect(17, ly, 6, 2, p.pantsShade);
    rect(23, ly, 8, 2, p.pants);
    rect(13, ly + 2, 18, 4, p.outline);
    rect(14, ly + 3, 7, 2, p.pantsShade);
    rect(21, ly + 3, 9, 2, p.pants);
    rect(11, ly + 4, 17, 4, p.outline);
    rect(12, ly + 5, 6, 2, p.pantsShade);
    rect(18, ly + 5, 9, 2, p.pants);
    rect(17, ly + 5, 1, 2, p.outline);

    // Bent shins dropping cleanly over front-left edge of chair cushion
    rect(11, ly + 6, 6, 10, p.outline);
    rect(12, ly + 6, 4, 9, p.pantsShade);
    rect(17, ly + 7, 6, 11, p.outline);
    rect(18, ly + 7, 4, 10, p.pants);

    // Sleek cozy seated sneakers resting near the floor (rows 56..61)
    rect(8, ly + 15, 8, 4, p.outline);
    rect(9, ly + 16, 6, 2, p.shoeSole);
    rect(10, ly + 16, 3, 1, p.shoes);

    rect(14, ly + 17, 8, 4, p.outline);
    rect(15, ly + 18, 6, 1, p.shoes);
    rect(15, ly + 19, 6, 1, p.shoeSole);
  } else {
    const ly = 41;
    if (bob < 0) {
      // Keep waist connected to grounded legs during idle breath bob
      rect(17, 40, 14, 1, p.outline);
      rect(18, 40, 6, 1, p.pants);
      rect(24, 40, 6, 1, p.pantsShade);
    }
    const leftLift = isWalk && step === 1 ? -2 : 0;
    const rightLift = isWalk && step === 3 ? -2 : 0;
    // Left standing leg + grounded sneaker at y = 62
    rect(17, ly + leftLift, 7, 17, p.outline);
    rect(18, ly + leftLift, 5, 16, p.pants);
    rect(15, ly + 17 + leftLift, 9, 5, p.outline);
    rect(16, ly + 18 + leftLift, 7, 2, p.shoes);
    rect(16, ly + 20 + leftLift, 7, 1, p.shoeSole);

    // Right standing leg + grounded sneaker at y = 62
    rect(24, ly + rightLift, 7, 17, p.outline);
    rect(25, ly + rightLift, 5, 16, p.pantsShade);
    rect(24, ly + 17 + rightLift, 9, 5, p.outline);
    rect(25, ly + 18 + rightLift, 7, 2, p.shoes);
    rect(25, ly + 20 + rightLift, 7, 1, p.shoeSole);
  }
}
