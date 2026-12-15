import { useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { PLAYER_CHARACTER_SHEET, type LeaderboardEntry } from '../game/data';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  playerName: string;
  onUpdatePlayerName: (name: string) => void;
  onClose: () => void;
}

export function LeaderboardModal({
  entries,
  playerName,
  onUpdatePlayerName,
  onClose,
}: LeaderboardModalProps) {
  const [nameDraft, setNameDraft] = useState(playerName);

  const sorted = [...entries].sort((a, b) => b.totalEarned - a.totalEarned);
  const playerRank = sorted.findIndex((e) => e.isPlayer) + 1;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 20);
    if (cleaned) onUpdatePlayerName(cleaned);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Highest Amount Leaderboard"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-100">Leaderboard</h2>
              <p className="text-xs text-slate-400">
                Highest total amount earned · You are #{playerRank}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close leaderboard"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSaveName}
          className="px-6 py-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center gap-2 shrink-0"
        >
          <label htmlFor="angler-name" className="text-xs text-slate-400 whitespace-nowrap shrink-0">
            Your Name
          </label>
          <input
            id="angler-name"
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={20}
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500 min-w-0"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save
          </button>
        </form>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80 min-h-0">
          <div className="grid grid-cols-[44px_1fr_76px_126px] px-6 py-2.5 text-[11px] font-medium text-slate-500 bg-slate-900/40">
            <span>Rank</span>
            <span>Angler</span>
            <span className="text-center">Gear</span>
            <span className="text-right">Total Earned</span>
          </div>

          {sorted.map((entry, idx) => {
            const rank = idx + 1;
            const isTop3 = rank <= 3;
            return (
              <div
                key={entry.id}
                className={`grid grid-cols-[44px_1fr_76px_126px] items-center px-6 py-3 text-sm ${
                  entry.isPlayer
                    ? 'bg-sky-500/12 text-slate-100'
                    : 'text-slate-300'
                }`}
              >
                <span
                  className={`font-mono tabular-nums font-bold ${
                    rank === 1
                      ? 'text-amber-400'
                      : rank === 2
                        ? 'text-slate-300'
                        : rank === 3
                          ? 'text-orange-400'
                          : 'text-slate-500'
                  }`}
                >
                  #{rank}
                </span>

                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  {entry.isPlayer && (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-red-400/70 shrink-0 bg-slate-900">
                      <img
                        src={PLAYER_CHARACTER_SHEET}
                        alt="Red Hoodie Survivor avatar"
                        className="w-full h-full object-cover scale-[2.6] origin-[89%_22%]"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold truncate text-sm">
                      {entry.name}
                      {entry.isPlayer && (
                        <span className="ml-2 text-[11px] font-medium text-sky-400">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {entry.catches} catches
                    </p>
                  </div>
                </div>

                <span className="text-center text-[11px] font-mono tabular-nums text-slate-400">
                  B{entry.boatLevel} · R{entry.ropeLevel}
                </span>

                <span
                  className={`text-right font-mono tabular-nums font-semibold text-xs ${
                    isTop3 || entry.isPlayer ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  ${entry.totalEarned.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
