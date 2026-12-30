import type { PetCoatId, RoomGridSize } from '../types/loftin.ts';

export interface RoomExpansionTier {
  tier: number;
  size: RoomGridSize;
  meters: number;
  label: string;
  priceCoins: number;
  grindEstimate: string;
}

export const ROOM_EXPANSION_TIERS: readonly RoomExpansionTier[] = [
  { tier: 1, size: 8, meters: 4, label: '8×8 Starter', priceCoins: 0, grindEstimate: 'Default' },
  { tier: 2, size: 10, meters: 5, label: '10×10 Cozy', priceCoins: 300, grindEstimate: '2-3 days' },
  { tier: 3, size: 12, meters: 6, label: '12×12 Studio', priceCoins: 600, grindEstimate: '4-5 days' },
  { tier: 4, size: 16, meters: 8, label: '16×16 Loft', priceCoins: 1200, grindEstimate: '~1 week' },
  { tier: 5, size: 20, meters: 10, label: '20×20 Suite', priceCoins: 2200, grindEstimate: '~2 weeks' },
  { tier: 6, size: 24, meters: 12, label: '24×24 Atelier', priceCoins: 3500, grindEstimate: '~3-4 weeks' },
  { tier: 7, size: 30, meters: 15, label: '30×30 Gallery', priceCoins: 5500, grindEstimate: '~1 month' },
  { tier: 8, size: 40, meters: 20, label: '40×40 Penthouse', priceCoins: 8500, grindEstimate: '~2 months' },
  { tier: 9, size: 50, meters: 25, label: '50×50 Sanctuary', priceCoins: 12500, grindEstimate: 'Endgame' },
] as const;

export const VALID_ROOM_GRID_SIZES: readonly RoomGridSize[] = ROOM_EXPANSION_TIERS.map((t) => t.size);

export const EXTRA_ROOM_SLOT_COINS = 1500;
export const EXTRA_ROOM_SLOT_IDR = 'Rp 25.000';
export const MAX_FREE_ROOM_SLOTS = 2;
export const MAX_NON_PRO_ROOM_SLOTS = 6;
export const MAX_PRO_ROOM_SLOTS = 10;

export const MAX_FLOORS_PER_ROOM = 5;
export const FLOOR_LEVEL_PRICES: Record<number, number> = {
  1: 0,
  2: 800,
  3: 1600,
  4: 2800,
  5: 4500,
};

export function getFloorUnlockPrice(nextLevel: number): number {
  return FLOOR_LEVEL_PRICES[nextLevel] ?? 4500;
}

export function isValidRoomGridSize(size: number): size is RoomGridSize {
  return VALID_ROOM_GRID_SIZES.includes(size as RoomGridSize);
}

export function normalizeRoomGridSize(size: number): RoomGridSize {
  if (isValidRoomGridSize(size)) return size;
  let best: RoomGridSize = 8;
  for (const tier of ROOM_EXPANSION_TIERS) {
    if (tier.size <= size) best = tier.size;
  }
  return best;
}

export function getExpansionTier(size: RoomGridSize): RoomExpansionTier {
  return ROOM_EXPANSION_TIERS.find((t) => t.size === size) ?? ROOM_EXPANSION_TIERS[0];
}

export function getNextExpansionTier(currentSize: RoomGridSize): RoomExpansionTier | null {
  const idx = ROOM_EXPANSION_TIERS.findIndex((t) => t.size === currentSize);
  if (idx < 0 || idx >= ROOM_EXPANSION_TIERS.length - 1) return null;
  return ROOM_EXPANSION_TIERS[idx + 1] ?? null;
}

export function getMaxRoomSlots(opts: {
  isPro: boolean;
  extraRoomSlots: number;
  isAdmin?: boolean;
}): number {
  if (opts.isAdmin || opts.isPro) return MAX_PRO_ROOM_SLOTS;
  const safeExtra = Math.max(0, Math.floor(opts.extraRoomSlots || 0));
  return Math.min(MAX_NON_PRO_ROOM_SLOTS, MAX_FREE_ROOM_SLOTS + safeExtra);
}

export interface CoinPack {
  id: string;
  name: string;
  baseCoins: number;
  bonusCoins: number;
  totalCoins: number;
  priceIdr: string;
  priceUsd: string;
  popular?: boolean;
}

export const COIN_PACKS: readonly CoinPack[] = [
  {
    id: 'starter_pouch',
    name: 'Starter Pouch',
    baseCoins: 500,
    bonusCoins: 0,
    totalCoins: 500,
    priceIdr: 'Rp 15.000',
    priceUsd: '$0.99',
  },
  {
    id: 'study_pack',
    name: 'Study Pack',
    baseCoins: 1500,
    bonusCoins: 150,
    totalCoins: 1650,
    priceIdr: 'Rp 39.000',
    priceUsd: '$2.99',
  },
  {
    id: 'architect_pack',
    name: 'Architect Pack',
    baseCoins: 4000,
    bonusCoins: 600,
    totalCoins: 4600,
    priceIdr: 'Rp 95.000',
    priceUsd: '$6.99',
    popular: true,
  },
  {
    id: 'studio_vault',
    name: 'Studio Vault',
    baseCoins: 10000,
    bonusCoins: 2000,
    totalCoins: 12000,
    priceIdr: 'Rp 199.000',
    priceUsd: '$14.99',
  },
] as const;

export const LOFTIN_PRO_PLAN = {
  id: 'loftin_pro',
  name: 'Loftin Pro',
  monthlyIdr: 'Rp 39.000 / mo',
  monthlyUsd: '$3.99 / mo',
  yearlyIdr: 'Rp 329.000 / yr',
  yearlyUsd: '$33.99 / yr',
  yearlySavingsLabel: 'Save 30%',
  maxRoomSlots: MAX_PRO_ROOM_SLOTS,
  monthlyCoins: 500,
  perks: [
    '10 Saved Room Slots to build multiple room concepts',
    '500 bonus Coins automatically credited every month',
    'Full access to Pro Pet coats & architectural cosmetics',
    'Priority multi-room cloud sync via Supabase',
  ],
} as const;

export interface PetCoatVariant {
  id: PetCoatId;
  name: string;
  primaryColor: string;
  accentColor: string;
  priceCoins: number;
  proIncluded?: boolean;
}

export const PET_COAT_VARIANTS: readonly PetCoatVariant[] = [
  {
    id: 'cream_calico',
    name: 'Cream Calico',
    primaryColor: '#F3ECE0',
    accentColor: '#D69862',
    priceCoins: 0,
  },
  {
    id: 'tuxedo',
    name: 'Tuxedo',
    primaryColor: '#2B2E35',
    accentColor: '#F4F2EE',
    priceCoins: 120,
  },
  {
    id: 'ginger',
    name: 'Ginger Tabby',
    primaryColor: '#D98643',
    accentColor: '#F6E1C6',
    priceCoins: 150,
  },
  {
    id: 'grey_tabby',
    name: 'Grey Tabby',
    primaryColor: '#989BA3',
    accentColor: '#E5E6EA',
    priceCoins: 150,
  },
  {
    id: 'midnight_black',
    name: 'Midnight Black',
    primaryColor: '#22242A',
    accentColor: '#525763',
    priceCoins: 220,
    proIncluded: true,
  },
  {
    id: 'siamese',
    name: 'Siamese Cream',
    primaryColor: '#EFE4D2',
    accentColor: '#5E493C',
    priceCoins: 280,
    proIncluded: true,
  },
] as const;

export function getPetCoatVariant(coatId: string | undefined): PetCoatVariant {
  return PET_COAT_VARIANTS.find((c) => c.id === coatId) ?? PET_COAT_VARIANTS[0];
}

export function isBillingEnabled(envFlag?: string): boolean {
  const flag =
    envFlag !== undefined
      ? envFlag
      : typeof import.meta !== 'undefined' && import.meta.env
        ? String(import.meta.env.VITE_ENABLE_BILLING ?? '')
        : '';
  return flag.toLowerCase() === 'true';
}
