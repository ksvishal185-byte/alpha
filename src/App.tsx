import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowUpCircle,
  Bot,
  Box,
  Cookie,
  Download,
  Fish,
  Mail,
  Map as MapIcon,
  Shield,
  Store,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOAT_TIERS,
  FISH_FOOD_ITEMS,
  FISH_SPECIES,
  MAX_LEVEL,
  PLAYER_CHARACTER_SHEET,
  ROPE_TIERS,
  formatMoney,
  type FishFoodItem,
  type LeaderboardEntry,
} from './game/data';
import {
  LakeCanvas,
  type CatchEvent,
  type FishingPhase,
  type MiniRewardEvent,
} from './game/LakeCanvas';
import {
  playBiteSound,
  playBonusSound,
  playCastSound,
  playCatchSound,
  playClickSound,
  playCoinRewardSound,
  playFeedSound,
  playUpgradeSound,
} from './game/sound';
import { ShopPanel } from './components/ShopPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { WorldMapModal } from './components/WorldMapModal';
import { FishGuideModal } from './components/FishGuideModal';
import { MailModal, INITIAL_MAIL, type MailItem } from './components/MailModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { StorePayModal, AUTO_CLICKER_COST } from './components/StorePayModal';
import { useMultiplayer } from './game/useMultiplayer';
import { WORLD_ZONES, type WorldZone } from './game/zones';

const STORAGE_KEY = 'silver_lake_angler_save_v6';

interface SavedState {
  playerName: string;
  coins: number;
  totalEarned: number;
  boatLevel: number;
  ropeLevel: number;
  catches: number;
  foodStock: Record<string, number>;
  currentZoneId: string;
  unlockedZoneIds: string[];
  discoveredFishIds: string[];
  claimedMailIds: string[];
  autoClickerOwned: boolean;
  autoClickerEnabled: boolean;
}

const DEFAULT_SAVE: SavedState = {
  playerName: 'Survivor',
  coins: 350,
  totalEarned: 350,
  boatLevel: 1,
  ropeLevel: 1,
  catches: 0,
  foodStock: { crumbs: 2 },
  currentZoneId: 'r1',
  unlockedZoneIds: ['r1', 'city-lake', 'forest-lake'],
  discoveredFishIds: [],
  claimedMailIds: [],
  autoClickerOwned: false,
  autoClickerEnabled: false,
};

function loadSave(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    const baseUnlocked = Array.isArray(parsed.unlockedZoneIds) && parsed.unlockedZoneIds.length > 0
      ? parsed.unlockedZoneIds
      : ['r1'];
    const unlocked = Array.from(new Set([...baseUnlocked, 'city-lake', 'forest-lake']));
    const currentId =
      typeof parsed.currentZoneId === 'string' && unlocked.includes(parsed.currentZoneId)
        ? parsed.currentZoneId
        : unlocked[0];
    return {
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName : 'Survivor',
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_SAVE.coins,
      totalEarned: typeof parsed.totalEarned === 'number' ? parsed.totalEarned : DEFAULT_SAVE.totalEarned,
      boatLevel: Math.max(1, Math.min(MAX_LEVEL, Number(parsed.boatLevel) || 1)),
      ropeLevel: Math.max(1, Math.min(MAX_LEVEL, Number(parsed.ropeLevel) || 1)),
      catches: typeof parsed.catches === 'number' ? parsed.catches : 0,
      foodStock: parsed.foodStock && typeof parsed.foodStock === 'object' ? parsed.foodStock : { crumbs: 2 },
      currentZoneId: currentId,
      unlockedZoneIds: unlocked,
      discoveredFishIds: Array.isArray(parsed.discoveredFishIds) ? parsed.discoveredFishIds : [],
      claimedMailIds: Array.isArray(parsed.claimedMailIds) ? parsed.claimedMailIds : [],
      autoClickerOwned: Boolean(parsed.autoClickerOwned),
      autoClickerEnabled: Boolean(parsed.autoClickerEnabled),
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

interface ToastBanner {
  id: number;
  text: string;
  accent: 'gold' | 'green' | 'sky';
}

export default function App() {
  const initial = useMemo(() => loadSave(), []);

  const [playerName, setPlayerName] = useState(initial.playerName);
  const [coins, setCoins] = useState(initial.coins);
  const [totalEarned, setTotalEarned] = useState(initial.totalEarned);
  const [boatLevel, setBoatLevel] = useState(initial.boatLevel);
  const [ropeLevel, setRopeLevel] = useState(initial.ropeLevel);
  const [catches, setCatches] = useState(initial.catches);
  const [foodStock, setFoodStock] = useState<Record<string, number>>(initial.foodStock);
  const [currentZoneId, setCurrentZoneId] = useState(initial.currentZoneId);
  const [unlockedZoneIds, setUnlockedZoneIds] = useState<string[]>(initial.unlockedZoneIds);
  const [discoveredFishIds, setDiscoveredFishIds] = useState<string[]>(initial.discoveredFishIds);
  const [claimedMailIds, setClaimedMailIds] = useState<string[]>(initial.claimedMailIds);
  const [autoClickerOwned, setAutoClickerOwned] = useState<boolean>(initial.autoClickerOwned);
  const [autoClickerEnabled, setAutoClickerEnabled] = useState<boolean>(initial.autoClickerEnabled);

  const [phase, setPhase] = useState<FishingPhase>('idle');
  const [ropeTimer, setRopeTimer] = useState(0);
  const [is3DView, setIs3DView] = useState(false);
  const [streak, setStreak] = useState(0);
  const [muted, setMuted] = useState(false);

  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<'food' | 'boat' | 'rope'>('food');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [isAdminAccount, setIsAdminAccount] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qAdmin = params.get('admin')?.trim().toLowerCase();
      if (qAdmin === 'ksvishal25@gmail.com') {
        localStorage.setItem('silver_lake_admin_email', 'ksvishal25@gmail.com');
        return true;
      }
      return localStorage.getItem('silver_lake_admin_email')?.toLowerCase() === 'ksvishal25@gmail.com';
    } catch {
      return false;
    }
  });
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleDownloadGame = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      setInstallPrompt(null);
      return;
    }
    const url = window.location.href;
    const launcherHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Silver Lake Angler</title>
  <meta http-equiv="refresh" content="0; url=${url}" />
</head>
<body style="background:#082032;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
  <a href="${url}" style="color:#fbbf24;font-size:20px;font-weight:700;text-decoration:none;">Open Silver Lake Angler</a>
</body>
</html>`;
    const blob = new Blob([launcherHtml], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'SilverLakeAngler.html';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Game launcher downloaded: SilverLakeAngler.html', 'sky');
  };

  const unclaimedMailCount = INITIAL_MAIL.filter((m) => !claimedMailIds.includes(m.id)).length;

  const currentZone = useMemo(
    () => WORLD_ZONES.find((z) => z.id === currentZoneId) || WORLD_ZONES[0],
    [currentZoneId]
  );

  const mp = useMultiplayer({
    name: playerName,
    zoneId: currentZoneId,
    boatLevel,
    ropeLevel,
    totalEarned,
    phase,
  });

  const [activeBuff, setActiveBuff] = useState<{
    name: string;
    rarityBoost: number;
    valueBoostPct: number;
    remaining: number;
    color: string;
  } | null>(null);

  const [feedSignal, setFeedSignal] = useState<{
    id: number;
    count: number;
    color: string;
    rewardPerFish: number;
  } | null>(null);

  const [actionSignal, setActionSignal] = useState<{
    id: number;
    type: 'cast' | 'reel';
  } | null>(null);

  const [toast, setToast] = useState<ToastBanner | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const signalCounterRef = useRef(1);

  const showToast = useCallback((text: string, accent: ToastBanner['accent'] = 'gold') => {
    const id = signalCounterRef.current++;
    setToast({ id, text, accent });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  // Save to localStorage
  useEffect(() => {
    const payload: SavedState = {
      playerName,
      coins,
      totalEarned,
      boatLevel,
      ropeLevel,
      catches,
      foodStock,
      currentZoneId,
      unlockedZoneIds,
      discoveredFishIds,
      claimedMailIds,
      autoClickerOwned,
      autoClickerEnabled,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage limits
    }
  }, [playerName, coins, totalEarned, boatLevel, ropeLevel, catches, foodStock, currentZoneId, unlockedZoneIds, discoveredFishIds, claimedMailIds, autoClickerOwned, autoClickerEnabled]);

  // Countdown active fish food buff
  useEffect(() => {
    if (!activeBuff) return;
    const timer = window.setInterval(() => {
      setActiveBuff((prev) => {
        if (!prev) return null;
        if (prev.remaining <= 1) return null;
        return { ...prev, remaining: prev.remaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeBuff !== null]);

  // Surface server moderation notices (kick, timeout, mute, ban)
  useEffect(() => {
    if (!mp.moderationNotice) return;
    showToast(mp.moderationNotice, 'gold');
    mp.clearModerationNotice();
  }, [mp.moderationNotice, mp, showToast]);

  // Trigger custom fish bite sound when fish bites
  useEffect(() => {
    if (phase === 'bite') {
      playBiteSound(muted);
    }
  }, [phase, muted]);

  // Global custom Web Audio click sound for all UI buttons
  useEffect(() => {
    const onButtonClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn || btn.disabled) return;
      playClickSound(muted);
    };
    document.addEventListener('click', onButtonClick, true);
    return () => document.removeEventListener('click', onButtonClick, true);
  }, [muted]);

  // Keyboard shortcut: Spacebar to cast / reel
  const triggerCastOrReel = useCallback(() => {
    const id = signalCounterRef.current++;
    if (phase === 'idle') {
      playCastSound(muted);
      setActionSignal({ id, type: 'cast' });
    } else if (phase === 'bite' || phase === 'sinking') {
      setActionSignal({ id, type: 'reel' });
    }
  }, [phase, muted]);

  // Auto Clicker loop ($1T upgrade)
  useEffect(() => {
    if (!autoClickerOwned || !autoClickerEnabled) return;
    if (phase === 'idle') {
      const t = window.setTimeout(() => {
        setActionSignal({ id: signalCounterRef.current++, type: 'cast' });
      }, 450);
      return () => window.clearTimeout(t);
    }
    if (phase === 'bite') {
      const t = window.setTimeout(() => {
        setActionSignal({ id: signalCounterRef.current++, type: 'reel' });
      }, 350);
      return () => window.clearTimeout(t);
    }
  }, [autoClickerOwned, autoClickerEnabled, phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyA') {
        e.preventDefault();
        setAdminOpen(true);
        return;
      }
      if (shopOpen || leaderboardOpen || mapOpen || guideOpen || mailOpen || multiplayerOpen || adminOpen || walletOpen) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        triggerCastOrReel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shopOpen, leaderboardOpen, mapOpen, guideOpen, mailOpen, multiplayerOpen, adminOpen, walletOpen, triggerCastOrReel]);

  const addCoins = useCallback((amount: number) => {
    setCoins((prev) => prev + amount);
    setTotalEarned((prev) => prev + amount);
  }, []);

  const handleCatch = useCallback(
    (event: CatchEvent) => {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const streakBonus = nextStreak >= 3 ? Math.min(40, nextStreak * 6) : 0;
      const grandTotal = event.total + streakBonus;

      addCoins(grandTotal);
      setCatches((prev) => prev + 1);
      setDiscoveredFishIds((prev) =>
        prev.includes(event.species.id) ? prev : [...prev, event.species.id]
      );

      const isRare =
        event.species.rarity === 'Rare' ||
        event.species.rarity === 'Epic' ||
        event.species.rarity === 'Abyssal' ||
        event.species.rarity === 'Mythical';
      playCatchSound(muted, isRare);

      const extras: string[] = [];
      if (event.isPerfect) extras.push(`Perfect +$${event.bonus.toLocaleString()}`);
      if (streakBonus > 0) extras.push(`Streak x${nextStreak} +$${streakBonus.toLocaleString()}`);
      const suffix = extras.length ? ` · ${extras.join(' · ')}` : '';
      showToast(
        `Caught ${event.species.name} (+${formatMoney(grandTotal)})${suffix}`,
        event.isPerfect ? 'green' : 'gold'
      );
      mp.sendCatch(event.species.name, grandTotal, currentZoneId);
    },
    [addCoins, currentZoneId, mp, muted, showToast, streak]
  );

  const handleMiniReward = useCallback(
    (event: MiniRewardEvent) => {
      addCoins(event.amount);
      playCoinRewardSound(muted, event.amount >= 100 ? 2 : 1);
      showToast(`${event.label} · +$${event.amount}`, 'sky');
    },
    [addCoins, muted, showToast]
  );

  const handleBuyFood = (item: FishFoodItem) => {
    if (coins < item.cost) return;
    setCoins((prev) => prev - item.cost);
    setFoodStock((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + 1,
    }));
    playBonusSound(muted);
    showToast(`Bought ${item.name}`, 'gold');
  };

  const handleUseFood = (item: FishFoodItem) => {
    const owned = foodStock[item.id] || 0;
    if (owned <= 0) return;

    setFoodStock((prev) => ({
      ...prev,
      [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
    }));

    const instantReward = item.fishFedCount * item.feedRewardPerFish * currentZone.valueMultiplier;
    addCoins(instantReward);
    playFeedSound(muted);

    setActiveBuff({
      name: item.name,
      rarityBoost: item.rarityBoost,
      valueBoostPct: item.valueBoostPct,
      remaining: item.buffSeconds,
      color: item.color,
    });

    setFeedSignal({
      id: signalCounterRef.current++,
      count: item.fishFedCount,
      color: item.color,
      rewardPerFish: item.feedRewardPerFish * currentZone.valueMultiplier,
    });

    showToast(
      `Fed ${item.fishFedCount} fish with ${item.name}! +${formatMoney(instantReward)}`,
      'green'
    );
  };

  const handleClaimMail = (item: MailItem) => {
    if (claimedMailIds.includes(item.id)) return;
    setClaimedMailIds((prev) => [...prev, item.id]);
    addCoins(item.reward);
    playUpgradeSound(muted);
    showToast(`Mail claimed: ${item.subject} (+${formatMoney(item.reward)})`, 'gold');
  };

  const handleSelectZone = (zone: WorldZone) => {
    setCurrentZoneId(zone.id);
    setMapOpen(false);
    playBonusSound(muted);
    showToast(`Sailed to ${zone.code} · ${zone.name} (${zone.valueMultiplier}x)`, 'sky');
  };

  const handleUnlockZone = (zone: WorldZone) => {
    if (coins < zone.unlockCost || unlockedZoneIds.includes(zone.id)) return;
    setCoins((prev) => prev - zone.unlockCost);
    setUnlockedZoneIds((prev) => [...prev, zone.id]);
    setCurrentZoneId(zone.id);
    setMapOpen(false);
    playUpgradeSound(muted);
    showToast(`Unlocked ${zone.code} · ${zone.name}!`, 'gold');
  };

  const handleQuickFeed = () => {
    // Pick the best owned fish food, or open the Shop Fish Food tab
    const reversed = [...FISH_FOOD_ITEMS].reverse();
    const available = reversed.find((item) => (foodStock[item.id] || 0) > 0);
    if (available) {
      handleUseFood(available);
    } else {
      setShopTab('food');
      setShopOpen(true);
    }
  };

  const handleUpgradeBoat = () => {
    if (boatLevel >= MAX_LEVEL) return;
    const next = BOAT_TIERS[boatLevel];
    if (coins < next.cost) return;
    setCoins((prev) => prev - next.cost);
    setBoatLevel(next.level);
    playUpgradeSound(muted);
    showToast(`Boat upgraded to Lv.${next.level} — ${next.name}!`, 'sky');
  };

  const handleUpgradeRope = () => {
    if (ropeLevel >= MAX_LEVEL) return;
    const next = ROPE_TIERS[ropeLevel];
    if (coins < next.cost) return;
    setCoins((prev) => prev - next.cost);
    setRopeLevel(next.level);
    playUpgradeSound(muted);
    showToast(`Rope upgraded to Lv.${next.level} — ${next.name}!`, 'green');
  };

  const totalFoodOwned = Object.values(foodStock).reduce((a, b) => a + b, 0);
  const nextBoat = boatLevel < MAX_LEVEL ? BOAT_TIERS[boatLevel] : null;
  const nextRope = ropeLevel < MAX_LEVEL ? ROPE_TIERS[ropeLevel] : null;

  const leaderboardEntries: LeaderboardEntry[] = useMemo(() => {
    const liveRemote: LeaderboardEntry[] = mp.remotePlayers.map((rp) => ({
      id: rp.id,
      name: rp.name,
      totalEarned: rp.totalEarned,
      boatLevel: rp.boatLevel,
      ropeLevel: rp.ropeLevel,
      catches: 0,
      isPlayer: false,
    }));
    return [
      ...liveRemote,
      {
        id: 'player-self',
        name: playerName || 'You',
        totalEarned,
        boatLevel,
        ropeLevel,
        catches,
        isPlayer: true,
      },
    ];
  }, [mp.remotePlayers, playerName, totalEarned, boatLevel, ropeLevel, catches]);

  const playerRank = useMemo(() => {
    const sorted = [...leaderboardEntries].sort((a, b) => b.totalEarned - a.totalEarned);
    return sorted.findIndex((e) => e.isPlayer) + 1;
  }, [leaderboardEntries]);

  if (mp.kickedOut) {
    const isBan = mp.kickedOut.action === 'ban';
    const isTimeout = mp.kickedOut.action === 'timeout';
    const title = isBan
      ? 'You Have Been Banned'
      : isTimeout
        ? 'You Were Timed Out'
        : 'You Were Kicked Outside';
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#06131f] text-slate-100 p-6 select-none">
        <div className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-red-500/40 p-8 text-center shadow-2xl space-y-5">
          <div className="mx-auto w-16 h-16 rounded-full bg-red-500/15 border border-red-400/50 flex items-center justify-center">
            <Shield className="w-8 h-8 text-red-400" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-100">{title}</h1>
            <p className="text-sm text-slate-300 leading-relaxed">{mp.kickedOut.message}</p>
            <p className="text-xs text-slate-400">
              {isBan
                ? 'Your account has been removed from Silver Lake until unbanned by the Admin.'
                : isTimeout
                  ? 'Please wait 60 seconds before rejoining the lake.'
                  : 'You have been disconnected and removed outside the game.'}
            </p>
          </div>
          {!isBan && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              {isTimeout ? 'Try Rejoining' : 'Rejoin Game'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col bg-[#082032] text-slate-100 overflow-hidden select-none">
      {/* Top Bar HUD */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 h-15 bg-[#0f172a] border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-red-400/80 shrink-0 bg-slate-900 shadow-sm">
            <img
              src={PLAYER_CHARACTER_SHEET}
              alt="Red Hoodie Survivor"
              className="w-full h-full object-cover scale-[2.6] origin-[89%_22%]"
            />
          </div>
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
            Silver Lake
          </span>
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            <span>Boat Lv.{boatLevel}/{MAX_LEVEL}</span>
            <span aria-hidden="true">·</span>
            <span>Rope Lv.{ropeLevel}/{MAX_LEVEL}</span>
            <span aria-hidden="true">·</span>
            <span>Rank #{playerRank}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 font-mono font-bold text-sm tabular-nums whitespace-nowrap" title={`$${coins.toLocaleString()}`}>
            {formatMoney(coins)}
          </div>

          <button
            type="button"
            onClick={() => setIs3DView((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer border ${
              is3DView
                ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
            }`}
            title="Toggle 3D Open World view"
          >
            <Box className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{is3DView ? '3D On' : '3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMultiplayerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            title="Multiplayer World & Chat"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">World</span>
            <span className="font-mono tabular-nums text-emerald-300">{mp.onlineCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer border ${
              autoClickerOwned && autoClickerEnabled
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-amber-300'
            }`}
            title="Auto Clicker ($1T) & UPI Coin Wallet"
          >
            <Bot className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {autoClickerOwned && autoClickerEnabled ? 'Auto On' : 'Auto'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadGame}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 transition-colors shrink-0 cursor-pointer"
            aria-label="Download Game"
            title="Download / Install Silver Lake Angler"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>

          {isAdminAccount && (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/30 hover:bg-red-500/40 border border-red-400 text-red-100 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-red-500/20"
              aria-label="Open Admin Power Panel"
              title="Admin Power Panel (ksvishal25@gmail.com)"
            >
              <Shield className="w-4 h-4 text-red-400" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMailOpen(true)}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 transition-colors shrink-0 cursor-pointer"
            aria-label="Open Angler Mail"
            title="Angler Mail"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            {unclaimedMailCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unclaimedMailCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Fish className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span className="hidden sm:inline">Fish</span>
          </button>

          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            <span>{currentZone.code}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShopTab('food');
              setShopOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Store className="w-4 h-4" aria-hidden="true" />
            <span>Shop</span>
          </button>

          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span className="hidden sm:inline">Leaderboard</span>
            <span className="sm:hidden">#{playerRank}</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0 cursor-pointer"
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            title={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Interactive Lake Viewport */}
      <main
        className="relative flex-1 min-h-0 w-full overflow-hidden"
        style={is3DView ? { perspective: '950px' } : undefined}
      >
        <div
          className="w-full h-full transition-transform duration-500"
          style={
            is3DView
              ? { transform: 'rotateX(11deg) scale(1.06)', transformOrigin: 'center bottom' }
              : undefined
          }
        >
          <LakeCanvas
            boatLevel={boatLevel}
            ropeLevel={ropeLevel}
            currentZone={currentZone}
            phase={phase}
            is3DView={is3DView}
            activeBuff={activeBuff}
            feedSignal={feedSignal}
            actionSignal={actionSignal}
            onPhaseChange={setPhase}
            onCatch={handleCatch}
            onMiniReward={handleMiniReward}
            onTimerUpdate={setRopeTimer}
            remotePlayers={mp.remotePlayers}
            onMove={mp.sendMove}
          />
        </div>

        {/* 5-second rope timer banner */}
        {phase === 'sinking' && ropeTimer > 0 && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-slate-950/88 border border-sky-400/50 text-sky-200 text-xs sm:text-sm font-bold tabular-nums font-mono shadow-lg backdrop-blur-sm whitespace-nowrap">
            Rope connecting in {ropeTimer}s…
          </div>
        )}

        {/* Current Open World place badge */}
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className="absolute top-3 left-4 px-3 py-1.5 rounded-lg bg-slate-950/75 border border-slate-700/80 hover:border-sky-400/60 text-xs font-semibold text-slate-100 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <span style={{ color: currentZone.accentColor }}>{currentZone.code}</span>
          <span className="text-slate-400 mx-1.5">·</span>
          <span>{currentZone.name}</span>
          <span className="text-amber-300 font-mono ml-2">{currentZone.valueMultiplier}x</span>
        </button>

        {/* Active Fish Food Buff indicator */}
        {activeBuff && (
          <div className="pointer-events-none absolute top-13 left-4 px-3.5 py-1.5 rounded-lg bg-slate-950/75 border border-amber-400/40 text-xs font-medium text-amber-200 tabular-nums backdrop-blur-sm">
            {activeBuff.name} active · +{activeBuff.valueBoostPct}% value · {activeBuff.remaining}s
          </div>
        )}

        {/* Quiet gameplay hint when idle */}
        {phase === 'idle' && !toast && (
          <div className="pointer-events-none absolute top-3 right-4 hidden sm:block px-3 py-1.5 rounded-lg bg-slate-950/60 text-xs text-sky-100/90 backdrop-blur-sm">
            WASD or Arrows to move · Tap lake to cast
          </div>
        )}

        {/* Reward toast */}
        {toast && (
          <div
            role="status"
            className={`pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-lg backdrop-blur-sm whitespace-nowrap ${
              toast.accent === 'green'
                ? 'bg-emerald-950/90 border border-emerald-400/50 text-emerald-200'
                : toast.accent === 'sky'
                  ? 'bg-sky-950/90 border border-sky-400/50 text-sky-200'
                  : 'bg-amber-950/90 border border-amber-400/50 text-amber-200'
            }`}
          >
            {toast.text}
          </div>
        )}
      </main>

      {/* Bottom Action & Quick Upgrade Dock */}
      <footer className="px-4 sm:px-6 py-3 bg-[#0f172a] border-t border-slate-800 shrink-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Primary Cast / Reel & Quick Feed Fish */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={triggerCastOrReel}
              className={`inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-bold transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                phase === 'bite'
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-lg shadow-emerald-500/30'
                  : phase === 'sinking'
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <Anchor className="w-4 h-4" aria-hidden="true" />
              <span>
                {phase === 'idle'
                  ? 'Cast Line'
                  : phase === 'bite'
                    ? 'Reel Now!'
                    : phase === 'sinking'
                      ? ropeTimer > 0
                        ? `Wait ${ropeTimer}s`
                        : 'Connecting…'
                      : 'Reeling…'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleQuickFeed}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-semibold text-amber-300 transition-colors whitespace-nowrap cursor-pointer tabular-nums"
            >
              <Cookie className="w-4 h-4" aria-hidden="true" />
              <span>
                {totalFoodOwned > 0 ? `Feed Fish (${totalFoodOwned})` : 'Buy Fish Food'}
              </span>
            </button>
          </div>

          {/* Quick Level 1-11 Boat & Rope Upgrade Buttons */}
          <div className="flex items-center gap-2">
            {nextBoat ? (
              <button
                type="button"
                onClick={handleUpgradeBoat}
                disabled={coins < nextBoat.cost}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:bg-slate-900 disabled:text-slate-500 border border-sky-500/40 disabled:border-slate-800 text-sky-300 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Boat Lv.{nextBoat.level} · {formatMoney(nextBoat.cost)}</span>
              </button>
            ) : (
              <span className="px-3 py-2 text-xs font-semibold text-sky-300 whitespace-nowrap">
                Boat Max Lv.11
              </span>
            )}

            {nextRope ? (
              <button
                type="button"
                onClick={handleUpgradeRope}
                disabled={coins < nextRope.cost}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:bg-slate-900 disabled:text-slate-500 border border-emerald-500/40 disabled:border-slate-800 text-emerald-300 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rope Lv.{nextRope.level} · {formatMoney(nextRope.cost)}</span>
              </button>
            ) : (
              <span className="px-3 py-2 text-xs font-semibold text-emerald-300 whitespace-nowrap">
                Rope Max Lv.11
              </span>
            )}
          </div>
        </div>
      </footer>

      {/* Shop Modal (Fish Food + Boat Lv.11 + Rope Lv.11) */}
      {shopOpen && (
        <ShopPanel
          coins={coins}
          boatLevel={boatLevel}
          ropeLevel={ropeLevel}
          foodStock={foodStock}
          initialTab={shopTab}
          onBuyFood={handleBuyFood}
          onUseFood={handleUseFood}
          onUpgradeBoat={handleUpgradeBoat}
          onUpgradeRope={handleUpgradeRope}
          onClose={() => setShopOpen(false)}
        />
      )}

      {/* Leaderboard Modal (Highest Total Amount) */}
      {leaderboardOpen && (
        <LeaderboardModal
          entries={leaderboardEntries}
          playerName={playerName}
          onUpdatePlayerName={(name) => {
            setPlayerName(name);
            showToast(`Angler name updated to ${name}`, 'sky');
          }}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}

      {/* Open World Map Modal (R1-R3, Epic R1-R3, Legend R1-R3, Ultra Legendary) */}
      {mapOpen && (
        <WorldMapModal
          coins={coins}
          currentZoneId={currentZoneId}
          unlockedZoneIds={unlockedZoneIds}
          onSelectZone={handleSelectZone}
          onUnlockZone={handleUnlockZone}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* Fish & Earth Places Guide Modal */}
      {guideOpen && (
        <FishGuideModal
          discoveredIds={discoveredFishIds}
          onClose={() => setGuideOpen(false)}
        />
      )}

      {/* Angler Mail Modal */}
      {mailOpen && (
        <MailModal
          claimedIds={claimedMailIds}
          onClaim={handleClaimMail}
          onClose={() => setMailOpen(false)}
        />
      )}

      {/* Real-time Multiplayer World Modal */}
      {multiplayerOpen && (
        <MultiplayerModal
          connected={mp.connected}
          playerId={mp.playerId}
          players={mp.players}
          chatMessages={mp.chatMessages}
          unlockedZoneIds={unlockedZoneIds}
          onSendChat={mp.sendChat}
          onJoinZone={(zoneId) => {
            const target = WORLD_ZONES.find((z) => z.id === zoneId);
            if (target) handleSelectZone(target);
          }}
          onClose={() => setMultiplayerOpen(false)}
        />
      )}

      {/* Admin Power Panel Modal */}
      {adminOpen && (
        <AdminPanelModal
          coins={coins}
          boatLevel={boatLevel}
          ropeLevel={ropeLevel}
          unlockedCount={unlockedZoneIds.length}
          totalZones={WORLD_ZONES.length}
          discoveredCount={discoveredFishIds.length}
          totalFish={FISH_SPECIES.length}
          players={mp.players}
          selfPlayerId={mp.playerId}
          mutedNames={mp.mutedNames}
          bannedNames={mp.bannedNames}
          onAdminAction={(action, targetId, targetName, adminEmail) => {
            mp.sendAdminAction(action, targetId, targetName, adminEmail);
            showToast(`Admin action: ${action.toUpperCase()} ${targetName}`, 'sky');
          }}
          onAddCoins={(amount) => {
            addCoins(amount);
            playCoinRewardSound(muted, 2);
            showToast(`Admin granted +${formatMoney(amount)}!`, 'gold');
          }}
          onSetBoatLevel={(lvl) => {
            setBoatLevel(Math.max(1, Math.min(MAX_LEVEL, lvl)));
            playUpgradeSound(muted);
            showToast(`Admin set Boat to Lv.${lvl}`, 'sky');
          }}
          onSetRopeLevel={(lvl) => {
            setRopeLevel(Math.max(1, Math.min(MAX_LEVEL, lvl)));
            playUpgradeSound(muted);
            showToast(`Admin set Rope to Lv.${lvl}`, 'green');
          }}
          onUnlockAllZones={() => {
            setUnlockedZoneIds(WORLD_ZONES.map((z) => z.id));
            playUpgradeSound(muted);
            showToast('Admin unlocked all Open World places!', 'sky');
          }}
          onDiscoverAllFish={() => {
            setDiscoveredFishIds(FISH_SPECIES.map((f) => f.id));
            playUpgradeSound(muted);
            showToast('Admin unlocked all 18 fish in Fish Guide!', 'gold');
          }}
          onGiveAllFood={() => {
            setFoodStock((prev) => {
              const next = { ...prev };
              for (const item of FISH_FOOD_ITEMS) {
                next[item.id] = (next[item.id] || 0) + 50;
              }
              return next;
            });
            playBonusSound(muted);
            showToast('Admin added +50 of every fish food!', 'green');
          }}
          onBroadcastAnnouncement={(text) => {
            mp.sendChat(text);
            showToast('Announcement sent to World Chat!', 'sky');
          }}
          onResetProgress={() => {
            setCoins(DEFAULT_SAVE.coins);
            setTotalEarned(DEFAULT_SAVE.totalEarned);
            setBoatLevel(1);
            setRopeLevel(1);
            setCatches(0);
            setFoodStock({ ...DEFAULT_SAVE.foodStock });
            setCurrentZoneId('r1');
            setUnlockedZoneIds([...DEFAULT_SAVE.unlockedZoneIds]);
            setDiscoveredFishIds([]);
            setClaimedMailIds([]);
            setAutoClickerOwned(false);
            setAutoClickerEnabled(false);
            showToast('Save reset to Level 1', 'sky');
          }}
          onClose={() => {
            setAdminOpen(false);
            try {
              setIsAdminAccount(
                localStorage.getItem('silver_lake_admin_email')?.toLowerCase() === 'ksvishal25@gmail.com'
              );
            } catch {
              setIsAdminAccount(false);
            }
          }}
        />
      )}

      {/* Auto Clicker ($1T) & UPI Demo Coin Wallet */}
      {walletOpen && (
        <StorePayModal
          coins={coins}
          autoClickerOwned={autoClickerOwned}
          autoClickerEnabled={autoClickerEnabled}
          onBuyAutoClicker={() => {
            if (coins < AUTO_CLICKER_COST || autoClickerOwned) return;
            setCoins((prev) => prev - AUTO_CLICKER_COST);
            setAutoClickerOwned(true);
            setAutoClickerEnabled(true);
            playUpgradeSound(muted);
            showToast('Auto Clicker unlocked & running!', 'green');
          }}
          onToggleAutoClicker={() => {
            setAutoClickerEnabled((prev) => !prev);
          }}
          onCreditDemoCoins={(amount, label) => {
            addCoins(amount);
            playBonusSound(muted);
            showToast(`${label} · +${formatMoney(amount)} credited!`, 'gold');
          }}
          onClose={() => setWalletOpen(false)}
        />
      )}
    </div>
  );
}
