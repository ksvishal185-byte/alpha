import { useCallback, useEffect, useRef, useState } from 'react';

export interface MpPlayer {
  id: string;
  name: string;
  zoneId: string;
  boatLevel: number;
  ropeLevel: number;
  totalEarned: number;
  xFrac: number;
  yOffset: number;
  phase: string;
  color: string;
}

export interface MpChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  zoneId: string;
  timestamp: number;
  kind?: 'chat' | 'catch' | 'system';
}

interface UseMultiplayerOptions {
  name: string;
  zoneId: string;
  boatLevel: number;
  ropeLevel: number;
  totalEarned: number;
  phase: string;
}

export function useMultiplayer(opts: UseMultiplayerOptions) {
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [players, setPlayers] = useState<MpPlayer[]>([]);
  const [chatMessages, setChatMessages] = useState<MpChatMessage[]>([]);
  const [mutedNames, setMutedNames] = useState<string[]>([]);
  const [bannedNames, setBannedNames] = useState<string[]>([]);
  const [timeoutNames, setTimeoutNames] = useState<string[]>([]);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);
  const [kickedOut, setKickedOut] = useState<{
    action: 'kick' | 'timeout' | 'ban';
    message: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const optsRef = useRef(opts);
  const lastMoveSentRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const kickedRef = useRef(false);

  useEffect(() => {
    optsRef.current = opts;
  }, [opts]);

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    let attempt = 0;

    const connect = () => {
      if (unmountedRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/api/multiplayer`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setConnected(true);
        const cur = optsRef.current;
        sendJson({
          type: 'join',
          name: cur.name,
          zoneId: cur.zoneId,
          boatLevel: cur.boatLevel,
          ropeLevel: cur.ropeLevel,
          totalEarned: cur.totalEarned,
          phase: cur.phase,
          xFrac: 0.48,
          yOffset: 0,
        });
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'init') {
            setPlayerId(msg.playerId);
            setPlayers(Array.isArray(msg.players) ? msg.players : []);
            setChatMessages(Array.isArray(msg.chatHistory) ? msg.chatHistory : []);
            setMutedNames(Array.isArray(msg.mutedNames) ? msg.mutedNames : []);
            setBannedNames(Array.isArray(msg.bannedNames) ? msg.bannedNames : []);
            setTimeoutNames(Array.isArray(msg.timeoutNames) ? msg.timeoutNames : []);
          } else if (msg.type === 'admin:modstate') {
            setMutedNames(Array.isArray(msg.mutedNames) ? msg.mutedNames : []);
            setBannedNames(Array.isArray(msg.bannedNames) ? msg.bannedNames : []);
            setTimeoutNames(Array.isArray(msg.timeoutNames) ? msg.timeoutNames : []);
          } else if (msg.type === 'moderation' && typeof msg.message === 'string') {
            if (msg.action === 'kick' || msg.action === 'ban' || msg.action === 'timeout') {
              kickedRef.current = true;
              if (reconnectTimerRef.current) {
                window.clearTimeout(reconnectTimerRef.current);
                reconnectTimerRef.current = null;
              }
              setKickedOut({ action: msg.action, message: msg.message });
              setPlayers([]);
              setConnected(false);
              ws.close();
            } else {
              setModerationNotice(msg.message);
            }
          } else if (msg.type === 'player:update' && msg.player) {
            const incoming: MpPlayer = msg.player;
            setPlayers((prev) => {
              const idx = prev.findIndex((p) => p.id === incoming.id);
              if (idx === -1) return [...prev, incoming];
              const next = prev.slice();
              next[idx] = incoming;
              return next;
            });
          } else if (msg.type === 'player:leave' && msg.playerId) {
            setPlayers((prev) => prev.filter((p) => p.id !== msg.playerId));
          } else if (msg.type === 'chat:message' && msg.message) {
            const incomingMsg: MpChatMessage = msg.message;
            setChatMessages((prev) => {
              if (prev.some((m) => m.id === incomingMsg.id)) return prev;
              return [...prev.slice(-49), incomingMsg];
            });
          }
        } catch {
          // Ignore malformed payloads
        }
      };

      ws.onclose = (event) => {
        setConnected(false);
        wsRef.current = null;
        if (event.code === 4001 || event.code === 4002 || event.code === 4003) {
          kickedRef.current = true;
          if (reconnectTimerRef.current) {
            window.clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
          }
          const action: 'kick' | 'timeout' | 'ban' =
            event.code === 4003 ? 'ban' : event.code === 4002 ? 'timeout' : 'kick';
          const fallbackMsg =
            action === 'ban'
              ? 'You have been banned by the Admin.'
              : action === 'timeout'
                ? 'You were timed out for 60s by the Admin.'
                : 'You were kicked from the world by the Admin.';
          setKickedOut((prev) => prev ?? { action, message: fallbackMsg });
          setPlayers([]);
          return;
        }
        if (!unmountedRef.current && !kickedRef.current) {
          const delay = Math.min(8000, 1000 * Math.pow(1.5, attempt++));
          reconnectTimerRef.current = window.setTimeout(connect, delay);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [sendJson]);

  // Sync profile/zone/phase changes to server
  useEffect(() => {
    if (!connected) return;
    sendJson({
      type: 'update',
      name: opts.name,
      zoneId: opts.zoneId,
      boatLevel: opts.boatLevel,
      ropeLevel: opts.ropeLevel,
      totalEarned: opts.totalEarned,
      phase: opts.phase,
    });
  }, [connected, opts.name, opts.zoneId, opts.boatLevel, opts.ropeLevel, opts.totalEarned, opts.phase, sendJson]);

  const sendMove = useCallback(
    (xFrac: number, yOffset: number) => {
      const now = performance.now();
      if (now - lastMoveSentRef.current < 80) return;
      lastMoveSentRef.current = now;
      sendJson({ type: 'move', xFrac, yOffset });
    },
    [sendJson]
  );

  const sendChat = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      sendJson({ type: 'chat', text: trimmed.slice(0, 180) });
    },
    [sendJson]
  );

  const sendCatch = useCallback(
    (fishName: string, amount: number, zoneId: string) => {
      sendJson({ type: 'catch', fishName, amount, zoneId });
    },
    [sendJson]
  );

  const sendAdminAction = useCallback(
    (
      action: 'kick' | 'timeout' | 'mute' | 'unmute' | 'ban' | 'unban',
      targetId: string,
      targetName: string,
      adminEmail: string
    ) => {
      sendJson({
        type: 'admin:action',
        action,
        targetId,
        targetName,
        adminEmail,
      });
    },
    [sendJson]
  );

  const remotePlayers = players.filter((p) => p.id !== playerId);

  return {
    connected,
    playerId,
    players,
    remotePlayers,
    onlineCount: Math.max(1, players.length),
    chatMessages,
    mutedNames,
    bannedNames,
    timeoutNames,
    moderationNotice,
    kickedOut,
    clearModerationNotice: () => setModerationNotice(null),
    sendMove,
    sendChat,
    sendCatch,
    sendAdminAction,
  };
}
