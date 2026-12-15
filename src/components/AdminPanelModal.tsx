import { useState } from 'react';
import {
  Ban,
  Clock,
  Crown,
  Fish,
  Megaphone,
  MicOff,
  RotateCcw,
  Shield,
  Sparkles,
  Unlock,
  UserX,
  Volume2,
  X,
} from 'lucide-react';
import { MAX_LEVEL, formatMoney } from '../game/data';
import type { MpPlayer } from '../game/useMultiplayer';

interface AdminPanelModalProps {
  coins: number;
  boatLevel: number;
  ropeLevel: number;
  unlockedCount: number;
  totalZones: number;
  discoveredCount: number;
  totalFish: number;
  players: MpPlayer[];
  selfPlayerId: string | null;
  mutedNames: string[];
  bannedNames: string[];
  onAdminAction: (
    action: 'kick' | 'timeout' | 'mute' | 'unmute' | 'ban' | 'unban',
    targetId: string,
    targetName: string,
    adminEmail: string
  ) => void;
  onAddCoins: (amount: number) => void;
  onSetBoatLevel: (level: number) => void;
  onSetRopeLevel: (level: number) => void;
  onUnlockAllZones: () => void;
  onDiscoverAllFish: () => void;
  onGiveAllFood: () => void;
  onBroadcastAnnouncement: (text: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const ALLOWED_ADMIN_EMAIL = 'ksvishal25@gmail.com';
const ADMIN_AUTH_KEY = 'silver_lake_admin_email';

const COIN_PRESETS = [
  { label: '+$1K', value: 1_000 },
  { label: '+$100K', value: 100_000 },
  { label: '+$10M', value: 10_000_000 },
  { label: '+$1B', value: 1_000_000_000 },
  { label: '+$1T', value: 1_000_000_000_000 },
];

export function AdminPanelModal({
  coins,
  boatLevel,
  ropeLevel,
  unlockedCount,
  totalZones,
  discoveredCount,
  totalFish,
  players,
  selfPlayerId,
  mutedNames,
  bannedNames,
  onAdminAction,
  onAddCoins,
  onSetBoatLevel,
  onSetRopeLevel,
  onUnlockAllZones,
  onDiscoverAllFish,
  onGiveAllFood,
  onBroadcastAnnouncement,
  onResetProgress,
  onClose,
}: AdminPanelModalProps) {
  const [authorizedEmail, setAuthorizedEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(ADMIN_AUTH_KEY) || '';
    } catch {
      return '';
    }
  });
  const [emailInput, setEmailInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [customAmount, setCustomAmount] = useState('1000000');
  const [announcement, setAnnouncement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const isAuthorized = authorizedEmail.toLowerCase() === ALLOWED_ADMIN_EMAIL;

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (cleaned === ALLOWED_ADMIN_EMAIL) {
      setAuthorizedEmail(cleaned);
      setAuthError('');
      try {
        localStorage.setItem(ADMIN_AUTH_KEY, cleaned);
      } catch {
        // Ignore storage errors
      }
    } else {
      setAuthError('Access denied. Only the authorized owner email can unlock Admin Powers.');
    }
  };

  const handleLockAdmin = () => {
    setAuthorizedEmail('');
    try {
      localStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleCustomCoins = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(customAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    onAddCoins(Math.round(num));
  };

  const handleAnnounce = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = announcement.trim();
    if (!clean) return;
    onBroadcastAnnouncement(`[ADMIN] ${clean}`);
    setAnnouncement('');
  };

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
        <div
          className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-red-500/40 shadow-2xl overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Verification"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-red-950/20">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-red-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-100">Admin Access Only</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
              aria-label="Close admin verification"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleUnlockAdmin} className="p-5 space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              Enter the authorized owner email to unlock Admin Powers for this game.
            </p>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                setAuthError('');
              }}
              placeholder="Enter admin email…"
              className="w-full h-10 px-3.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-red-400"
              required
            />
            {authError && (
              <p className="text-xs text-red-400 font-medium">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-red-500 hover:bg-red-400 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Verify &amp; Unlock Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0f172a] border border-red-500/40 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Admin Control Panel"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-red-950/20 shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-red-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-100 leading-tight">
                Admin Power Panel
              </h2>
              <p className="text-xs text-red-300/80 font-mono tabular-nums mt-0.5">
                {ALLOWED_ADMIN_EMAIL} · Balance: {formatMoney(coins)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLockAdmin}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
            >
              Lock
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close admin panel"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
          {/* Grant Coins */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Grant Money
            </h3>
            <div className="flex flex-wrap gap-2">
              {COIN_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onAddCoins(preset.value)}
                  className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-bold font-mono transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleCustomCoins} className="flex gap-2">
              <input
                type="number"
                min={1}
                step="any"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-400"
                placeholder="Custom coin amount"
              />
              <button
                type="submit"
                className="px-4 h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
              >
                Add Custom
              </button>
            </form>
          </section>

          {/* Boat & Rope Level Controls */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sky-300">Boat Level</span>
                <span className="font-mono text-slate-200">
                  Lv.{boatLevel} / {MAX_LEVEL}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={MAX_LEVEL}
                value={boatLevel}
                onChange={(e) => onSetBoatLevel(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-300">Rope Level</span>
                <span className="font-mono text-slate-200">
                  Lv.{ropeLevel} / {MAX_LEVEL}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={MAX_LEVEL}
                value={ropeLevel}
                onChange={(e) => onSetRopeLevel(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
          </section>

          {/* Instant Unlocks */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Instant Admin Unlocks
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onSetBoatLevel(MAX_LEVEL);
                  onSetRopeLevel(MAX_LEVEL);
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-yellow-500/15 hover:bg-yellow-500/25 border border-yellow-400/40 text-yellow-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Crown className="w-4 h-4" aria-hidden="true" />
                <span>Max Boat &amp; Rope (Lv.11)</span>
              </button>

              <button
                type="button"
                onClick={onUnlockAllZones}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>Unlock All Places ({unlockedCount}/{totalZones})</span>
              </button>

              <button
                type="button"
                onClick={onDiscoverAllFish}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 text-violet-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Fish className="w-4 h-4" aria-hidden="true" />
                <span>Discover All Fish ({discoveredCount}/{totalFish})</span>
              </button>

              <button
                type="button"
                onClick={onGiveAllFood}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>+50 Every Fish Food</span>
              </button>
            </div>
          </section>

          {/* Player Moderation (Kick, Timeout, Mute, Ban) */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-300">
              Player Moderation ({players.length} Online)
            </h3>
            <div className="space-y-2">
              {players.filter((p) => p.id !== selfPlayerId).length === 0 ? (
                <p className="text-xs text-slate-500 px-3 py-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
                  No other players online right now.
                </p>
              ) : (
                players
                  .filter((p) => p.id !== selfPlayerId)
                  .map((p) => {
                    const isMuted = mutedNames.includes(p.name.toLowerCase());
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/90 border border-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-100 truncate">
                            {p.name}
                            {isMuted && (
                              <span className="ml-1.5 text-[10px] font-semibold text-amber-300">
                                (Muted)
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            Boat Lv.{p.boatLevel} · {formatMoney(p.totalEarned)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onAdminAction(
                                isMuted ? 'unmute' : 'mute',
                                p.id,
                                p.name,
                                authorizedEmail
                              )
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                              isMuted
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                                : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                            }`}
                          >
                            {isMuted ? (
                              <Volume2 className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <MicOff className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onAdminAction('timeout', p.id, p.name, authorizedEmail)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            <span>60s</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onAdminAction('kick', p.id, p.name, authorizedEmail)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/40 text-orange-300 text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            <UserX className="w-3 h-3" aria-hidden="true" />
                            <span>Kick</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onAdminAction('ban', p.id, p.name, authorizedEmail)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            <Ban className="w-3 h-3" aria-hidden="true" />
                            <span>Ban</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            {bannedNames.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400">
                  Banned Players ({bannedNames.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {bannedNames.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onAdminAction('unban', '', name, authorizedEmail)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      <span>{name}</span>
                      <span className="text-emerald-300">Unban</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* World Announcement */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Multiplayer World Announcement
            </h3>
            <form onSubmit={handleAnnounce} className="flex gap-2">
              <input
                type="text"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                maxLength={140}
                placeholder="Send a live banner message to world chat…"
                className="flex-1 h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={!announcement.trim()}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>
          </section>

          {/* Reset */}
          <section className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Reset your local save back to Level 1
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Save</span>
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
