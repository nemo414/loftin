import { useState } from 'react';
import { Check, Coins, Package, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  CATALOG,
  COSMETIC_CATALOG,
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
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
  { value: 'all', label: `Room (${CATALOG.length})` },
  { value: 'surface', label: 'Desk' },
  { value: 'wall', label: 'Wall' },
  { value: 'flooring', label: 'Floor' },
  { value: 'main', label: 'Furniture' },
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
  const renderStyle = useUserStore((s) => s.renderStyle);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'walnut_studio';
  const pendingDeliveries = useUserStore((s) => s.pendingDeliveries) ?? [];
  const buyItem = useUserStore((s) => s.buyItem);
  const unboxDelivery = useUserStore((s) => s.unboxDelivery);
  const setActiveWeather = useUserStore((s) => s.setActiveWeather);
  const setActivePetId = useUserStore((s) => s.setActivePetId);
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);

  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const removeItem = useRoomStore((s) => s.removeItem);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = useAuthStore(selectIsAdmin);

  const [filter, setFilter] = useState<ShopFilter>('all');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/96 border border-white/10 text-[#F3EFE6] shadow-xl'
    : 'bg-[#FBF9F6]/97 border border-black/8 text-[#2C2A29] shadow-xl';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const cardBgClass = isDark ? 'bg-white/5 border-white/10' : 'bg-black/[0.03] border-black/5';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const isCosmeticTab =
    filter === 'weather' || filter === 'pet' || filter === 'render_style';

  const roomItems =
    filter === 'all'
      ? CATALOG
      : CATALOG.filter((item) => item.layer === filter);

  const cosmeticItems = isCosmeticTab
    ? COSMETIC_CATALOG.filter((item) => item.category === filter)
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Room Shop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/42 p-4"
    >
      <div className={`animate-loftin-in flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl p-5 ${glassClass}`}>
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold">Room Shop</h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full bg-accent-primary/15 px-3 py-1 text-xs font-semibold text-accent-primary">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{isAdmin ? '∞' : coins}</span>
              {isAdmin && (
                <span className="ml-0.5 rounded-full bg-accent-primary/20 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wide">
                  Admin
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {SHOP_TABS.map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-accent-primary text-white'
                    : `${mutedTextClass} ${hoverItemClass}`
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Items Grid */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
          {isCosmeticTab
            ? cosmeticItems.map((item) => {
                const isOwned = ownedItemIds.includes(item.id);
                const canAfford = isAdmin || coins >= item.price;
                const isActive =
                  (item.category === 'weather' &&
                    item.weatherType !== undefined &&
                    activeWeather === item.weatherType) ||
                  (item.category === 'pet' && activePetId === item.id) ||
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
                  } else if (item.id === PIXEL_MODE_ITEM_ID) {
                    const next = isActive ? 'flat3d' : 'pixel';
                    setRenderStyle(next);
                    onNotify?.(next === 'pixel' ? 'Pixel Mode enabled' : 'Flat 3D restored');
                  }
                };

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${cardBgClass}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ItemThumbnail itemId={item.id} accentColor={item.color} isDark={isDark} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{item.name}</p>
                        <p className={`line-clamp-2 text-[11px] ${mutedTextClass}`}>
                          {item.description}
                        </p>
                      </div>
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
                        className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Coins className="h-3 w-3" aria-hidden="true" />
                        <span className="font-mono tabular-nums">{item.price}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleEquip}
                        className={`flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-accent-secondary text-white'
                            : isDark
                              ? 'bg-white/10 text-[#F3EFE6] hover:bg-white/15'
                              : 'bg-black/10 text-[#2C2A29] hover:bg-black/15'
                        }`}
                      >
                        {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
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
                const isPendingParcel = pendingDeliveries.some((d) => d.itemId === item.id);
                const isEquipped = isErgoChair && equippedChairId === ERGONOMIC_CHAIR_ID;
                const canAfford = isAdmin || coins >= item.price;

                const sizeLabel =
                  item.layer === 'surface'
                    ? `${item.footprint[0]}×${item.footprint[1]} ${item.surfaceRole === 'underlay' ? 'desk mat' : 'desk'}`
                    : item.layer === 'wall'
                      ? `${item.footprint[0]}×${item.footprint[1]} wall`
                      : `${item.footprint[0]}×${item.footprint[1]} ${item.layer}`;

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${cardBgClass}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ItemThumbnail itemId={item.id} accentColor={item.color} isDark={isDark} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{item.name}</p>
                        <p className={`text-[11px] capitalize ${mutedTextClass}`}>{sizeLabel}</p>
                      </div>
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
                        className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Coins className="h-3 w-3" aria-hidden="true" />
                        <span className="font-mono tabular-nums">{item.price}</span>
                      </button>
                    ) : isEquipped ? (
                      <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-accent-secondary/20 px-3 text-xs font-semibold text-accent-secondary">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
                        className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary/20 px-3 text-xs font-semibold text-accent-secondary transition-colors hover:bg-danger/15 hover:text-danger"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Placed</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (isPendingParcel) {
                            unboxDelivery(item.id);
                            onNotify?.(`Unboxed ${item.name}!`);
                          }
                          onStartPlaceItem(item.id);
                          onClose();
                        }}
                        className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        {isPendingParcel ? (
                          <Package className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{isPendingParcel ? 'Unbox' : 'Place'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
