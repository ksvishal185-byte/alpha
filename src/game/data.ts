export const MAX_LEVEL = 11;

export const BOAT_HERO_IMAGE = '/src/assets/images/shop_boat_sovereign_1797318201548.jpg';
export const ROPE_HERO_IMAGE = '/src/assets/images/shop_rope_sovereign_1797318203172.jpg';
export const PLAYER_CHARACTER_SHEET = '/assets/aistudio/Red_Hoodie_Survivor_Character_Sheet_f60deb37.png';

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000_000) {
    return `$${(amount / 1_000_000_000_000).toFixed(amount >= 10_000_000_000_000 ? 1 : 2).replace(/\.0+$/, '')}T`;
  }
  if (abs >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(amount >= 10_000_000_000 ? 1 : 2).replace(/\.0+$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 1 : 2).replace(/\.0+$/, '')}M`;
  }
  if (abs >= 10_000) {
    return `$${(amount / 1_000).toFixed(amount >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return `$${Math.round(amount).toLocaleString()}`;
}

export interface UpgradeTier {
  level: number;
  name: string;
  cost: number; // Cost to upgrade TO this level (level 1 is 0)
  valueBonusPct: number;
  depthPct: number;
  perk: string;
}

/**
 * Step-by-step upgrade curve: low & affordable early levels (Lv.2 $150 -> Lv.3 $450 -> Lv.4 $1.2K),
 * rising through Epic ($18K -> $450K), Legendary ($25M -> $250M), to Ultra Legendary ($2.5B at Lv.11).
 */
export const BOAT_TIERS: UpgradeTier[] = [
  { level: 1, name: 'Wooden Rowboat', cost: 0, valueBonusPct: 0, depthPct: 38, perk: 'Starter hull' },
  { level: 2, name: 'Painted Skiff', cost: 150, valueBonusPct: 30, depthPct: 44, perk: '+30% catch value' },
  { level: 3, name: 'Cedar Jon Boat', cost: 450, valueBonusPct: 80, depthPct: 50, perk: '+80% catch value' },
  { level: 4, name: 'River Dinghy', cost: 1_200, valueBonusPct: 160, depthPct: 56, perk: '+160% catch value' },
  { level: 5, name: 'Harbor Runabout', cost: 4_000, valueBonusPct: 320, depthPct: 62, perk: '+320% catch value' },
  { level: 6, name: 'Angler Cabin Boat', cost: 18_000, valueBonusPct: 650, depthPct: 69, perk: 'Epic · +650% catch value' },
  { level: 7, name: 'Lake Cruiser', cost: 85_000, valueBonusPct: 1_250, depthPct: 76, perk: 'Epic · +1,250% catch value' },
  { level: 8, name: 'Sport Fisher', cost: 450_000, valueBonusPct: 2_400, depthPct: 83, perk: 'Epic · +2,400% catch value' },
  { level: 9, name: 'Silver Yacht', cost: 25_000_000, valueBonusPct: 4_800, depthPct: 89, perk: 'Legendary · +4,800% catch value' },
  { level: 10, name: 'Golden Trawler', cost: 10_000_000_000, valueBonusPct: 8_800, depthPct: 95, perk: 'Legendary · +8,800% catch value' },
  { level: 11, name: 'Sovereign Ship', cost: 1_000_000_000_000, valueBonusPct: 25_000, depthPct: 100, perk: 'Ultra Legendary · $1T Sovereign Tier' },
];

export const ROPE_TIERS: UpgradeTier[] = [
  { level: 1, name: 'Cotton Twine', cost: 0, valueBonusPct: 0, depthPct: 40, perk: 'Basic casting line' },
  { level: 2, name: 'Hemp Cord', cost: 150, valueBonusPct: 25, depthPct: 46, perk: 'Faster sink' },
  { level: 3, name: 'Braided Nylon', cost: 450, valueBonusPct: 70, depthPct: 52, perk: 'Wider sweet spot' },
  { level: 4, name: 'Fluorocarbon Line', cost: 1_200, valueBonusPct: 150, depthPct: 59, perk: 'Stronger hookset' },
  { level: 5, name: 'Carbon Silk', cost: 4_000, valueBonusPct: 300, depthPct: 66, perk: 'Higher rare bite rate' },
  { level: 6, name: 'Copper Wire', cost: 18_000, valueBonusPct: 600, depthPct: 73, perk: 'Epic · Deep-zone access' },
  { level: 7, name: 'Steel Cable', cost: 85_000, valueBonusPct: 1_150, depthPct: 80, perk: 'Epic · High-speed reel' },
  { level: 8, name: 'Titanium Core', cost: 450_000, valueBonusPct: 2_200, depthPct: 86, perk: 'Epic · +2,200% bonus payout' },
  { level: 9, name: 'Mythril Braid', cost: 25_000_000, valueBonusPct: 4_500, depthPct: 92, perk: 'Legendary · Abyssal attraction' },
  { level: 10, name: 'Starlight Line', cost: 10_000_000_000, valueBonusPct: 8_200, depthPct: 96, perk: 'Legendary · Attracts Mythicals' },
  { level: 11, name: 'Golden Sovereign Rope', cost: 1_000_000_000_000, valueBonusPct: 24_000, depthPct: 100, perk: 'Ultra Legendary · $1T Sovereign Rope' },
];

export type FishRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Abyssal' | 'Mythical';

export type CreatureShape =
  | 'classic'
  | 'shark'
  | 'manta'
  | 'jellyfish'
  | 'angler'
  | 'swordfish'
  | 'dragon'
  | 'catfish';

export interface FishSpecies {
  id: string;
  name: string;
  rarity: FishRarity;
  baseValue: number;
  minDepth: number;
  maxDepth: number;
  size: number;
  speed: number;
  bodyColor: string;
  finColor: string;
  stripeColor?: string;
  glowColor?: string;
  shape: CreatureShape;
  zoneId: string;
  earthPlace: string;
}

export const FISH_SPECIES: FishSpecies[] = [
  // R1 — Sunlit Cove (Lowest starter amounts)
  { id: 'bluegill', name: 'Sunlit Bluegill', rarity: 'Common', baseValue: 1, minDepth: 0.12, maxDepth: 0.36, size: 17, speed: 1.0, bodyColor: '#60a5fa', finColor: '#fbbf24', shape: 'classic', zoneId: 'r1', earthPlace: 'Swiss Alps' },
  { id: 'perch', name: 'Yellow Perch', rarity: 'Common', baseValue: 2, minDepth: 0.15, maxDepth: 0.42, size: 19, speed: 1.15, bodyColor: '#facc15', finColor: '#f97316', stripeColor: '#713f12', shape: 'classic', zoneId: 'r1', earthPlace: 'Swiss Alps' },

  // R2 — Emerald Harbor (Level 2)
  { id: 'minnow', name: 'Silver Minnow', rarity: 'Common', baseValue: 4, minDepth: 0.14, maxDepth: 0.38, size: 15, speed: 1.45, bodyColor: '#e2e8f0', finColor: '#38bdf8', shape: 'classic', zoneId: 'r2', earthPlace: 'Emerald Coast' },
  { id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', baseValue: 7, minDepth: 0.22, maxDepth: 0.56, size: 23, speed: 1.35, bodyColor: '#34d399', finColor: '#f472b6', stripeColor: '#ec4899', shape: 'classic', zoneId: 'r2', earthPlace: 'Emerald Coast' },

  // R3 — Amber Lagoon (Level 3)
  { id: 'bass', name: 'Emerald Bass', rarity: 'Uncommon', baseValue: 12, minDepth: 0.28, maxDepth: 0.62, size: 26, speed: 1.25, bodyColor: '#10b981', finColor: '#065f46', shape: 'classic', zoneId: 'r3', earthPlace: 'Amber Lagoon' },
  { id: 'carp', name: 'Golden Carp', rarity: 'Uncommon', baseValue: 20, minDepth: 0.26, maxDepth: 0.58, size: 25, speed: 1.1, bodyColor: '#fbbf24', finColor: '#f59e0b', stripeColor: '#fef08a', shape: 'classic', zoneId: 'r3', earthPlace: 'Amber Lagoon' },

  // Epic R1 — Sapphire Ruins
  { id: 'salmon', name: 'Silver Salmon', rarity: 'Rare', baseValue: 35, minDepth: 0.36, maxDepth: 0.72, size: 28, speed: 1.6, bodyColor: '#e2e8f0', finColor: '#fb7185', shape: 'classic', zoneId: 'epic-r1', earthPlace: 'Aegean Sea' },
  { id: 'pike', name: 'Northern Pike', rarity: 'Rare', baseValue: 60, minDepth: 0.42, maxDepth: 0.78, size: 32, speed: 1.8, bodyColor: '#22d3ee', finColor: '#0e7490', stripeColor: '#cffafe', shape: 'classic', zoneId: 'epic-r1', earthPlace: 'Aegean Sea' },

  // Epic R2 — Crimson Caldera
  { id: 'catfish', name: 'Giant Catfish', rarity: 'Rare', baseValue: 100, minDepth: 0.48, maxDepth: 0.84, size: 34, speed: 1.05, bodyColor: '#64748b', finColor: '#f87171', stripeColor: '#fca5a5', shape: 'catfish', zoneId: 'epic-r2', earthPlace: 'Hawaii Caldera' },
  { id: 'koi', name: 'Imperial Koi', rarity: 'Epic', baseValue: 180, minDepth: 0.48, maxDepth: 0.86, size: 30, speed: 1.45, bodyColor: '#fb923c', finColor: '#fef3c7', stripeColor: '#dc2626', shape: 'classic', zoneId: 'epic-r2', earthPlace: 'Hawaii Caldera' },

  // Epic R3 — Crystal Cavern
  { id: 'arapaima', name: 'River Arapaima', rarity: 'Epic', baseValue: 320, minDepth: 0.54, maxDepth: 0.88, size: 38, speed: 1.35, bodyColor: '#a855f7', finColor: '#f0abfc', stripeColor: '#e879f9', shape: 'classic', zoneId: 'epic-r3', earthPlace: 'Crystal Reef' },
  { id: 'sturgeon', name: 'Deep Sturgeon', rarity: 'Epic', baseValue: 580, minDepth: 0.6, maxDepth: 0.92, size: 39, speed: 1.2, bodyColor: '#818cf8', finColor: '#3730a3', shape: 'classic', zoneId: 'epic-r3', earthPlace: 'Crystal Reef' },

  // Legend R1 — Jade Temple Bay
  { id: 'swordfish', name: 'Sapphire Swordfish', rarity: 'Epic', baseValue: 1_100, minDepth: 0.52, maxDepth: 0.88, size: 37, speed: 2.15, bodyColor: '#10b981', finColor: '#6ee7b7', stripeColor: '#ecfdf5', shape: 'swordfish', zoneId: 'legend-r1', earthPlace: 'Jade Bay' },
  { id: 'jellyfish', name: 'Glowing Jellyfish', rarity: 'Abyssal', baseValue: 2_200, minDepth: 0.64, maxDepth: 0.94, size: 26, speed: 0.72, bodyColor: '#e879f9', finColor: '#c084fc', glowColor: 'rgba(232, 121, 249, 0.62)', shape: 'jellyfish', zoneId: 'legend-r1', earthPlace: 'Jade Bay' },

  // Legend R2 — Aurora Fjord
  { id: 'manta', name: 'Midnight Manta Ray', rarity: 'Abyssal', baseValue: 4_500, minDepth: 0.66, maxDepth: 0.95, size: 40, speed: 1.35, bodyColor: '#1e293b', finColor: '#22d3ee', stripeColor: '#67e8f9', glowColor: 'rgba(34, 211, 238, 0.52)', shape: 'manta', zoneId: 'legend-r2', earthPlace: 'Aurora Fjord' },
  { id: 'angler', name: 'Abyss Anglerfish', rarity: 'Abyssal', baseValue: 10_000, minDepth: 0.74, maxDepth: 0.97, size: 32, speed: 0.95, bodyColor: '#312e81', finColor: '#6366f1', glowColor: 'rgba(250, 204, 21, 0.82)', shape: 'angler', zoneId: 'legend-r2', earthPlace: 'Aurora Fjord' },

  // Legend R3 — Golden Throne Sea
  { id: 'shark', name: 'Great Reef Shark', rarity: 'Mythical', baseValue: 25_000, minDepth: 0.58, maxDepth: 0.95, size: 48, speed: 1.85, bodyColor: '#f59e0b', finColor: '#b45309', stripeColor: '#fef08a', glowColor: 'rgba(251, 191, 36, 0.65)', shape: 'shark', zoneId: 'legend-r3', earthPlace: 'Golden Sea' },

  // Ultra Legendary — Astral Sovereign Reef
  { id: 'golden_dragon', name: 'Golden Dragon Fish', rarity: 'Mythical', baseValue: 75_000, minDepth: 0.68, maxDepth: 0.97, size: 46, speed: 2.0, bodyColor: '#fbbf24', finColor: '#fef08a', stripeColor: '#ef4444', glowColor: 'rgba(253, 224, 71, 0.9)', shape: 'dragon', zoneId: 'ultra', earthPlace: 'Astral Reef' },
];

export interface FishFoodItem {
  id: string;
  name: string;
  cost: number;
  description: string;
  feedRewardPerFish: number;
  fishFedCount: number;
  buffSeconds: number;
  rarityBoost: number;
  valueBoostPct: number;
  color: string;
  imageUrl: string;
}

export const FISH_FOOD_ITEMS: FishFoodItem[] = [
  {
    id: 'crumbs',
    name: 'Bread Crumbs',
    cost: 15,
    description: 'Feeds shallow fish and speeds up bites for 22s.',
    feedRewardPerFish: 4,
    fishFedCount: 3,
    buffSeconds: 22,
    rarityBoost: 0.3,
    valueBoostPct: 25,
    color: '#f59e0b',
    imageUrl: '/src/assets/images/shop_food_crumbs_1797318198836.jpg',
  },
  {
    id: 'pellets',
    name: 'Worm Pellets',
    cost: 85,
    description: 'Rich bait: boosts Rare & Epic spawns and +65% value for 30s.',
    feedRewardPerFish: 20,
    fishFedCount: 4,
    buffSeconds: 30,
    rarityBoost: 0.85,
    valueBoostPct: 65,
    color: '#10b981',
    imageUrl: '/src/assets/images/shop_food_pellets_1797318201473.jpg',
  },
  {
    id: 'krill',
    name: 'Golden Krill',
    cost: 650,
    description: 'Attracts Abyssal creatures and +140% catch value for 35s.',
    feedRewardPerFish: 120,
    fishFedCount: 5,
    buffSeconds: 35,
    rarityBoost: 1.5,
    valueBoostPct: 140,
    color: '#fbbf24',
    imageUrl: '/src/assets/images/shop_food_krill_1797318200545.jpg',
  },
  {
    id: 'feast',
    name: 'Lake Feast Pack',
    cost: 5_000,
    description: 'Feeds the whole lake for instant cash & Mythical frenzy!',
    feedRewardPerFish: 750,
    fishFedCount: 6,
    buffSeconds: 45,
    rarityBoost: 2.3,
    valueBoostPct: 240,
    color: '#38bdf8',
    imageUrl: '/src/assets/images/shop_food_feast_1797318201594.jpg',
  },
];

export interface LeaderboardEntry {
  id: string;
  name: string;
  totalEarned: number;
  boatLevel: number;
  ropeLevel: number;
  catches: number;
  isPlayer?: boolean;
}

export const RIVAL_ANGLERS: LeaderboardEntry[] = [];
