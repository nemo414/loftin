import type { AvatarHatId, AvatarNeckId, BlushStyle, CharacterStyle } from '../types/loftin.ts';

export type AvatarStudioTab =
  | 'outfit'
  | 'headwear'
  | 'makeup'
  | 'hair'
  | 'accessories'
  | 'avatar';

export interface SwatchOption {
  id: string;
  label: string;
  value: string;
  preview: string;
  accent?: string;
}

export interface BlushOption {
  id: BlushStyle;
  label: string;
  color: string;
  opacity: number;
}

export interface HatOption {
  id: AvatarHatId;
  label: string;
  color: string;
  accent: string;
}

export interface NeckOption {
  id: AvatarNeckId;
  label: string;
  color: string;
  accent: string;
}

export interface CuratedPresetLook {
  id: string;
  name: string;
  style: Partial<CharacterStyle>;
}

export const OUTFIT_TONES: readonly SwatchOption[] = [
  { id: 'outfit_lavender', label: 'Lavender Knit', value: '#FFFFFF', preview: '#BFA9DC' },
  { id: 'outfit_obsidian', label: 'Noir Coat', value: '#4D4F59', preview: '#2E3038' },
  { id: 'outfit_matcha', label: 'Matcha Cream', value: '#BFDDC2', preview: '#8EAD92' },
  { id: 'outfit_rose', label: 'Dusty Rose', value: '#F2C6CE', preview: '#D99BA7' },
  { id: 'outfit_oat', label: 'Oat Vanilla', value: '#F8EEDB', preview: '#E4D5BC' },
  { id: 'outfit_slate', label: 'Sky Slate', value: '#AFC2E6', preview: '#7B92BD' },
  { id: 'outfit_terracotta', label: 'Terracotta', value: '#E8A88C', preview: '#C96D4B' },
  { id: 'outfit_mustard', label: 'Honey Gold', value: '#F2D58F', preview: '#D6A647' },
  { id: 'outfit_cherry', label: 'Berry Wine', value: '#D48A96', preview: '#9E3E52' },
  { id: 'outfit_espresso', label: 'Warm Cocoa', value: '#9E8272', preview: '#684B3B' },
  { id: 'outfit_mint', label: 'Cloud Mint', value: '#BFE4DC', preview: '#7BB8AC' },
  { id: 'outfit_periwinkle', label: 'Periwinkle', value: '#B4BBE8', preview: '#7682C9' },
];

export const HAIR_SHADES: readonly SwatchOption[] = [
  { id: 'hair_chestnut', label: 'Chestnut', value: '#FFFFFF', preview: '#8A5232' },
  { id: 'hair_honey', label: 'Honey Blonde', value: '#F5D89E', preview: '#E2BA72' },
  { id: 'hair_espresso', label: 'Espresso', value: '#846556', preview: '#42281C' },
  { id: 'hair_midnight', label: 'Midnight', value: '#5B5B66', preview: '#24242C' },
  { id: 'hair_silver', label: 'Ash Silver', value: '#D8DCE4', preview: '#B6BDC9' },
  { id: 'hair_sakura', label: 'Sakura Pink', value: '#F4B8C8', preview: '#E28BA4' },
  { id: 'hair_auburn', label: 'Warm Auburn', value: '#D98E6C', preview: '#A84B2A' },
  { id: 'hair_lavender', label: 'Lilac Mist', value: '#C9B8EB', preview: '#9E84D1' },
  { id: 'hair_caramel', label: 'Caramel', value: '#E2B484', preview: '#B57B46' },
  { id: 'hair_forest', label: 'Pine Ink', value: '#6E8578', preview: '#324B3E' },
];

export const BLUSH_OPTIONS: readonly BlushOption[] = [
  { id: 'none', label: 'No Blush', color: '#E8CFC4', opacity: 0 },
  { id: 'soft_peach', label: 'Soft Peach', color: '#EE9A8A', opacity: 0.34 },
  { id: 'rosy_pink', label: 'Rosy Pink', color: '#F07E98', opacity: 0.42 },
  { id: 'sun_kissed', label: 'Sun-Kissed', color: '#DE7F66', opacity: 0.45 },
  { id: 'berry', label: 'Berry Flush', color: '#C65B7C', opacity: 0.44 },
];

export const EYE_COLOR_OPTIONS: readonly SwatchOption[] = [
  { id: 'eye_default', label: 'Natural', value: 'default', preview: '#593F2E' },
  { id: 'eye_amber', label: 'Honey Amber', value: '#B87A3B', preview: '#B87A3B' },
  { id: 'eye_ocean', label: 'Ocean Blue', value: '#3E7299', preview: '#3E7299' },
  { id: 'eye_emerald', label: 'Emerald', value: '#427D57', preview: '#427D57' },
  { id: 'eye_violet', label: 'Amethyst', value: '#7B5EB0', preview: '#7B5EB0' },
  { id: 'eye_obsidian', label: 'Starry Ink', value: '#262933', preview: '#262933' },
];

export const LIP_COLOR_OPTIONS: readonly SwatchOption[] = [
  { id: 'lip_default', label: 'Natural Balm', value: 'default', preview: '#C98A7C' },
  { id: 'lip_peach', label: 'Peach Gloss', value: '#E49080', preview: '#E49080' },
  { id: 'lip_rose', label: 'Rose Petal', value: '#D66B7B', preview: '#D66B7B' },
  { id: 'lip_cherry', label: 'Cherry Tint', value: '#B93E4E', preview: '#B93E4E' },
  { id: 'lip_berry', label: 'Plum Berry', value: '#8F425B', preview: '#8F425B' },
  { id: 'lip_cocoa', label: 'Warm Nude', value: '#A86E5C', preview: '#A86E5C' },
];

export const GLASSES_OPTIONS: readonly {
  id: string;
  label: string;
  enabled: boolean;
  color: string;
}[] = [
  { id: 'glasses_none', label: 'No Glasses', enabled: false, color: '#D4CFC7' },
  { id: 'glasses_lavender', label: 'Lavender Round', enabled: true, color: '#AE96E3' },
  { id: 'glasses_tortoise', label: 'Tortoise Shell', enabled: true, color: '#8C5B3E' },
  { id: 'glasses_rosegold', label: 'Rose Gold', enabled: true, color: '#D89A9A' },
  { id: 'glasses_charcoal', label: 'Charcoal Rim', enabled: true, color: '#323640' },
  { id: 'glasses_gold', label: 'Classic Gold', enabled: true, color: '#D4AF5A' },
];

export const HAT_OPTIONS: readonly HatOption[] = [
  { id: 'none', label: 'No Hat', color: '#E8E0D4', accent: '#C4B8A8' },
  { id: 'bunny_beanie', label: 'Bunny Beanie', color: '#5A7EAE', accent: '#D8A86C' },
  { id: 'witch_hat', label: 'Cozy Witch', color: '#342E38', accent: '#B66A43' },
  { id: 'beret', label: 'Artist Beret', color: '#C66A5D', accent: '#8E4339' },
  { id: 'bucket_hat', label: 'Cream Bucket', color: '#E8D5B2', accent: '#5A6E8C' },
  { id: 'cat_ears', label: 'Cat Ear Band', color: '#3A353C', accent: '#F2A2B4' },
  { id: 'headphones', label: 'Studio Cans', color: '#EFEAE2', accent: '#D97B56' },
  { id: 'ribbon_bow', label: 'Silk Ribbon', color: '#E88AA0', accent: '#C65E78' },
  { id: 'crown', label: 'Mini Crown', color: '#E6B84C', accent: '#D96B43' },
];

export const NECK_OPTIONS: readonly NeckOption[] = [
  { id: 'none', label: 'No Neckwear', color: '#E8E0D4', accent: '#C4B8A8' },
  { id: 'necktie', label: 'Academy Tie', color: '#2F333C', accent: '#E8E4DC' },
  { id: 'ribbon_scarf_gold', label: 'Honey Scarf', color: '#EBB052', accent: '#C8882C' },
  { id: 'ribbon_scarf_pink', label: 'Blush Scarf', color: '#F0B6BE', accent: '#D68996' },
  { id: 'ribbon_scarf_blue', label: 'Denim Scarf', color: '#6E82B4', accent: '#4C5F8F' },
  { id: 'pearl_necklace', label: 'Blossom Beads', color: '#F4AFC4', accent: '#FFF4F7' },
];

export const CURATED_PRESET_LOOKS: readonly CuratedPresetLook[] = [
  {
    id: 'preset_academy',
    name: 'Cozy Academy',
    style: {
      sweaterTint: '#4D4F59',
      hairTint: '#F5D89E',
      hatId: 'bunny_beanie',
      neckId: 'necktie',
      blushStyle: 'soft_peach',
      glassesEnabled: false,
      frecklesEnabled: true,
    },
  },
  {
    id: 'preset_lofi',
    name: 'Lo-Fi Beats',
    style: {
      sweaterTint: '#BFDDC2',
      hairTint: '#FFFFFF',
      hatId: 'headphones',
      neckId: 'none',
      glassesEnabled: true,
      glassesColor: '#8C5B3E',
      blushStyle: 'rosy_pink',
    },
  },
  {
    id: 'preset_paris',
    name: 'Paris Studio',
    style: {
      sweaterTint: '#F8EEDB',
      hairTint: '#846556',
      hatId: 'beret',
      neckId: 'ribbon_scarf_gold',
      glassesEnabled: true,
      glassesColor: '#D4AF5A',
      blushStyle: 'sun_kissed',
      lipColor: '#D66B7B',
    },
  },
];

export function getBlushSpec(style: BlushStyle): BlushOption {
  return BLUSH_OPTIONS.find((b) => b.id === style) ?? BLUSH_OPTIONS[1];
}
