import { describe, expect, it } from 'vitest';
import {
  getPixelRoomCutawayColors,
  liftPixelSurfaceBaseColor,
  resolvePixelSurfacePattern,
} from './pixelSurfaceTextures.ts';

describe('pixelSurfaceTextures helpers', () => {
  it('maps floor and wall finish IDs to clean low-noise pixel motifs', () => {
    expect(resolvePixelSurfacePattern('floor_oak_light')).toBe('wood');
    expect(resolvePixelSurfacePattern('floor_herringbone_walnut')).toBe('wood');
    expect(resolvePixelSurfacePattern('floor_marble_emerald')).toBe('tile');
    expect(resolvePixelSurfacePattern('wall_marble_nero')).toBe('tile');
    expect(resolvePixelSurfacePattern('wall_brick_red')).toBe('brick');
    expect(resolvePixelSurfacePattern('wall_cladding_slat')).toBe('slat');
    expect(resolvePixelSurfacePattern('wall_green_botanical')).toBe('botanical');
    expect(resolvePixelSurfacePattern('wall_plaster_warm')).toBe('plaster');
  });

  it('lifts ultra-dark finishes so pixel walls and floors never crush to pitch black', () => {
    const liftedNero = liftPixelSurfaceBaseColor('#191B1E', 60);
    expect(liftedNero).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(liftedNero).not.toBe('#191B1E');

    const bright = liftPixelSurfaceBaseColor('#EDE4D8', 60);
    expect(bright).toBe('#EDE4D8');
  });

  it('derives harmonious cutaway wall rim and floor slab colors', () => {
    const cutaway = getPixelRoomCutawayColors('#191B1E', '#25423A');
    expect(cutaway.wallTopCap).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(cutaway.floorSlabSide).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(cutaway.floorSlabLip).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(cutaway.wallCornerSeam).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(cutaway.floorSlabLip).not.toBe(cutaway.floorSlabSide);
    expect(cutaway.leftWallTint).toBe('#FFFFFF');
    expect(cutaway.backWallTint).not.toBe('#FFFFFF');
  });
});
