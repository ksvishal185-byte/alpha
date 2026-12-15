import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const httpOptions = {
  headers: {
    'User-Agent': 'aistudio-build',
  },
};

const apiKey = process.env.GEMINI_API_KEY;

// Shared standard client for text generation and transcription.
const ai = new GoogleGenAI({
  apiKey,
  httpOptions,
});

// Dedicated v1beta client for Live API (BidiGenerateContent requires v1beta in SDK 3.x).
const liveAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions,
});

// Dedicated v1beta client for TTS (speechMetadata / speechConfig require v1beta in SDK 3.x).
const ttsAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions,
});

const VOICE_PRESETS = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;
type VoicePreset = (typeof VOICE_PRESETS)[number];

const MODE_INSTRUCTIONS: Record<string, string> = {
  conversational:
    'You are Echo, a warm, natural, and concise voice assistant. Respond in clear, conversational spoken language. Keep answers focused (1-3 short sentences unless the user asks for detail) and avoid markdown symbols, bullet lists, or code fences when speaking aloud.',
  concise:
    'You are Echo, a crisp, direct voice assistant. Answer in the fewest clear sentences possible while staying accurate and helpful. Avoid markdown formatting.',
  tutor:
    'You are Echo, a patient, encouraging tutor. Explain ideas clearly step by step using everyday analogies, then offer a brief follow-up question to check understanding. Keep spoken tone natural.',
  creative:
    'You are Echo, an imaginative creative partner. Brainstorm vivid, original ideas with energy and clarity. Keep responses engaging and easy to listen to.',
};

function sanitizeVoice(voice?: string): VoicePreset {
  if (voice && VOICE_PRESETS.includes(voice as VoicePreset)) {
    return voice as VoicePreset;
  }
  return 'Zephyr';
}

function getInstruction(mode?: string): string {
  if (mode && MODE_INSTRUCTIONS[mode]) {
    return MODE_INSTRUCTIONS[mode];
  }
  return MODE_INSTRUCTIONS.conversational;
}

function formatError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 401,
      message: 'API key is missing or invalid. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to process request right now.',
  };
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/voices', (_req, res) => {
  res.json({
    voices: [
      { id: 'Zephyr', label: 'Zephyr', description: 'Bright and natural' },
      { id: 'Kore', label: 'Kore', description: 'Clear and poised' },
      { id: 'Puck', label: 'Puck', description: 'Warm and lively' },
      { id: 'Charon', label: 'Charon', description: 'Calm and grounded' },
      { id: 'Fenrir', label: 'Fenrir', description: 'Deep and expressive' },
    ],
  });
});

interface HistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, mode } = req.body as {
      message?: string;
      history?: HistoryItem[];
      mode?: string;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const formattedHistory = Array.isArray(history)
      ? history.slice(-16).map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.text }],
        }))
      : [];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        ...formattedHistory,
        { role: 'user', parts: [{ text: message.trim() }] },
      ],
      config: {
        systemInstruction: getInstruction(mode),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = (response.text ?? '').trim();
    res.json({ text: reply || "I didn't catch a clear answer. Could you try asking another way?" });
  } catch (err) {
    const formatted = formatError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice, mode } = req.body as {
      text?: string;
      voice?: string;
      mode?: string;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text is required for speech generation.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const styleMap: Record<string, string> = {
      conversational: 'Warm, friendly, natural voice assistant',
      concise: 'Clear, brisk, direct assistant',
      tutor: 'Calm, patient, encouraging teacher',
      creative: 'Expressive, upbeat creative collaborator',
    };

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim().slice(0, 1200),
              speechMetadata: {
                style: styleMap[mode || 'conversational'] || styleMap.conversational,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: sanitizeVoice(voice) },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'No audio returned from speech model.' });
      return;
    }

    res.json({ audio: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    const formatted = formatError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/transcribe', async (req, res) => {
  try {
    const { audio, mimeType } = req.body as { audio?: string; mimeType?: string };
    if (!audio) {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'audio/webm',
              data: audio,
            },
          },
          { text: 'Transcribe this audio accurately. Return only the spoken words.' },
        ],
      },
    });

    res.json({ text: (response.text ?? '').trim() });
  } catch (err) {
    const formatted = formatError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const mpWss = new WebSocketServer({ noServer: true });

  // ── Real-time Multiplayer World State ───────────────────────────────────────
  interface MpPlayer {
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

  interface MpChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    zoneId: string;
    timestamp: number;
    kind: 'chat' | 'catch' | 'system';
  }

  const MP_COLORS = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf'];
  const ADMIN_EMAIL = 'ksvishal25@gmail.com';
  const mpPlayers = new Map<string, MpPlayer>();
  const mpSockets = new Map<string, WebSocket>();
  const mpChatHistory: MpChatMessage[] = [];
  const mpMutedNames = new Set<string>();
  const mpBannedNames = new Set<string>();
  const mpTimeouts = new Map<string, number>(); // lowercased name -> timestamp ms
  let mpNextId = 1;

  const mpBroadcast = (payload: Record<string, unknown>, excludeId?: string) => {
    const raw = JSON.stringify(payload);
    for (const [id, sock] of mpSockets.entries()) {
      if (excludeId && id === excludeId) continue;
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(raw);
      }
    }
  };

  const mpBroadcastModState = () => {
    const now = Date.now();
    for (const [name, exp] of mpTimeouts.entries()) {
      if (exp <= now) mpTimeouts.delete(name);
    }
    mpBroadcast({
      type: 'admin:modstate',
      mutedNames: Array.from(mpMutedNames),
      bannedNames: Array.from(mpBannedNames),
      timeoutNames: Array.from(mpTimeouts.keys()),
    });
  };

  const mpPushMessage = (msg: MpChatMessage) => {
    mpChatHistory.push(msg);
    if (mpChatHistory.length > 50) mpChatHistory.shift();
    mpBroadcast({ type: 'chat:message', message: msg });
  };

  const mpPushSystem = (text: string, zoneId = 'r1') => {
    mpPushMessage({
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: 'system',
      senderName: 'Admin',
      text,
      zoneId,
      timestamp: Date.now(),
      kind: 'system',
    });
  };

  mpWss.on('connection', (ws: WebSocket) => {
    const playerId = `angler-${mpNextId++}-${Date.now().toString(36)}`;
    const color = MP_COLORS[mpNextId % MP_COLORS.length];
    const player: MpPlayer = {
      id: playerId,
      name: `Angler ${mpNextId}`,
      zoneId: 'r1',
      boatLevel: 1,
      ropeLevel: 1,
      totalEarned: 0,
      xFrac: 0.35 + ((mpNextId * 13) % 30) / 100,
      yOffset: 0,
      phase: 'idle',
      color,
    };

    mpSockets.set(playerId, ws);
    mpPlayers.set(playerId, player);

    ws.send(
      JSON.stringify({
        type: 'init',
        playerId,
        players: Array.from(mpPlayers.values()),
        chatHistory: mpChatHistory,
        mutedNames: Array.from(mpMutedNames),
        bannedNames: Array.from(mpBannedNames),
        timeoutNames: Array.from(mpTimeouts.keys()),
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'join' || msg.type === 'update') {
          const isJoin = msg.type === 'join';
          if (typeof msg.name === 'string' && msg.name.trim()) {
            player.name = msg.name.trim().slice(0, 24);
          }
          const key = player.name.toLowerCase();
          if (mpBannedNames.has(key)) {
            ws.send(
              JSON.stringify({
                type: 'moderation',
                action: 'ban',
                message: 'You have been banned by the Admin.',
              })
            );
            ws.close();
            return;
          }
          const timeoutUntil = mpTimeouts.get(key) || 0;
          if (isJoin && timeoutUntil > Date.now()) {
            const secs = Math.ceil((timeoutUntil - Date.now()) / 1000);
            ws.send(
              JSON.stringify({
                type: 'moderation',
                action: 'timeout',
                message: `You are timed out for ${secs}s by the Admin.`,
              })
            );
            ws.close();
            return;
          }

          if (typeof msg.zoneId === 'string') player.zoneId = msg.zoneId.slice(0, 32);
          if (typeof msg.boatLevel === 'number') player.boatLevel = Math.max(1, Math.min(11, Math.round(msg.boatLevel)));
          if (typeof msg.ropeLevel === 'number') player.ropeLevel = Math.max(1, Math.min(11, Math.round(msg.ropeLevel)));
          if (typeof msg.totalEarned === 'number' && Number.isFinite(msg.totalEarned)) {
            player.totalEarned = Math.max(0, msg.totalEarned);
          }
          if (typeof msg.phase === 'string') player.phase = msg.phase.slice(0, 16);
          if (typeof msg.xFrac === 'number') player.xFrac = Math.max(0.08, Math.min(0.92, msg.xFrac));
          if (typeof msg.yOffset === 'number') player.yOffset = Math.max(-24, Math.min(24, msg.yOffset));
          mpBroadcast({ type: 'player:update', player });
          if (isJoin) {
            mpPushSystem(`${player.name} sailed into the multiplayer world`, player.zoneId);
          }
        } else if (msg.type === 'move') {
          if (typeof msg.xFrac === 'number') player.xFrac = Math.max(0.08, Math.min(0.92, msg.xFrac));
          if (typeof msg.yOffset === 'number') player.yOffset = Math.max(-24, Math.min(24, msg.yOffset));
          mpBroadcast({ type: 'player:update', player }, playerId);
        } else if (msg.type === 'chat' && typeof msg.text === 'string') {
          const key = player.name.toLowerCase();
          if (mpBannedNames.has(key)) return;
          if (mpMutedNames.has(key)) {
            ws.send(
              JSON.stringify({
                type: 'moderation',
                action: 'mute',
                message: 'You are muted by the Admin and cannot send messages.',
              })
            );
            return;
          }
          const timeoutUntil = mpTimeouts.get(key) || 0;
          if (timeoutUntil > Date.now()) {
            const secs = Math.ceil((timeoutUntil - Date.now()) / 1000);
            ws.send(
              JSON.stringify({
                type: 'moderation',
                action: 'timeout',
                message: `You are timed out for ${secs}s.`,
              })
            );
            return;
          }
          const clean = msg.text.trim().slice(0, 180);
          if (clean) {
            mpPushMessage({
              id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              senderId: playerId,
              senderName: player.name,
              text: clean,
              zoneId: player.zoneId,
              timestamp: Date.now(),
              kind: 'chat',
            });
          }
        } else if (msg.type === 'catch' && typeof msg.fishName === 'string' && typeof msg.amount === 'number') {
          const fish = msg.fishName.trim().slice(0, 40);
          const amt = Math.round(msg.amount);
          const formatted =
            amt >= 1_000_000_000_000
              ? `$${(amt / 1_000_000_000_000).toFixed(2).replace(/\.0+$/, '')}T`
              : amt >= 1_000_000_000
                ? `$${(amt / 1_000_000_000).toFixed(2).replace(/\.0+$/, '')}B`
                : amt >= 1_000_000
                  ? `$${(amt / 1_000_000).toFixed(2).replace(/\.0+$/, '')}M`
                  : `$${amt.toLocaleString()}`;
          mpPushMessage({
            id: `catch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            senderId: playerId,
            senderName: player.name,
            text: `${player.name} caught ${fish} for ${formatted}!`,
            zoneId: player.zoneId,
            timestamp: Date.now(),
            kind: 'catch',
          });
        } else if (msg.type === 'admin:action') {
          if (typeof msg.adminEmail !== 'string' || msg.adminEmail.trim().toLowerCase() !== ADMIN_EMAIL) {
            return;
          }
          const action = String(msg.action || '');
          const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
          const targetPlayer = targetId ? mpPlayers.get(targetId) : undefined;
          const targetName =
            (typeof msg.targetName === 'string' && msg.targetName.trim()) ||
            targetPlayer?.name ||
            '';
          if (!targetName && !targetId) return;
          const key = targetName.toLowerCase();

          // Collect all sockets matching either targetId or targetName (case-insensitive)
          const matchingEntries: Array<[string, WebSocket]> = [];
          for (const [id, sock] of mpSockets.entries()) {
            const p = mpPlayers.get(id);
            const nameMatch = key && p && p.name.trim().toLowerCase() === key;
            if ((targetId && id === targetId) || nameMatch) {
              matchingEntries.push([id, sock]);
            }
          }

          const disconnectMatches = (
            modAction: 'kick' | 'timeout' | 'ban',
            message: string,
            closeCode: number
          ) => {
            const payload = JSON.stringify({
              type: 'moderation',
              action: modAction,
              message,
            });
            for (const [id, sock] of matchingEntries) {
              mpPlayers.delete(id);
              mpSockets.delete(id);
              mpBroadcast({ type: 'player:leave', playerId: id });
              if (sock.readyState === WebSocket.OPEN) {
                try {
                  sock.send(payload, () => {
                    setTimeout(() => {
                      try {
                        sock.close(closeCode, modAction);
                      } catch {
                        // Already closed
                      }
                    }, 120);
                  });
                } catch {
                  try {
                    sock.close(closeCode, modAction);
                  } catch {
                    // Already closed
                  }
                }
              }
            }
          };

          if (action === 'kick') {
            disconnectMatches(
              'kick',
              'You were kicked from the world by the Admin.',
              4001
            );
            mpPushSystem(`Admin kicked ${targetName}`);
          } else if (action === 'timeout') {
            mpTimeouts.set(key, Date.now() + 60_000);
            disconnectMatches(
              'timeout',
              'You were timed out for 60s by the Admin.',
              4002
            );
            mpPushSystem(`Admin timed out ${targetName} for 60s`);
            mpBroadcastModState();
          } else if (action === 'mute') {
            mpMutedNames.add(key);
            const mutePayload = JSON.stringify({
              type: 'moderation',
              action: 'mute',
              message: 'You have been muted by the Admin.',
            });
            for (const [, sock] of matchingEntries) {
              if (sock.readyState === WebSocket.OPEN) {
                sock.send(mutePayload);
              }
            }
            mpPushSystem(`Admin muted ${targetName}`);
            mpBroadcastModState();
          } else if (action === 'unmute') {
            mpMutedNames.delete(key);
            mpPushSystem(`Admin unmuted ${targetName}`);
            mpBroadcastModState();
          } else if (action === 'ban') {
            mpBannedNames.add(key);
            disconnectMatches(
              'ban',
              'You have been banned by the Admin.',
              4003
            );
            mpPushSystem(`Admin banned ${targetName}`);
            mpBroadcastModState();
          } else if (action === 'unban') {
            mpBannedNames.delete(key);
            mpTimeouts.delete(key);
            mpPushSystem(`Admin unbanned ${targetName}`);
            mpBroadcastModState();
          }
        }
      } catch {
        // Ignore malformed multiplayer frames
      }
    });

    ws.on('close', () => {
      mpSockets.delete(playerId);
      mpPlayers.delete(playerId);
      mpBroadcast({ type: 'player:leave', playerId });
    });

    ws.on('error', () => {
      ws.close();
    });
  });

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url || '/', `http://localhost:${PORT}`).pathname;
    if (pathname === '/api/multiplayer') {
      mpWss.handleUpgrade(req, socket, head, (ws) => {
        mpWss.emit('connection', ws, req);
      });
    } else if (pathname === '/api/live') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    const url = new URL(req.url || '/api/live', `http://localhost:${PORT}`);
    const voice = sanitizeVoice(url.searchParams.get('voice') || 'Zephyr');
    const mode = url.searchParams.get('mode') || 'conversational';

    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
        })
      );
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
          systemInstruction: getInstruction(mode),
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: 'ready', voice, mode });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              safeSend({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              safeSend({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }

            if (content.interrupted) {
              safeSend({ type: 'interrupted' });
            }

            if (content.turnComplete) {
              safeSend({ type: 'turn_complete' });
            }
          },
          onerror: (err: unknown) => {
            const formatted = formatError(err);
            safeSend({ type: 'error', message: formatted.message });
          },
          onclose: () => {
            if (!closed) {
              safeSend({ type: 'closed' });
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close();
              }
            }
          },
        },
      });
    } catch (err) {
      const formatted = formatError(err);
      safeSend({ type: 'error', message: formatted.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session || closed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          mode?: string;
        };

        if (msg.type === 'audio' && msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && msg.text) {
          session.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === 'update_mode' && msg.mode) {
          session.sendContextUpdate({ systemInstruction: getInstruction(msg.mode) });
        }
      } catch {
        // Ignore malformed frame payloads
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
      session = null;
    });

    clientWs.on('error', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
      session = null;
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Echo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
