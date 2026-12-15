import { useState } from 'react';
import { Anchor, ArrowUpCircle, Check, Cookie, Minus, X } from 'lucide-react';
import {
  BOAT_HERO_IMAGE,
  BOAT_TIERS,
  FISH_FOOD_ITEMS,
  MAX_LEVEL,
  ROPE_HERO_IMAGE,
  ROPE_TIERS,
  formatMoney,
  type FishFoodItem,
} from '../game/data';

interface ShopPanelProps {
  coins: number;
  boatLevel: number;
  ropeLevel: number;
  foodStock: Record<string, number>;
  initialTab?: 'food' | 'boat' | 'rope';
  onBuyFood: (item: FishFoodItem) => void;
  onUseFood: (item: FishFoodItem) => void;
  onUpgradeBoat: () => void;
  onUpgradeRope: () => void;
  onClose: () => void;
}

function ShopPhoto({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-800 via-sky-950 to-slate-900 flex items-center justify-center`}
      >
        <Cookie className="w-6 h-6 text-amber-300/60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
}

export function ShopPanel({
  coins,
  boatLevel,
  ropeLevel,
  foodStock,
  initialTab = 'food',
  onBuyFood,
  onUseFood,
  onUpgradeBoat,
  onUpgradeRope,
  onClose,
}: ShopPanelProps) {
  const [tab, setTab] = useState<'food' | 'boat' | 'rope'>(initialTab);

  const nextBoat = boatLevel < MAX_LEVEL ? BOAT_TIERS[boatLevel] : null;
  const nextRope = ropeLevel < MAX_LEVEL ? ROPE_TIERS[ropeLevel] : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Lake Shop"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Lake Shop</h2>
            <p className="text-xs text-amber-300 mt-0.5 tabular-nums font-mono font-semibold">
              Balance: ${coins.toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close shop"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-800/70 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('food')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'food'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cookie className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fish Food</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('boat')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'boat'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Anchor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Boat Lv.{boatLevel}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('rope')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'rope'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Minus className="w-3.5 h-3.5 rotate-90" aria-hidden="true" />
              <span>Rope Lv.{ropeLevel}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5 min-h-0">
          {tab === 'food' && (
            <>
              <p className="text-xs text-slate-400 pb-1">
                Stock up on bait and toss it into the lake for instant coin rewards and Rare, Abyssal, and Mythical fish frenzies.
              </p>
              <div className="grid grid-cols-1 gap-3">
                {FISH_FOOD_ITEMS.map((item) => {
                  const owned = foodStock[item.id] || 0;
                  const canAfford = coins >= item.cost;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-colors"
                    >
                      <ShopPhoto
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full sm:w-24 h-36 sm:h-24 rounded-lg shrink-0 border border-slate-700/60"
                      />

                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                          <span>{item.name}</span>
                          <span className="text-xs font-mono text-slate-400 tabular-nums">
                            · Owned: {owned}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {item.description}
                        </p>
                        <p className="text-[11px] font-medium text-amber-300 tabular-nums font-mono">
                          Feeds {item.fishFedCount} fish · +${(item.fishFedCount * item.feedRewardPerFish).toLocaleString()} instant
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {owned > 0 && (
                          <button
                            type="button"
                            onClick={() => onUseFood(item)}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Feed
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBuyFood(item)}
                          disabled={!canAfford}
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 transition-colors whitespace-nowrap tabular-nums font-mono cursor-pointer disabled:cursor-not-allowed"
                        >
                          Buy ${item.cost.toLocaleString()}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'boat' && (
            <>
              <div className="relative h-44 rounded-xl overflow-hidden border border-slate-700/80">
                <ShopPhoto
                  src={BOAT_HERO_IMAGE}
                  alt="Luxury Sovereign fishing boat on an alpine lake"
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-sky-300 font-semibold font-mono tabular-nums">
                      Boat Level {boatLevel} / {MAX_LEVEL}
                    </p>
                    <h3 className="text-lg font-bold text-white leading-tight">
                      {BOAT_TIERS[boatLevel - 1].name}
                    </h3>
                    <p className="text-xs text-slate-200/90 tabular-nums mt-0.5">
                      +{BOAT_TIERS[boatLevel - 1].valueBonusPct}% catch value · {BOAT_TIERS[boatLevel - 1].depthPct}% lake reach
                    </p>
                  </div>

                  {nextBoat ? (
                    <button
                      type="button"
                      onClick={onUpgradeBoat}
                      disabled={coins < nextBoat.cost}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800/90 disabled:text-slate-400 text-slate-950 transition-colors whitespace-nowrap tabular-nums font-mono cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Upgrade {formatMoney(nextBoat.cost)}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-300">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Max Level 11</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden">
                {BOAT_TIERS.map((tier) => {
                  const unlocked = tier.level <= boatLevel;
                  const isNext = tier.level === boatLevel + 1;
                  return (
                    <div
                      key={tier.level}
                      className={`flex items-center justify-between px-4 py-2.5 text-xs ${
                        isNext ? 'bg-sky-950/40' : unlocked ? 'bg-slate-900/50' : 'bg-slate-900/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-slate-400 w-10 shrink-0">
                          Lv.{tier.level}
                        </span>
                        <span className={`font-medium truncate ${unlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                          {tier.name}
                        </span>
                        <span className="hidden sm:inline text-slate-500">
                          · {tier.perk}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums shrink-0 ml-2 text-slate-200 font-semibold">
                        {unlocked
                          ? 'Owned'
                          : `$${tier.cost.toLocaleString()}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'rope' && (
            <>
              <div className="relative h-44 rounded-xl overflow-hidden border border-slate-700/80">
                <ShopPhoto
                  src={ROPE_HERO_IMAGE}
                  alt="Golden sovereign fishing reel and braided line above dark water"
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-emerald-300 font-semibold font-mono tabular-nums">
                      Rope Level {ropeLevel} / {MAX_LEVEL}
                    </p>
                    <h3 className="text-lg font-bold text-white leading-tight">
                      {ROPE_TIERS[ropeLevel - 1].name}
                    </h3>
                    <p className="text-xs text-slate-200/90 tabular-nums mt-0.5">
                      +{ROPE_TIERS[ropeLevel - 1].valueBonusPct}% bonus value · {ROPE_TIERS[ropeLevel - 1].depthPct}% max depth
                    </p>
                  </div>

                  {nextRope ? (
                    <button
                      type="button"
                      onClick={onUpgradeRope}
                      disabled={coins < nextRope.cost}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800/90 disabled:text-slate-400 text-slate-950 transition-colors whitespace-nowrap tabular-nums font-mono cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Upgrade {formatMoney(nextRope.cost)}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-300">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Max Level 11</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden">
                {ROPE_TIERS.map((tier) => {
                  const unlocked = tier.level <= ropeLevel;
                  const isNext = tier.level === ropeLevel + 1;
                  return (
                    <div
                      key={tier.level}
                      className={`flex items-center justify-between px-4 py-2.5 text-xs ${
                        isNext ? 'bg-emerald-950/35' : unlocked ? 'bg-slate-900/50' : 'bg-slate-900/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-slate-400 w-10 shrink-0">
                          Lv.{tier.level}
                        </span>
                        <span className={`font-medium truncate ${unlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                          {tier.name}
                        </span>
                        <span className="hidden sm:inline text-slate-500">
                          · {tier.perk}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums shrink-0 ml-2 text-slate-200 font-semibold">
                        {unlocked
                          ? 'Owned'
                          : `$${tier.cost.toLocaleString()}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
