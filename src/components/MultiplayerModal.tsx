import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Navigation, Send, Users, X } from 'lucide-react';
import { formatMoney } from '../game/data';
import { WORLD_ZONES } from '../game/zones';
import type { MpChatMessage, MpPlayer } from '../game/useMultiplayer';

interface MultiplayerModalProps {
  connected: boolean;
  playerId: string | null;
  players: MpPlayer[];
  chatMessages: MpChatMessage[];
  unlockedZoneIds: string[];
  onSendChat: (text: string) => void;
  onJoinZone: (zoneId: string) => void;
  onClose: () => void;
}

export function MultiplayerModal({
  connected,
  playerId,
  players,
  chatMessages,
  unlockedZoneIds,
  onSendChat,
  onJoinZone,
  onClose,
}: MultiplayerModalProps) {
  const [tab, setTab] = useState<'chat' | 'players'>('chat');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length, tab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-xl max-h-[82vh] flex flex-col rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Multiplayer World"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-100 leading-tight">
                Multiplayer World
              </h2>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <span>
                  {connected ? `${players.length} angler${players.length === 1 ? '' : 's'} online` : 'Reconnecting…'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close multiplayer world"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 px-5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'chat'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>World Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'players'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Online Anglers ({players.length})</span>
          </button>
        </div>

        {/* Body */}
        {tab === 'chat' ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 min-h-[220px]">
              {chatMessages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No messages yet. Say hello to other anglers in the world!
                </p>
              ) : (
                chatMessages.map((msg) => {
                  const isMine = msg.senderId === playerId;
                  const zone = WORLD_ZONES.find((z) => z.id === msg.zoneId);
                  if (msg.kind === 'catch') {
                    return (
                      <div
                        key={msg.id}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200"
                      >
                        {msg.text}
                      </div>
                    );
                  }
                  if (msg.kind === 'system') {
                    return (
                      <div key={msg.id} className="text-[11px] text-slate-400 text-center">
                        {msg.text}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-0.5 px-1">
                        <span className="font-semibold text-slate-300">{msg.senderName}</span>
                        {zone && <span>· {zone.code}</span>}
                      </div>
                      <div
                        className={`max-w-[82%] px-3 py-2 rounded-xl text-xs leading-relaxed break-words ${
                          isMine
                            ? 'bg-emerald-500 text-slate-950 font-medium'
                            : 'bg-slate-800 text-slate-100'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 px-4 py-3 border-t border-slate-800 bg-slate-950/60 shrink-0"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={180}
                placeholder={connected ? 'Message everyone in the world…' : 'Connecting…'}
                disabled={!connected}
                className="flex-1 h-10 px-3.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!connected || !draft.trim()}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 min-h-[240px]">
            {players.map((p) => {
              const isMe = p.id === playerId;
              const zone = WORLD_ZONES.find((z) => z.id === p.zoneId);
              const canJoin = !isMe && unlockedZoneIds.includes(p.zoneId);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    isMe
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100 truncate">
                        {p.name} {isMe && <span className="text-emerald-400 text-xs">(You)</span>}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                        {zone?.code || p.zoneId} · Boat Lv.{p.boatLevel} · Rope Lv.{p.ropeLevel} ·{' '}
                        {formatMoney(p.totalEarned)}
                      </p>
                    </div>
                  </div>
                  {canJoin && (
                    <button
                      type="button"
                      onClick={() => {
                        onJoinZone(p.zoneId);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" aria-hidden="true" />
                      <span>Join</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
