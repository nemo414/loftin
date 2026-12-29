import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 56;
export const PIXEL_SPRITE_HEIGHT = 78;
export const PIXEL_SPRITE_SEAT_ROW = 54;
export const PIXEL_SPRITE_FOOT_ROW = 76;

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

  const hy = 11 + bob;
  const by = 32 + bob;

  // --- Organic Rounded 3/4 Head (22x21, rows 11..31, x = 18..41, canonical facing down-left) ---
  rect(23, hy, 13, 1, p.outline);
  rect(20, hy + 1, 19, 1, p.outline);
  rect(19, hy + 2, 21, 2, p.outline);
  rect(18, hy + 4, 23, 12, p.outline);
  // Fuller rounded back-hair / bob sweep
  rect(39, hy + 6, 3, 9, p.outline);
  rect(19, hy + 16, 21, 2, p.outline);
  rect(20, hy + 18, 18, 1, p.outline);
  rect(22, hy + 19, 14, 1, p.outline);
  rect(24, hy + 20, 10, 1, p.outline);

  if (isFront) {
    // Full rounded hair mass + 3-tone shading
    rect(23, hy + 1, 13, 1, p.hair);
    rect(20, hy + 2, 18, 2, p.hair);
    rect(19, hy + 4, 21, 12, p.hair);
    rect(39, hy + 7, 2, 7, p.hairShade);
    rect(20, hy + 16, 18, 2, p.hair);
    rect(22, hy + 18, 14, 1, p.hair);
    // Right-side & lower hair shading
    rect(35, hy + 4, 5, 11, p.hairShade);
    rect(33, hy + 14, 6, 3, p.hairShade);
    rect(31, hy + 17, 6, 2, p.hairShade);
    // Curved glossy top highlight arc
    rect(24, hy + 3, 7, 1, p.hairHighlight);
    rect(22, hy + 4, 3, 1, p.hairHighlight);
    rect(30, hy + 4, 3, 1, p.hairHighlight);
    px(21, hy + 5, p.hairHighlight);

    // Spacious warm peach 3/4 face (x = 19..34, y = hy+7..hy+19)
    rect(20, hy + 7, 15, 10, p.skin);
    rect(19, hy + 9, 16, 7, p.skin);
    rect(21, hy + 17, 12, 2, p.skin);
    rect(24, hy + 19, 9, 1, p.skin);
    // Soft jaw & chin shading
    rect(33, hy + 15, 2, 2, p.skinShade);
    rect(31, hy + 17, 3, 1, p.skinShade);
    rect(23, hy + 19, 10, 1, p.skinShade);
    rect(21, hy + 18, 3, 1, p.skinShade);

    // Asymmetric diagonal sweeping bangs framing forehead (open peek at 22..27)
    rect(19, hy + 5, 18, 2, p.hair);
    rect(19, hy + 7, 3, 2, p.hair);
    px(19, hy + 9, p.hair);
    rect(28, hy + 7, 9, 1, p.hair);
    rect(31, hy + 8, 7, 1, p.hair);
    rect(34, hy + 9, 4, 2, p.hair);
    rect(35, hy + 11, 2, 4, p.hairShade);

    // Rounded trailing ear with inner shade
    rect(36, hy + 10, 3, 4, p.outline);
    rect(36, hy + 11, 2, 2, p.skin);
    px(37, hy + 12, p.skinShade);

    // Expressive eyebrows
    rect(21, hy + 8, 3, 1, p.hairShade);
    rect(28, hy + 8, 4, 1, p.hairShade);

    // Crystal-clear 2x3 eyes with white sclera & specular shine, or happy blink
    if (blink) {
      rect(21, hy + 11, 3, 1, p.outline);
      px(20, hy + 12, p.outline);
      rect(28, hy + 11, 3, 1, p.outline);
      px(31, hy + 12, p.outline);
    } else {
      // Far (left) eye
      rect(21, hy + 10, 2, 3, p.eye);
      rect(23, hy + 10, 1, 3, p.eyeWhite);
      px(22, hy + 10, p.eyeShine);
      // Near (right) eye
      rect(28, hy + 10, 2, 3, p.eye);
      rect(30, hy + 10, 1, 3, p.eyeWhite);
      px(29, hy + 10, p.eyeShine);
    }

    // Spacious sleek 1px glasses framing wide open 3x3 lenses (zero black visor!)
    if (style.glassesEnabled) {
      rect(20, hy + 9, 5, 1, p.glasses);
      rect(27, hy + 9, 5, 1, p.glasses);
      rect(20, hy + 13, 5, 1, p.glasses);
      rect(27, hy + 13, 5, 1, p.glasses);
      rect(19, hy + 10, 1, 3, p.glasses);
      rect(24, hy + 10, 1, 3, p.glasses);
      rect(27, hy + 10, 1, 3, p.glasses);
      rect(32, hy + 10, 1, 3, p.glasses);
      // Sleek 2px bridge leaving peach nose cleanly open below
      rect(25, hy + 10, 2, 1, p.glasses);
      // Temple arm back to ear
      rect(33, hy + 10, 4, 1, p.glasses);
    }

    // Delicate cheek blush strictly inside face outline
    if (style.blushStyle !== 'none') {
      rect(20, hy + 14, 2, 1, p.blush);
      rect(31, hy + 14, 2, 1, p.blush);
    }

    // Joyful Tuber Simulator bright white smile with warm corners
    px(29, hy + 14, p.mouth);
    rect(23, hy + 15, 6, 1, p.mouth);
    px(23, hy + 16, p.mouth);
    rect(24, hy + 16, 4, 1, p.eyeWhite);
    px(28, hy + 16, p.mouth);
    rect(24, hy + 17, 4, 1, p.skinShade);
  } else {
    // Back 3/4 view with rounded hair volume, glossy sheen arc, shaded nape, and left ear peek
    rect(23, hy + 1, 13, 1, p.hair);
    rect(20, hy + 2, 18, 2, p.hair);
    rect(19, hy + 4, 21, 12, p.hair);
    rect(39, hy + 7, 2, 7, p.hairShade);
    rect(20, hy + 16, 18, 2, p.hairShade);
    rect(22, hy + 18, 14, 1, p.hairShade);
    rect(33, hy + 6, 7, 10, p.hairShade);
    rect(21, hy + 14, 16, 3, p.hairShade);
    rect(24, hy + 3, 7, 1, p.hairHighlight);
    rect(22, hy + 4, 3, 1, p.hairHighlight);
    rect(30, hy + 4, 3, 1, p.hairHighlight);
    // Left ear/cheek peek
    rect(19, hy + 10, 2, 3, p.skin);
    px(19, hy + 13, p.skinShade);
  }

  // --- Crisp Outlined Headwear (rows 2..11, centered on x = 21..37) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(20, hy, 18, 3, p.outline);
      rect(21, hy + 1, 16, 1, p.hatMain);
      rect(20, hy - 7, 6, 7, p.outline);
      rect(21, hy - 6, 4, 5, p.hatMain);
      rect(22, hy - 5, 2, 3, p.hatAccent);
      rect(32, hy - 7, 6, 7, p.outline);
      rect(33, hy - 6, 4, 5, p.hatMain);
      rect(34, hy - 5, 2, 3, p.hatAccent);
      break;
    case 'witch_hat':
      rect(15, hy + 1, 28, 3, p.outline);
      rect(16, hy + 2, 26, 1, p.hatMain);
      rect(21, hy - 2, 16, 4, p.outline);
      rect(22, hy - 1, 14, 3, p.hatMain);
      rect(24, hy - 5, 10, 3, p.outline);
      rect(25, hy - 4, 8, 3, p.hatMain);
      rect(27, hy - 8, 6, 3, p.outline);
      rect(28, hy - 7, 4, 3, p.hatMain);
      rect(29, hy - 9, 3, 2, p.outline);
      px(30, hy - 8, p.hatMain);
      rect(22, hy, 14, 1, p.hatAccent);
      break;
    case 'beret':
      rect(18, hy - 4, 22, 5, p.outline);
      rect(19, hy - 3, 20, 3, p.hatMain);
      rect(31, hy - 6, 3, 2, p.outline);
      px(32, hy - 5, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(17, hy + 1, 24, 3, p.outline);
      rect(18, hy + 2, 22, 1, p.hatMain);
      rect(21, hy - 4, 16, 5, p.outline);
      rect(22, hy - 3, 14, 4, p.hatMain);
      rect(22, hy, 14, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(20, hy - 5, 5, 5, p.outline);
      rect(21, hy - 4, 3, 3, p.hatMain);
      rect(22, hy - 3, 2, 2, p.hatAccent);
      rect(33, hy - 5, 5, 5, p.outline);
      rect(34, hy - 4, 3, 3, p.hatMain);
      rect(34, hy - 3, 2, 2, p.hatAccent);
      rect(21, hy, 16, 1, p.hatMain);
      break;
    case 'headphones':
      rect(20, hy - 2, 18, 3, p.outline);
      rect(21, hy - 1, 16, 1, p.hatMain);
      rect(15, hy + 8, 4, 8, p.outline);
      rect(16, hy + 9, 2, 6, p.hatAccent);
      rect(39, hy + 8, 4, 8, p.outline);
      rect(40, hy + 9, 2, 6, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(20, hy - 4, 7, 5, p.outline);
      rect(21, hy - 3, 5, 3, p.hatMain);
      rect(31, hy - 4, 7, 5, p.outline);
      rect(32, hy - 3, 5, 3, p.hatMain);
      rect(26, hy - 3, 6, 4, p.outline);
      rect(27, hy - 2, 4, 2, p.hatAccent);
      break;
    case 'crown':
      // Iconic 15px bright golden mini crown (x = 22..36, y = hy-7..hy)
      rect(23, hy - 7, 2, 1, p.outline);
      rect(28, hy - 7, 3, 1, p.outline);
      rect(34, hy - 7, 2, 1, p.outline);
      rect(22, hy - 6, 15, 2, p.outline);
      rect(23, hy - 6, 2, 2, p.hatMain);
      rect(28, hy - 6, 3, 2, p.hatMain);
      rect(34, hy - 6, 2, 2, p.hatMain);
      rect(22, hy - 4, 15, 4, p.outline);
      rect(23, hy - 4, 13, 4, p.hatMain);
      // Soft crown gold rim shading & 3 bright jewels
      rect(23, hy - 4, 3, 3, p.eyeWhite);
      rect(24, hy - 4, 2, 3, p.hatMain);
      rect(25, hy - 2, 2, 2, p.hatAccent);
      rect(28, hy - 2, 3, 2, p.hatAccent);
      rect(32, hy - 2, 2, 2, p.hatAccent);
      rect(22, hy, 15, 1, p.outline);
      break;
    case 'none':
      break;
  }

  // --- Cozy Sloped 3/4 Sweater Torso (by = 32 + bob, rows 32..50, x = 20..39) ---
  rect(25, by, 8, 2, p.outline);
  rect(26, by, 6, 2, p.skinShade);
  rect(23, by + 1, 13, 1, p.outline);
  rect(26, by + 1, 6, 1, p.skinShade);
  rect(21, by + 2, 17, 1, p.outline);
  rect(22, by + 2, 15, 1, p.sweater);
  rect(20, by + 3, 20, 14, p.outline);
  rect(21, by + 3, 18, 14, p.sweater);
  // Tapered bottom ribbed hem
  rect(21, by + 17, 18, 2, p.outline);
  rect(22, by + 17, 16, 1, p.sweaterShade);
  rect(21, by + 18, 18, 1, p.outline);

  // Clean 3-tone Tuber cel-shading on sweater
  rect(22, by + 2, 5, 1, p.sweaterLight);
  rect(21, by + 3, 6, 12, p.sweaterLight);
  rect(34, by + 2, 3, 1, p.sweaterShade);
  rect(34, by + 3, 5, 14, p.sweaterShade);
  rect(22, by + 16, 16, 1, p.sweaterShade);

  if (isFront) {
    // Clean curved sweater neckline (zero white bib)
    rect(26, by + 2, 6, 1, p.sweaterShade);
    rect(27, by + 3, 4, 1, p.sweaterShade);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(27, by + 3, 4, 10, p.neckMain);
      rect(27, by + 3, 4, 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(24, by + 2, 10, 2, p.neckMain);
      rect(28, by + 2, 2, 2, p.neckAccent);
    } else {
      rect(23, by + 2, 12, 3, p.neckMain);
      rect(26, by + 5, 4, 5, p.neckMain);
      rect(27, by + 5, 2, 2, p.neckAccent);
    }
  }

  // --- Natural Integrated 3/4 Arms ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Far/left arm extending forward-left typing on keyboard
    rect(17, by + 5, 4, 6, p.outline);
    rect(18, by + 5, 3, 5, p.sweaterLight);
    rect(11, by + 10 + typeA, 9, 5, p.outline);
    rect(12, by + 11 + typeA, 7, 3, p.sweaterLight);
    rect(10, by + 11 + typeA, 4, 3, p.outline);
    rect(11, by + 12 + typeA, 3, 2, p.skin);
    // Near/right arm curving across chest to forward typing hand
    rect(35, by + 5, 6, 8, p.outline);
    rect(35, by + 5, 5, 7, p.sweater);
    rect(38, by + 6, 2, 6, p.sweaterShade);
    rect(25, by + 12 + typeB, 14, 5, p.outline);
    rect(26, by + 13 + typeB, 12, 3, p.sweater);
    rect(26, by + 15 + typeB, 11, 1, p.sweaterShade);
    rect(21, by + 13 + typeB, 6, 4, p.outline);
    rect(22, by + 14 + typeB, 4, 2, p.skin);
  } else if (isCelebrate) {
    // Joyful raised arms angled up-outward
    rect(16, by + 1, 5, 6, p.outline);
    rect(17, by + 2, 3, 4, p.sweaterLight);
    rect(13, by - 5, 5, 7, p.outline);
    rect(14, by - 4, 3, 5, p.sweaterLight);
    rect(11, by - 9, 5, 5, p.outline);
    rect(12, by - 8, 3, 3, p.skin);

    rect(38, by + 1, 5, 6, p.outline);
    rect(38, by + 2, 3, 4, p.sweaterShade);
    rect(40, by - 5, 5, 7, p.outline);
    rect(41, by - 4, 3, 5, p.sweaterShade);
    rect(41, by - 9, 5, 5, p.outline);
    rect(42, by - 8, 3, 3, p.skin);

    const sy = step % 2 === 0 ? 0 : 2;
    rect(6, hy - sy, 3, 1, '#FFE066');
    rect(7, hy - 1 - sy, 1, 3, '#FFE066');
    rect(47, hy - 3 + sy, 3, 1, '#FFE066');
    rect(48, hy - 4 + sy, 1, 3, '#FFE066');
  } else if (pose === 'sit_idle') {
    // Far/left arm hugging smoothly forward-left toward armrest/lap
    rect(17, by + 5, 4, 9, p.outline);
    rect(18, by + 5, 3, 8, p.sweaterLight);
    rect(16, by + 9, 5, 6, p.outline);
    rect(17, by + 10, 3, 4, p.sweaterLight);
    rect(15, by + 13, 5, 4, p.outline);
    rect(16, by + 14, 3, 2, p.skin);
    px(16, by + 16, p.skinShade);

    // Near/right arm curving gracefully from right shoulder onto lap
    rect(36, by + 4, 5, 10, p.outline);
    rect(36, by + 4, 4, 9, p.sweater);
    rect(38, by + 5, 2, 8, p.sweaterShade);
    // Soft inner elbow crease (never a rigid vertical wall)
    rect(35, by + 7, 1, 5, p.sweaterShade);
    rect(35, by + 12, 1, 2, p.outline);
    rect(29, by + 13, 11, 5, p.outline);
    rect(30, by + 14, 9, 3, p.sweater);
    rect(30, by + 16, 8, 1, p.sweaterShade);
    rect(26, by + 14, 5, 4, p.outline);
    rect(27, by + 15, 3, 2, p.skin);
    px(27, by + 17, p.skinShade);
  } else {
    // Natural integrated standing/walking sleeves hugging the 20px torso
    const swing = isWalk ? (step === 1 ? -2 : step === 3 ? 2 : 0) : 0;
    rect(16, by + 4 + swing, 5, 13, p.outline);
    rect(17, by + 4 + swing, 3, 10, p.sweaterLight);
    rect(20, by + 6 + swing, 1, 6, p.sweaterShade);
    rect(17, by + 14 + swing, 3, 2, p.skin);

    rect(38, by + 4 - swing, 5, 13, p.outline);
    rect(39, by + 4 - swing, 3, 10, p.sweaterShade);
    rect(38, by + 5 - swing, 1, 6, p.sweater);
    rect(39, by + 14 - swing, 3, 2, p.skinShade);
  }

  // --- True 2:1 Isometric Seated Legs (rows 50..74, hips pinned at row 54) or Grounded Standing Legs (rows 50..76) ---
  if (isSit) {
    const ly = 50 + bob;
    // Hips & thighs resting deeply on chair cushion and sloping forward-left at 2:1 angle
    rect(20, ly, 19, 4, p.outline);
    rect(21, ly, 8, 3, p.pantsShade);
    rect(29, ly, 9, 3, p.pants);
    rect(16, ly + 2, 21, 5, p.outline);
    rect(17, ly + 3, 9, 3, p.pantsShade);
    rect(26, ly + 3, 10, 3, p.pants);
    rect(13, ly + 5, 21, 5, p.outline);
    rect(14, ly + 6, 8, 3, p.pantsShade);
    rect(22, ly + 6, 11, 3, p.pants);
    // Subtle inner knee crease
    rect(21, ly + 6, 1, 3, p.outline);

    // Bent shins dropping cleanly over the front-left edge of the chair cushion
    rect(13, ly + 8, 7, 12, p.outline);
    rect(14, ly + 8, 5, 11, p.pantsShade);
    rect(20, ly + 9, 7, 13, p.outline);
    rect(21, ly + 9, 5, 12, p.pants);

    // Sleek cozy seated sneakers resting near the floor (rows 68..74)
    rect(9, ly + 18, 10, 5, p.outline);
    rect(10, ly + 19, 8, 2, p.shoeSole);
    rect(11, ly + 19, 4, 1, p.shoes);
    rect(10, ly + 21, 8, 1, p.outline);

    rect(16, ly + 20, 10, 5, p.outline);
    rect(17, ly + 21, 8, 2, p.shoes);
    rect(17, ly + 23, 8, 1, p.shoeSole);
  } else {
    const ly = 50;
    if (bob < 0) {
      // Keep waist connected to grounded legs during idle breath bob
      rect(21, 49, 17, 2, p.outline);
      rect(22, 49, 7, 2, p.pants);
      rect(30, 49, 7, 2, p.pantsShade);
    }
    const leftLift = isWalk && step === 1 ? -2 : 0;
    const rightLift = isWalk && step === 3 ? -2 : 0;
    // Left standing leg + grounded sneaker at y = 76
    rect(21, ly + leftLift, 8, 22, p.outline);
    rect(22, ly + leftLift, 6, 21, p.pants);
    rect(19, ly + 22 + leftLift, 10, 5, p.outline);
    rect(20, ly + 23 + leftLift, 8, 2, p.shoes);
    rect(20, ly + 25 + leftLift, 8, 1, p.shoeSole);

    // Right standing leg + grounded sneaker at y = 76
    rect(30, ly + rightLift, 8, 22, p.outline);
    rect(31, ly + rightLift, 6, 21, p.pantsShade);
    rect(30, ly + 22 + rightLift, 10, 5, p.outline);
    rect(31, ly + 23 + rightLift, 8, 2, p.shoes);
    rect(31, ly + 25 + rightLift, 8, 1, p.shoeSole);
  }
}
