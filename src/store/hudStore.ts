import { create } from "zustand";

export interface Toast {
  id: number;
  text: string;
  kind: "coin" | "drift" | "info" | "bad" | "good";
}

export interface HudState {
  speed: number; // m/s
  speedRatio: number; // 0..1 of vehicle top speed
  gear: string;
  distance: number;
  routeLength: number; // 0 when not applicable
  timeLeft: number; // seconds, -1 when no timer
  elapsed: number;
  runCoins: number;
  nitro: number; // 0..1
  nitroActive: boolean;
  nitroLocked: boolean;
  drifting: boolean;
  driftScore: number;
  health: number; // 0..100, -1 when not used
  countdown: number; // 3,2,1,0 (GO) or -1 when finished
  boosting: boolean;
  offRoad: boolean;
  toasts: Toast[];
  flash: number; // incremented on collision
  checkpointFlash: number;
  banner: string;
  coinPulse: number;
  set: (p: Partial<HudState>) => void;
  pushToast: (text: string, kind?: Toast["kind"]) => void;
  reset: () => void;
}

const INITIAL = {
  speed: 0,
  speedRatio: 0,
  gear: "N",
  distance: 0,
  routeLength: 0,
  timeLeft: -1,
  elapsed: 0,
  runCoins: 0,
  nitro: 1,
  nitroActive: false,
  nitroLocked: false,
  drifting: false,
  driftScore: 0,
  health: -1,
  countdown: 3,
  boosting: false,
  offRoad: false,
  toasts: [] as Toast[],
  flash: 0,
  checkpointFlash: 0,
  banner: "",
  coinPulse: 0,
};

let toastId = 1;

export const useHudStore = create<HudState>((set) => ({
  ...INITIAL,
  set: (p) => set(p),
  pushToast: (text, kind = "info") =>
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id: toastId++, text, kind }],
    })),
  reset: () => set({ ...INITIAL, toasts: [] }),
}));
