import { describe, expect, it } from 'vitest';
import {
  BLUSH_OPTIONS,
  CURATED_PRESET_LOOKS,
  HAT_OPTIONS,
  NECK_OPTIONS,
  getBlushSpec,
} from '../data/avatarCatalog.ts';
import {
  DEFAULT_CHARACTER_STYLE,
  normalizeCharacterStyle,
} from '../store/useUserStore.ts';
import { buildHatAttachment, buildNeckAttachment } from './avatarAccessories3d.ts';

describe('avatarAccessories3d & avatarCatalog', () => {
  it('builds valid 3D geometry bundles for every headwear and neckwear option', () => {
    expect(buildHatAttachment('none')).toBeNull();
    expect(buildNeckAttachment('none')).toBeNull();

    for (const hat of HAT_OPTIONS) {
      if (hat.id === 'none') continue;
      const bundle = buildHatAttachment(hat.id);
      expect(bundle).not.toBeNull();
      expect(bundle!.group.children.length).toBeGreaterThan(0);
      expect(bundle!.disposables.geometries.length).toBeGreaterThan(0);
      expect(bundle!.disposables.materials.length).toBeGreaterThan(0);
      for (const g of bundle!.disposables.geometries) g.dispose();
      for (const m of bundle!.disposables.materials) m.dispose();
    }

    for (const neck of NECK_OPTIONS) {
      if (neck.id === 'none') continue;
      const bundle = buildNeckAttachment(neck.id);
      expect(bundle).not.toBeNull();
      expect(bundle!.group.children.length).toBeGreaterThan(0);
      for (const g of bundle!.disposables.geometries) g.dispose();
      for (const m of bundle!.disposables.materials) m.dispose();
    }
  });

  it('normalizes legacy partial CharacterStyle records safely with new makeup & accessory defaults', () => {
    const legacy = normalizeCharacterStyle({
      sweaterTint: '#BFDDC2',
      hairTint: '#846556',
      glassesEnabled: false,
      glassesColor: '#323640',
    });
    expect(legacy.sweaterTint).toBe('#BFDDC2');
    expect(legacy.blushStyle).toBe(DEFAULT_CHARACTER_STYLE.blushStyle);
    expect(legacy.hatId).toBe('none');
    expect(legacy.neckId).toBe('none');
    expect(legacy.frecklesEnabled).toBe(false);
    expect(CURATED_PRESET_LOOKS.length).toBeGreaterThanOrEqual(3);
    for (const blush of BLUSH_OPTIONS) {
      expect(getBlushSpec(blush.id).id).toBe(blush.id);
    }
  });
});
