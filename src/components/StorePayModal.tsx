import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  QrCode,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { formatMoney } from '../game/data';

export const AUTO_CLICKER_COST = 1_000_000_000_000; // $1 Trillion

interface CoinPack {
  id: string;
  label: string;
  inrPrice: number;
  coins: number;
  note: string;
}

const DEMO_PACKS: CoinPack[] = [
  { id: 'starter', label: 'Starter Pack', inrPrice: 10, coins: 25_000, note: 'Boost early boat & rope' },
  { id: 'epic', label: 'Epic Pack', inrPrice: 50, coins: 1_500_000, note: 'Unlock Epic lakes fast' },
  { id: 'legend', label: 'Legendary Pack', inrPrice: 199, coins: 500_000_000, note: 'Sail to Legendary waters' },
  { id: 'trillion', label: 'Ultra $1T Pack', inrPrice: 499, coins: 1_000_000_000_000, note: 'Enough to buy Auto Clicker!' },
];

interface StorePayModalProps {
  coins: number;
  autoClickerOwned: boolean;
  autoClickerEnabled: boolean;
  onBuyAutoClicker: () => void;
  onToggleAutoClicker: () => void;
  onCreditDemoCoins: (amount: number, label: string) => void;
  onClose: () => void;
}

export function StorePayModal({
  coins,
  autoClickerOwned,
  autoClickerEnabled,
  onBuyAutoClicker,
  onToggleAutoClicker,
  onCreditDemoCoins,
  onClose,
}: StorePayModalProps) {
  const [tab, setTab] = useState<'autoclicker' | 'upi'>('autoclicker');
  const [selectedPack, setSelectedPack] = useState<CoinPack>(DEMO_PACKS[0]);
  const [upiId, setUpiId] = useState('');
  const [copied, setCopied] = useState(false);

  const demoUpiAddress = 'silverlake.demo@upi';
  const canAffordAuto = coins >= AUTO_CLICKER_COST;

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(demoUpiAddress).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDemoPay = () => {
    onCreditDemoCoins(selectedPack.coins, `${selectedPack.label} (Demo)`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Auto Clicker and Wallet"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-100 leading-tight">
                Auto Clicker &amp; Coin Wallet
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                In-game balance: <span className="text-amber-300 font-semibold">{formatMoney(coins)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close wallet"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 px-6 shrink-0">
          <button
            type="button"
            onClick={() => setTab('autoclicker')}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'autoclicker'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Auto Clicker ($1T)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upi')}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'upi'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>UPI / QR Scanner (Demo)</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
          {tab === 'autoclicker' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-100">
                    Autonomous Fishing Bot
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-bold font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {autoClickerOwned ? (autoClickerEnabled ? 'RUNNING' : 'PAUSED') : '$1T'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Automatically casts your fishing rope, waits the 5-second fish connection gap, and reels in catches nonstop while you explore the open world.
                </p>
              </div>

              {autoClickerOwned ? (
                <button
                  type="button"
                  onClick={onToggleAutoClicker}
                  className={`w-full h-11 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    autoClickerEnabled
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {autoClickerEnabled ? 'Pause Auto Clicker' : 'Start Auto Clicker'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBuyAutoClicker}
                  disabled={!canAffordAuto}
                  className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-bold transition-colors font-mono cursor-pointer disabled:cursor-not-allowed"
                >
                  {canAffordAuto
                    ? 'Buy Auto Clicker · $1T'
                    : `Need ${formatMoney(AUTO_CLICKER_COST - coins)} more`}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                Demo checkout only — no real bank account, card, or UPI payment is processed or charged.
              </div>

              {/* Coin Packs */}
              <div className="grid grid-cols-2 gap-2.5">
                {DEMO_PACKS.map((pack) => {
                  const active = selectedPack.id === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedPack(pack)}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-100">{pack.label}</span>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          ₹{pack.inrPrice}
                        </span>
                      </div>
                      <p className="text-sm font-mono font-bold text-emerald-300 mt-1">
                        +{formatMoney(pack.coins)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{pack.note}</p>
                    </button>
                  );
                })}
              </div>

              {/* QR Scanner visual & UPI ID */}
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="w-28 h-28 rounded-xl bg-white p-2 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full" aria-label="Demo UPI QR code">
                    <rect x="4" y="4" width="28" height="28" fill="#0f172a" rx="3" />
                    <rect x="10" y="10" width="16" height="16" fill="#fff" />
                    <rect x="14" y="14" width="8" height="8" fill="#0f172a" />
                    <rect x="68" y="4" width="28" height="28" fill="#0f172a" rx="3" />
                    <rect x="74" y="10" width="16" height="16" fill="#fff" />
                    <rect x="78" y="14" width="8" height="8" fill="#0f172a" />
                    <rect x="4" y="68" width="28" height="28" fill="#0f172a" rx="3" />
                    <rect x="10" y="74" width="16" height="16" fill="#fff" />
                    <rect x="14" y="78" width="8" height="8" fill="#0f172a" />
                    <rect x="40" y="8" width="8" height="8" fill="#0f172a" />
                    <rect x="52" y="16" width="8" height="8" fill="#0f172a" />
                    <rect x="40" y="28" width="12" height="8" fill="#0f172a" />
                    <rect x="8" y="42" width="12" height="8" fill="#0f172a" />
                    <rect x="28" y="44" width="16" height="12" fill="#0f172a" />
                    <rect x="52" y="40" width="12" height="12" fill="#0f172a" />
                    <rect x="72" y="44" width="20" height="8" fill="#0f172a" />
                    <rect x="44" y="62" width="12" height="12" fill="#0f172a" />
                    <rect x="64" y="64" width="16" height="8" fill="#0f172a" />
                    <rect x="44" y="82" width="20" height="10" fill="#0f172a" />
                    <rect x="76" y="76" width="16" height="16" fill="#0f172a" />
                  </svg>
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-xs font-mono text-slate-200 truncate">
                      {demoUpiAddress}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@upi (optional demo)"
                      className="flex-1 h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleDemoPay}
                    className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Simulate UPI Pay ₹{selectedPack.inrPrice} → +{formatMoney(selectedPack.coins)}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
