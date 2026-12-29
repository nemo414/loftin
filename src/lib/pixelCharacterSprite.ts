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
      ? '#1B1D24'
      : ensureReadableColor(rawGlasses, 40);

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

  const hy = 8 + bob;
  const by = 22 + bob;

  // --- Rounded 14x14 Head (x = 9..22, y = hy..hy+13, canonical facing left) ---
  rect(12, hy, 8, 1, p.outline);
  rect(10, hy + 1, 12, 1, p.outline);
  rect(9, hy + 2, 14, 9, p.outline);
  rect(10, hy + 11, 12, 1, p.outline);
  rect(11, hy + 12, 10, 1, p.outline);
  rect(12, hy + 13, 8, 1, p.outline);

  if (isFront) {
    // Full hair mass + subtle right shading
    rect(11, hy + 1, 10, 1, p.hair);
    rect(10, hy + 2, 12, 9, p.hair);
    rect(11, hy + 11, 10, 1, p.hair);
    rect(19, hy + 2, 3, 9, p.hairShade);
    rect(18, hy + 10, 3, 1, p.hairShade);
    rect(17, hy + 11, 4, 1, p.hairShade);
    // 5px subtle gloss highlight
    px(13, hy + 2, p.hairHighlight);
    px(14, hy + 2, p.hairHighlight);
    px(15, hy + 2, p.hairHighlight);
    px(12, hy + 3, p.hairHighlight);
    px(16, hy + 3, p.hairHighlight);

    // Clean bright peach 3/4 face (x = 10..18, y = hy+5..hy+12)
    rect(10, hy + 5, 9, 6, p.skin);
    rect(11, hy + 11, 7, 1, p.skin);
    rect(12, hy + 12, 6, 1, p.skinShade);
    px(18, hy + 10, p.skinShade);
    px(17, hy + 11, p.skinShade);

    // Sweeping side bangs framing forehead
    rect(10, hy + 3, 10, 2, p.hair);
    px(10, hy + 5, p.hair);
    px(18, hy + 5, p.hair);
    px(19, hy + 5, p.hair);

    // Trailing ear
    px(20, hy + 6, p.skin);
    px(20, hy + 7, p.skinShade);

    // Crystal-clear 2x2 eyes (1x2 dark pupil + 1x2 white sclera) or calm 3px blink
    if (blink) {
      rect(10, hy + 7, 3, 1, p.outline);
      rect(15, hy + 7, 3, 1, p.outline);
    } else {
      px(11, hy + 6, p.eye);
      px(11, hy + 7, p.eye);
      px(12, hy + 6, p.eyeWhite);
      px(12, hy + 7, p.eyeWhite);
      px(16, hy + 6, p.eye);
      px(16, hy + 7, p.eye);
      px(17, hy + 6, p.eyeWhite);
      px(17, hy + 7, p.eyeWhite);
    }

    // Ultra-clean 1px glasses wrapping the open 2x2 lenses, or subtle brows when off
    if (style.glassesEnabled) {
      rect(11, hy + 5, 2, 1, p.glasses);
      rect(16, hy + 5, 2, 1, p.glasses);
      rect(11, hy + 8, 2, 1, p.glasses);
      rect(16, hy + 8, 2, 1, p.glasses);
      px(10, hy + 6, p.glasses);
      px(10, hy + 7, p.glasses);
      px(13, hy + 6, p.glasses);
      px(13, hy + 7, p.glasses);
      px(15, hy + 6, p.glasses);
      px(15, hy + 7, p.glasses);
      px(18, hy + 6, p.glasses);
      px(18, hy + 7, p.glasses);
      px(14, hy + 6, p.glasses);
      px(19, hy + 6, p.glasses);
    } else {
      rect(11, hy + 5, 2, 1, p.hairShade);
      rect(16, hy + 5, 2, 1, p.hairShade);
    }

    // Optional soft 1px blush beside bottom rims (row hy+9 stays clean skin gap)
    if (style.blushStyle !== 'none') {
      px(10, hy + 8, p.blush);
      px(18, hy + 8, p.blush);
    }

    // Crisp 3px warm smile separated by clean skin gap at hy+9
    rect(13, hy + 10, 3, 1, p.mouth);
  } else {
    // Back 3/4 view with rounded hair mass, top sheen arc, shaded nape, and 1px left ear peek
    rect(11, hy + 1, 10, 1, p.hair);
    rect(10, hy + 2, 12, 9, p.hair);
    rect(11, hy + 11, 10, 1, p.hairShade);
    rect(18, hy + 4, 4, 7, p.hairShade);
    rect(11, hy + 9, 9, 2, p.hairShade);
    px(13, hy + 2, p.hairHighlight);
    px(14, hy + 2, p.hairHighlight);
    px(15, hy + 2, p.hairHighlight);
    px(12, hy + 3, p.hairHighlight);
    px(16, hy + 3, p.hairHighlight);
    px(10, hy + 6, p.skin);
    px(10, hy + 7, p.skinShade);
  }

  // --- Crisp Outlined Headwear (rows 2..8, centered on x = 10..21) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(10, hy, 12, 2, p.outline);
      rect(11, hy, 10, 1, p.hatMain);
      rect(10, hy - 4, 4, 4, p.outline);
      rect(11, hy - 3, 2, 2, p.hatAccent);
      rect(11, hy - 1, 2, 1, p.hatMain);
      rect(17, hy - 4, 4, 4, p.outline);
      rect(18, hy - 3, 2, 2, p.hatAccent);
      rect(18, hy - 1, 2, 1, p.hatMain);
      break;
    case 'witch_hat':
      rect(8, hy + 1, 16, 2, p.outline);
      rect(9, hy + 1, 14, 1, p.hatMain);
      rect(11, hy - 1, 10, 2, p.outline);
      rect(12, hy - 1, 8, 2, p.hatMain);
      rect(13, hy - 3, 6, 2, p.outline);
      rect(14, hy - 3, 4, 2, p.hatMain);
      rect(15, hy - 5, 3, 2, p.outline);
      px(16, hy - 4, p.hatMain);
      rect(12, hy, 8, 1, p.hatAccent);
      break;
    case 'beret':
      rect(9, hy - 2, 13, 3, p.outline);
      rect(10, hy - 1, 11, 2, p.hatMain);
      px(17, hy - 3, p.outline);
      px(17, hy - 2, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(9, hy + 1, 14, 2, p.outline);
      rect(10, hy + 1, 12, 1, p.hatMain);
      rect(11, hy - 2, 10, 3, p.outline);
      rect(12, hy - 1, 8, 2, p.hatMain);
      rect(12, hy, 8, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(10, hy - 3, 3, 3, p.outline);
      px(11, hy - 2, p.hatMain);
      px(11, hy - 1, p.hatAccent);
      rect(18, hy - 3, 3, 3, p.outline);
      px(19, hy - 2, p.hatMain);
      px(19, hy - 1, p.hatAccent);
      rect(11, hy, 10, 1, p.hatMain);
      break;
    case 'headphones':
      rect(10, hy - 1, 12, 2, p.outline);
      rect(11, hy, 10, 1, p.hatMain);
      rect(7, hy + 5, 3, 5, p.outline);
      rect(8, hy + 6, 1, 3, p.hatAccent);
      rect(21, hy + 5, 3, 5, p.outline);
      rect(22, hy + 6, 1, 3, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(11, hy - 2, 4, 3, p.outline);
      rect(12, hy - 1, 2, 1, p.hatMain);
      rect(16, hy - 2, 4, 3, p.outline);
      rect(17, hy - 1, 2, 1, p.hatMain);
      rect(14, hy - 1, 3, 2, p.outline);
      px(15, hy - 1, p.hatAccent);
      break;
    case 'crown':
      // Unmistakable 9px bright golden mini crown (x = 11..19, y = hy-4..hy)
      px(12, hy - 4, p.outline);
      px(15, hy - 4, p.outline);
      px(18, hy - 4, p.outline);
      rect(11, hy - 3, 9, 1, p.outline);
      px(12, hy - 3, p.hatMain);
      px(15, hy - 3, p.hatMain);
      px(18, hy - 3, p.hatMain);
      rect(11, hy - 2, 9, 2, p.outline);
      rect(12, hy - 2, 7, 2, p.hatMain);
      px(13, hy - 1, p.hatAccent);
      px(15, hy - 1, p.hatAccent);
      px(17, hy - 1, p.hatAccent);
      rect(11, hy, 9, 1, p.outline);
      break;
    case 'none':
      break;
  }

  // --- Full Cozy 18px-Wide Sweater Torso (by = 22 + bob, x = 7..24, y = by..by+13) ---
  rect(9, by, 14, 1, p.outline);
  rect(14, by, 4, 1, p.skinShade);
  rect(8, by + 1, 16, 1, p.outline);
  rect(9, by + 1, 14, 1, p.sweater);
  rect(7, by + 2, 18, 10, p.outline);
  rect(8, by + 2, 16, 10, p.sweater);
  rect(9, by + 1, 4, 1, p.sweaterLight);
  rect(8, by + 2, 5, 8, p.sweaterLight);
  rect(21, by + 2, 3, 10, p.sweaterShade);
  px(7, by + 12, p.outline);
  rect(8, by + 12, 16, 1, p.sweaterShade);
  px(24, by + 12, p.outline);
  rect(8, by + 13, 16, 1, p.outline);

  if (isFront) {
    // Subtle 2px collar hint
    px(15, by + 1, p.collar);
    px(16, by + 1, p.collar);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(15, by + 2, 2, 6, p.neckMain);
      px(15, by + 2, p.neckAccent);
    } else if (style.neckId === 'pearl_necklace') {
      rect(12, by + 1, 8, 1, p.neckMain);
      px(15, by + 1, p.neckAccent);
      px(16, by + 1, p.neckAccent);
    } else {
      rect(11, by + 1, 10, 2, p.neckMain);
      rect(13, by + 3, 3, 4, p.neckMain);
      px(14, by + 3, p.neckAccent);
    }
  }

  // --- Natural Arms & Pose Animation ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Left forearm extended forward-left typing on desk
    rect(3, by + 6 + typeA, 6, 4, p.outline);
    rect(4, by + 7 + typeA, 4, 2, p.sweaterLight);
    rect(3, by + 7 + typeA, 2, 2, p.skin);
    // Right forearm gently tucked forward
    rect(22, by + 6 + typeB, 4, 4, p.outline);
    rect(23, by + 7 + typeB, 2, 2, p.sweaterShade);
    px(24, by + 8 + typeB, p.skinShade);
  } else if (isCelebrate) {
    rect(4, by - 4, 4, 9, p.outline);
    rect(5, by - 1, 2, 5, p.sweaterLight);
    rect(5, by - 3, 2, 2, p.skin);
    rect(24, by - 4, 4, 9, p.outline);
    rect(25, by - 1, 2, 5, p.sweaterShade);
    rect(25, by - 3, 2, 2, p.skin);
    const sy = step % 2 === 0 ? 0 : 1;
    px(2, hy - sy, '#FFE066');
    px(3, hy - 1 - sy, '#FFE066');
    px(28, hy - 2 + sy, '#FFE066');
    px(27, hy - 1 + sy, '#FFE066');
  } else {
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    rect(4, by + 2 + swing, 4, 9, p.outline);
    rect(5, by + 3 + swing, 2, 6, p.sweaterLight);
    rect(5, by + 9 + swing, 2, 1, p.skin);
    rect(24, by + 2 - swing, 4, 9, p.outline);
    rect(25, by + 3 - swing, 2, 6, p.sweaterShade);
    rect(25, by + 9 - swing, 2, 1, p.skinShade);
  }

  // --- Seated Lap/Thighs (rows 36..40, zero shoes) or Grounded Standing Legs (rows 36..45) ---
  if (isSit) {
    const ly = by + 14;
    rect(8, ly, 16, 4, p.outline);
    rect(9, ly, 6, 3, p.pants);
    rect(17, ly, 6, 3, p.pantsShade);
    rect(9, ly + 4, 14, 1, p.outline);
  } else {
    const ly = 36;
    if (bob < 0) {
      // Keep waist connected to grounded legs during idle breath bob
      rect(9, 35, 14, 1, p.outline);
      rect(10, 35, 5, 1, p.pants);
      rect(17, 35, 5, 1, p.pantsShade);
    }
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    rect(9, ly + leftLift, 6, 7, p.outline);
    rect(10, ly + leftLift, 4, 6, p.pants);
    rect(8, ly + 7 + leftLift, 7, 3, p.outline);
    rect(9, ly + 8 + leftLift, 5, 1, p.shoes);
    rect(9, ly + 9 + leftLift, 5, 1, p.shoeSole);

    rect(17, ly + rightLift, 6, 7, p.outline);
    rect(18, ly + rightLift, 4, 6, p.pantsShade);
    rect(17, ly + 7 + rightLift, 7, 3, p.outline);
    rect(18, ly + 8 + rightLift, 5, 1, p.shoes);
    rect(18, ly + 9 + rightLift, 5, 1, p.shoeSole);
  }
}
