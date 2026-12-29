import { describe, expect, it } from 'vitest';
import type { PixelScale, TimeOfDay } from '../types/loftin.ts';
import {
  computePixelRenderResolution,
  getPixelShaderConfig,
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
    }

    // Night uses cooler darker outline hex than morning/noon
    expect(getPixelShaderConfig('diorama', 'night').outlineColor).toBe('#0E121C');
    expect(getPixelShaderConfig('diorama', 'morning').outlineColor).toBe('#231A15');
    expect(getPixelShaderConfig('diorama', 'afternoon').outlineColor).toBe('#2A1C16');
    expect(getPixelShaderConfig('kairosoft', 'night').outlineColor).toBe('#0B0D14');
    expect(getPixelShaderConfig('kairosoft', 'noon').outlineColor).toBe('#121216');
  });

  it('computes consistent pixel-art render dimensions across scale and DPR', () => {
    const scales: readonly PixelScale[] = [2, 3, 4];
    const widths = scales.map(
      (scale) => computePixelRenderResolution(1280, 720, scale, 1).width,
    );
    expect(widths[0]).toBeGreaterThan(widths[1]);
    expect(widths[1]).toBeGreaterThan(widths[2]);

    // DPR 1.5 rounds effectivePixelSize to a crisp integer (Math.round(3 * 1.5) = 5) so blocks stay uniform
    const dpr1 = computePixelRenderResolution(1200, 800, 3, 1);
    const dpr15 = computePixelRenderResolution(1800, 1200, 3, 1.5);
    expect(dpr1.effectivePixelSize).toBe(3);
    expect(dpr1.width).toBe(400);
    expect(dpr1.height).toBe(266);
    expect(dpr15.effectivePixelSize).toBe(5);
    expect(dpr15.width).toBe(360);
    expect(dpr15.height).toBe(240);

    // Clamps tiny viewports to minimum 64px
    const tiny = computePixelRenderResolution(120, 80, 4, 2);
    expect(tiny.width).toBe(64);
    expect(tiny.height).toBe(64);
    expect(tiny.effectivePixelSize).toBe(8);
  });
});
