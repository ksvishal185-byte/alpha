import { Lock, MapPin, Navigation, X } from 'lucide-react';
import { formatMoney } from '../game/data';
import { WORLD_ZONES, type WorldZone } from '../game/zones';

interface WorldMapModalProps {
  coins: number;
  currentZoneId: string;
  unlockedZoneIds: string[];
  onSelectZone: (zone: WorldZone) => void;
  onUnlockZone: (zone: WorldZone) => void;
  onClose: () => void;
}

const TIER_GROUPS: WorldZone['tier'][] = [
  'Rare',
  'Epic',
  'Legendary',
  'Ultra Legendary',
];

export function WorldMapModal({
  coins,
  currentZoneId,
  unlockedZoneIds,
  onSelectZone,
  onUnlockZone,
  onClose,
}: WorldMapModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Open World Map"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Open World Map</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {unlockedZoneIds.length} / {WORLD_ZONES.length} places unlocked · Balance:{' '}
              <span className="font-mono text-amber-300 font-semibold">
                {formatMoney(coins)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close world map"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Zones split by tier */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 min-h-0">
          {TIER_GROUPS.map((tier) => {
            const zones = WORLD_ZONES.filter((z) => z.tier === tier);
            return (
              <section key={tier} className="space-y-2.5">
                <h3
                  className={`text-xs font-bold tracking-wider uppercase ${
                    tier === 'Ultra Legendary'
                      ? 'text-yellow-300'
                      : tier === 'Legendary'
                        ? 'text-amber-400'
                        : tier === 'Epic'
                          ? 'text-fuchsia-300'
                          : 'text-sky-300'
                  }`}
                >
                  {tier} Places
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {zones.map((zone) => {
                    const isUnlocked = unlockedZoneIds.includes(zone.id);
                    const isCurrent = currentZoneId === zone.id;
                    const canAfford = coins >= zone.unlockCost;

                    return (
                      <div
                        key={zone.id}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                          isCurrent
                            ? 'bg-slate-800/90 border-sky-400 shadow-lg shadow-sky-500/15'
                            : isUnlocked
                              ? 'bg-slate-900/90 border-slate-700/80 hover:border-slate-500'
                              : 'bg-slate-950/70 border-slate-800/80'
                        }`}
                        style={{
                          backgroundImage: `linear-gradient(160deg, ${zone.skyMid}28 0%, ${zone.waterDeep}38 100%)`,
                        }}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-bold font-mono"
                              style={{ color: zone.accentColor }}
                            >
                              {zone.code}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-amber-300 font-semibold">
                              {zone.valueMultiplier}x
                            </span>
                          </div>
                          <p className="text-sm font-bold text-slate-100 leading-tight">
                            {zone.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Rarity boost +{zone.rarityBonus.toFixed(1)}
                          </p>
                        </div>

                        <div className="mt-4">
                          {isCurrent ? (
                            <span className="inline-flex w-full items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-semibold">
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Current Place</span>
                            </span>
                          ) : isUnlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectZone(zone)}
                              className="inline-flex w-full items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Sail Here</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockZone(zone)}
                              disabled={!canAfford}
                              className="inline-flex w-full items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold transition-colors font-mono tabular-nums cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Unlock {formatMoney(zone.unlockCost)}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
