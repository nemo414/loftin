import { useState } from 'react';
import { Check, Coins, Crown, LayoutGrid, Sparkles, X } from 'lucide-react';
import {
  COIN_PACKS,
  EXTRA_ROOM_SLOT_COINS,
  EXTRA_ROOM_SLOT_IDR,
  LOFTIN_PRO_PLAN,
  MAX_NON_PRO_ROOM_SLOTS,
  getMaxRoomSlots,
  isBillingEnabled,
} from '../../config/economy.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';

interface CoinStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'coins' | 'pro';
  onNotify?: (message: string) => void;
}

export function CoinStoreModal({
  isOpen,
  onClose,
  initialTab = 'coins',
  onNotify,
}: CoinStoreModalProps) {
  const [tab, setTab] = useState<'coins' | 'pro'>(initialTab);
  const coins = useUserStore((s) => s.coins);
  const isPro = useUserStore((s) => s.isPro);
  const extraRoomSlots = useUserStore((s) => s.extraRoomSlots);
  const addCoins = useUserStore((s) => s.addCoins);
  const buyExtraRoomSlot = useUserStore((s) => s.buyExtraRoomSlot);
  const setIsPro = useUserStore((s) => s.setIsPro);
  const isAdmin = useAuthStore(selectIsAdmin);

  if (!isOpen) return null;

  const billingEnabled = isBillingEnabled();
  const maxSlots = getMaxRoomSlots({ isPro, extraRoomSlots, isAdmin });
  const canBuySlotWithCoins = !isPro && !isAdmin && maxSlots < MAX_NON_PRO_ROOM_SLOTS;

  const handlePackClick = (packId: string, totalCoins: number, packName: string) => {
    if (billingEnabled) {
      onNotify?.(`Checkout for ${packName} (${packId}) starting...`);
      return;
    }
    if (isAdmin) {
      addCoins(totalCoins);
      onNotify?.(`Admin QA: Granted +${totalCoins.toLocaleString()} coins (${packName})`);
      return;
    }
    onNotify?.('Top-up Coin Packs coming soon! Study sessions remain 100% free.');
  };

  const handleProClick = () => {
    if (billingEnabled) {
      onNotify?.('Redirecting to Loftin Pro checkout...');
      return;
    }
    if (isAdmin) {
      const next = !isPro;
      setIsPro(next);
      onNotify?.(next ? 'Admin QA: Loftin Pro enabled' : 'Admin QA: Loftin Pro disabled');
      return;
    }
    onNotify?.('Loftin Pro subscriptions coming soon!');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Coin Store & Loftin Pro"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-end justify-center bg-[#2B2723]/45 p-0 backdrop-blur-xs min-[600px]:items-center min-[600px]:p-4"
    >
      <div className="animate-loftin-in flex max-h-[88vh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723] shadow-2xl min-[600px]:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DFD8CA] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#B86B4B]">
              <Coins className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-bold tracking-tight">Loftin Coin Store</h2>
              <p className="text-[11px] text-[#756E65]">
                Core study tools are 100% free forever.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DFD8CA] bg-[#EFEAE0] px-3 py-1 font-mono text-xs font-semibold tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#B86B4B]" aria-hidden="true" />
              {isAdmin ? '∞' : coins.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Coin Store"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] transition-colors hover:text-[#2B2723]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-[#DFD8CA] bg-[#F2EDE4] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab('coins')}
            aria-pressed={tab === 'coins'}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              tab === 'coins'
                ? 'bg-[#B86B4B] text-[#F7F4EE] shadow-xs'
                : 'bg-[#EFEAE0] text-[#756E65] hover:text-[#2B2723]'
            }`}
          >
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coin Packs</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pro')}
            aria-pressed={tab === 'pro'}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              tab === 'pro'
                ? 'bg-[#4E6E5D] text-[#F7F4EE] shadow-xs'
                : 'bg-[#EFEAE0] text-[#756E65] hover:text-[#2B2723]'
            }`}
          >
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Loftin Pro & Slots</span>
          </button>
        </div>

        {/* Body */}
        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {!billingEnabled && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0] px-3.5 py-2.5 text-[11px] text-[#756E65]">
              <span>
                {isAdmin
                  ? 'Billing flag off (VITE_ENABLE_BILLING=false). Admin QA simulation active.'
                  : 'Real-money checkout is Coming Soon. Earn coins anytime from Lock In sessions!'}
              </span>
              {isAdmin && (
                <span className="shrink-0 rounded-full bg-[#4E6E5D]/15 px-2 py-0.5 text-[10px] font-bold text-[#4E6E5D]">
                  Admin QA
                </span>
              )}
            </div>
          )}

          {tab === 'coins' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COIN_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className={`relative flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                    pack.popular
                      ? 'border-[#B86B4B] bg-[#EFEAE0]'
                      : 'border-[#DFD8CA] bg-[#EFEAE0]/70'
                  }`}
                >
                  {pack.popular && (
                    <span className="absolute -top-2.5 right-3 rounded-full bg-[#B86B4B] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#F7F4EE]">
                      Populer
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#2B2723]">{pack.name}</p>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-mono text-xl font-extrabold text-[#2B2723] tabular-nums">
                        {pack.totalCoins.toLocaleString()}
                      </span>
                      <span className="text-[11px] font-semibold text-[#756E65]">Coins</span>
                    </div>
                    {pack.bonusCoins > 0 ? (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#4E6E5D]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4E6E5D] tabular-nums">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        +{pack.bonusCoins.toLocaleString()} Bonus
                      </p>
                    ) : (
                      <p className="mt-1 text-[10.5px] text-[#756E65]">Starter coin pouch</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePackClick(pack.id, pack.totalCoins, pack.name)}
                    className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 ${
                      pack.popular
                        ? 'bg-[#B86B4B] text-[#F7F4EE]'
                        : 'border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723]'
                    }`}
                  >
                    {billingEnabled
                      ? `${pack.priceIdr} · ${pack.priceUsd}`
                      : isAdmin
                        ? `QA Grant +${pack.totalCoins.toLocaleString()} c`
                        : `${pack.priceIdr} · Coming Soon`}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Loftin Pro Card */}
              <div className="rounded-2xl border border-[#4E6E5D]/40 bg-[#EFEAE0] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#4E6E5D] px-2.5 py-0.5 text-[10px] font-bold text-[#F7F4EE]">
                      <Crown className="h-3 w-3" aria-hidden="true" />
                      <span>{LOFTIN_PRO_PLAN.name}</span>
                    </div>
                    <p className="mt-2 font-mono text-lg font-extrabold text-[#2B2723] tabular-nums">
                      {LOFTIN_PRO_PLAN.monthlyIdr}
                    </p>
                    <p className="text-[11px] text-[#756E65]">
                      atau {LOFTIN_PRO_PLAN.yearlyIdr} ({LOFTIN_PRO_PLAN.yearlySavingsLabel})
                    </p>
                  </div>
                  {isPro && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#4E6E5D]/15 px-2.5 py-1 text-[11px] font-bold text-[#4E6E5D]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </div>

                <ul className="mt-3 space-y-1.5 text-xs text-[#2B2723]">
                  {LOFTIN_PRO_PLAN.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4E6E5D]" aria-hidden="true" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={handleProClick}
                  className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-[#4E6E5D] text-xs font-semibold text-[#F7F4EE] transition-opacity hover:opacity-90"
                >
                  {billingEnabled
                    ? isPro
                      ? 'Manage Loftin Pro'
                      : 'Upgrade to Loftin Pro'
                    : isAdmin
                      ? isPro
                        ? 'Admin QA: Disable Pro'
                        : 'Admin QA: Enable Loftin Pro'
                      : 'Coming Soon'}
                </button>
              </div>

              {/* Standalone Permanent Extra Room Slot */}
              <div className="rounded-2xl border border-[#DFD8CA] bg-[#EFEAE0]/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="h-4 w-4 text-[#B86B4B]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold">+1 Extra Room Slot (Permanen)</p>
                      <p className="text-[11px] text-[#756E65]">
                        Slot saat ini: <strong className="tabular-nums">{maxSlots}</strong> /{' '}
                        {isPro || isAdmin ? LOFTIN_PRO_PLAN.maxRoomSlots : MAX_NON_PRO_ROOM_SLOTS}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#B86B4B] tabular-nums">
                    {EXTRA_ROOM_SLOT_COINS.toLocaleString()} c
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!canBuySlotWithCoins || coins < EXTRA_ROOM_SLOT_COINS}
                  onClick={() => {
                    if (buyExtraRoomSlot()) {
                      onNotify?.('Unlocked +1 Permanent Room Slot!');
                    }
                  }}
                  className="mt-3 flex h-9 w-full cursor-pointer items-center justify-center rounded-xl bg-[#B86B4B] text-xs font-semibold text-[#F7F4EE] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isPro || isAdmin
                    ? '10 Slots Already Unlocked'
                    : maxSlots >= MAX_NON_PRO_ROOM_SLOTS
                      ? 'Max Non-Pro Slots Reached (6)'
                      : coins < EXTRA_ROOM_SLOT_COINS
                        ? `Need ${EXTRA_ROOM_SLOT_COINS.toLocaleString()} Coins (or ${EXTRA_ROOM_SLOT_IDR})`
                        : `Unlock +1 Slot (${EXTRA_ROOM_SLOT_COINS.toLocaleString()} Coins)`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
