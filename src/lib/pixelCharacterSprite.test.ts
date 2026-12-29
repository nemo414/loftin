import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CHARACTER_STYLE } from '../store/useUserStore.ts';
import {
  PIXEL_SPRITE_HEIGHT,
  PIXEL_SPRITE_WIDTH,
  drawPixelCharacterFrame,
  resolvePixelSpriteFacing,
  resolvePixelSpritePalette,
  type PixelSpriteFacing,
  type PixelSpritePose,
} from './pixelCharacterSprite.ts';

function createMockCtx() {
  return {
    fillStyle: '',
    imageSmoothingEnabled: true,
    clearRect: vi.fn(),
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('pixelCharacterSprite helpers', () => {
  it('uses 46x64 Tuber Simulator pixel sprite dimensions and maps facings', () => {
    expect(PIXEL_SPRITE_WIDTH).toBe(46);
    expect(PIXEL_SPRITE_HEIGHT).toBe(64);
    expect(resolvePixelSpriteFacing(-Math.PI / 2)).toBe('backRight'); // chair 0 deg
    expect(resolvePixelSpriteFacing(0)).toBe('backLeft'); // chair 90 deg
    expect(resolvePixelSpriteFacing(Math.PI / 2)).toBe('frontLeft'); // chair 180 deg
    expect(resolvePixelSpriteFacing(Math.PI)).toBe('frontRight'); // chair 270 deg
  });

  it('produces readable non-black hex palette entries even for dark outfits and hair', () => {
    const defaultPal = resolvePixelSpritePalette(DEFAULT_CHARACTER_STYLE);
    const darkPal = resolvePixelSpritePalette({
      ...DEFAULT_CHARACTER_STYLE,
      sweaterTint: '#4D4F59',
      hairTint: '#5B5B66',
      hatId: 'headphones',
      neckId: 'necktie',
    });

    for (const pal of [defaultPal, darkPal]) {
      for (const value of Object.values(pal)) {
        expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
      expect(pal.hairHighlight).not.toBe('#000000');
      expect(pal.sweater).not.toBe('#000000');
    }
  });

  it('draws crisp pixels across all poses and facings without throwing', () => {
    const ctx = createMockCtx();
    const palette = resolvePixelSpritePalette({
      ...DEFAULT_CHARACTER_STYLE,
      glassesEnabled: true,
      hatId: 'bunny_beanie',
      neckId: 'ribbon_scarf_gold',
      blushStyle: 'rosy_pink',
    });
    const poses: readonly PixelSpritePose[] = [
      'sit_idle',
      'sit_typing',
      'stand_idle',
      'walk',
      'celebrate',
    ];
    const facings: readonly PixelSpriteFacing[] = [
      'frontLeft',
      'frontRight',
      'backLeft',
      'backRight',
    ];

    for (const pose of poses) {
      for (const facing of facings) {
        drawPixelCharacterFrame(ctx, {
          palette,
          style: {
            ...DEFAULT_CHARACTER_STYLE,
            glassesEnabled: true,
            hatId: 'bunny_beanie',
            neckId: 'ribbon_scarf_gold',
            blushStyle: 'rosy_pink',
          },
          facing,
          pose,
          frame: 1,
          blink: facing.startsWith('front'),
        });
      }
    }

    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, PIXEL_SPRITE_WIDTH, PIXEL_SPRITE_HEIGHT);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('angles seated legs forward-left down to y=61 and grounds standing shoes at y=62', () => {
    const palette = resolvePixelSpritePalette(DEFAULT_CHARACTER_STYLE);

    const recordBounds = (opts: { pose: PixelSpritePose; seated?: boolean }) => {
      const xs: number[] = [];
      const ys: number[] = [];
      const ctx = {
        fillStyle: '',
        imageSmoothingEnabled: true,
        clearRect: vi.fn(),
        fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
          for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
              xs.push(x + dx);
              ys.push(y + dy);
            }
          }
        }),
      } as unknown as CanvasRenderingContext2D;
      drawPixelCharacterFrame(ctx, {
        palette,
        style: DEFAULT_CHARACTER_STYLE,
        facing: 'frontLeft',
        pose: opts.pose,
        seated: opts.seated,
        frame: 0,
        blink: false,
      });
      return { xs, ys };
    };

    for (const pose of ['sit_idle', 'sit_typing', 'celebrate'] as const) {
      const { xs, ys } = recordBounds({ pose, seated: true });
      expect(Math.max(...ys)).toBeLessThanOrEqual(61);
      expect(Math.min(...xs)).toBeLessThanOrEqual(12);
    }

    const { ys: standYs } = recordBounds({ pose: 'stand_idle', seated: false });
    expect(Math.max(...standYs)).toBe(62);
  });
});
