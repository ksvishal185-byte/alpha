import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2, Play, Square, Trash2 } from 'lucide-react';
import type { ChatMessage } from '../types';
import { formatTime } from '../utils/audio';

interface TranscriptPanelProps {
  messages: ChatMessage[];
  liveUserText: string;
  liveAssistantText: string;
  isSendingText: boolean;
  playingMessageId: string | null;
  onSendText: (text: string) => void;
  onPlayMessage: (message: ChatMessage) => void;
  onStopPlayback: () => void;
  onClearHistory: () => void;
}

export function TranscriptPanel({
  messages,
  liveUserText,
  liveAssistantText,
  isSendingText,
  playingMessageId,
  onSendText,
  onPlayMessage,
  onStopPlayback,
  onClearHistory,
}: TranscriptPanelProps) {
  const [draft, setDraft] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, liveUserText, liveAssistantText, isSendingText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSendingText) return;
    setDraft('');
    onSendText(trimmed);
  };

  const hasContent =
    messages.length > 0 || Boolean(liveUserText) || Boolean(liveAssistantText);

  return (
    <aside className="flex flex-col h-full bg-[#11141a] border-t lg:border-t-0 lg:border-l border-zinc-800/80 min-h-0">
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/70 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Transcript</h2>
          <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
            {messages.length} {messages.length === 1 ? 'message' : 'messages'}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Clear transcript"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 min-h-0">
        {!hasContent && !isSendingText && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
            <p className="text-sm font-medium text-zinc-300">
              No conversation yet
            </p>
            <p className="text-xs text-zinc-500 mt-1.5 max-w-[240px] leading-relaxed">
              Start speaking or type a message below to see your live transcript here.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isPlaying = playingMessageId === msg.id;

          return (
            <div key={msg.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      isUser
                        ? 'font-medium text-sky-400'
                        : 'font-medium text-zinc-200'
                    }
                  >
                    {isUser ? 'You' : 'Echo'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-mono text-[11px]">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>

                {!isUser && (
                  <button
                    type="button"
                    onClick={() =>
                      isPlaying ? onStopPlayback() : onPlayMessage(msg)
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    aria-label={isPlaying ? 'Stop audio' : 'Play response'}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p
                className={`text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser ? 'text-zinc-200' : 'text-zinc-300'
                }`}
              >
                {msg.text}
              </p>
            </div>
          );
        })}

        {liveUserText && (
          <div className="space-y-1.5 opacity-85">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <span className="font-medium text-sky-400">You</span>
              <span aria-hidden="true">·</span>
              <span>Speaking</span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-200">{liveUserText}</p>
          </div>
        )}

        {liveAssistantText && (
          <div className="space-y-1.5 opacity-90">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <span className="font-medium text-zinc-200">Echo</span>
              <span aria-hidden="true">·</span>
              <span>Speaking</span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">
              {liveAssistantText}
            </p>
          </div>
        )}

        {isSendingText && (
          <div className="flex items-center gap-2 text-xs text-zinc-400 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>Thinking…</span>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-zinc-800/70 shrink-0 bg-[#11141a]"
      >
        <div className="flex items-center gap-2 rounded-xl bg-[#181c24] border border-zinc-700/70 focus-within:border-sky-500/70 transition-colors px-3 py-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message or ask Echo…"
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none min-w-0"
            aria-label="Message Echo"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSendingText}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-sky-500 text-zinc-950 hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-500 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </button>
        </div>
      </form>
    </aside>
  );
}
