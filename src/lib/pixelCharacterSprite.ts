import {
  HAIR_SHADES,
  HAT_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import type { CharacterStyle } from '../types/loftin.ts';

export const PIXEL_SPRITE_WIDTH = 32;
export const PIXEL_SPRITE_HEIGHT = 44;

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
  const sweater = ensureReadableColor(rawSweater, 78);
  const sweaterLight = adjustColor(sweater, 1.14, 18);
  const sweaterShade = adjustColor(sweater, 0.76);

  const hairOpt = HAIR_SHADES.find(
    (h) => h.value.toUpperCase() === style.hairTint.toUpperCase(),
  );
  const rawHair = hairOpt ? hairOpt.preview : '#3A353D';
  const hair = ensureReadableColor(rawHair, 60);
  const hairHighlight = adjustColor(hair, 1.24, 34);
  const hairShade = adjustColor(hair, 0.74);

  const hatOpt = HAT_OPTIONS.find((h) => h.id === style.hatId) ?? HAT_OPTIONS[0]!;
  const neckOpt = NECK_OPTIONS.find((n) => n.id === style.neckId) ?? NECK_OPTIONS[0]!;
  const blushSpec = getBlushSpec(style.blushStyle);

  const eye =
    style.eyeColor && style.eyeColor !== 'default'
      ? ensureReadableColor(style.eyeColor, 38)
      : '#241B19';

  return {
    outline: '#1A1413',
    skin: '#F8D4B6',
    skinShade: '#E2AC88',
    hair,
    hairHighlight,
    hairShade,
    sweater,
    sweaterLight,
    sweaterShade,
    collar: '#F0EDE7',
    pants: '#5B514B',
    pantsShade: '#423935',
    shoes: '#ECE7DF',
    shoeSole: '#ABA298',
    eye,
    eyeWhite: '#FAF8F5',
    eyeShine: '#FFFFFF',
    mouth: '#BD7A68',
    blush: blushSpec.color,
    glasses: ensureReadableColor(style.glassesColor || '#8C5B3E', 58),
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

  const hy = 7 + bob;
  const by = 23 + bob;

  // --- Rounded 3/4 Chibi Head Silhouette (canonical facing left, 16px wide x 16px tall) ---
  rect(11, hy, 10, 1, p.outline);
  rect(9, hy + 1, 14, 1, p.outline);
  rect(8, hy + 2, 16, 2, p.outline);
  rect(7, hy + 4, 18, 7, p.outline);
  rect(8, hy + 11, 16, 2, p.outline);
  rect(9, hy + 13, 14, 1, p.outline);
  rect(11, hy + 14, 10, 1, p.outline);

  if (isFront) {
    // Hair cap & back side volume
    rect(11, hy + 1, 10, 1, p.hair);
    rect(9, hy + 2, 14, 2, p.hair);
    rect(8, hy + 4, 16, 7, p.hair);
    rect(9, hy + 11, 14, 2, p.hair);
    // Warm glossy highlight arc across top hair crown (always readable vs dark walls)
    rect(11, hy + 2, 9, 1, p.hairHighlight);
    rect(9, hy + 3, 4, 1, p.hairHighlight);
    rect(17, hy + 3, 4, 1, p.hairHighlight);
    // Side/back hair shade
    rect(21, hy + 5, 3, 6, p.hairShade);
    rect(19, hy + 11, 4, 2, p.hairShade);

    // Rounded warm peach face (shifted slightly left for 3/4 isometric perspective)
    rect(10, hy + 5, 10, 7, p.skin);
    rect(9, hy + 6, 12, 5, p.skin);
    rect(11, hy + 12, 8, 2, p.skin);
    rect(12, hy + 13, 6, 1, p.skin);
    // Trailing cheek / jaw shadow
    rect(19, hy + 7, 2, 4, p.skinShade);
    rect(17, hy + 12, 2, 1, p.skinShade);
    rect(12, hy + 13, 6, 1, p.skinShade);

    // Small ear peeking on trailing (right) side
    rect(21, hy + 8, 2, 3, p.outline);
    rect(21, hy + 9, 1, 2, p.skin);
    px(22, hy + 10, p.skinShade);

    // Layered bangs dipping over forehead
    rect(9, hy + 4, 11, 1, p.hair);
    px(9, hy + 5, p.hair);
    px(10, hy + 5, p.hair);
    px(12, hy + 5, p.hair);
    px(13, hy + 5, p.hair);
    px(17, hy + 5, p.hair);
    px(18, hy + 5, p.hair);
    px(19, hy + 5, p.hair);
    // Subtle eyebrows
    rect(10, hy + 6, 3, 1, p.hairShade);
    rect(16, hy + 6, 3, 1, p.hairShade);

    // Expressive 3x3 chibi eyes (sclera + iris + catchlight) or cozy blink line
    if (blink) {
      rect(10, hy + 8, 3, 1, p.outline);
      rect(16, hy + 8, 3, 1, p.outline);
    } else {
      // Left eye
      rect(10, hy + 7, 3, 3, p.eyeWhite);
      rect(10, hy + 7, 2, 3, p.eye);
      px(10, hy + 7, p.eyeShine);
      px(10, hy + 9, p.eye);
      // Right eye
      rect(16, hy + 7, 3, 3, p.eyeWhite);
      rect(16, hy + 7, 2, 3, p.eye);
      px(16, hy + 7, p.eyeShine);
      px(16, hy + 9, p.eye);
    }

    // Rosy cheek blush
    if (style.blushStyle !== 'none') {
      rect(9, hy + 10, 2, 1, p.blush);
      rect(18, hy + 10, 2, 1, p.blush);
    }

    // Cute subtle smile
    px(13, hy + 11, p.mouth);
    px(14, hy + 11, p.mouth);
    px(15, hy + 12, p.mouth);

    // Crisp glasses rims + bridge
    if (style.glassesEnabled) {
      rect(9, hy + 6, 5, 1, p.glasses);
      rect(9, hy + 10, 5, 1, p.glasses);
      rect(9, hy + 7, 1, 3, p.glasses);
      rect(13, hy + 7, 1, 3, p.glasses);
      rect(14, hy + 8, 2, 1, p.glasses);
      rect(15, hy + 6, 5, 1, p.glasses);
      rect(15, hy + 10, 5, 1, p.glasses);
      rect(15, hy + 7, 1, 3, p.glasses);
      rect(19, hy + 7, 1, 3, p.glasses);
      px(20, hy + 7, p.glasses);
    }
  } else {
    // Crisp back 3/4 view with rounded hair volume, glossy sheen arc & clear ear/cheek peek
    rect(11, hy + 1, 10, 1, p.hair);
    rect(9, hy + 2, 14, 2, p.hair);
    rect(8, hy + 4, 16, 7, p.hair);
    rect(9, hy + 11, 14, 2, p.hair);
    rect(11, hy + 13, 10, 1, p.hairShade);
    // Bright top hair sheen arc so dark hair reads clearly
    rect(11, hy + 2, 9, 1, p.hairHighlight);
    rect(10, hy + 3, 11, 1, p.hairHighlight);
    rect(13, hy + 4, 6, 1, p.hairHighlight);
    // Lower nape & side hair depth
    rect(9, hy + 11, 14, 2, p.hairShade);
    rect(19, hy + 6, 5, 6, p.hairShade);
    // Side ear/cheek peek on turned (left) side
    rect(8, hy + 8, 2, 3, p.skin);
    px(8, hy + 10, p.skinShade);
  }

  // --- Headwear (optional, crisp 32x44 shapes) ---
  switch (style.hatId) {
    case 'bunny_beanie':
      rect(9, hy - 1, 14, 4, p.outline);
      rect(10, hy, 12, 2, p.hatMain);
      rect(10, hy - 5, 4, 5, p.outline);
      rect(11, hy - 4, 2, 4, p.hatMain);
      px(11, hy - 2, p.hatAccent);
      rect(18, hy - 5, 4, 5, p.outline);
      rect(19, hy - 4, 2, 4, p.hatMain);
      px(19, hy - 2, p.hatAccent);
      break;
    case 'witch_hat':
      rect(5, hy + 2, 22, 2, p.outline);
      rect(6, hy + 2, 20, 1, p.hatMain);
      rect(9, hy - 1, 14, 3, p.hatMain);
      rect(11, hy - 3, 10, 2, p.hatMain);
      rect(13, hy - 5, 6, 2, p.hatMain);
      rect(15, hy - 6, 3, 1, p.hatMain);
      rect(9, hy + 1, 14, 1, p.hatAccent);
      break;
    case 'beret':
      rect(9, hy - 2, 15, 4, p.outline);
      rect(10, hy - 1, 13, 3, p.hatMain);
      rect(12, hy - 2, 9, 1, p.hatMain);
      rect(16, hy - 4, 2, 2, p.hatAccent);
      break;
    case 'bucket_hat':
      rect(6, hy + 2, 20, 2, p.outline);
      rect(7, hy + 2, 18, 1, p.hatMain);
      rect(9, hy - 1, 14, 3, p.outline);
      rect(10, hy, 12, 2, p.hatMain);
      rect(10, hy + 1, 12, 1, p.hatAccent);
      break;
    case 'cat_ears':
      rect(9, hy - 4, 4, 4, p.outline);
      rect(10, hy - 3, 2, 3, p.hatMain);
      px(10, hy - 1, p.hatAccent);
      rect(19, hy - 4, 4, 4, p.outline);
      rect(20, hy - 3, 2, 3, p.hatMain);
      px(20, hy - 1, p.hatAccent);
      rect(10, hy, 12, 2, p.hatMain);
      break;
    case 'headphones':
      rect(9, hy - 1, 14, 2, p.outline);
      rect(10, hy - 1, 12, 1, p.hatMain);
      rect(6, hy + 6, 3, 6, p.outline);
      rect(7, hy + 7, 2, 4, p.hatMain);
      rect(6, hy + 8, 1, 2, p.hatAccent);
      rect(23, hy + 6, 3, 6, p.outline);
      rect(23, hy + 7, 2, 4, p.hatMain);
      rect(25, hy + 8, 1, 2, p.hatAccent);
      break;
    case 'ribbon_bow':
      rect(11, hy - 2, 4, 3, p.outline);
      rect(12, hy - 1, 2, 2, p.hatMain);
      rect(17, hy - 2, 4, 3, p.outline);
      rect(18, hy - 1, 2, 2, p.hatMain);
      rect(15, hy - 1, 2, 2, p.hatAccent);
      break;
    case 'crown':
      rect(10, hy - 3, 12, 4, p.outline);
      rect(11, hy - 1, 10, 2, p.hatMain);
      px(11, hy - 2, p.hatMain);
      rect(15, hy - 2, 2, 1, p.hatMain);
      px(20, hy - 2, p.hatMain);
      rect(15, hy - 1, 2, 1, p.hatAccent);
      break;
    case 'none':
      break;
  }

  // --- Neck ---
  rect(14, hy + 15, 4, 2, p.skinShade);
  rect(13, hy + 15, 1, 1, p.outline);
  rect(18, hy + 15, 1, 1, p.outline);

  // --- Rounded Isometric Torso & 3-Tone Sweater ---
  rect(10, by, 12, 1, p.outline);
  rect(9, by + 1, 14, 9, p.outline);
  rect(10, by + 10, 12, 1, p.outline);

  rect(10, by + 1, 12, 8, p.sweater);
  rect(10, by + 1, 4, 6, p.sweaterLight);
  rect(18, by + 1, 4, 8, p.sweaterShade);
  rect(10, by + 8, 12, 2, p.sweaterShade);

  if (isFront) {
    // Crisp shirt collar & V-neck detail
    rect(13, by, 6, 2, p.collar);
    rect(14, by + 2, 4, 1, p.collar);
  }

  // Neckwear accessory
  if (style.neckId !== 'none' && isFront) {
    if (style.neckId === 'necktie') {
      rect(15, by + 2, 2, 6, p.neckMain);
      px(15, by + 2, p.neckAccent);
      px(16, by + 8, p.neckMain);
    } else if (style.neckId === 'pearl_necklace') {
      rect(12, by + 2, 8, 1, p.neckMain);
      px(14, by + 2, p.neckAccent);
      px(17, by + 2, p.neckAccent);
    } else {
      rect(11, by + 1, 10, 2, p.neckMain);
      rect(13, by + 3, 3, 4, p.neckMain);
      rect(14, by + 2, 2, 1, p.neckAccent);
    }
  }

  // --- Expressive Arms & Pose Animation ---
  if (pose === 'sit_typing') {
    const typeA = step % 2 === 0 ? 0 : 1;
    const typeB = step % 2 === 0 ? 1 : 0;
    // Forward-left arm typing actively
    rect(5, by + 4 + typeA, 6, 4, p.outline);
    rect(6, by + 4 + typeA, 4, 2, p.sweaterLight);
    rect(5, by + 5 + typeA, 2, 2, p.skin);
    px(6, by + 5 + typeA, p.skinShade);
    // Trailing arm reaching forward-right
    rect(21, by + 4 + typeB, 6, 4, p.outline);
    rect(22, by + 4 + typeB, 4, 2, p.sweaterShade);
    rect(25, by + 5 + typeB, 2, 2, p.skin);
  } else if (isCelebrate) {
    // Raised joyful arms + golden pixel stars above head
    rect(5, by - 5, 5, 9, p.outline);
    rect(6, by - 3, 3, 6, p.sweaterLight);
    rect(6, by - 5, 3, 2, p.skin);
    rect(22, by - 5, 5, 9, p.outline);
    rect(23, by - 3, 3, 6, p.sweaterShade);
    rect(23, by - 5, 3, 2, p.skin);
    const sy = step % 2 === 0 ? 0 : 2;
    rect(4, hy - 2 + sy, 3, 1, '#FFE066');
    rect(5, hy - 3 + sy, 1, 3, '#FFE066');
    rect(25, hy - 4 - (sy === 0 ? 0 : 1), 3, 1, '#FFE066');
    rect(26, hy - 5 - (sy === 0 ? 0 : 1), 1, 3, '#FFE066');
  } else {
    const swing = isWalk ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
    // Left arm relaxed / pocketed
    rect(6, by + 2 + swing, 4, 8, p.outline);
    rect(7, by + 2 + swing, 2, 5, p.sweaterLight);
    rect(7, by + 7 + swing, 2, 2, p.skin);
    // Right arm relaxed / pocketed
    rect(22, by + 2 - swing, 4, 8, p.outline);
    rect(23, by + 2 - swing, 2, 5, p.sweaterShade);
    rect(23, by + 7 - swing, 2, 2, p.skinShade);
  }

  // --- Seated Knees or Standing Legs + Crisp Sneakers ---
  const ly = 33 + bob;
  if (isSit) {
    // Compact seated trousers + knees
    rect(9, ly, 14, 5, p.outline);
    rect(10, ly, 5, 4, p.pants);
    rect(17, ly, 5, 4, p.pantsShade);
    rect(15, ly, 2, 3, p.pantsShade);
    // Crisp seated sneakers with soles
    rect(9, ly + 4, 6, 4, p.outline);
    rect(10, ly + 5, 4, 2, p.shoes);
    rect(10, ly + 6, 4, 1, p.shoeSole);
    rect(17, ly + 4, 6, 4, p.outline);
    rect(18, ly + 5, 4, 2, p.shoes);
    rect(18, ly + 6, 4, 1, p.shoeSole);
  } else {
    const leftLift = isWalk && step === 1 ? -1 : 0;
    const rightLift = isWalk && step === 3 ? -1 : 0;
    // Left leg
    rect(10, ly + leftLift, 5, 7, p.outline);
    rect(11, ly + leftLift, 3, 6, p.pants);
    // Left sneaker
    rect(9, ly + 6 + leftLift, 6, 4, p.outline);
    rect(10, ly + 7 + leftLift, 4, 2, p.shoes);
    rect(10, ly + 8 + leftLift, 4, 1, p.shoeSole);
    // Right leg
    rect(17, ly + rightLift, 5, 7, p.outline);
    rect(18, ly + rightLift, 3, 6, p.pantsShade);
    // Right sneaker
    rect(17, ly + 6 + rightLift, 6, 4, p.outline);
    rect(18, ly + 7 + rightLift, 4, 2, p.shoes);
    rect(18, ly + 8 + rightLift, 4, 1, p.shoeSole);
  }
}
