/**
 * Custom Web Audio API sound effects for Silver Lake Angler.
 * Zero external audio assets required.
 */

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playTone(
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  attack = 0.012
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(attack, duration * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playFilteredNoise(
  startFreq: number,
  endFreq: number,
  duration: number,
  volume = 0.06,
  q = 2.0,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(q, now);
  filter.frequency.setValueAtTime(Math.max(80, startFreq), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  source.stop(now + duration + 0.03);
}

/** Crisp tactile UI button click sound */
export function playClickSound(muted: boolean) {
  if (muted) return;
  playFilteredNoise(2800, 1400, 0.022, 0.045, 3.2, 0);
  playTone(980, 480, 0.042, 'sine', 0.055, 0, 0.004);
}

/** Fishing line cast with water plop */
export function playCastSound(muted: boolean) {
  if (muted) return;
  playFilteredNoise(1200, 320, 0.16, 0.04, 1.4, 0);
  playTone(540, 175, 0.22, 'sine', 0.075, 0);
  playTone(290, 120, 0.14, 'triangle', 0.045, 0.13);
}

/** Realistic fish bite: water splash + bobber plunge + alert double tug */
export function playBiteSound(muted: boolean) {
  if (muted) return;
  // Splash burst
  playFilteredNoise(650, 2100, 0.13, 0.085, 1.6, 0);
  playFilteredNoise(1400, 520, 0.11, 0.05, 2.4, 0.05);
  // Bobber tug plunge
  playTone(340, 130, 0.12, 'sine', 0.095, 0, 0.006);
  playTone(420, 180, 0.1, 'sine', 0.07, 0.09, 0.005);
  // Urgent bite alert chime
  playTone(784, 1046.5, 0.095, 'triangle', 0.09, 0.02, 0.005);
  playTone(1046.5, 1318.5, 0.15, 'triangle', 0.095, 0.11, 0.005);
}

/** Shimmering metallic coin reward cascade */
export function playCoinRewardSound(muted: boolean, intensity: 1 | 2 = 1) {
  if (muted) return;
  // Classic bright coin double-chime with metallic harmonic overtone
  playTone(1174.66, 1174.66, 0.14, 'sine', 0.075, 0, 0.004); // D6
  playTone(1567.98, 1567.98, 0.24, 'sine', 0.08, 0.055, 0.004); // G6
  playTone(3135.96, 3135.96, 0.16, 'sine', 0.028, 0.055, 0.003); // sparkle overtone

  if (intensity === 2) {
    // Richer coin cascade for rare catches, mail rewards, or big payouts
    playTone(1975.53, 1975.53, 0.22, 'sine', 0.07, 0.11, 0.004); // B6
    playTone(2349.32, 2349.32, 0.3, 'triangle', 0.06, 0.165, 0.004); // D7
    playTone(3951.07, 3951.07, 0.2, 'sine', 0.022, 0.165, 0.003);
  }
}

export function playCatchSound(muted: boolean, isRare = false) {
  if (muted) return;
  playTone(523.25, 523.25, 0.1, 'sine', 0.08, 0);
  playTone(659.25, 659.25, 0.1, 'sine', 0.08, 0.075);
  playTone(783.99, 783.99, 0.14, 'sine', 0.085, 0.15);
  playCoinRewardSound(muted, isRare ? 2 : 1);
  if (isRare) {
    playTone(1046.5, 1046.5, 0.3, 'triangle', 0.1, 0.22);
  }
}

export function playBonusSound(muted: boolean) {
  if (muted) return;
  playCoinRewardSound(muted, 1);
}

export function playFeedSound(muted: boolean) {
  if (muted) return;
  playFilteredNoise(900, 1800, 0.07, 0.03, 2.2, 0);
  playTone(440, 660, 0.1, 'sine', 0.065, 0);
  playTone(550, 780, 0.12, 'sine', 0.065, 0.08);
  playTone(660, 920, 0.14, 'sine', 0.065, 0.16);
}

export function playUpgradeSound(muted: boolean) {
  if (muted) return;
  playTone(440, 440, 0.1, 'triangle', 0.08, 0);
  playTone(554.37, 554.37, 0.1, 'triangle', 0.08, 0.08);
  playTone(659.25, 659.25, 0.1, 'triangle', 0.08, 0.16);
  playTone(880, 880, 0.3, 'triangle', 0.1, 0.24);
  playCoinRewardSound(muted, 1);
}
