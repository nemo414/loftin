import { describe, expect, it } from 'vitest';
import type { PixelScale, TimeOfDay } from '../types/loftin.ts';
import {
  computePixel2DCameraTransform,
  computePixelRenderResolution,
  computePixelSpriteWorldSize,
  getPixelBackdropColor,
  getPixelShaderConfig,
  getPixelWindowSkyColor,
} from './pixelRender.ts';

const ALL_TIMES: readonly TimeOfDay[] = ['morning', 'noon', 'afternoon', 'night'];

describe('pixelRender helpers', () => {
  it('returns valid finite configs across presets and time-of-day states', () => {
    for (const time of ALL_TIMES) {
      const diorama = getPixelShaderConfig('diorama', time);
      const kairosoft = getPixelShaderConfig('kairosoft', time);

      for (const cfg of [diorama, kairosoft]) {
        expect(Number.isFinite(cfg.depthEdgeStrength)).toBe(true);
        expect(Number.isFinite(cfg.normalEdgeStrength)).toBe(true);
        expect(Number.isFinite(cfg.creaseStrength)).toBe(true);
        expect(Number.isFinite(cfg.colorSteps)).toBe(true);
        expect(Number.isFinite(cfg.ditherStrength)).toBe(true);
        expect(Number.isFinite(cfg.saturationBoost)).toBe(true);
        expect(cfg.outlineColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }

      // Retro Office ('kairosoft') uses stronger outlines and fewer color bands than Cozy Diorama
      expect(kairosoft.depthEdgeStrength).toBeGreaterThan(diorama.depthEdgeStrength);
      expect(kairosoft.colorSteps).toBeLessThan(diorama.colorSteps);

      // Studio backdrop and window sky hex values stay valid
      expect(getPixelBackdropColor('diorama', time)).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(getPixelBackdropColor('kairosoft', time)).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(getPixelWindowSkyColor(time)).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }

    // Night uses cooler darker outline hex than morning/noon
    expect(getPixelShaderConfig('diorama', 'night').outlineColor).toBe('#0E121C');
    expect(getPixelShaderConfig('diorama', 'morning').outlineColor).toBe('#1F1815');
    expect(getPixelShaderConfig('diorama', 'afternoon').outlineColor).toBe('#2A1B15');
    expect(getPixelShaderConfig('kairosoft', 'night').outlineColor).toBe('#0B0D14');
    expect(getPixelShaderConfig('kairosoft', 'noon').outlineColor).toBe('#111116');
  });

  it('computes exact 2:1 locked 2D isometric camera transforms across grid sizes and viewports', () => {
    const cam8 = computePixel2DCameraTransform(0, 0, 8, 1280, 800);
    const cam50 = computePixel2DCameraTransform(10.5, 10.5, 50, 1280, 800);
    const mobile = computePixel2DCameraTransform(0, 0, 8, 390, 844);

    // Exact 30-degree elevation gives sin(elevation) = 0.5 (2:1 pixel isometric slopes)
    expect(Math.sin(cam8.elevation)).toBeCloseTo(0.5, 6);
    expect(Math.sin(cam50.elevation)).toBeCloseTo(0.5, 6);
    expect(cam8.azimuth).toBeCloseTo(Math.PI / 4, 6);

    // Zoom shrinks smoothly as room grid grows from 8x8 to 50x50
    expect(cam50.zoom).toBeLessThan(cam8.zoom);
    expect(cam8.far).toBeGreaterThan(cam8.near);

    // Narrow mobile viewport fits cleanly with positive finite zoom
    expect(Number.isFinite(mobile.zoom)).toBe(true);
    expect(mobile.zoom).toBeGreaterThanOrEqual(8);
    expect(mobile.zoom).toBeLessThan(cam8.zoom);
  });

  it('computes consistent pixel-art render dimensions across scale and DPR', () => {
    const scales: readonly PixelScale[] = [2, 3, 4];
    const widths = scales.map(
      (scale) => computePixelRenderResolution(1280, 720, scale, 1).width,
    );
    expect(widths[0]).toBeGreaterThan(widths[1]);
    expect(widths[1]).toBeGreaterThan(widths[2]);

    // Classic (3) targets ~600-640 virtual pixels wide across DPR 1 and 1.5 (Tuber Simulator clarity)
    const dpr1 = computePixelRenderResolution(1200, 800, 3, 1);
    const dpr15 = computePixelRenderResolution(1800, 1200, 3, 1.5);
    expect(dpr1.effectivePixelSize).toBe(2);
    expect(dpr1.width).toBe(600);
    expect(dpr1.height).toBe(400);
    expect(dpr15.effectivePixelSize).toBe(3);
    expect(dpr15.width).toBe(600);
    expect(dpr15.height).toBe(400);

    // Clamps tiny viewports to minimum 64px
    const tiny = computePixelRenderResolution(120, 80, 4, 2);
    expect(tiny.width).toBe(64);
    expect(tiny.height).toBe(64);
    expect(tiny.effectivePixelSize).toBe(6);
  });

  it('aligns 46x64 pixel sprite to native 1x1 texels at Classic scale within balanced 1.5x world height', () => {
    for (const gridSize of [8, 12] as const) {
      const cam = computePixel2DCameraTransform(0, 0, gridSize, 1280, 800);
      const orthoWorldW = 1280 / cam.zoom;
      const rtW = computePixelRenderResolution(1280, 800, 3, 1).width;
      const sized = computePixelSpriteWorldSize(46, 64, orthoWorldW, rtW, 1.15);
      expect(sized.texelScale).toBe(1);
      expect(sized.worldH).toBeGreaterThan(0.9);
      expect(sized.worldH).toBeLessThan(1.35);
      expect(sized.worldW / sized.worldH).toBeCloseTo(46 / 64, 4);
    }

    // Fine mode (higher virtual RT) doubles cleanly to 2x so the sprite keeps identical physical height
    const cam8 = computePixel2DCameraTransform(0, 0, 8, 1280, 800);
    const orthoWorldW8 = 1280 / cam8.zoom;
    const fineRtW = computePixelRenderResolution(1280, 800, 2, 1).width;
    const fineSized = computePixelSpriteWorldSize(46, 64, orthoWorldW8, fineRtW, 1.15);
    expect(fineSized.texelScale).toBe(2);
    expect(fineSized.worldW / fineSized.worldH).toBeCloseTo(46 / 64, 4);

    // Large expanded rooms (20x20, 50x50) cap worldH to desiredWorldHeight so character never dwarfs walls
    for (const bigSize of [20, 50] as const) {
      const bigCam = computePixel2DCameraTransform(0, 0, bigSize, 1280, 800);
      const bigOrthoW = 1280 / bigCam.zoom;
      const bigRtW = computePixelRenderResolution(1280, 800, 3, 1).width;
      const bigSized = computePixelSpriteWorldSize(46, 64, bigOrthoW, bigRtW, 1.15);
      expect(bigSized.worldH).toBeCloseTo(1.15, 4);
      expect(bigSized.worldW / bigSized.worldH).toBeCloseTo(46 / 64, 4);
    }
  });
});
