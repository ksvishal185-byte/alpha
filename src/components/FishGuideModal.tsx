import { Fish, X } from 'lucide-react';
import { FISH_SPECIES, formatMoney, type FishSpecies } from '../game/data';
import { WORLD_ZONES } from '../game/zones';

interface FishGuideModalProps {
  discoveredIds: string[];
  onClose: () => void;
}

function FishLogo({ fish }: { fish: FishSpecies }) {
  return (
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border"
      style={{
        background: `radial-gradient(circle at 35% 30%, ${fish.bodyColor}55, #0f172a 85%)`,
        borderColor: `${fish.finColor}66`,
      }}
    >
      <svg viewBox="0 0 64 40" className="w-10 h-7" aria-hidden="true">
        {fish.shape === 'jellyfish' ? (
          <>
            <path
              d="M16 20 C16 8, 48 8, 48 20 Z"
              fill={fish.bodyColor}
              stroke={fish.finColor}
              strokeWidth="2"
            />
            <path
              d="M22 20 Q20 30 24 36 M32 20 Q34 30 30 37 M42 20 Q44 30 40 36"
              stroke={fish.finColor}
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
          </>
        ) : fish.shape === 'manta' ? (
          <>
            <path
              d="M12 20 Q30 4 50 20 Q30 36 12 20 Z"
              fill={fish.bodyColor}
              stroke={fish.finColor}
              strokeWidth="2.2"
            />
            <path d="M12 20 L2 20" stroke={fish.finColor} strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : fish.shape === 'shark' ? (
          <>
            <polygon points="10,20 2,10 6,20 2,30" fill={fish.finColor} />
            <polygon points="28,13 35,3 40,14" fill={fish.finColor} />
            <ellipse cx="34" cy="21" rx="22" ry="8" fill={fish.bodyColor} />
            <circle cx="48" cy="19" r="2" fill="#0f172a" />
          </>
        ) : fish.shape === 'swordfish' ? (
          <>
            <polygon points="12,20 3,12 3,28" fill={fish.finColor} />
            <ellipse cx="30" cy="20" rx="18" ry="7" fill={fish.bodyColor} />
            <line x1="46" y1="20" x2="62" y2="19" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
            <circle cx="40" cy="18" r="2" fill="#0f172a" />
          </>
        ) : fish.shape === 'dragon' ? (
          <>
            <path d="M8 24 Q14 14 20 22" stroke={fish.finColor} strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="35" cy="20" rx="19" ry="9" fill={fish.bodyColor} stroke={fish.stripeColor || '#ef4444'} strokeWidth="2" />
            <circle cx="46" cy="18" r="2.2" fill="#dc2626" />
          </>
        ) : (
          <>
            <polygon points="14,20 3,10 3,30" fill={fish.finColor} />
            <ellipse cx="36" cy="20" rx="21" ry="11" fill={fish.bodyColor} />
            {fish.stripeColor && (
              <ellipse cx="35" cy="18" rx="14" ry="2.5" fill={fish.stripeColor} opacity="0.6" />
            )}
            <circle cx="47" cy="17" r="2.3" fill="#0f172a" />
          </>
        )}
      </svg>
    </div>
  );
}

export function FishGuideModal({ discoveredIds, onClose }: FishGuideModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Fish Guide and Zone Species"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Fish className="w-5 h-5 text-sky-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-100">Fish &amp; Earth Places Guide</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {discoveredIds.length} / {FISH_SPECIES.length} species caught · Every place has unique fish logos, colors &amp; payouts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close fish guide"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 min-h-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FISH_SPECIES.map((fish) => {
              const zone = WORLD_ZONES.find((z) => z.id === fish.zoneId) || WORLD_ZONES[0];
              const zoneValue = fish.baseValue * zone.valueMultiplier;
              const caught = discoveredIds.includes(fish.id);

              return (
                <div
                  key={fish.id}
                  className={`flex items-center gap-3.5 p-3 rounded-xl border transition-colors ${
                    caught
                      ? 'bg-slate-900/95 border-slate-600/80'
                      : 'bg-slate-950/60 border-slate-800/80'
                  }`}
                >
                  <FishLogo fish={fish} />

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-100 truncate">
                        {fish.name}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      <span style={{ color: zone.accentColor }} className="font-semibold font-mono">
                        {zone.code}
                      </span>
                      {' · '}
                      <span>{fish.earthPlace}</span>
                      {' · '}
                      <span>{fish.rarity}</span>
                    </p>
                    <p className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                      {formatMoney(zoneValue)}
                      {caught && (
                        <span className="ml-2 text-[11px] font-sans font-semibold text-emerald-400">
                          Caught
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
