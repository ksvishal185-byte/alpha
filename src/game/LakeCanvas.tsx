import { useEffect, useRef } from 'react';
import {
  BOAT_TIERS,
  FISH_SPECIES,
  ROPE_TIERS,
  formatMoney,
  type FishSpecies,
} from './data';
import type { WorldZone } from './zones';
import type { MpPlayer } from './useMultiplayer';

export type FishingPhase = 'idle' | 'sinking' | 'bite' | 'reeling';

export interface CatchEvent {
  species: FishSpecies;
  baseValue: number;
  bonus: number;
  total: number;
  isPerfect: boolean;
}

export interface MiniRewardEvent {
  label: string;
  amount: number;
}

interface SwimmingFish {
  id: number;
  species: FishSpecies;
  x: number;
  yFrac: number;
  dir: 1 | -1;
  speed: number;
  wobble: number;
  interested: boolean;
}

interface GoldenRipple {
  id: number;
  xFrac: number;
  life: number;
  maxLife: number;
  reward: number;
}

interface FloatingTrash {
  id: number;
  x: number;
  dir: 1 | -1;
  speed: number;
  kind: 'bottle' | 'crate' | 'can';
  reward: number;
  bobPhase: number;
}

interface FoodParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface BubbleParticle {
  x: number;
  y: number;
  vy: number;
  size: number;
  alpha: number;
  wobble: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface LakeCanvasProps {
  boatLevel: number;
  ropeLevel: number;
  currentZone: WorldZone;
  phase: FishingPhase;
  is3DView?: boolean;
  activeBuff: {
    rarityBoost: number;
    valueBoostPct: number;
    remaining: number;
    color: string;
  } | null;
  feedSignal: { id: number; count: number; color: string; rewardPerFish: number } | null;
  actionSignal: { id: number; type: 'cast' | 'reel' } | null;
  onPhaseChange: (phase: FishingPhase) => void;
  onCatch: (event: CatchEvent) => void;
  onMiniReward: (event: MiniRewardEvent) => void;
  onTimerUpdate?: (secondsLeft: number) => void;
  remotePlayers?: MpPlayer[];
  onMove?: (xFrac: number, yOffset: number) => void;
}

function getRopeStyle(level: number): { stroke: string; glow: string; width: number } {
  if (level >= 11) return { stroke: '#fde047', glow: 'rgba(250,204,21,0.7)', width: 3.6 };
  if (level >= 10) return { stroke: '#e0f2fe', glow: 'rgba(125,211,252,0.6)', width: 3.2 };
  if (level >= 8) return { stroke: '#c4b5fd', glow: 'rgba(167,139,250,0.45)', width: 2.9 };
  if (level >= 6) return { stroke: '#fbbf24', glow: 'rgba(245,158,11,0.28)', width: 2.6 };
  if (level >= 4) return { stroke: '#93c5fd', glow: 'rgba(147,197,253,0.22)', width: 2.3 };
  if (level >= 2) return { stroke: '#e7e5e4', glow: 'transparent', width: 2.0 };
  return { stroke: '#f5f5f4', glow: 'transparent', width: 1.7 };
}

function spawnSplash(
  splashes: SplashParticle[],
  x: number,
  y: number,
  count: number,
  color = 'rgba(224,242,254,0.92)'
) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + Math.random() * 0.7);
    const speed = 55 + Math.random() * 115;
    splashes.push({
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.85,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function LakeCanvas({
  boatLevel,
  ropeLevel,
  currentZone,
  phase,
  is3DView = false,
  activeBuff,
  feedSignal,
  actionSignal,
  onPhaseChange,
  onCatch,
  onMiniReward,
  onTimerUpdate,
  remotePlayers = [],
  onMove,
}: LakeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    boatLevel,
    ropeLevel,
    currentZone,
    phase,
    is3DView,
    activeBuff,
    onPhaseChange,
    onCatch,
    onMiniReward,
    onTimerUpdate,
    remotePlayers,
    onMove,
  });

  useEffect(() => {
    propsRef.current = {
      boatLevel,
      ropeLevel,
      currentZone,
      phase,
      is3DView,
      activeBuff,
      onPhaseChange,
      onCatch,
      onMiniReward,
      onTimerUpdate,
      remotePlayers,
      onMove,
    };
  }, [boatLevel, ropeLevel, currentZone, phase, is3DView, activeBuff, onPhaseChange, onCatch, onMiniReward, onTimerUpdate, remotePlayers, onMove]);

  const simRef = useRef<{
    width: number;
    height: number;
    time: number;
    shake: number;
    nextId: number;
    boatXFrac: number;
    boatYOffset: number;
    boatDir: number;
    keysLeft: boolean;
    keysRight: boolean;
    keysUp: boolean;
    keysDown: boolean;
    hookX: number;
    hookDepthFrac: number;
    hookTargetXFrac: number;
    hookTargetDepth: number;
    connectWait: number; // 5-second countdown to auto-connect rope!
    lastReportedSec: number;
    hookedFish: SwimmingFish | null;
    biteTimer: number;
    sweetPos: number;
    sweetDir: number;
    fish: SwimmingFish[];
    ripples: GoldenRipple[];
    trash: FloatingTrash[];
    food: FoodParticle[];
    splashes: SplashParticle[];
    bubbles: BubbleParticle[];
    popups: FloatingPopup[];
    rippleCooldown: number;
    trashCooldown: number;
    lastFeedId: number;
    lastActionId: number;
  }>({
    width: 1000,
    height: 600,
    time: 0,
    shake: 0,
    nextId: 1,
    boatXFrac: 0.48,
    boatYOffset: 0,
    boatDir: 0,
    keysLeft: false,
    keysRight: false,
    keysUp: false,
    keysDown: false,
    hookX: 500,
    hookDepthFrac: 0,
    hookTargetXFrac: 0.52,
    hookTargetDepth: 0.5,
    connectWait: 0,
    lastReportedSec: 0,
    hookedFish: null,
    biteTimer: 0,
    sweetPos: 0.5,
    sweetDir: 1,
    fish: [],
    ripples: [],
    trash: [],
    food: [],
    splashes: [],
    bubbles: [],
    popups: [],
    rippleCooldown: 3.0,
    trashCooldown: 6.0,
    lastFeedId: 0,
    lastActionId: 0,
  });

  // Keyboard sailing controls (WASD or Arrow keys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') simRef.current.keysLeft = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') simRef.current.keysRight = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') simRef.current.keysUp = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') simRef.current.keysDown = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') simRef.current.keysLeft = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') simRef.current.keysRight = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') simRef.current.keysUp = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') simRef.current.keysDown = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Trigger feeding frenzy splash & particles
  useEffect(() => {
    if (!feedSignal || feedSignal.id === simRef.current.lastFeedId) return;
    simRef.current.lastFeedId = feedSignal.id;
    const sim = simRef.current;
    const waterY = sim.height * 0.34;
    const boatX = sim.width * sim.boatXFrac;

    spawnSplash(sim.splashes, boatX + 40, waterY, 18, '#fef08a');
    for (let i = 0; i < feedSignal.count * 7; i++) {
      sim.food.push({
        x: boatX + (Math.random() - 0.5) * 300,
        y: waterY + Math.random() * 14,
        vx: (Math.random() - 0.5) * 26,
        vy: 16 + Math.random() * 28,
        color: feedSignal.color,
        life: 3.4 + Math.random() * 1.8,
        size: 3 + Math.random() * 2.8,
      });
    }

    const totalFeedReward = feedSignal.count * feedSignal.rewardPerFish;
    sim.popups.push({
      x: boatX + (Math.random() - 0.5) * 50,
      y: waterY - 14,
      text: `Fed ${feedSignal.count} fish! +${formatMoney(totalFeedReward)}`,
      color: '#fde047',
      life: 2.0,
      maxLife: 2.0,
    });

    sim.fish.forEach((f) => {
      if (Math.random() < 0.78) f.interested = true;
    });

    // Spawn an exciting high-tier creature immediately
    const bonusPool = FISH_SPECIES.filter(
      (s) => s.rarity === 'Epic' || s.rarity === 'Abyssal' || s.rarity === 'Mythical'
    );
    const sp = bonusPool[Math.floor(Math.random() * bonusPool.length)];
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    sim.fish.push({
      id: sim.nextId++,
      species: sp,
      x: dir === 1 ? -55 : sim.width + 55,
      yFrac: sp.minDepth + Math.random() * (sp.maxDepth - sp.minDepth),
      dir,
      speed: sp.speed * (24 + Math.random() * 14),
      wobble: Math.random() * Math.PI * 2,
      interested: true,
    });
  }, [feedSignal]);

  const triggerAction = useRef<(type: 'cast' | 'reel') => void>(() => {});
  triggerAction.current = (type: 'cast' | 'reel') => {
    const sim = simRef.current;
    const p = propsRef.current;
    const waterY = sim.height * 0.34;
    const waterH = sim.height - waterY;

    if (type === 'cast' && p.phase === 'idle') {
      const ropeTier = ROPE_TIERS[Math.min(ROPE_TIERS.length - 1, p.ropeLevel - 1)];
      const boatTier = BOAT_TIERS[Math.min(BOAT_TIERS.length - 1, p.boatLevel - 1)];
      const maxReachFrac = Math.min(0.95, Math.max(ropeTier.depthPct, boatTier.depthPct) / 100);
      sim.hookDepthFrac = 0.02;
      sim.hookTargetDepth = maxReachFrac;
      sim.hookedFish = null;
      sim.connectWait = 5; // 5 seconds to connect the rope
      sim.lastReportedSec = 5;
      p.onTimerUpdate?.(5);
      sim.sweetPos = 0.12;
      sim.sweetDir = 1;
      spawnSplash(sim.splashes, sim.hookX, waterY, 14);
      p.onPhaseChange('sinking');
      return;
    }

    if (type === 'reel' && (p.phase === 'bite' || p.phase === 'sinking')) {
      sim.connectWait = 0;
      if (sim.lastReportedSec !== 0) {
        sim.lastReportedSec = 0;
        p.onTimerUpdate?.(0);
      }
      if (p.phase === 'bite' && sim.hookedFish) {
        const fish = sim.hookedFish;
        const ropeTier = ROPE_TIERS[Math.min(ROPE_TIERS.length - 1, p.ropeLevel - 1)];
        const boatTier = BOAT_TIERS[Math.min(BOAT_TIERS.length - 1, p.boatLevel - 1)];
        const buffPct = p.activeBuff?.valueBoostPct || 0;

        const halfZone = 0.16 + (p.ropeLevel - 1) * 0.012;
        const distFromCenter = Math.abs(sim.sweetPos - 0.5);
        const isPerfect = distFromCenter <= halfZone;

        const mult =
          (1 + (boatTier.valueBonusPct + ropeTier.valueBonusPct + buffPct) / 100) *
          p.currentZone.valueMultiplier;
        const baseValue = Math.round(fish.species.baseValue * mult);
        const bonus = isPerfect ? Math.max(25, Math.round(baseValue * 0.5)) : 0;
        const total = baseValue + bonus;

        spawnSplash(
          sim.splashes,
          sim.hookX,
          waterY,
          fish.species.rarity === 'Mythical' ? 28 : 16,
          fish.species.rarity === 'Mythical' ? '#fde047' : 'rgba(224,242,254,0.95)'
        );

        sim.popups.push({
          x: sim.hookX,
          y: waterY + sim.hookDepthFrac * waterH - 22,
          text: isPerfect
            ? `PERFECT! +${formatMoney(total)}`
            : `+${formatMoney(total)}`,
          color: isPerfect ? '#4ade80' : '#fde047',
          life: 2.0,
          maxLife: 2.0,
        });

        p.onCatch({
          species: fish.species,
          baseValue,
          bonus,
          total,
          isPerfect,
        });

        sim.fish = sim.fish.filter((f) => f.id !== fish.id);
        sim.hookedFish = null;
      }
      p.onPhaseChange('reeling');
    }
  };

  useEffect(() => {
    if (!actionSignal || actionSignal.id === simRef.current.lastActionId) return;
    simRef.current.lastActionId = actionSignal.id;
    triggerAction.current(actionSignal.type);
  }, [actionSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sim = simRef.current;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sim.width = Math.max(320, rect.width);
      sim.height = Math.max(360, rect.height);
      canvas.width = sim.width * dpr;
      canvas.height = sim.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const pickSpecies = (): FishSpecies => {
      const p = propsRef.current;
      const boatTier = BOAT_TIERS[Math.min(BOAT_TIERS.length - 1, p.boatLevel - 1)];
      const ropeTier = ROPE_TIERS[Math.min(ROPE_TIERS.length - 1, p.ropeLevel - 1)];
      const maxReach = Math.max(boatTier.depthPct, ropeTier.depthPct) / 100;
      const rarityBoost =
        (p.activeBuff?.rarityBoost || 0) +
        (p.ropeLevel - 1) * 0.14 +
        p.currentZone.rarityBonus;

      const eligible = FISH_SPECIES.filter((s) => s.minDepth <= maxReach + 0.25);
      const weighted = eligible.map((s) => {
        let w = s.zoneId === p.currentZone.id ? 26 : 3.2;
        if (s.rarity === 'Uncommon') w += rarityBoost * 1.4;
        if (s.rarity === 'Rare') w += rarityBoost * 1.6;
        if (s.rarity === 'Epic') w += rarityBoost * 1.4;
        if (s.rarity === 'Abyssal') w += rarityBoost * 1.2;
        if (s.rarity === 'Mythical') w += rarityBoost * 1.0;
        return { s, w };
      });
      const totalW = weighted.reduce((acc, item) => acc + item.w, 0);
      let roll = Math.random() * totalW;
      for (const item of weighted) {
        roll -= item.w;
        if (roll <= 0) return item.s;
      }
      return eligible[0] || FISH_SPECIES[0];
    };

    const spawnFish = () => {
      const sp = pickSpecies();
      const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      sim.fish.push({
        id: sim.nextId++,
        species: sp,
        x: dir === 1 ? -55 : sim.width + 55,
        yFrac: sp.minDepth + Math.random() * (sp.maxDepth - sp.minDepth),
        dir,
        speed: sp.speed * (24 + Math.random() * 18),
        wobble: Math.random() * Math.PI * 2,
        interested: false,
      });
    };

    if (sim.fish.length === 0) {
      for (let i = 0; i < 14; i++) {
        spawnFish();
        sim.fish[sim.fish.length - 1].x = Math.random() * sim.width;
      }
    }

    // Seed ambient bubbles
    if (sim.bubbles.length === 0) {
      for (let i = 0; i < 24; i++) {
        sim.bubbles.push({
          x: Math.random() * sim.width,
          y: sim.height * (0.38 + Math.random() * 0.6),
          vy: 14 + Math.random() * 24,
          size: 1.5 + Math.random() * 3.2,
          alpha: 0.14 + Math.random() * 0.25,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    }

    let lastTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      sim.time += dt;

      const w = sim.width;
      const h = sim.height;
      const waterY = h * 0.34;
      const waterH = h - waterY;
      const p = propsRef.current;
      // Open-world WASD sailing physics (A/D left/right, W/S forward/back)
      const moveDir = (sim.keysRight ? 1 : 0) - (sim.keysLeft ? 1 : 0);
      const moveDepth = (sim.keysDown ? 1 : 0) - (sim.keysUp ? 1 : 0);
      sim.boatDir = moveDir;
      if (p.phase === 'idle') {
        const sailSpeed = 0.26 + (p.boatLevel - 1) * 0.015;
        let moved = false;
        if (moveDir !== 0) {
          sim.boatXFrac = Math.max(0.12, Math.min(0.88, sim.boatXFrac + moveDir * sailSpeed * dt));
          moved = true;
        }
        if (moveDepth !== 0) {
          sim.boatYOffset = Math.max(-18, Math.min(18, sim.boatYOffset + moveDepth * 42 * dt));
          moved = true;
        }
        if (moved) {
          p.onMove?.(sim.boatXFrac, sim.boatYOffset);
        }
      }
      const boatX = w * sim.boatXFrac;
      const boatBob = Math.sin(sim.time * 1.6) * 3.8 + sim.boatYOffset;
      const rodTipX = boatX + 48 + (p.boatLevel - 1) * 3.4;
      const rodTipY = waterY - 48 - Math.min(22, (p.boatLevel - 1) * 1.8) + boatBob;

      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 18);

      // Wake foam splashes when sailing
      if ((moveDir !== 0 || moveDepth !== 0) && p.phase === 'idle' && Math.random() < dt * 16) {
        spawnSplash(
          sim.splashes,
          boatX - (moveDir !== 0 ? moveDir * 44 : 0),
          waterY + sim.boatYOffset + 2,
          1,
          'rgba(224,242,254,0.85)'
        );
      }

      // Spawning
      if (sim.fish.length < 15 && Math.random() < dt * 1.8) {
        spawnFish();
      }

      // Extra lake clutter (ripples & floating trash) disabled — only fish in the lake
      sim.ripples = [];
      sim.trash = [];

      // Update food particles
      sim.food = sim.food
        .map((f) => ({
          ...f,
          x: f.x + f.vx * dt,
          y: f.y + f.vy * dt,
          life: f.life - dt,
        }))
        .filter((f) => f.life > 0 && f.y < h - 10);

      // Update splashes
      sim.splashes = sim.splashes
        .map((sp) => ({
          ...sp,
          x: sp.x + sp.vx * dt,
          y: sp.y + sp.vy * dt,
          vy: sp.vy + 290 * dt,
          life: sp.life - dt,
        }))
        .filter((sp) => sp.life > 0);

      // Update ambient bubbles
      for (const b of sim.bubbles) {
        b.y -= b.vy * dt;
        b.x += Math.sin(sim.time * 2.2 + b.wobble) * 10 * dt;
        if (b.y < waterY + 6) {
          b.y = h - 8 - Math.random() * 30;
          b.x = Math.random() * w;
        }
      }

      // Popups
      sim.popups = sim.popups
        .map((pop) => ({ ...pop, y: pop.y - 36 * dt, life: pop.life - dt }))
        .filter((pop) => pop.life > 0);

      // Hook physics
      if (p.phase === 'idle') {
        sim.hookX += (rodTipX + 24 - sim.hookX) * Math.min(1, dt * 8);
        sim.hookDepthFrac += (0.01 - sim.hookDepthFrac) * Math.min(1, dt * 8);
      } else if (p.phase === 'sinking') {
        const targetX = Math.max(40, Math.min(w - 40, sim.hookTargetXFrac * w));
        sim.hookX += (targetX - sim.hookX) * Math.min(1, dt * 5.2);
        const sinkSpeed = 0.25 + p.ropeLevel * 0.018;
        if (sim.hookDepthFrac < sim.hookTargetDepth) {
          sim.hookDepthFrac = Math.min(sim.hookTargetDepth, sim.hookDepthFrac + sinkSpeed * dt);
        }

        // 5-second countdown to auto-connect rope!
        if (sim.connectWait > 0) {
          sim.connectWait = Math.max(0, sim.connectWait - dt);
          const secCeil = Math.ceil(sim.connectWait);
          if (secCeil !== sim.lastReportedSec) {
            sim.lastReportedSec = secCeil;
            p.onTimerUpdate?.(secCeil);
          }
        }

        // Only auto-connect once the 5s rope timer reaches 0
        if (sim.connectWait <= 0) {
          const hookY = waterY + sim.hookDepthFrac * waterH;
          for (const f of sim.fish) {
            const fy = waterY + f.yFrac * waterH;
            const dist = Math.hypot(f.x - sim.hookX, fy - hookY);
            const biteRadius = (f.interested ? 54 : 40) + p.ropeLevel * 1.5;
            if (dist < biteRadius) {
              sim.hookedFish = f;
              sim.biteTimer = 3.2 + p.ropeLevel * 0.1;
              if (f.species.rarity === 'Epic' || f.species.rarity === 'Abyssal' || f.species.rarity === 'Mythical') {
                sim.shake = f.species.rarity === 'Mythical' ? 7 : 4;
              }
              spawnSplash(sim.splashes, sim.hookX, waterY, 10, f.species.glowColor || 'rgba(186,230,253,0.9)');
              p.onPhaseChange('bite');
              break;
            }
          }
        }
      } else if (p.phase === 'bite') {
        sim.biteTimer -= dt;
        sim.sweetPos += sim.sweetDir * dt * 1.48;
        if (sim.sweetPos >= 1) {
          sim.sweetPos = 1;
          sim.sweetDir = -1;
        } else if (sim.sweetPos <= 0) {
          sim.sweetPos = 0;
          sim.sweetDir = 1;
        }
        if (sim.hookedFish) {
          const hookY = waterY + sim.hookDepthFrac * waterH;
          sim.hookedFish.x = sim.hookX;
          sim.hookedFish.yFrac = (hookY - waterY) / waterH;
        }
        if (sim.biteTimer <= 0) {
          sim.popups.push({
            x: sim.hookX,
            y: waterY + sim.hookDepthFrac * waterH - 18,
            text: 'Escaped!',
            color: '#f87171',
            life: 1.2,
            maxLife: 1.2,
          });
          sim.hookedFish = null;
          p.onPhaseChange('reeling');
        }
      } else if (p.phase === 'reeling') {
        const reelSpeed = 1.45 + p.ropeLevel * 0.09;
        sim.hookDepthFrac = Math.max(0, sim.hookDepthFrac - reelSpeed * dt);
        sim.hookX += (rodTipX + 20 - sim.hookX) * Math.min(1, dt * 6);
        if (sim.hookDepthFrac <= 0.02) {
          p.onPhaseChange('idle');
        }
      }

      // Move fish (Auto-Connect Rope magnet pulls nearest fish once the 5s timer hits 0!)
      let magnetTarget: SwimmingFish | null = null;
      if (p.phase === 'sinking' && sim.connectWait <= 0 && sim.fish.length > 0) {
        const hookY = waterY + sim.hookDepthFrac * waterH;
        let bestDist = Infinity;
        for (const f of sim.fish) {
          const fy = waterY + f.yFrac * waterH;
          const d = Math.hypot(f.x - sim.hookX, fy - hookY);
          if (d < bestDist) {
            bestDist = d;
            magnetTarget = f;
          }
        }
      }

      for (const f of sim.fish) {
        if (sim.hookedFish && f.id === sim.hookedFish.id) continue;
        if (magnetTarget && f.id === magnetTarget.id) {
          const hookY = waterY + sim.hookDepthFrac * waterH;
          const fy = waterY + f.yFrac * waterH;
          const dx = sim.hookX - f.x;
          const dy = hookY - fy;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const pullSpeed = 230 + p.ropeLevel * 18;
          f.dir = dx >= 0 ? 1 : -1;
          f.x += (dx / dist) * Math.min(dist, pullSpeed * dt);
          f.yFrac += ((dy / dist) * Math.min(dist, pullSpeed * dt)) / waterH;
          continue;
        }
        f.x += f.dir * f.speed * dt;
      }
      sim.fish = sim.fish.filter((f) => f.x > -120 && f.x < w + 120);

      // ─────────── RENDER ULTRA-HIGH GRAPHICS SCENE ───────────
      ctx.save();
      if (sim.shake > 0) {
        ctx.translate(
          (Math.random() - 0.5) * sim.shake,
          (Math.random() - 0.5) * sim.shake
        );
      }

      // 1. Dynamic zone sky gradient
      const zone = p.currentZone;
      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, zone.skyTop);
      sky.addColorStop(0.55, zone.skyMid);
      sky.addColorStop(1, zone.skyHorizon);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, waterY);

      // Cosmic stars / aurora shimmer for Legend R2 & Ultra Legendary
      if (zone.landmark === 'cosmos' || zone.landmark === 'aurora') {
        for (let i = 0; i < 36; i++) {
          const sx = (i * 137) % w;
          const sy = (i * 53) % (waterY - 24);
          const tw = 0.35 + (Math.sin(sim.time * 3 + i) + 1) * 0.32;
          ctx.fillStyle = `rgba(255,255,255,${tw})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3) * 0.6 + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        if (zone.landmark === 'aurora') {
          const ag = ctx.createLinearGradient(0, 10, w, waterY * 0.7);
          ag.addColorStop(0, 'rgba(34,211,238,0)');
          ag.addColorStop(0.35, 'rgba(52,211,153,0.28)');
          ag.addColorStop(0.7, 'rgba(168,85,247,0.24)');
          ag.addColorStop(1, 'rgba(34,211,238,0)');
          ctx.fillStyle = ag;
          ctx.fillRect(0, 10, w, waterY * 0.6);
        }
      }

      // Radiant Sun / Moon & atmospheric corona
      const sunX = w * 0.78;
      const sunY = waterY * 0.42;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
      sunGrad.addColorStop(0, zone.sunColor);
      sunGrad.addColorStop(0.25, zone.accentColor + '66');
      sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
      ctx.fill();

      // Volumetric sun-lit drifting clouds
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 290 + sim.time * (6 + i * 1.8)) % (w + 260)) - 130;
        const cy = 22 + (i % 3) * 26;
        const cGrad = ctx.createLinearGradient(cx, cy - 18, cx, cy + 16);
        cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
        cGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 54 + i * 5, 15, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 30, cy - 8, 34, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 28, cy + 2, 30, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layered mountains colored by current Open World zone
      const drawPeak = (x1: number, peakX: number, peakY: number, x2: number, body: string) => {
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(x1, waterY);
        ctx.lineTo(peakX, peakY);
        ctx.lineTo(x2, waterY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.beginPath();
        ctx.moveTo(peakX, peakY);
        ctx.lineTo(peakX + (x2 - peakX) * 0.26, peakY + (waterY - peakY) * 0.34);
        ctx.lineTo(peakX - (peakX - x1) * 0.16, peakY + (waterY - peakY) * 0.28);
        ctx.closePath();
        ctx.fill();
      };
      drawPeak(-40, w * 0.14, waterY - 88, w * 0.34, zone.mountainColor);
      drawPeak(w * 0.2, w * 0.44, waterY - 104, w * 0.7, zone.hillColor);
      drawPeak(w * 0.58, w * 0.84, waterY - 92, w + 40, zone.mountainColor);

      // Unique landmark silhouette per zone
      if (zone.landmark === 'lighthouse') {
        const lx = w * 0.18;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(lx - 7, waterY - 62, 14, 52);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(lx - 8, waterY - 46, 16, 12);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(lx, waterY - 65, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (zone.landmark === 'temple' || zone.landmark === 'throne') {
        const tx = w * 0.2;
        ctx.fillStyle = zone.landmark === 'throne' ? '#f59e0b' : '#166534';
        ctx.fillRect(tx - 18, waterY - 34, 36, 26);
        ctx.beginPath();
        ctx.moveTo(tx - 26, waterY - 34);
        ctx.lineTo(tx, waterY - 60);
        ctx.lineTo(tx + 26, waterY - 34);
        ctx.closePath();
        ctx.fill();
      } else if (zone.landmark === 'crystals' || zone.landmark === 'cosmos') {
        const cxp = w * 0.22;
        ctx.fillStyle = zone.accentColor;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(cxp - 12, waterY - 8);
        ctx.lineTo(cxp, waterY - 66);
        ctx.lineTo(cxp + 12, waterY - 8);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (zone.landmark === 'city') {
        // City Lake skyline with illuminated skyscraper windows
        const towers = [
          { x: 0.06, w: 34, h: 74 },
          { x: 0.11, w: 28, h: 112 },
          { x: 0.16, w: 42, h: 90 },
          { x: 0.23, w: 26, h: 128 },
          { x: 0.28, w: 38, h: 80 },
          { x: 0.66, w: 36, h: 96 },
          { x: 0.72, w: 40, h: 120 },
          { x: 0.79, w: 30, h: 78 },
          { x: 0.85, w: 44, h: 104 },
          { x: 0.92, w: 32, h: 66 },
        ];
        for (const t of towers) {
          const tx = w * t.x;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(tx, waterY - t.h, t.w, t.h);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.78)';
          for (let wy = waterY - t.h + 10; wy < waterY - 12; wy += 12) {
            for (let wx = tx + 6; wx < tx + t.w - 8; wx += 9) {
              if ((Math.floor(wx + wy) % 3) !== 0) {
                ctx.fillRect(wx, wy, 4, 6);
              }
            }
          }
        }
      } else if (zone.landmark === 'forest') {
        // Forest Lake dense layered pine trees
        for (let i = 0; i < 18; i++) {
          const tx = 20 + (i * (w - 40)) / 17;
          const th = 36 + (i % 4) * 18;
          ctx.fillStyle = '#451a03';
          ctx.fillRect(tx - 3, waterY - 14, 6, 16);
          ctx.fillStyle = i % 2 === 0 ? '#065f46' : '#047857';
          ctx.beginPath();
          ctx.moveTo(tx - 18, waterY - 12);
          ctx.lineTo(tx, waterY - th - 14);
          ctx.lineTo(tx + 18, waterY - 12);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#34d399';
          ctx.beginPath();
          ctx.moveTo(tx - 13, waterY - th * 0.45 - 8);
          ctx.lineTo(tx, waterY - th - 22);
          ctx.lineTo(tx + 13, waterY - th * 0.45 - 8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (zone.landmark === 'desert') {
        // Desert Oasis palm trees
        for (const px of [0.16, 0.23, 0.72]) {
          const tx = w * px;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(tx, waterY);
          ctx.quadraticCurveTo(tx + 10, waterY - 30, tx + 4, waterY - 58);
          ctx.stroke();
          ctx.fillStyle = '#15803d';
          for (let a = -1; a <= 1; a++) {
            ctx.beginPath();
            ctx.ellipse(tx + 4 + a * 18, waterY - 58, 18, 5, a * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (zone.landmark === 'glacier') {
        // Glacier Lake floating icebergs
        for (const gx of [0.15, 0.56, 0.84]) {
          const tx = w * gx;
          ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
          ctx.beginPath();
          ctx.moveTo(tx - 32, waterY);
          ctx.lineTo(tx - 10, waterY - 46);
          ctx.lineTo(tx + 16, waterY - 34);
          ctx.lineTo(tx + 34, waterY);
          ctx.closePath();
          ctx.fill();
        }
      } else if (zone.landmark === 'coral') {
        // Coral Lagoon rocky island arch
        const tx = w * 0.2;
        ctx.fillStyle = '#0e7490';
        ctx.beginPath();
        ctx.arc(tx, waterY, 44, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(tx - 14, waterY - 34, 8, 0, Math.PI * 2);
        ctx.arc(tx + 12, waterY - 38, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nearshore hills
      ctx.fillStyle = zone.hillColor;
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.quadraticCurveTo(w * 0.22, waterY - 42, w * 0.45, waterY - 10);
      ctx.quadraticCurveTo(w * 0.74, waterY - 48, w, waterY - 10);
      ctx.lineTo(w, waterY);
      ctx.closePath();
      ctx.fill();

      // Soaring distant birds
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 260 + sim.time * (18 + i * 3)) % (w + 120)) - 60;
        const by = 42 + (i % 2) * 28 + Math.sin(sim.time * 2 + i) * 5;
        const wing = Math.sin(sim.time * 7 + i * 1.4) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by + wing);
        ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + wing);
        ctx.stroke();
      }

      // 2. Dynamic zone water depth gradient
      const lake = ctx.createLinearGradient(0, waterY, 0, h);
      lake.addColorStop(0, zone.waterTop);
      lake.addColorStop(0.28, zone.waterMid);
      lake.addColorStop(0.68, zone.waterDeep);
      lake.addColorStop(1, zone.waterAbyss);
      ctx.fillStyle = lake;
      ctx.fillRect(0, waterY, w, waterH);

      // Soft mountain mirror reflection right beneath the surface
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(w * 0.14, waterY + 34);
      ctx.lineTo(w * 0.28, waterY + 12);
      ctx.lineTo(w * 0.44, waterY + 42);
      ctx.lineTo(w * 0.65, waterY + 14);
      ctx.lineTo(w * 0.84, waterY + 36);
      ctx.lineTo(w, waterY + 10);
      ctx.lineTo(w, waterY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Bioluminescent drifting plankton motes in deeper water
      for (let i = 0; i < 18; i++) {
        const px = ((i * 97 + Math.sin(sim.time * 0.6 + i) * 26) % w + w) % w;
        const py = waterY + waterH * (0.48 + ((i * 31) % 48) / 100) + Math.cos(sim.time * 0.9 + i) * 8;
        const pulse = 0.25 + (Math.sin(sim.time * 3 + i * 1.7) + 1) * 0.3;
        ctx.fillStyle = i % 3 === 0 ? `rgba(250, 204, 21, ${pulse})` : `rgba(56, 189, 248, ${pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (i % 2) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sun shimmer reflection band right on water surface
      for (let i = 0; i < 12; i++) {
        const sy = waterY + 5 + i * 7;
        const sw = 120 - i * 8 + Math.sin(sim.time * 3 + i) * 18;
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0.03, 0.28 - i * 0.02)})`;
        ctx.beginPath();
        ctx.roundRect(sunX - sw / 2, sy, sw, 2.5, 99);
        ctx.fill();
      }

      // Volumetric sweeping god-rays underwater
      for (let i = 0; i < 7; i++) {
        const bx = ((i * w) / 6 + Math.sin(sim.time * 0.35 + i) * 28) % w;
        const beamGrad = ctx.createLinearGradient(bx, waterY, bx + 55, waterY + waterH * 0.78);
        beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
        beamGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.05)');
        beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 22, waterY);
        ctx.lineTo(bx + 32, waterY);
        ctx.lineTo(bx + 115, waterY + waterH * 0.78);
        ctx.lineTo(bx - 30, waterY + waterH * 0.78);
        ctx.closePath();
        ctx.fill();
      }

      // Ambient drifting bubbles
      for (const b of sim.bubbles) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${b.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Detailed lakebed rocks & coral silhouettes
      ctx.fillStyle = '#071324';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.quadraticCurveTo(w * 0.2, h - 30, w * 0.48, h - 12);
      ctx.quadraticCurveTo(w * 0.76, h - 34, w, h - 14);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Swaying kelp fronds & glowing deep-sea anemones
      for (let i = 0; i < 12; i++) {
        const sx = 35 + (i * (w - 70)) / 11;
        const sway = Math.sin(sim.time * 1.5 + i * 0.7) * 9;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(52, 211, 153, 0.4)' : 'rgba(16, 185, 129, 0.28)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, h - 6);
        ctx.quadraticCurveTo(sx + sway, h - 38, sx + sway * 1.5, h - 60 - (i % 4) * 14);
        ctx.stroke();
      }

      // Depth zone dashed indicator
      const maxReachFrac =
        Math.max(
          BOAT_TIERS[Math.min(BOAT_TIERS.length - 1, p.boatLevel - 1)].depthPct,
          ROPE_TIERS[Math.min(ROPE_TIERS.length - 1, p.ropeLevel - 1)].depthPct
        ) / 100;
      if (maxReachFrac < 0.99) {
        const limitY = waterY + maxReachFrac * waterH;
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, limitY);
        ctx.lineTo(w, limitY);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Draw 18 unique creatures
      for (const f of sim.fish) {
        const fy = waterY + f.yFrac * waterH + Math.sin(sim.time * 2.8 + f.wobble) * 3.5;
        drawCreature(ctx, f, fy, sim.time);
      }

      // 4. Food particles
      for (const fp of sim.food) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, fp.life));
        ctx.fillStyle = fp.color;
        ctx.shadowColor = fp.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, fp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Layered shimmering wave surface
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      for (let x = 0; x <= w; x += 20) {
        const y = waterY + Math.sin(x * 0.02 + sim.time * 2.2) * 3.5;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.88)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 6 & 7. Extra lake items removed — clean lake with fish only

      // 7.5. Other real-time multiplayer anglers in the same zone
      for (const rp of p.remotePlayers) {
        if (rp.zoneId !== zone.id) continue;
        const rx = w * rp.xFrac;
        const rbob = Math.sin(sim.time * 1.5 + rx * 0.03) * 3.4 + rp.yOffset;
        ctx.save();
        ctx.globalAlpha = 0.86;
        drawBoat(ctx, rx, waterY + rbob, rp.boatLevel);
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        const label = `${rp.name} (Lv.${rp.boatLevel})`;
        const tw = ctx.measureText(label).width + 12;
        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.beginPath();
        ctx.roundRect(rx - tw / 2, waterY - 82 + rbob, tw, 18, 6);
        ctx.fill();
        ctx.strokeStyle = rp.color || '#4ade80';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = rp.color || '#4ade80';
        ctx.textAlign = 'center';
        ctx.fillText(label, rx, waterY - 69 + rbob);
        ctx.restore();
      }

      // 8. Evolving Boat (Levels 1 -> 11)
      drawBoat(ctx, boatX, waterY + boatBob, p.boatLevel);

      // 9. Fishing rod + Rope + Hook
      const hookY = waterY + sim.hookDepthFrac * waterH;
      const ropeStyle = getRopeStyle(p.ropeLevel);

      ctx.save();
      ctx.strokeStyle = p.ropeLevel >= 10 ? '#fde047' : p.ropeLevel >= 6 ? '#cbd5e1' : '#92400e';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(boatX + 12, waterY - 18 + boatBob);
      ctx.quadraticCurveTo(boatX + 36, waterY - 40 + boatBob, rodTipX, rodTipY);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      if (ropeStyle.glow !== 'transparent') {
        ctx.shadowColor = ropeStyle.glow;
        ctx.shadowBlur = 10;
      }
      ctx.strokeStyle = ropeStyle.stroke;
      ctx.lineWidth = ropeStyle.width;
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      const midX = (rodTipX + sim.hookX) / 2 + (p.phase === 'bite' ? Math.sin(sim.time * 42) * 5 : 0);
      const midY = (rodTipY + hookY) / 2;
      ctx.quadraticCurveTo(midX, midY, sim.hookX, hookY);
      ctx.stroke();
      ctx.restore();

      // Bobber
      if (p.phase !== 'idle') {
        const bobberX = rodTipX + (sim.hookX - rodTipX) * 0.18;
        const bobOffset = p.phase === 'bite' ? Math.sin(sim.time * 34) * 5 : Math.sin(sim.time * 3) * 2;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(bobberX, waterY + bobOffset, 6.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bobberX, waterY + bobOffset, 6.5, 0, Math.PI);
        ctx.fill();
      }

      // Hook
      ctx.save();
      ctx.strokeStyle = p.ropeLevel >= 11 ? '#fde047' : '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sim.hookX, hookY + 4, 6.5, 0, Math.PI * 1.15);
      ctx.stroke();
      if (p.activeBuff) {
        ctx.fillStyle = p.activeBuff.color;
        ctx.shadowColor = p.activeBuff.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sim.hookX, hookY + 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 10. Splash droplets
      for (const sp of sim.splashes) {
        const alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 11. Timing bar on bite
      if (p.phase === 'bite') {
        const barW = 190;
        const barH = 14;
        const bx = Math.max(20, Math.min(w - barW - 20, sim.hookX - barW / 2));
        const by = Math.max(waterY + 18, hookY - 48);

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.beginPath();
        ctx.roundRect(bx - 5, by - 25, barW + 10, barH + 34, 10);
        ctx.fill();

        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('BITE! TAP REEL NOW', bx + barW / 2, by - 9);

        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, barH, 7);
        ctx.fill();

        const halfZone = 0.16 + (p.ropeLevel - 1) * 0.012;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.roundRect(bx + (0.5 - halfZone) * barW, by, halfZone * 2 * barW, barH, 7);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(bx + sim.sweetPos * barW - 3, by - 3, 6, barH + 6, 3);
        ctx.fill();
        ctx.restore();
      }

      // 12. Floating reward popups
      for (const pop of sim.popups) {
        const alpha = Math.max(0, Math.min(1, pop.life / (pop.maxLife * 0.55)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.hookTargetXFrac = (e.clientX - rect.left) / rect.width;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    const p = propsRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const waterY = sim.height * 0.34;

    sim.hookTargetXFrac = x / rect.width;
    if (p.phase === 'idle') {
      triggerAction.current('cast');
    } else if (p.phase === 'bite' || p.phase === 'sinking') {
      triggerAction.current('reel');
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      className="w-full h-full block cursor-pointer touch-none"
      aria-label="Interactive high-graphics fishing lake canvas"
    />
  );
}

function drawCreature(ctx: CanvasRenderingContext2D, f: SwimmingFish, fy: number, time: number) {
  const sz = f.species.size;
  const wag = Math.sin(time * (7 + f.species.speed * 2) + f.wobble) * 5;
  ctx.save();
  ctx.translate(f.x, fy);
  ctx.scale(f.dir, 1);

  if (f.species.glowColor) {
    ctx.shadowColor = f.species.glowColor;
    ctx.shadowBlur = 14;
  }

  switch (f.species.shape) {
    case 'jellyfish': {
      const pulse = Math.sin(time * 4 + f.wobble) * 3;
      // Tentacles
      ctx.strokeStyle = f.species.finColor;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, 2);
        ctx.quadraticCurveTo(i * 6 + pulse, 16, i * 4 - pulse, 28);
        ctx.stroke();
      }
      // Translucent bell
      ctx.fillStyle = f.species.bodyColor;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.78 + pulse * 0.4, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'manta': {
      const flap = Math.sin(time * 3.5 + f.wobble) * 8;
      // Long tail
      ctx.strokeStyle = f.species.finColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.6, 0);
      ctx.lineTo(-sz * 1.4, flap * 0.4);
      ctx.stroke();
      // Wide wings
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.moveTo(sz * 0.75, 0);
      ctx.quadraticCurveTo(0, -sz * 0.9 + flap, -sz * 0.65, 0);
      ctx.quadraticCurveTo(0, sz * 0.7 - flap * 0.4, sz * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = f.species.finColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'shark': {
      // Tail
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.85, 0);
      ctx.lineTo(-sz * 1.45, -sz * 0.55 + wag);
      ctx.lineTo(-sz * 1.2, wag * 0.3);
      ctx.lineTo(-sz * 1.4, sz * 0.38 + wag);
      ctx.closePath();
      ctx.fill();
      // Iconic tall dorsal fin
      ctx.fillStyle = f.species.finColor;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.15, -sz * 0.25);
      ctx.lineTo(sz * 0.1, -sz * 0.85);
      ctx.lineTo(sz * 0.35, -sz * 0.25);
      ctx.closePath();
      ctx.fill();
      // Streamlined body
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz, sz * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // White belly
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(sz * 0.08, sz * 0.14, sz * 0.76, sz * 0.18, 0, 0, Math.PI);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sz * 0.62, -sz * 0.1, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'swordfish': {
      // Tail
      ctx.fillStyle = f.species.finColor;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.85, 0);
      ctx.lineTo(-sz * 1.38, -sz * 0.48 + wag);
      ctx.lineTo(-sz * 1.38, sz * 0.48 + wag);
      ctx.closePath();
      ctx.fill();
      // Tall sail dorsal fin
      ctx.beginPath();
      ctx.moveTo(-sz * 0.35, -sz * 0.24);
      ctx.quadraticCurveTo(sz * 0.05, -sz * 0.9, sz * 0.38, -sz * 0.22);
      ctx.closePath();
      ctx.fill();
      // Sword bill
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sz * 0.75, -1);
      ctx.lineTo(sz * 1.55, -2);
      ctx.stroke();
      // Body
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.9, sz * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sz * 0.56, -sz * 0.08, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'angler': {
      // Glowing lure stalk
      ctx.strokeStyle = '#a5b4fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sz * 0.2, -sz * 0.4);
      ctx.quadraticCurveTo(sz * 0.75, -sz * 0.95, sz * 0.98, -sz * 0.22);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sz * 1.0, -sz * 0.18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Tail
      ctx.fillStyle = f.species.finColor;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.65, 0);
      ctx.lineTo(-sz * 1.25, -sz * 0.42 + wag);
      ctx.lineTo(-sz * 1.25, sz * 0.42 + wag);
      ctx.closePath();
      ctx.fill();
      // Round body
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.85, sz * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing eye
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sz * 0.38, -sz * 0.22, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dragon': {
      // Serpentine golden ribbon tail
      ctx.strokeStyle = f.species.finColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.6, 0);
      ctx.quadraticCurveTo(-sz * 1.15, wag * 1.8, -sz * 1.65, -wag);
      ctx.stroke();
      // Glowing crimson mane/fin
      ctx.fillStyle = f.species.stripeColor || '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-sz * 0.4, -sz * 0.34);
      ctx.quadraticCurveTo(sz * 0.15, -sz * 0.92, sz * 0.55, -sz * 0.28);
      ctx.closePath();
      ctx.fill();
      // Golden body
      const dg = ctx.createLinearGradient(-sz, 0, sz, 0);
      dg.addColorStop(0, '#f59e0b');
      dg.addColorStop(0.5, '#fef08a');
      dg.addColorStop(1, '#fbbf24');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz, sz * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      // Whiskers
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sz * 0.85, 2);
      ctx.quadraticCurveTo(sz * 1.18, 10, sz * 1.32, 4);
      ctx.stroke();
      // Eye
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(sz * 0.56, -sz * 0.1, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'catfish':
    case 'classic':
    default: {
      // Tail
      ctx.fillStyle = f.species.finColor;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.85, 0);
      ctx.lineTo(-sz * 1.45, -sz * 0.45 + wag);
      ctx.lineTo(-sz * 1.45, sz * 0.45 + wag);
      ctx.closePath();
      ctx.fill();
      // Dorsal
      ctx.beginPath();
      ctx.moveTo(-sz * 0.25, -sz * 0.35);
      ctx.quadraticCurveTo(sz * 0.1, -sz * 0.78, sz * 0.38, -sz * 0.3);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.fillStyle = f.species.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz, sz * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stripe
      if (f.species.stripeColor) {
        ctx.fillStyle = f.species.stripeColor;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(0, -sz * 0.08, sz * 0.65, sz * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // Catfish whiskers
      if (f.species.shape === 'catfish') {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sz * 0.82, 3);
        ctx.quadraticCurveTo(sz * 1.15, 11, sz * 1.25, 14);
        ctx.moveTo(sz * 0.82, -2);
        ctx.quadraticCurveTo(sz * 1.12, 2, sz * 1.22, 6);
        ctx.stroke();
      }
      // Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sz * 0.52, -sz * 0.12, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sz * 0.56, -sz * 0.16, 0.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawBoat(ctx: CanvasRenderingContext2D, cx: number, surfaceY: number, level: number) {
  ctx.save();
  ctx.translate(cx, surfaceY);

  const halfW = 48 + (level - 1) * 4.0;
  const hullH = 22 + Math.min(11, (level - 1) * 1.0);

  let hullFill = '#92400e';
  let trimColor = '#d97706';
  if (level >= 11) {
    hullFill = '#0f172a';
    trimColor = '#facc15';
  } else if (level >= 9) {
    hullFill = '#e2e8f0';
    trimColor = '#f59e0b';
  } else if (level >= 7) {
    hullFill = '#1e3a8a';
    trimColor = '#38bdf8';
  } else if (level >= 5) {
    hullFill = '#b91c1c';
    trimColor = '#f8fafc';
  } else if (level >= 3) {
    hullFill = '#15803d';
    trimColor = '#fde68a';
  }

  if (level >= 4) {
    const cabW = 32 + (level - 4) * 4.8;
    const cabH = 18 + Math.min(18, (level - 4) * 2.4);
    ctx.fillStyle = level >= 11 ? '#1e293b' : '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-halfW * 0.62, -hullH - cabH + 6, cabW, cabH, [6, 6, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = level >= 11 ? '#fde047' : '#38bdf8';
    const winCount = level >= 8 ? 3 : 2;
    for (let i = 0; i < winCount; i++) {
      ctx.fillRect(
        -halfW * 0.56 + i * (cabW / (winCount + 0.5)),
        -hullH - cabH + 12,
        8,
        7
      );
    }
  }

  if (level >= 8) {
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.35, -hullH - 26);
    ctx.lineTo(-halfW * 0.35, -hullH - 54);
    ctx.stroke();
    if (level >= 11) {
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(-halfW * 0.35, -hullH - 57, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Red Hoodie Survivor character standing on the boat
  const anglerX = halfW * 0.25;
  const footY = -hullH + 8;

  // Red & white high-top sneakers
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(anglerX - 7, footY - 4, 6, 4, 1);
  ctx.roundRect(anglerX + 1, footY - 4, 6, 4, 1);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(anglerX - 7, footY - 1, 6, 1.5);
  ctx.fillRect(anglerX + 1, footY - 1, 6, 1.5);

  // Black cargo pants
  ctx.fillStyle = '#111827';
  ctx.fillRect(anglerX - 5.5, footY - 13, 4.5, 9);
  ctx.fillRect(anglerX + 1, footY - 13, 4.5, 9);

  // Red hoodie torso + white inner tee
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(anglerX - 7.5, footY - 26, 15, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(anglerX - 2.5, footY - 25, 5, 11);

  // Tiny crown emblem on chest
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(anglerX - 2, footY - 19);
  ctx.lineTo(anglerX - 1, footY - 21);
  ctx.lineTo(anglerX, footY - 19.5);
  ctx.lineTo(anglerX + 1, footY - 21);
  ctx.lineTo(anglerX + 2, footY - 19);
  ctx.closePath();
  ctx.fill();

  // Hood collar & fingerless black glove reaching for rod
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(anglerX - 6, footY - 27, 12, 3);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(anglerX + 8.5, footY - 20, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Head & expressive skin tone
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(anglerX, footY - 33, 6.2, 0, Math.PI * 2);
  ctx.fill();

  // Spiky brown hair matching Red Hoodie Survivor
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.moveTo(anglerX - 6.5, footY - 33);
  ctx.lineTo(anglerX - 8, footY - 38);
  ctx.lineTo(anglerX - 3.5, footY - 37.5);
  ctx.lineTo(anglerX - 2, footY - 42);
  ctx.lineTo(anglerX + 2, footY - 38.5);
  ctx.lineTo(anglerX + 5.5, footY - 41);
  ctx.lineTo(anglerX + 6.5, footY - 36);
  ctx.lineTo(anglerX + 7.5, footY - 32.5);
  ctx.lineTo(anglerX - 6, footY - 33);
  ctx.closePath();
  ctx.fill();

  // Determined eyes
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(anglerX + 1.5, footY - 34, 1.8, 2);
  ctx.fillRect(anglerX - 2.2, footY - 34, 1.8, 2);

  // Main hull
  ctx.fillStyle = hullFill;
  ctx.beginPath();
  ctx.moveTo(-halfW, -hullH + 6);
  ctx.lineTo(halfW, -hullH + 6);
  ctx.lineTo(halfW - 14, 9);
  ctx.lineTo(-halfW + 12, 9);
  ctx.closePath();
  ctx.fill();

  // Trim
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = level >= 10 ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.moveTo(-halfW + 2, -hullH + 10);
  ctx.lineTo(halfW - 2, -hullH + 10);
  ctx.stroke();

  // Water reflection under boat
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, halfW * 0.88, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillStyle = level >= 9 && level < 11 ? '#0f172a' : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(`LV ${level}`, 0, 2);

  ctx.restore();
}
