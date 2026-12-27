import { useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  CATALOG,
  COSMETIC_CATALOG,
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
  isWindowItemId,
} from '../../data/catalog.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { pushItemPurchaseToCloud } from '../../services/cloudSync.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CosmeticCategory, ItemLayer, TimeOfDay } from '../../types/loftin.ts';
import { ItemThumbnail } from './ItemThumbnail.tsx';

type ShopFilter = 'all' | ItemLayer | CosmeticCategory;

const SHOP_TABS: readonly { value: ShopFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'surface', label: 'Desk' },
  { value: 'wall', label: 'Wall' },
  { value: 'flooring', label: 'Floor' },
  { value: 'main', label: 'Furniture' },
  { value: 'floor_finish', label: 'Flooring' },
  { value: 'wall_finish', label: 'Walls' },
  { value: 'weather', label: 'Weather' },
  { value: 'pet', label: 'Pets' },
  { value: 'render_style', label: 'Style' },
];

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onStartPlaceItem: (itemId: string) => void;
  onNotify?: (message: string) => void;
}

export function ShopModal({
  isOpen,
  onClose,
  timeOfDay,
  onStartPlaceItem,
  onNotify,
}: ShopModalProps) {
  const coins = useUserStore((s) => s.coins);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const equippedChairId = useUserStore((s) => s.equippedChairId);
  const activeWeather = useUserStore((s) => s.activeWeather);
  const activePetId = useUserStore((s) => s.activePetId);
  const activeFloorId = useUserStore((s) => s.activeFloorId);
  const activeWallId = useUserStore((s) => s.activeWallId);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const buyItem = useUserStore((s) => s.buyItem);
  const setActiveWeather = useUserStore((s) => s.setActiveWeather);
  const setActivePetId = useUserStore((s) => s.setActivePetId);
  const setActiveFloorId = useUserStore((s) => s.setActiveFloorId);
  const setActiveWallId = useUserStore((s) => s.setActiveWallId);
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);

  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const removeItem = useRoomStore((s) => s.removeItem);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = useAuthStore(selectIsAdmin);

  const [filter, setFilter] = useState<ShopFilter>('all');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const sheetClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/60' : 'text-[#6A655E]';
  const tileClass = isDark
    ? 'border-white/12 bg-white/[0.08]'
    : 'border-black/[0.07] bg-white/50';
  const pillIdleClass = isDark
    ? 'bg-white/12 border border-white/14 text-white/80 hover:bg-white/20'
    : 'bg-black/[0.06] border border-black/8 text-[#4D4943] hover:bg-black/10';
  const pillActiveClass = isDark
    ? 'bg-white text-[#181C24] border border-transparent'
    : 'bg-[#242220] text-[#FAF8F4] border border-transparent';
  const ctaPrimaryClass = isDark
    ? 'bg-white text-[#181C24] hover:bg-white/90'
    : 'bg-[#242220] text-[#FAF8F4] hover:bg-[#3A3733]';
  const ctaSubtleClass = isDark
    ? 'bg-white/14 text-white/85 hover:bg-danger/30 hover:text-white'
    : 'bg-black/8 text-[#36332F] hover:bg-danger/15 hover:text-danger';
  const iconBtnClass = isDark
    ? 'bg-white/12 text-white/85 hover:bg-white/22'
    : 'bg-black/[0.06] text-[#242220]/80 hover:bg-black/12';
  const coinPillClass = isDark
    ? 'bg-white/14 text-white'
    : 'bg-black/[0.07] text-[#242220]';

  const isCosmeticTab =
    filter === 'weather' ||
    filter === 'pet' ||
    filter === 'render_style' ||
    filter === 'floor_finish' ||
    filter === 'wall_finish';
  const isSurfaceFinishTab = filter === 'floor_finish' || filter === 'wall_finish';

  const visibleCatalog =
    activeRoomId === 'starter_room'
      ? CATALOG
      : CATALOG.filter((item) => !isWindowItemId(item.id));

  const roomItems =
    filter === 'all'
      ? visibleCatalog
      : visibleCatalog.filter((item) => item.layer === filter);

  const cosmeticItems = isCosmeticTab
    ? COSMETIC_CATALOG.filter((item) => item.category === filter)
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Room Gallery"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-40 bg-transparent"
    >
      <aside
        className={`animate-studio-sheet fixed bottom-4 right-3 top-14 flex w-[440px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[26px] p-4 sm:bottom-5 sm:right-5 sm:top-16 sm:p-5 ${sheetClass}`}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
              Room Gallery
            </h2>
            <span className={`text-[10.5px] font-medium ${mutedTextClass}`}>
              {visibleCatalog.length} items
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold tabular-nums ${coinPillClass}`}>
              {isAdmin ? '∞ Coins' : `${coins} Coins`}
              {isAdmin && (
                <span className="ml-0.5 rounded-full bg-accent-primary/25 px-1.5 py-0.5 font-sans text-[8.5px] font-bold uppercase tracking-wide text-accent-primary">
                  Admin
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${iconBtnClass}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="studio-scroll-hidden mb-3.5 flex flex-wrap gap-1.5">
          {SHOP_TABS.map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  active ? pillActiveClass : pillIdleClass
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Items Grid */}
        {isSurfaceFinishTab && activeRoomId !== 'starter_room' && (
          <p className={`mb-2 rounded-xl border px-3 py-1.5 text-[10.5px] ${tileClass} ${mutedTextClass}`}>
            Floor and wall finishes apply to your customizable Starter Room.
          </p>
        )}
        <div
          className={`studio-scroll grid flex-1 content-start gap-2.5 overflow-y-auto pr-0.5 ${
            isCosmeticTab && !isSurfaceFinishTab
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {isCosmeticTab
            ? cosmeticItems.map((item) => {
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
                  } else if (item.category === 'pet') {
                    const next = isActive ? null : item.id;
                    setActivePetId(next);
                    onNotify?.(next ? `${item.name} joined your room` : 'Pet resting away');
                  } else if (item.category === 'floor_finish') {
                    setActiveFloorId(item.id);
                    onNotify?.(`Applied ${item.name} floor!`);
                  } else if (item.category === 'wall_finish') {
                    setActiveWallId(item.id);
                    onNotify?.(`Applied ${item.name} wall!`);
                  } else if (item.id === PIXEL_MODE_ITEM_ID) {
                    const next = isActive ? 'flat3d' : 'pixel';
                    setRenderStyle(next);
                    onNotify?.(next === 'pixel' ? 'Pixel Mode enabled' : 'Flat 3D restored');
                  }
                };

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col items-center justify-between gap-2.5 rounded-2xl border p-3 text-center ${tileClass}`}
                  >
                    <ItemThumbnail
                      itemId={item.id}
                      accentColor={item.color}
                      isDark={isDark}
                      size="md"
                      variant="bare"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold">{item.name}</p>
                      <p className={`mt-0.5 line-clamp-2 text-[10px] leading-snug ${mutedTextClass}`}>
                        {item.description}
                      </p>
                    </div>

                    {!isOwned ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (buyItem(item.id)) {
                            if (currentUser && currentUser.role !== 'admin') {
                              void pushItemPurchaseToCloud(currentUser.id, item.id);
                            }
                            onNotify?.(`Unlocked & activated ${item.name}!`);
                          }
                        }}
                        className={`flex h-7 w-full cursor-pointer items-center justify-center rounded-full font-mono text-[10.5px] font-semibold tabular-nums transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${ctaPrimaryClass}`}
                      >
                        {item.price} c
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleEquip}
                        className={`flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-full text-[11px] font-semibold transition-colors ${
                          isActive ? ctaSubtleClass : ctaPrimaryClass
                        }`}
                      >
                        {isActive && <Check className="h-3 w-3" aria-hidden="true" />}
                        <span>{isActive ? 'Active' : 'Use'}</span>
                      </button>
                    )}
                  </div>
                );
              })
            : roomItems.map((item) => {
                const isOwned = ownedItemIds.includes(item.id);
                const isErgoChair = item.id === ERGONOMIC_CHAIR_ID;
                const isPlaced = placedItems.some((p) => p.itemId === item.id);
                const isEquipped = isErgoChair && equippedChairId === ERGONOMIC_CHAIR_ID;
                const canAfford = isAdmin || coins >= item.price;

                const sizeLabel =
                  item.layer === 'surface'
                    ? `${item.footprint[0]}×${item.footprint[1]} ${item.surfaceRole === 'underlay' ? 'Mat' : 'Desk'}`
                    : item.layer === 'wall'
                      ? `${item.footprint[0]}×${item.footprint[1]} Wall`
                      : `${item.footprint[0]}×${item.footprint[1]} ${item.layer === 'flooring' ? 'Floor' : 'Main'}`;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col items-center justify-between gap-2 rounded-2xl border p-3 text-center ${tileClass}`}
                  >
                    <ItemThumbnail
                      itemId={item.id}
                      accentColor={item.color}
                      isDark={isDark}
                      size="md"
                      variant="bare"
                    />
                    <div className="w-full min-w-0">
                      <p className="line-clamp-1 text-[11px] font-semibold leading-tight">
                        {item.name}
                      </p>
                      <p className={`mt-0.5 text-[9.5px] ${mutedTextClass}`}>{sizeLabel}</p>
                    </div>

                    {!isOwned ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (buyItem(item.id)) {
                            if (currentUser && currentUser.role !== 'admin') {
                              void pushItemPurchaseToCloud(currentUser.id, item.id);
                            }
                            onNotify?.(`Purchased ${item.name}!`);
                          }
                        }}
                        className={`flex h-7 w-full cursor-pointer items-center justify-center rounded-full font-mono text-[10.5px] font-semibold tabular-nums transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${ctaPrimaryClass}`}
                      >
                        {item.price} c
                      </button>
                    ) : isEquipped ? (
                      <span className={`flex h-7 w-full items-center justify-center gap-1 rounded-full text-[10.5px] font-semibold opacity-80 ${coinPillClass}`}>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Equipped</span>
                      </span>
                    ) : isPlaced ? (
                      <button
                        type="button"
                        onClick={() => {
                          const target = placedItems.find((p) => p.itemId === item.id);
                          if (target) {
                            removeItem(target.instanceId, activeRoomId);
                            onNotify?.(`Stored ${item.name} back in inventory`);
                          }
                        }}
                        title="Click to remove from room"
                        className={`flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-full text-[10.5px] font-semibold transition-colors ${ctaSubtleClass}`}
                      >
                        <span>Placed</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onStartPlaceItem(item.id);
                          onClose();
                        }}
                        className={`flex h-7 w-full cursor-pointer items-center justify-center rounded-full text-[10.5px] font-semibold transition-opacity ${ctaPrimaryClass}`}
                      >
                        Place
                      </button>
                    )}
                  </div>
                );
              })}
        </div>
      </aside>
    </div>
  );
}
