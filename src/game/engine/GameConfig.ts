import type { CameraDistance, GameMode, QualityLevel } from "./types";

export const CHUNK_LEN = 40;
export const CHUNK_SLICES = 10;
export const CHUNKS_AHEAD = 11;
export const CHUNKS_BEHIND = 2;
export const CHUNK_POOL = CHUNKS_AHEAD + CHUNKS_BEHIND + 1;

export const MAX_DT = 1 / 20;
export const COUNTDOWN_SECONDS = 3;
export const MS_TO_KMH = 3.6;
export const KMH_TO_MPH = 0.621371;

export const COIN_VALUE = 5;
export const DRIFT_COIN_PER_POINTS = 80;
export const NEAR_MISS_REWARD = 2;
export const COMPLETION_BONUS = 250;
export const CLEAN_RUN_BONUS = 100;

export const MAX_TRAFFIC = 30;
export const MAX_COINS = 80;

export const CAMERA_PRESETS: Record<CameraDistance, { dist: number; height: number; look: number }> = {
  near: { dist: 6.2, height: 2.5, look: 6 },
  mid: { dist: 8.2, height: 3.2, look: 8 },
  far: { dist: 11, height: 4.2, look: 10 },
};

export interface QualityPreset {
  dpr: number;
  shadows: boolean;
  trafficScale: number;
  particles: number;
  antialias: boolean;
}

export const QUALITY: Record<QualityLevel, QualityPreset> = {
  low: { dpr: 1, shadows: false, trafficScale: 0.65, particles: 160, antialias: false },
  medium: { dpr: 1.5, shadows: false, trafficScale: 0.85, particles: 320, antialias: true },
  high: { dpr: 2, shadows: true, trafficScale: 1, particles: 500, antialias: true },
};

export interface ModeConfig {
  id: GameMode;
  name: string;
  tagline: string;
  objective: string;
  /** seconds, 0 = no timer */
  timer: number;
  checkpointEvery: number;
  checkpointBonus: number;
  usesRouteLength: boolean;
  health: boolean;
  coinDensity: number;
  trafficDensity: number;
  /** coins awarded per metre travelled */
  distanceRate: number;
  /** coins per near miss */
  nearMiss: number;
  scoring: string;
}

export const MODES: Record<GameMode, ModeConfig> = {
  freedrive: {
    id: "freedrive",
    name: "Free Drive",
    tagline: "No timer. Just cruise.",
    objective: "Drive as long as you like. Collect coins, drift and explore the city.",
    timer: 0,
    checkpointEvery: 0,
    checkpointBonus: 0,
    usesRouteLength: false,
    health: false,
    coinDensity: 1,
    trafficDensity: 0.8,
    distanceRate: 0.05,
    nearMiss: 2,
    scoring: "Coins, distance and drifts all add to your reward.",
  },
  timetrial: {
    id: "timetrial",
    name: "Time Trial",
    tagline: "Beat the clock.",
    objective: "Reach the finish line before time runs out. Checkpoints add time.",
    timer: 0, // set from the location's route time
    checkpointEvery: 500,
    checkpointBonus: 10,
    usesRouteLength: true,
    health: false,
    coinDensity: 1,
    trafficDensity: 1,
    distanceRate: 0.05,
    nearMiss: 2,
    scoring: "Completion bonus + time left bonus + coins and drifts.",
  },
  trafficrush: {
    id: "trafficrush",
    name: "Traffic Rush",
    tagline: "Survive the chaos.",
    objective: "Weave through heavy traffic. Every crash damages your car — go as far as you can.",
    timer: 0,
    checkpointEvery: 0,
    checkpointBonus: 0,
    usesRouteLength: false,
    health: true,
    coinDensity: 0.7,
    trafficDensity: 1.35,
    distanceRate: 0.08,
    nearMiss: 4,
    scoring: "Distance and near misses. Clean driving earns a bonus.",
  },
  coinhunt: {
    id: "coinhunt",
    name: "Coin Hunt",
    tagline: "60 seconds. Grab everything.",
    objective: "Collect as many coins as possible in 60 seconds.",
    timer: 60,
    checkpointEvery: 0,
    checkpointBonus: 0,
    usesRouteLength: false,
    health: false,
    coinDensity: 3.2,
    trafficDensity: 0.7,
    distanceRate: 0.02,
    nearMiss: 1,
    scoring: "Every coin counts — streaks of coins pay extra.",
  },
};

export const STORAGE_KEY = "karachi-drift-save-v1";
/** Save key used before the game was renamed; migrated once on first load. */
export const LEGACY_STORAGE_KEY = "street-rush-save-v1";
