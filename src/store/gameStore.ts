import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DEFAULT_VEHICLE, VEHICLE_BY_ID } from "@/data/vehicles";
import { DEFAULT_LOCATION } from "@/data/locations";
import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "@/game/engine/GameConfig";
import { cloudRemove, cloudSet } from "@/lib/crazy";
import type { GameMode, LocationId, Settings, TimeOfDay } from "@/game/engine/types";

export type Screen = "menu" | "garage" | "playing" | "results";

export interface RunResult {
  mode: GameMode;
  location: LocationId;
  vehicle: string;
  distance: number;
  time: number;
  coinsCollected: number;
  coinReward: number;
  distanceReward: number;
  driftReward: number;
  nearMissReward: number;
  bonus: number;
  bonusLabel: string;
  total: number;
  driftScore: number;
  nearMisses: number;
  maxSpeed: number;
  completed: boolean;
  reason: "finish" | "time" | "quit" | "destroyed";
  newBest: boolean;
}

export interface Progress {
  coins: number;
  unlocked: string[];
  selectedVehicle: string;
  selectedLocation: LocationId;
  timeOfDay: TimeOfDay;
  mode: GameMode;
  bestDistance: Record<string, number>;
  totalDistance: number;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  sfx: true,
  music: true,
  sfxVolume: 0.8,
  musicVolume: 0.5,
  quality: "medium",
  cameraDistance: "mid",
  speedUnit: "kmh",
};

const DEFAULT_PROGRESS: Progress = {
  coins: 250,
  unlocked: [DEFAULT_VEHICLE],
  selectedVehicle: DEFAULT_VEHICLE,
  selectedLocation: DEFAULT_LOCATION,
  timeOfDay: "day",
  mode: "freedrive",
  bestDistance: {},
  totalDistance: 0,
  settings: DEFAULT_SETTINGS,
};

interface GameState extends Progress {
  screen: Screen;
  paused: boolean;
  settingsOpen: boolean;
  runId: number;
  result: RunResult | null;
  hydrated: boolean;

  setScreen: (s: Screen) => void;
  setPaused: (p: boolean) => void;
  setSettingsOpen: (o: boolean) => void;
  selectVehicle: (id: string) => void;
  buyVehicle: (id: string) => boolean;
  setLocation: (id: LocationId) => void;
  setMode: (m: GameMode) => void;
  setTimeOfDay: (t: TimeOfDay) => void;
  updateSettings: (s: Partial<Settings>) => void;
  addCoins: (n: number) => void;
  startRun: () => void;
  finishRun: (r: RunResult) => void;
  resetProgress: () => void;
}

/** One-time carry-over of progress saved under the game's old name. */
function migrateLegacySave() {
  try {
    if (localStorage.getItem(STORAGE_KEY) !== null) return;
    const old = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (old === null) return;
    localStorage.setItem(STORAGE_KEY, old);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // storage unavailable (private mode etc.): start fresh
  }
}
migrateLegacySave();

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_PROGRESS,
      screen: "menu",
      paused: false,
      settingsOpen: false,
      runId: 0,
      result: null,
      hydrated: false,

      setScreen: (screen) => set({ screen, paused: false }),
      setPaused: (paused) => set({ paused }),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),

      selectVehicle: (id) => {
        const s = get();
        if (s.unlocked.includes(id) && VEHICLE_BY_ID[id]) set({ selectedVehicle: id });
      },

      buyVehicle: (id) => {
        const s = get();
        const v = VEHICLE_BY_ID[id];
        if (!v || s.unlocked.includes(id) || s.coins < v.price) return false;
        set({
          coins: s.coins - v.price,
          unlocked: [...s.unlocked, id],
          selectedVehicle: id,
        });
        return true;
      },

      setLocation: (selectedLocation) => set({ selectedLocation }),
      setMode: (mode) => set({ mode }),
      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      addCoins: (n) => set((s) => ({ coins: Math.max(0, s.coins + n) })),

      startRun: () =>
        set((s) => ({ screen: "playing", paused: false, result: null, runId: s.runId + 1 })),

      finishRun: (r) =>
        set((s) => {
          const key = `${r.location}:${r.mode}`;
          const prev = s.bestDistance[key] ?? 0;
          const newBest = r.distance > prev;
          return {
            screen: "results",
            paused: false,
            coins: s.coins + r.total,
            totalDistance: s.totalDistance + r.distance,
            bestDistance: newBest ? { ...s.bestDistance, [key]: r.distance } : s.bestDistance,
            result: { ...r, newBest },
          };
        }),

      resetProgress: () => set({ ...DEFAULT_PROGRESS }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      // localStorage stays the synchronous source; every write is mirrored to the CrazyGames Data Module
      storage: createJSONStorage(() => ({
        getItem: (n: string) => localStorage.getItem(n),
        setItem: (n: string, v: string) => {
          localStorage.setItem(n, v);
          cloudSet(n, v);
        },
        removeItem: (n: string) => {
          localStorage.removeItem(n);
          cloudRemove(n);
        },
      })),
      partialize: (s): Progress => ({
        coins: s.coins,
        unlocked: s.unlocked,
        selectedVehicle: s.selectedVehicle,
        selectedLocation: s.selectedLocation,
        timeOfDay: s.timeOfDay,
        mode: s.mode,
        bestDistance: s.bestDistance,
        totalDistance: s.totalDistance,
        settings: s.settings,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Progress>;
        const unlocked = Array.from(new Set([DEFAULT_VEHICLE, ...(p.unlocked ?? [])])).filter(
          (id) => VEHICLE_BY_ID[id],
        );
        const selected =
          p.selectedVehicle && unlocked.includes(p.selectedVehicle) ? p.selectedVehicle : DEFAULT_VEHICLE;
        return {
          ...current,
          ...p,
          unlocked,
          selectedVehicle: selected,
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          hydrated: true,
        };
      },
      onRehydrateStorage: () => () => {
        useGameStore.setState({ hydrated: true });
      },
    },
  ),
);
