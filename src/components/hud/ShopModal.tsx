import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Crown,
  Home,
  Layers,
  Lock,
  PawPrint,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MAX_FLOORS_PER_ROOM,
  PET_COAT_VARIANTS,
  ROOM_EXPANSION_TIERS,
  getFloorUnlockPrice,
  getMaxRoomSlots,
} from '../../config/economy.ts';
import {
  CATALOG,
  COSMETIC_CATALOG,
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
  isChairItemId,
  isComputerItemId,
  isDeskItemId,
  isWindowItemId,
} from '../../data/catalog.ts';
import { pushItemPurchaseToCloud } from '../../services/cloudSync.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { getSlotFloors, selectActiveRoomSlot, useRoomStore } from '../../store/useRoomStore.ts';
import { getOwnedItemQuantity, useUserStore } from '../../store/useUserStore.ts';
import type { CatalogItem, CosmeticItem, RoomGridSize, TimeOfDay } from '../../types/loftin.ts';
import { ItemThumbnail } from './ItemThumbnail.tsx';

type ParentCategory = 'workstation' | 'room_finishes' | 'furniture' | 'decor' | 'owned';

const PARENT_CATEGORIES: readonly { id: ParentCategory; label: string }[] = [
  { id: 'workstation', label: 'Workstation' },
  { id: 'room_finishes', label: 'Room & Finishes' },
  { id: 'furniture', label: 'Furniture' },
  { id: 'decor', label: 'Decor' },
  { id: 'owned', label: 'Owned' },
];

const SUB_FILTERS: Record<ParentCategory, readonly { id: string; label: string }[]> = {
  workstation: [
    { id: 'all', label: 'All' },
    { id: 'desks', label: 'Desks' },
    { id: 'chairs', label: 'Chairs' },
    { id: 'monitors', label: 'Monitors' },
  ],
  room_finishes: [
    { id: 'my_rooms', label: 'My Rooms' },
    { id: 'room_size', label: 'Room Size' },
    { id: 'floors', label: 'Floors' },
    { id: 'walls', label: 'Walls' },
    { id: 'windows', label: 'Windows' },
  ],
  furniture: [
    { id: 'all', label: 'All' },
    { id: 'beds', label: 'Beds' },
    { id: 'storage', label: 'Storage' },
    { id: 'lounge', label: 'Lounge' },
  ],
  decor: [
    { id: 'all', label: 'All' },
    { id: 'lighting', label: 'Lighting' },
    { id: 'plants', label: 'Plants' },
    { id: 'wall_art', label: 'Wall Art' },
    { id: 'props', label: 'Props' },
    { id: 'pets', label: 'Pets' },
  ],
  owned: [
    { id: 'all', label: 'All' },
    { id: 'placed', label: 'Placed' },
    { id: 'storage', label: 'In Storage' },
  ],
};

const BED_IDS = new Set(['furn_bed_mod', 'furn_bed_nyc', 'furn_bed_kos', 'furn_cat_bed']);
const STORAGE_IDS = new Set([
  'furn_shelf',
  'furn_shelf_kos',
  'furn_drawer_nightstand',
  'furn_credenza_walnut',
  'furn_alcove_shelf',
  'furn_dresser_nyc',
  'furn_vinyl_stand',
  'furn_dispenser_galon',
]);
const LOUNGE_IDS = new Set([
  'furn_sofa_cozy',
  'furn_togo_chair',
  'furn_armchair_nyc',
  'furn_bench_nyc',
  'furn_coffee_table',
  'furn_stool',
  'furn_chair_papasan',
  'furn_chair_egg',
  'furn_chair_ball',
]);
const LIGHTING_IDS = new Set([
  'prop_lamp',
  'prop_lamp_walnut',
  'prop_lamp_mushroom',
  'prop_lamp_kos',
  'furn_floor_lamp',
  'wall_sconce_nyc',
]);
const PLANT_IDS = new Set([
  'prop_cactus',
  'furn_plant_lg',
  'furn_plant_terracotta',
  'prop_plant_snake',
  'prop_plant_nyc',
]);
const WALL_ARCH_IDS = new Set([
  'wall_slat_panel',
  'wall_ac_unit',
  'furn_partition_wall',
  'furn_partition_half',
  'furn_partition_glass',
]);

function matchesCatalogFilter(item: CatalogItem, parent: ParentCategory, sub: string): boolean {
  const id = item.id;
  if (parent === 'workstation') {
    const isDesk = isDeskItemId(id);
    const isChair = isChairItemId(id) || id === ERGONOMIC_CHAIR_ID;
    const isMonitor = isComputerItemId(id) || id === 'prop_deskmat' || id === 'prop_pc_tower';
    if (sub === 'desks') return isDesk;
    if (sub === 'chairs') return isChair;
    if (sub === 'monitors') return isMonitor;
    return isDesk || isChair || isMonitor;
  }
  if (parent === 'room_finishes') {
    if (sub === 'floors') return item.layer === 'flooring';
    if (sub === 'walls') return WALL_ARCH_IDS.has(id);
    if (sub === 'windows') return isWindowItemId(id);
    return false;
  }
  if (parent === 'furniture') {
    if (sub === 'beds') return BED_IDS.has(id);
    if (sub === 'storage') return STORAGE_IDS.has(id);
    if (sub === 'lounge') return LOUNGE_IDS.has(id);
    return BED_IDS.has(id) || STORAGE_IDS.has(id) || LOUNGE_IDS.has(id);
  }
  if (parent === 'decor') {
    const isLighting = LIGHTING_IDS.has(id);
    const isPlant = PLANT_IDS.has(id);
    const isWallArt =
      item.layer === 'wall' && !isWindowItemId(id) && !WALL_ARCH_IDS.has(id) && !isLighting;
    const isProp =
      item.layer === 'surface' &&
      !isComputerItemId(id) &&
      id !== 'prop_deskmat' &&
      id !== 'prop_pc_tower' &&
      !isLighting &&
      !isPlant;
    if (sub === 'lighting') return isLighting;
    if (sub === 'plants') return isPlant;
    if (sub === 'wall_art') return isWallArt;
    if (sub === 'props') return isProp;
    if (sub === 'pets') return false;
    return isLighting || isPlant || isWallArt || isProp;
  }
  return false;
}

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onStartPlaceItem: (itemId: string) => void;
  onOpenCoinStore?: () => void;
  onNotify?: (message: string) => void;
}

export function ShopModal({
  isOpen,
  onClose,
  onStartPlaceItem,
  onOpenCoinStore,
  onNotify,
}: ShopModalProps) {
  const coins = useUserStore((s) => s.coins);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const itemQuantities = useUserStore((s) => s.itemQuantities);
  const equippedChairId = useUserStore((s) => s.equippedChairId);
  const activeWeather = useUserStore((s) => s.activeWeather);
  const activePetId = useUserStore((s) => s.activePetId);
  const activeFloorId = useUserStore((s) => s.activeFloorId);
  const activeWallId = useUserStore((s) => s.activeWallId);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const maxUnlockedGridSize = useUserStore((s) => s.maxUnlockedGridSize);
  const extraRoomSlots = useUserStore((s) => s.extraRoomSlots);
  const isPro = useUserStore((s) => s.isPro);
  const ownedPetCoats = useUserStore((s) => s.ownedPetCoats);
  const buyItem = useUserStore((s) => s.buyItem);
  const setActiveWeather = useUserStore((s) => s.setActiveWeather);
  const setActivePetId = useUserStore((s) => s.setActivePetId);
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);
  const unlockGridSize = useUserStore((s) => s.unlockGridSize);
  const buyPetCoat = useUserStore((s) => s.buyPetCoat);

  const rooms = useRoomStore((s) => s.rooms);
  const activeSlot = useRoomStore(selectActiveRoomSlot);
  const placedItems = activeSlot.placedItems;
  const removeItem = useRoomStore((s) => s.removeItem);
  const createRoomSlot = useRoomStore((s) => s.createRoomSlot);
  const renameRoomSlot = useRoomStore((s) => s.renameRoomSlot);
  const switchRoomSlot = useRoomStore((s) => s.switchRoomSlot);
  const duplicateRoomSlot = useRoomStore((s) => s.duplicateRoomSlot);
  const deleteRoomSlot = useRoomStore((s) => s.deleteRoomSlot);
  const setActiveRoomGridSize = useRoomStore((s) => s.setActiveRoomGridSize);
  const setActiveRoomFinishes = useRoomStore((s) => s.setActiveRoomFinishes);
  const setActiveRoomPetConfig = useRoomStore((s) => s.setActiveRoomPetConfig);
  const addFloorToActiveRoom = useRoomStore((s) => s.addFloorToActiveRoom);
  const switchActiveFloor = useRoomStore((s) => s.switchActiveFloor);
  const activeFloors = getSlotFloors(activeSlot);
  const activeFloorLevel = activeSlot.activeFloorLevel ?? 1;

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = useAuthStore(selectIsAdmin);

  const [parentTab, setParentTab] = useState<ParentCategory>('workstation');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [hideOwned, setHideOwned] = useState(false);
  const [renamingSlotId, setRenamingSlotId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const handleSelectParent = (next: ParentCategory) => {
    setParentTab(next);
    setSubFilter(SUB_FILTERS[next][0].id);
  };

  const maxSlots = getMaxRoomSlots({ isPro, extraRoomSlots, isAdmin });

  const filteredCatalog = useMemo(() => {
    if (parentTab === 'owned') {
      return CATALOG.filter((item) => {
        if (!ownedItemIds.includes(item.id)) return false;
        const isPlaced = placedItems.some((p) => p.itemId === item.id);
        if (subFilter === 'placed') return isPlaced;
        if (subFilter === 'storage') return !isPlaced;
        return true;
      });
    }
    return CATALOG.filter((item) => {
      if (!matchesCatalogFilter(item, parentTab, subFilter)) return false;
      if (hideOwned && ownedItemIds.includes(item.id)) return false;
      return true;
    });
  }, [hideOwned, ownedItemIds, parentTab, placedItems, subFilter]);

  const filteredCosmetics = useMemo<readonly CosmeticItem[]>(() => {
    if (parentTab === 'room_finishes' && subFilter === 'floors') {
      return COSMETIC_CATALOG.filter(
        (c) => c.category === 'floor_finish' && (!hideOwned || !ownedItemIds.includes(c.id)),
      );
    }
    if (parentTab === 'room_finishes' && subFilter === 'walls') {
      return COSMETIC_CATALOG.filter(
        (c) => c.category === 'wall_finish' && (!hideOwned || !ownedItemIds.includes(c.id)),
      );
    }
    if (parentTab === 'decor' && (subFilter === 'all' || subFilter === 'props')) {
      return COSMETIC_CATALOG.filter(
        (c) =>
          (c.category === 'weather' || c.category === 'render_style') &&
          (!hideOwned || !ownedItemIds.includes(c.id)),
      );
    }
    return [];
  }, [hideOwned, ownedItemIds, parentTab, subFilter]);

  if (!isOpen) return null;

  const showHideOwnedToggle =
    parentTab !== 'owned' &&
    !(parentTab === 'room_finishes' && (subFilter === 'my_rooms' || subFilter === 'room_size')) &&
    !(parentTab === 'decor' && subFilter === 'pets');

  const renderCosmeticCard = (item: CosmeticItem) => {
    const isOwned = ownedItemIds.includes(item.id) || item.price === 0;
    const canAfford = isAdmin || coins >= item.price;
    const isActive =
      (item.category === 'weather' &&
        item.weatherType !== undefined &&
        activeWeather === item.weatherType) ||
      (item.category === 'pet' && activePetId === item.id) ||
      (item.category === 'floor_finish' && activeFloorId === item.id) ||
      (item.category === 'wall_finish' && activeWallId === item.id) ||
      (item.id === PIXEL_MODE_ITEM_ID && renderStyle === 'pixel');

    const handleToggleEquip = () => {
      if (item.category === 'weather' && item.weatherType) {
        const next = isActive ? null : item.weatherType;
        setActiveWeather(next);
        onNotify?.(next ? `${item.name} enabled` : 'Weather cleared');
      } else if (item.category === 'floor_finish') {
        setActiveRoomFinishes({ floorFinishId: item.id });
        onNotify?.(`Applied ${item.name} floor`);
      } else if (item.category === 'wall_finish') {
        setActiveRoomFinishes({ wallFinishId: item.id });
        onNotify?.(`Applied ${item.name} wall`);
      } else if (item.id === PIXEL_MODE_ITEM_ID) {
        const next = isActive ? 'flat3d' : 'pixel';
        setRenderStyle(next);
        onNotify?.(next === 'pixel' ? 'Pixel Mode enabled' : 'Flat 3D restored');
      }
    };

    return (
      <div
        key={item.id}
        className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] p-2.5 text-center"
      >
        <ItemThumbnail itemId={item.id} accentColor={item.color} size="md" variant="bare" />
        <div className="w-full min-w-0">
          <p className="truncate text-[11px] font-semibold text-[#2B2723]">{item.name}</p>
          <p className="mt-0.5 line-clamp-1 text-[9.5px] text-[#756E65]">{item.description}</p>
        </div>

        {!isOwned ? (
          <button
            type="button"
            disabled={!canAfford}
            onClick={() => {
              if (buyItem(item.id)) {
                if (item.category === 'floor_finish') {
                  setActiveRoomFinishes({ floorFinishId: item.id });
                } else if (item.category === 'wall_finish') {
                  setActiveRoomFinishes({ wallFinishId: item.id });
                }
                if (currentUser && currentUser.role !== 'admin') {
                  void pushItemPurchaseToCloud(currentUser.id, item.id);
                }
                onNotify?.(`Unlocked ${item.name}!`);
              }
            }}
            className="flex h-7 w-full cursor-pointer items-center justify-center rounded-xl bg-[#B86B4B] font-mono text-[10.5px] font-semibold text-[#F7F4EE] tabular-nums transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {item.price} c
          </button>
        ) : (
          <button
            type="button"
            onClick={handleToggleEquip}
            className={`flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-xl text-[10.5px] font-semibold transition-colors ${
              isActive
                ? 'bg-[#4E6E5D] text-[#F7F4EE]'
                : 'border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723] hover:bg-white'
            }`}
          >
            {isActive && <Check className="h-3 w-3" aria-hidden="true" />}
            <span>{isActive ? 'Equipped' : 'Use'}</span>
          </button>
        )}
      </div>
    );
  };

  const renderCatalogCard = (item: CatalogItem) => {
    const ownedQty = getOwnedItemQuantity(ownedItemIds, itemQuantities, item.id);
    const isOwned = ownedQty > 0;
    const isErgoChair = item.id === ERGONOMIC_CHAIR_ID;
    const placedCount = placedItems.filter((p) => p.itemId === item.id).length;
    const availableCount = Math.max(0, ownedQty - placedCount);
    const isPlaced = placedCount > 0;
    const isEquipped = isErgoChair && equippedChairId === ERGONOMIC_CHAIR_ID;
    const canAfford = isAdmin || coins >= item.price;
    const fpLabel = `${item.footprint[0]}×${item.footprint[1]}`;

    const handleBuy = () => {
      if (buyItem(item.id)) {
        if (currentUser && currentUser.role !== 'admin') {
          void pushItemPurchaseToCloud(currentUser.id, item.id);
        }
        onNotify?.(`Purchased ${item.name} (x${ownedQty + 1})`);
      }
    };

    return (
      <div
        key={item.id}
        className="relative flex flex-col items-center justify-between gap-2 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] p-2.5 text-center"
      >
        {ownedQty > 0 && !isErgoChair && (
          <span className="absolute top-2 left-2 rounded-full bg-[#2B2723]/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F7F4EE] tabular-nums">
            x{ownedQty}
          </span>
        )}
        <ItemThumbnail
          itemId={item.id}
          accentColor={item.color}
          size="lg"
          variant="bare"
          footprint={fpLabel}
        />
        <div className="w-full min-w-0">
          <p className="line-clamp-1 text-[11px] font-semibold leading-tight text-[#2B2723]">
            {item.name}
          </p>
          <p className="mt-0.5 text-[9.5px] text-[#756E65] capitalize">
            {ownedQty > 0 && !isErgoChair
              ? `${placedCount}/${ownedQty} placed · ${fpLabel}`
              : `${item.layer === 'surface' ? 'Desk' : item.layer} · ${fpLabel}`}
          </p>
        </div>

        {!isOwned ? (
          <button
            type="button"
            disabled={!canAfford}
            onClick={handleBuy}
            className="flex h-7 w-full cursor-pointer items-center justify-center rounded-xl bg-[#B86B4B] font-mono text-[10.5px] font-semibold text-[#F7F4EE] tabular-nums transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {item.price} c
          </button>
        ) : isEquipped ? (
          <span className="flex h-7 w-full items-center justify-center gap-1 rounded-xl bg-[#4E6E5D] text-[10.5px] font-semibold text-[#F7F4EE]">
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>Equipped</span>
          </span>
        ) : (
          <div className="flex w-full items-center gap-1">
            {availableCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  onStartPlaceItem(item.id);
                  onClose();
                }}
                className="flex h-7 flex-1 cursor-pointer items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#F7F4EE] text-[10.5px] font-semibold text-[#2B2723] transition-colors hover:bg-white"
              >
                Place
              </button>
            ) : isPlaced ? (
              <button
                type="button"
                onClick={() => {
                  const target = placedItems.find((p) => p.itemId === item.id);
                  if (target) {
                    removeItem(target.instanceId);
                    onNotify?.(`Stored ${item.name}`);
                  }
                }}
                className="flex h-7 flex-1 cursor-pointer items-center justify-center gap-0.5 rounded-xl bg-[#4E6E5D] text-[10px] font-semibold text-[#F7F4EE] transition-colors hover:bg-[#C84B31]"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                <span>Placed</span>
              </button>
            ) : null}
            <button
              type="button"
              disabled={!canAfford}
              onClick={handleBuy}
              title={`Buy +1 ${item.name} (${item.price} coins)`}
              className="flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#B86B4B] px-2 font-mono text-[10px] font-semibold text-[#F7F4EE] tabular-nums transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              +1
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Room Gallery"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-40 bg-[#2B2723]/25 min-[600px]:bg-transparent"
    >
      <aside className="catalog-surface animate-studio-sheet fixed inset-x-0 bottom-0 flex max-h-[62vh] flex-col overflow-hidden rounded-t-2xl p-4 min-[600px]:inset-x-auto min-[600px]:top-16 min-[600px]:right-5 min-[600px]:bottom-5 min-[600px]:max-h-none min-[600px]:w-[460px] min-[600px]:rounded-[26px] min-[600px]:p-5">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[15px] font-bold tracking-tight text-[#2B2723]">Room Gallery</h2>
            <span className="text-[11px] font-medium text-[#756E65]">
              {activeSlot.name} · {activeSlot.gridSize}×{activeSlot.gridSize}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenCoinStore?.()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#DFD8CA] bg-[#EFEAE0] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2B2723] tabular-nums transition-colors hover:bg-white"
            >
              <Coins className="h-3.5 w-3.5 text-[#B86B4B]" aria-hidden="true" />
              <span>{isAdmin ? '∞' : coins.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] transition-colors hover:text-[#2B2723]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 5 Parent Category Tabs */}
        <div className="studio-scroll-hidden mb-2.5 flex items-center gap-1 overflow-x-auto pb-0.5">
          {PARENT_CATEGORIES.map((cat) => {
            const active = parentTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectParent(cat.id)}
                aria-pressed={active}
                className={`shrink-0 cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#2B2723] text-[#F7F4EE]'
                    : 'border border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] hover:text-[#2B2723]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Sub-Filter Pills + Hide Owned Toggle */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="studio-scroll-hidden flex items-center gap-1.5 overflow-x-auto">
            {SUB_FILTERS[parentTab].map((pill) => {
              const active = subFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSubFilter(pill.id)}
                  aria-pressed={active}
                  className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#B86B4B] text-[#F7F4EE]'
                      : 'border border-[#DFD8CA] bg-[#EFEAE0]/80 text-[#756E65] hover:text-[#2B2723]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {showHideOwnedToggle && (
            <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[10px] font-medium text-[#756E65] select-none">
              <input
                type="checkbox"
                checked={hideOwned}
                onChange={(e) => setHideOwned(e.target.checked)}
                className="accent-[#4E6E5D]"
              />
              <span>Hide Owned</span>
            </label>
          )}
        </div>

        {/* Dynamic Body */}
        <div className="studio-scroll flex-1 overflow-y-auto pr-0.5">
          {parentTab === 'room_finishes' && subFilter === 'my_rooms' ? (
            <div className="space-y-3 pb-2">
              {/* Multi-Floor / Multi-Story Controls for Active Room */}
              <div className="space-y-2.5 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#4E6E5D]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold text-[#2B2723]">
                        Multi-Lantai ({activeSlot.name})
                      </p>
                      <p className="text-[10.5px] text-[#756E65] tabular-nums">
                        Aktif: Lantai {activeFloorLevel} dari {activeFloors.length} (maks {MAX_FLOORS_PER_ROOM})
                      </p>
                    </div>
                  </div>
                  {activeFloors.length < MAX_FLOORS_PER_ROOM && (() => {
                    const nextLv = activeFloors.length + 1;
                    const price = getFloorUnlockPrice(nextLv);
                    const canAffordFloor = isAdmin || coins >= price;
                    return (
                      <button
                        type="button"
                        disabled={!canAffordFloor}
                        onClick={() => {
                          if (addFloorToActiveRoom()) {
                            onNotify?.(`Lantai ${nextLv} ditambahkan!`);
                          }
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#B86B4B] px-2.5 font-mono text-[10.5px] font-semibold text-[#F7F4EE] tabular-nums transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lantai {nextLv} ({isAdmin ? 'Free' : `${price} c`})</span>
                      </button>
                    );
                  })()}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeFloors.map((fl) => {
                    const isCurrentFloor = fl.level === activeFloorLevel;
                    return (
                      <button
                        key={fl.level}
                        type="button"
                        onClick={() => {
                          if (switchActiveFloor(fl.level)) {
                            onNotify?.(`Pindah ke ${fl.name}`);
                          }
                        }}
                        aria-pressed={isCurrentFloor}
                        className={`cursor-pointer rounded-xl px-3 py-1 text-[11px] font-semibold transition-colors ${
                          isCurrentFloor
                            ? 'bg-[#4E6E5D] text-[#F7F4EE]'
                            : 'border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723] hover:bg-white'
                        }`}
                      >
                        {fl.name} ({fl.placedItems.length})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-bold text-[#2B2723]">Saved Rooms</p>
                  <p className="text-[10.5px] text-[#756E65] tabular-nums">
                    {rooms.length} / {maxSlots} slots used
                  </p>
                </div>
                {rooms.length < maxSlots ? (
                  <button
                    type="button"
                    onClick={() => {
                      const created = createRoomSlot();
                      if (created) onNotify?.(`Created "${created.name}"`);
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#B86B4B] px-3 text-[11px] font-semibold text-[#F7F4EE] transition-opacity hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New Room</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenCoinStore?.()}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#4E6E5D] px-3 text-[11px] font-semibold text-[#F7F4EE] transition-opacity hover:opacity-90"
                  >
                    <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Unlock More Slots</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {rooms.map((slot) => {
                  const isCurrent = slot.id === activeSlot.id;
                  const isEditingName = renamingSlotId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`rounded-2xl border p-3 ${
                        isCurrent
                          ? 'border-[#4E6E5D] bg-[#EFEAE0]'
                          : 'border-[#DFD8CA] bg-[#EFEAE0]/65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <Home
                            className={`h-4 w-4 shrink-0 ${
                              isCurrent ? 'text-[#4E6E5D]' : 'text-[#756E65]'
                            }`}
                            aria-hidden="true"
                          />
                          {isEditingName ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (renameRoomSlot(slot.id, renameDraft)) {
                                  setRenamingSlotId(null);
                                  onNotify?.('Room renamed');
                                }
                              }}
                              className="flex min-w-0 flex-1 items-center gap-1"
                            >
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                maxLength={32}
                                autoFocus
                                className="h-7 min-w-0 flex-1 rounded-lg border border-[#DFD8CA] bg-white px-2 text-xs text-[#2B2723] outline-none"
                              />
                              <button
                                type="submit"
                                className="h-7 cursor-pointer rounded-lg bg-[#4E6E5D] px-2 text-[10px] font-semibold text-white"
                              >
                                Save
                              </button>
                            </form>
                          ) : (
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#2B2723]">
                                {slot.name}
                              </p>
                              <p className="text-[10px] text-[#756E65] tabular-nums">
                                {slot.gridSize}×{slot.gridSize} · {slot.placedItems.length} items
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {isCurrent ? (
                            <span className="rounded-full bg-[#4E6E5D] px-2.5 py-1 text-[10px] font-semibold text-[#F7F4EE]">
                              Active
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (switchRoomSlot(slot.id)) {
                                  onNotify?.(`Switched to ${slot.name}`);
                                }
                              }}
                              className="h-7 cursor-pointer rounded-xl bg-[#B86B4B] px-2.5 text-[10.5px] font-semibold text-[#F7F4EE]"
                            >
                              Switch
                            </button>
                          )}
                          <button
                            type="button"
                            title="Rename room"
                            aria-label={`Rename ${slot.name}`}
                            onClick={() => {
                              setRenamingSlotId(slot.id);
                              setRenameDraft(slot.name);
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFD8CA] bg-[#F7F4EE] text-[#756E65] hover:text-[#2B2723]"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate room"
                            aria-label={`Duplicate ${slot.name}`}
                            disabled={rooms.length >= maxSlots}
                            onClick={() => {
                              const dup = duplicateRoomSlot(slot.id);
                              if (dup) onNotify?.(`Duplicated as "${dup.name}"`);
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFD8CA] bg-[#F7F4EE] text-[#756E65] hover:text-[#2B2723] disabled:opacity-35"
                          >
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            title="Delete room"
                            aria-label={`Delete ${slot.name}`}
                            disabled={rooms.length <= 1}
                            onClick={() => {
                              if (deleteRoomSlot(slot.id)) {
                                onNotify?.(`Deleted "${slot.name}"`);
                              }
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#DFD8CA] bg-[#F7F4EE] text-[#756E65] hover:text-[#C84B31] disabled:opacity-35"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : parentTab === 'room_finishes' && subFilter === 'room_size' ? (
            <div className="grid grid-cols-2 gap-2.5 pb-2 sm:grid-cols-3">
              {ROOM_EXPANSION_TIERS.map((tier) => {
                const isUnlocked = isAdmin || tier.size <= maxUnlockedGridSize;
                const isActive = activeSlot.gridSize === tier.size;
                const canAfford = isAdmin || coins >= tier.priceCoins;
                return (
                  <div
                    key={tier.size}
                    className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 text-center ${
                      isActive
                        ? 'border-[#4E6E5D] bg-[#EFEAE0]'
                        : 'border-[#DFD8CA] bg-[#EFEAE0]/70'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-[#2B2723] tabular-nums">
                        {tier.size}×{tier.size}
                      </p>
                      <p className="text-[10px] font-medium text-[#756E65]">
                        {tier.meters}m × {tier.meters}m
                      </p>
                      <p className="mt-0.5 text-[9.5px] text-[#756E65]">{tier.grindEstimate}</p>
                    </div>

                    {isActive ? (
                      <span className="flex h-7 items-center justify-center gap-1 rounded-xl bg-[#4E6E5D] text-[10.5px] font-semibold text-[#F7F4EE]">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (setActiveRoomGridSize(tier.size as RoomGridSize)) {
                            onNotify?.(`Room resized to ${tier.size}×${tier.size}`);
                          }
                        }}
                        className="h-7 cursor-pointer rounded-xl border border-[#DFD8CA] bg-[#F7F4EE] text-[10.5px] font-semibold text-[#2B2723] hover:bg-white"
                      >
                        Apply
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (unlockGridSize(tier.size as RoomGridSize)) {
                            setActiveRoomGridSize(tier.size as RoomGridSize);
                            onNotify?.(`Expanded room to ${tier.size}×${tier.size}!`);
                          }
                        }}
                        className="flex h-7 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#B86B4B] font-mono text-[10.5px] font-semibold text-[#F7F4EE] tabular-nums disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>{tier.priceCoins.toLocaleString()} c</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : parentTab === 'decor' && subFilter === 'pets' ? (
            <div className="space-y-3 pb-2">
              {/* Per-room Pet Presence & Name */}
              <div className="space-y-3 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PawPrint className="h-4 w-4 text-[#B86B4B]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold text-[#2B2723]">
                        {activeSlot.petConfig.name || 'Mochi'} Companion
                      </p>
                      <p className="text-[10.5px] text-[#756E65]">
                        Sleeps calmly during Focus, purrs on click
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeSlot.petConfig.enabled}
                    onClick={() => {
                      const next = !activeSlot.petConfig.enabled;
                      setActiveRoomPetConfig({ enabled: next });
                      onNotify?.(
                        next
                          ? `${activeSlot.petConfig.name} joined ${activeSlot.name}`
                          : 'Pet resting away',
                      );
                    }}
                    className={`h-7 cursor-pointer rounded-full px-3 text-[10.5px] font-semibold transition-colors ${
                      activeSlot.petConfig.enabled
                        ? 'bg-[#4E6E5D] text-[#F7F4EE]'
                        : 'border border-[#DFD8CA] bg-[#F7F4EE] text-[#756E65]'
                    }`}
                  >
                    {activeSlot.petConfig.enabled ? 'Shown in Room' : 'Show in Room'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[10.5px] font-semibold text-[#756E65]">Pet Name</label>
                  <input
                    type="text"
                    value={activeSlot.petConfig.name}
                    onChange={(e) => setActiveRoomPetConfig({ name: e.target.value })}
                    maxLength={20}
                    placeholder="Mochi"
                    className="h-8 flex-1 rounded-xl border border-[#DFD8CA] bg-[#F7F4EE] px-2.5 text-xs text-[#2B2723] outline-none focus:border-[#4E6E5D]"
                  />
                </div>
              </div>

              {/* 6 Fur Coat Variants */}
              <div className="space-y-2">
                <p className="text-[10.5px] font-bold tracking-wider text-[#756E65] uppercase">
                  Fur Coat Variants (6)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PET_COAT_VARIANTS.map((coat) => {
                    const isOwned =
                      ownedPetCoats.includes(coat.id) ||
                      coat.priceCoins === 0 ||
                      (isPro && Boolean(coat.proIncluded));
                    const isSelected = activeSlot.petConfig.coatId === coat.id;
                    const canAfford = isAdmin || coins >= coat.priceCoins;
                    return (
                      <button
                        key={coat.id}
                        type="button"
                        disabled={!isOwned && !canAfford}
                        onClick={() => {
                          if (!isOwned) {
                            if (!buyPetCoat(coat.id)) return;
                            onNotify?.(`Unlocked ${coat.name} coat!`);
                          }
                          setActiveRoomPetConfig({ coatId: coat.id, enabled: true });
                        }}
                        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                          isSelected
                            ? 'border-[#4E6E5D] bg-[#EFEAE0] ring-1 ring-[#4E6E5D]'
                            : 'border-[#DFD8CA] bg-[#EFEAE0]/70 hover:bg-[#EFEAE0]'
                        }`}
                      >
                        <span
                          className="relative flex h-8 w-8 items-center justify-center rounded-full border border-black/15"
                          style={{ backgroundColor: coat.primaryColor }}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: coat.accentColor }}
                          />
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#2B2723]">
                          {coat.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums ${
                            isSelected
                              ? 'bg-[#4E6E5D] text-[#F7F4EE]'
                              : isOwned
                                ? 'bg-[#F7F4EE] text-[#4E6E5D]'
                                : 'bg-[#B86B4B] text-[#F7F4EE]'
                          }`}
                        >
                          {isSelected
                            ? 'Equipped'
                            : isOwned
                              ? 'Use'
                              : coat.proIncluded
                                ? `${coat.priceCoins} c · Pro`
                                : `${coat.priceCoins} c`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pet Species Cards (Cat / Shiba) */}
              <div className="space-y-2">
                <p className="text-[10.5px] font-bold tracking-wider text-[#756E65] uppercase">
                  Companion Species
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {COSMETIC_CATALOG.filter((c) => c.category === 'pet').map((pet) => {
                    const isOwned = ownedItemIds.includes(pet.id) || pet.price === 0;
                    const isActive = activePetId === pet.id && activeSlot.petConfig.enabled;
                    const canAfford = isAdmin || coins >= pet.price;
                    return (
                      <div
                        key={pet.id}
                        className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] p-2.5 text-center"
                      >
                        <ItemThumbnail
                          itemId={pet.id}
                          accentColor={pet.color}
                          size="md"
                          variant="bare"
                        />
                        <p className="text-[11px] font-semibold text-[#2B2723]">{pet.name}</p>
                        {!isOwned ? (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              if (buyItem(pet.id)) {
                                setActiveRoomPetConfig({ enabled: true });
                                onNotify?.(`Adopted ${pet.name}!`);
                              }
                            }}
                            className="h-7 w-full cursor-pointer rounded-xl bg-[#B86B4B] font-mono text-[10.5px] font-semibold text-[#F7F4EE] tabular-nums disabled:opacity-40"
                          >
                            {pet.price} c
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActivePetId(pet.id);
                              setActiveRoomPetConfig({ enabled: true });
                              onNotify?.(`${pet.name} active in room`);
                            }}
                            className={`h-7 w-full cursor-pointer rounded-xl text-[10.5px] font-semibold ${
                              isActive
                                ? 'bg-[#4E6E5D] text-[#F7F4EE]'
                                : 'border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Select'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 pb-2 sm:grid-cols-3">
              {filteredCosmetics.map(renderCosmeticCard)}
              {filteredCatalog.map(renderCatalogCard)}
              {filteredCosmetics.length === 0 && filteredCatalog.length === 0 && (
                <p className="col-span-full py-10 text-center text-xs text-[#756E65]">
                  No items match this filter yet.
                </p>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
