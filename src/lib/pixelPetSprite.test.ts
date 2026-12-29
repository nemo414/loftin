import { describe, expect, it, vi } from 'vitest';
import {
  PIXEL_PET_FOOT_ROW,
  PIXEL_PET_HEIGHT,
  PIXEL_PET_WIDTH,
  drawPixelPetFrame,
  resolvePixelPetFacingRight,
  resolvePixelPetPalette,
  type PixelPetPose,
} from './pixelPetSprite.ts';

function createMockCtx() {
  const ys: number[] = [];
  const ctx = {
    fillStyle: '',
    imageSmoothingEnabled: true,
    clearRect: vi.fn(),
    fillRect: vi.fn((_x: number, y: number, _w: number, h: number) => {
      for (let dy = 0; dy < h; dy++) ys.push(y + dy);
    }),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, ys };
}

describe('pixelPetSprite helpers', () => {
  it('resolves readable hex palettes for both cat and shiba across coat variants', () => {
    const catPal = resolvePixelPetPalette('pet_cat', 'tuxedo');
    const shibaPal = resolvePixelPetPalette('pet_shiba', 'cream_calico');

    for (const pal of [catPal, shibaPal]) {
      for (const value of Object.values(pal)) {
        expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
      expect(pal.fur).not.toBe('#000000');
    }
  });

  it('maps pet rotationY cleanly to left/right 2D isometric facing', () => {
    expect(resolvePixelPetFacingRight(Math.PI / 2)).toBe(true); // +X moves right on screen
    expect(resolvePixelPetFacingRight(0)).toBe(false); // +Z moves down-left on screen
  });

  it('renders crisp frames across all poses and grounds paws at PIXEL_PET_FOOT_ROW', () => {
    const poses: readonly PixelPetPose[] = ['sit_idle', 'walk', 'vocalize', 'sleep'];
    const palette = resolvePixelPetPalette('pet_cat', 'ginger');

    for (const pose of poses) {
      const { ctx, ys } = createMockCtx();
      drawPixelPetFrame(ctx, {
        petId: 'pet_cat',
        palette,
        pose,
        facingRight: pose === 'walk',
        frame: 1,
        blink: pose === 'sit_idle',
      });
      expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, PIXEL_PET_WIDTH, PIXEL_PET_HEIGHT);
      expect(ys.length).toBeGreaterThan(20);
      if (pose !== 'sleep') {
        expect(Math.max(...ys)).toBe(PIXEL_PET_FOOT_ROW);
      }
    }
  });
});
