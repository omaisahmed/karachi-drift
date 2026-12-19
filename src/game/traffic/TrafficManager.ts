import { MAX_TRAFFIC } from "@/game/engine/GameConfig";
import { Rng } from "@/game/engine/rng";
import type { LocationDef, TrafficType } from "@/game/engine/types";
import { laneCenter } from "@/data/locations";

export interface TrafficSpec {
  len: number;
  wid: number;
  /** m/s */
  vmin: number;
  vmax: number;
  /** slow, heavy vehicles prefer the kerb-side lanes */
  heavy: boolean;
}

export const TRAFFIC_SPEC: Record<TrafficType, TrafficSpec> = {
  hatch: { len: 3.7, wid: 1.7, vmin: 17, vmax: 27, heavy: false },
  sedan: { len: 4.6, wid: 1.85, vmin: 18, vmax: 29, heavy: false },
  van: { len: 5.0, wid: 1.95, vmin: 14, vmax: 22, heavy: false },
  rickshaw: { len: 2.8, wid: 1.5, vmin: 9, vmax: 14, heavy: true },
  chingchi: { len: 3.9, wid: 1.85, vmin: 8, vmax: 12, heavy: true },
  bus: { len: 10.5, wid: 2.6, vmin: 11, vmax: 17, heavy: true },
  truck: { len: 8.7, wid: 2.55, vmin: 10, vmax: 16, heavy: true },
  bike: { len: 2.3, wid: 0.8, vmin: 16, vmax: 26, heavy: false },
};

export const TRAFFIC_TYPES = Object.keys(TRAFFIC_SPEC) as TrafficType[];

/** Paint colours (multiplied onto the white body of each model). */
export const TRAFFIC_PALETTE: Record<TrafficType, Array<[number, number, number]>> = {
  hatch: [[0.95, 0.95, 0.95], [0.75, 0.1, 0.1], [0.15, 0.3, 0.7], [0.75, 0.75, 0.78], [0.1, 0.1, 0.12], [0.9, 0.7, 0.1]],
  sedan: [[0.95, 0.95, 0.95], [0.12, 0.12, 0.14], [0.55, 0.57, 0.6], [0.5, 0.1, 0.12], [0.15, 0.35, 0.55]],
  van: [[0.95, 0.95, 0.95], [0.95, 0.95, 0.95], [0.85, 0.82, 0.7], [0.2, 0.45, 0.8]],
  rickshaw: [[0.1, 0.6, 0.25], [0.95, 0.78, 0.1], [0.9, 0.2, 0.15], [0.2, 0.5, 0.9]],
  chingchi: [[0.95, 0.35, 0.15], [0.1, 0.6, 0.55], [0.85, 0.15, 0.5], [0.9, 0.75, 0.1], [0.2, 0.4, 0.85]],
  bus: [[0.9, 0.15, 0.12], [0.1, 0.55, 0.3], [0.15, 0.35, 0.8], [0.95, 0.55, 0.1], [0.6, 0.2, 0.7], [0.95, 0.85, 0.2]],
  truck: [[0.1, 0.5, 0.35], [0.85, 0.2, 0.15], [0.15, 0.4, 0.8], [0.95, 0.65, 0.1]],
  bike: [[0.85, 0.15, 0.15], [0.1, 0.1, 0.12], [0.15, 0.4, 0.8], [0.9, 0.5, 0.1]],
};

export interface TrafficCar {
  id: number;
  active: boolean;
  type: TrafficType;
  s: number;
  lat: number;
  v: number;
  targetV: number;
  lane: number;
  targetLane: number;
  changing: boolean;
  changeFrom: number;
  changeT: number;
  changeCd: number;
  blockedT: number;
  len: number;
  wid: number;
  color: number;
  brake: boolean;
  /** collision spin-out state */
  hit: number;
  latV: number;
  spin: number;
  spinV: number;
  /** visual heading offset relative to the road (rad) */
  yaw: number;
  nearMissed: boolean;
  touched: boolean;
  /** Karachi driving style: lateral wobble inside the lane, lane-splitting bikes, sudden stops, honking */
  wob: number;
  wobPhase: number;
  wobAmp: number;
  wobFreq: number;
  /** constant sideways offset (lane-splitting bikes ride the line between two lanes) */
  split: number;
  stopT: number;
  stopCd: number;
  honkCd: number;
}

/** Vehicle types that sometimes stop suddenly to pick up or drop off passengers. */
export const STOPPERS: ReadonlySet<TrafficType> = new Set<TrafficType>(["bus", "van", "rickshaw", "chingchi"]);
const WOBBLE: Record<TrafficType, number> = { hatch: 0.12, sedan: 0.08, van: 0.14, rickshaw: 0.5, chingchi: 0.42, bus: 0.18, truck: 0.1, bike: 0.32 };

export class TrafficManager {
  readonly cars: TrafficCar[] = [];
  private rng: Rng;
  private weights: Array<[TrafficType, number]>;
  private totalWeight: number;
  private nextId = 1;
  /** number of cars wanted at once */
  target = 0;
  /** called when a traffic vehicle honks near the player */
  onHonk: ((type: TrafficType, dist: number) => void) | null = null;

  constructor(readonly loc: LocationDef, seed: number) {
    this.rng = new Rng(seed);
    this.weights = TRAFFIC_TYPES.map((t) => [t, loc.traffic[t]] as [TrafficType, number]);
    this.totalWeight = this.weights.reduce((a, w) => a + w[1], 0);
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      this.cars.push({
        id: 0, active: false, type: "hatch", s: 0, lat: 0, v: 0, targetV: 0, lane: 0, targetLane: 0,
        changing: false, changeFrom: 0, changeT: 0, changeCd: 0, blockedT: 0, len: 4, wid: 1.8, color: 0,
        brake: false, hit: 0, latV: 0, spin: 0, spinV: 0, yaw: 0, nearMissed: false, touched: false,
        wob: 0, wobPhase: 0, wobAmp: 0, wobFreq: 1, split: 0, stopT: 0, stopCd: 0, honkCd: 0,
      });
    }
  }

  get activeCount() {
    let n = 0;
    for (const c of this.cars) if (c.active) n++;
    return n;
  }

  private pickType(): TrafficType {
    let t = this.rng.f() * this.totalWeight;
    for (const [type, w] of this.weights) {
      t -= w;
      if (t <= 0) return type;
    }
    return "hatch";
  }

  private laneFree(lane: number, s: number, len: number): boolean {
    const lat = laneCenter(this.loc, lane);
    for (const o of this.cars) {
      if (!o.active) continue;
      if (Math.abs(o.lat - lat) > 2.2 && !(o.changing && Math.abs(laneCenter(this.loc, o.targetLane) - lat) < 2.2)) continue;
      if (Math.abs(o.s - s) < (o.len + len) / 2 + 12) return false;
    }
    return true;
  }

  /** Try to place one car at distance s. Returns true on success. */
  spawn(s: number, avoidPlayerS?: number): boolean {
    const slot = this.cars.find((c) => !c.active);
    if (!slot) return false;
    const type = this.pickType();
    const spec = TRAFFIC_SPEC[type];
    const lanes = this.loc.road.lanes;
    // heavy vehicles use the kerb-side (right) lanes, fast ones the left
    const order: number[] = [];
    for (let i = 0; i < lanes; i++) order.push(i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const lane = order.find((l) => {
      if (spec.heavy && lanes >= 3 && l < Math.floor(lanes / 3)) return false;
      if (avoidPlayerS !== undefined && Math.abs(s - avoidPlayerS) < 40) return false;
      return this.laneFree(l, s, spec.len);
    });
    if (lane === undefined) return false;
    const palette = TRAFFIC_PALETTE[type];
    const laneFactor = 0.85 + (1 - lane / Math.max(1, lanes - 1)) * 0.3;
    slot.id = this.nextId++;
    slot.active = true;
    slot.type = type;
    slot.len = spec.len;
    slot.wid = spec.wid;
    slot.s = s;
    slot.lane = lane;
    slot.targetLane = lane;
    slot.lat = laneCenter(this.loc, lane);
    slot.changing = false;
    slot.changeT = 0;
    slot.changeCd = this.rng.range(1, 5);
    slot.blockedT = 0;
    slot.targetV = this.rng.range(spec.vmin, spec.vmax) * this.loc.trafficSpeed * laneFactor;
    slot.v = slot.targetV;
    slot.color = this.rng.int(0, palette.length - 1);
    slot.brake = false;
    slot.hit = 0;
    slot.latV = 0;
    slot.spin = 0;
    slot.spinV = 0;
    slot.yaw = 0;
    slot.nearMissed = false;
    slot.touched = false;
    slot.wob = 0;
    slot.wobPhase = this.rng.range(0, 6.28);
    slot.wobAmp = WOBBLE[type] * this.rng.range(0.4, 1.4);
    slot.wobFreq = this.rng.range(0.6, 1.5);
    slot.split = 0;
    if (type === "bike" && lanes >= 2 && this.rng.chance(0.5)) {
      const w = this.loc.road.laneWidth;
      // ride the line between this lane and a neighbour (never off the road)
      const dir = lane === 0 ? 1 : lane === lanes - 1 ? -1 : this.rng.chance(0.5) ? 1 : -1;
      slot.split = dir * w * 0.5;
      slot.wobAmp = Math.min(slot.wobAmp, 0.12);
    }
    slot.stopT = 0;
    slot.stopCd = STOPPERS.has(type) ? this.rng.range(6, 18) : 1e9;
    slot.honkCd = this.rng.range(1, 6);
    return true;
  }

  /** Fill the road at the start of a run. */
  prefill(fromS: number, toS: number, count: number) {
    for (let i = 0; i < count * 3 && this.activeCount < count; i++) {
      this.spawn(this.rng.range(fromS, toS));
    }
  }

  /** Keep the population topped up with cars ahead of the player; recycle those left behind. */
  maintain(playerS: number, aheadMin: number, aheadMax: number) {
    for (const c of this.cars) {
      if (!c.active) continue;
      if (c.s < playerS - 70 || c.s > playerS + aheadMax + 140) c.active = false;
    }
    if (this.activeCount < this.target) {
      this.spawn(playerS + this.rng.range(aheadMin, aheadMax));
    }
  }

  clear() {
    for (const c of this.cars) c.active = false;
  }
}
