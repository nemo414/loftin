import { useState } from 'react';
import { Check, Coins, ShoppingBag, Sparkles, X } from 'lucide-react';
import { CATALOG, ERGONOMIC_CHAIR_ID } from '../../data/catalog.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { ItemLayer, TimeOfDay } from '../../types/loftin.ts';

type LayerFilter = 'all' | ItemLayer;

const LAYER_TABS: readonly { value: LayerFilter; label: string }[] = [
  { value: 'all', label: 'All (15)' },
  { value: 'surface', label: 'Desk' },
  { value: 'wall', label: 'Wall' },
  { value: 'flooring', label: 'Floor' },
  { value: 'main', label: 'Furniture' },
];

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onStartPlaceItem: (itemId: string) => void;
}

export function ShopModal({
  isOpen,
  onClose,
  timeOfDay,
  onStartPlaceItem,
}: ShopModalProps) {
  const coins = useUserStore((s) => s.coins);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const equippedChairId = useUserStore((s) => s.equippedChairId);
  const buyItem = useUserStore((s) => s.buyItem);
  const placedItems = useRoomStore((s) => s.placedItems);

  const [filter, setFilter] = useState<LayerFilter>('all');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/92 border border-white/10 text-[#F3EFE6] shadow-md backdrop-blur-md'
    : 'bg-white/92 border border-black/5 text-[#2C2A29] shadow-md backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const cardBgClass = isDark ? 'bg-white/5 border-white/10' : 'bg-black/[0.03] border-black/5';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const items =
    filter === 'all' ? CATALOG : CATALOG.filter((item) => item.layer === filter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Room Shop"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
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
              <span className="font-mono tabular-nums">{coins}</span>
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

        {/* Layer Filter Tabs */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {LAYER_TABS.map((tab) => {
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

        {/* 15-Item Grid */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
          {items.map((item) => {
            const isOwned = ownedItemIds.includes(item.id);
            const isErgoChair = item.id === ERGONOMIC_CHAIR_ID;
            const isPlaced = placedItems.some((p) => p.itemId === item.id);
            const isEquipped = isErgoChair && equippedChairId === ERGONOMIC_CHAIR_ID;
            const canAfford = coins >= item.price;

            const sizeLabel =
              item.layer === 'surface' || item.layer === 'wall'
                ? `${item.layer} slot`
                : `${item.footprint[0]}×${item.footprint[1]} ${item.layer}`;

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${cardBgClass}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="h-10 w-10 shrink-0 rounded-xl border border-black/10 shadow-xs"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className={`text-[11px] capitalize ${mutedTextClass}`}>{sizeLabel}</p>
                  </div>
                </div>

                {!isOwned ? (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => buyItem(item.id)}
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
                  <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-accent-secondary/20 px-3 text-xs font-semibold text-accent-secondary">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Placed</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onStartPlaceItem(item.id);
                      onClose();
                    }}
                    className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Place</span>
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
