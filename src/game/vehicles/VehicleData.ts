import type { VehicleSpec } from "@/game/engine/types";
import { MS_TO_KMH } from "@/game/engine/GameConfig";

export interface VehicleParams {
  vmax: number; // m/s
  accel: number; // m/s^2 at standstill
  handling: number; // 1..10
  nitroDuration: number; // seconds of full tank
  halfLen: number;
  halfWid: number;
  wheelR: number;
  isBike: boolean;
  /** how far the camera sits above the vehicle origin */
  camLift: number;
}

const FOOT: Record<VehicleSpec["model"], { l: number; w: number; r: number }> = {
  sports: { l: 2.15, w: 0.92, r: 0.36 },
  racer: { l: 2.4, w: 1.02, r: 0.38 },
  compact: { l: 1.75, w: 0.82, r: 0.32 },
  sportbike: { l: 1.05, w: 0.38, r: 0.34 },
  standardbike: { l: 1.05, w: 0.38, r: 0.33 },
  streetbike: { l: 1.05, w: 0.38, r: 0.34 },
};

export function vehicleParams(spec: VehicleSpec): VehicleParams {
  const f = FOOT[spec.model];
  const isBike = spec.kind === "bike";
  return {
    vmax: spec.maxSpeed / MS_TO_KMH,
    accel: 4.2 + spec.acceleration * 0.95,
    handling: spec.handling,
    nitroDuration: 3 + spec.nitro * 0.8,
    halfLen: f.l,
    halfWid: f.w,
    wheelR: f.r,
    isBike,
    camLift: isBike ? 0.4 : 0,
  };
}

const GEAR_EDGES = [0, 0.17, 0.32, 0.5, 0.68, 0.84, 1.2];

/** Gear (1..6) and position inside that gear (0..1) from speed ratio. */
export function gearFor(ratio: number): { gear: number; rpm: number } {
  const r = Math.max(0, ratio);
  for (let g = 0; g < 6; g++) {
    if (r < GEAR_EDGES[g + 1]) {
      const lo = GEAR_EDGES[g];
      const hi = GEAR_EDGES[g + 1];
      return { gear: g + 1, rpm: (r - lo) / (hi - lo) };
    }
  }
  return { gear: 6, rpm: 1 };
}
