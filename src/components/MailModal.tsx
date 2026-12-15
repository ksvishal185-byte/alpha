import { Check, Gift, Mail, X } from 'lucide-react';
import { formatMoney } from '../game/data';

export interface MailItem {
  id: string;
  sender: string;
  subject: string;
  body: string;
  reward: number;
  tag: string;
}

export const INITIAL_MAIL: MailItem[] = [
  {
    id: 'welcome-bonus',
    sender: 'Harbor Master',
    subject: 'Welcome to Silver Lake Open World',
    body: 'Take your Red Hoodie Survivor out on the water! Here is a small starter gift to buy Fish Food and upgrade your Boat.',
    reward: 2,
    tag: 'Welcome Gift',
  },
  {
    id: 'r2-invite',
    sender: 'Captain Maya',
    subject: 'Boat Upgrade & R2 Travel Bonus',
    body: 'Upgrade your Boat and Rope up to Level 11 to unlock R2 Emerald Harbor, R3 Amber Lagoon, and beyond. Claim this voyage bonus!',
    reward: 5,
    tag: 'Explorer Mail',
  },
  {
    id: 'epic-grant',
    sender: 'Deep Sea Guild',
    subject: 'Epic Zone Expedition Grant',
    body: 'Rarer fish live in Epic R1–R3, Legend R1–R3, and Ultra Legendary waters. Use this grant for better gear and bait.',
    reward: 10,
    tag: 'Guild Grant',
  },
  {
    id: 'legend-chest',
    sender: 'Ocean League',
    subject: 'Legend Hunter Reward',
    body: 'Keep climbing the Leaderboard toward $1T! Here is a bonus reward for your open-world fishing journey.',
    reward: 25,
    tag: 'League Bonus',
  },
];

interface MailModalProps {
  claimedIds: string[];
  onClaim: (item: MailItem) => void;
  onClose: () => void;
}

export function MailModal({ claimedIds, onClaim, onClose }: MailModalProps) {
  const unclaimedCount = INITIAL_MAIL.filter((m) => !claimedIds.includes(m.id)).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-xl max-h-[86vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Angler Mail Inbox"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-slate-100">Angler Mail</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {unclaimedCount} unread {unclaimedCount === 1 ? 'reward' : 'rewards'} waiting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close mail"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 min-h-0">
          {INITIAL_MAIL.map((mail) => {
            const claimed = claimedIds.includes(mail.id);
            return (
              <div
                key={mail.id}
                className={`p-4 rounded-xl border transition-colors ${
                  claimed
                    ? 'bg-slate-900/50 border-slate-800/80 opacity-80'
                    : 'bg-slate-900/95 border-amber-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-semibold text-sky-300">{mail.sender}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mail.tag}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-100">
                      {mail.subject}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {mail.body}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-emerald-400 text-xs font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Claimed</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onClaim(mail)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap font-mono tabular-nums cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Claim {formatMoney(mail.reward)}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
