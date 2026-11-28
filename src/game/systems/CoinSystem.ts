import { MAX_COINS } from "@/game/engine/GameConfig";
import { Rng } from "@/game/engine/rng";
import type { LocationDef } from "@/game/engine/types";
import { laneCenter } from "@/data/locations";

export interface Coin {
  active: boolean;
  s: number;
  lat: number;
  y: number;
  phase: number;
}

export class CoinSystem {
  readonly coins: Coin[] = [];
  private nextS: number;
  private rng: Rng;
  /** stop spawning beyond this distance (time-trial finish), Infinity otherwise */
  limit = Infinity;

  constructor(readonly loc: LocationDef, seed: number, startS: number, readonly density: number) {
    this.rng = new Rng(seed);
    this.nextS = startS + 70;
    for (let i = 0; i < MAX_COINS; i++) this.coins.push({ active: false, s: 0, lat: 0, y: 1, phase: 0 });
  }

  private add(s: number, lat: number): boolean {
    if (s > this.limit) return false;
    const c = this.coins.find((k) => !k.active);
    if (!c) return false;
    c.active = true;
    c.s = s;
    c.lat = lat;
    c.y = 1.05;
    c.phase = this.rng.range(0, Math.PI * 2);
    return true;
  }

  private pattern() {
    const r = this.rng;
    const lanes = this.loc.road.lanes;
    const lane = r.int(0, lanes - 1);
    const kind = r.f();
    const s0 = this.nextS;
    let length = 0;

    if (kind < 0.42) {
      // straight line in one lane
      const n = r.int(6, 12);
      const lat = laneCenter(this.loc, lane);
      for (let i = 0; i < n; i++) this.add(s0 + i * 6.5, lat);
      length = n * 6.5;
    } else if (kind < 0.68) {
      // weave across lanes
      const n = r.int(8, 14);
      const a = laneCenter(this.loc, 0) + 0.5;
      const b = laneCenter(this.loc, lanes - 1) - 0.5;
      const mid = (a + b) / 2;
      const amp = (b - a) / 2 * r.range(0.45, 0.9);
      const ph = r.range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) this.add(s0 + i * 6, mid + Math.sin(ph + i * 0.7) * amp);
      length = n * 6;
    } else if (kind < 0.86) {
      // diagonal sweep
      const n = r.int(6, 10);
      const dir = r.sign();
      const from = laneCenter(this.loc, dir > 0 ? 0 : lanes - 1);
      const to = laneCenter(this.loc, dir > 0 ? lanes - 1 : 0);
      for (let i = 0; i < n; i++) this.add(s0 + i * 6.5, from + ((to - from) * i) / (n - 1));
      length = n * 6.5;
    } else {
      // wide block across two adjacent lanes
      const l2 = Math.min(lanes - 1, lane + 1);
      const rows = r.int(3, 5);
      for (let i = 0; i < rows; i++) {
        this.add(s0 + i * 6, laneCenter(this.loc, lane));
        this.add(s0 + i * 6, laneCenter(this.loc, l2));
      }
      length = rows * 6;
    }
    const gap = r.range(55, 120) / Math.max(0.3, this.density);
    this.nextS = s0 + length + gap;
  }

  update(playerS: number) {
    for (const c of this.coins) if (c.active && c.s < playerS - 40) c.active = false;
    let guard = 0;
    while (this.nextS < playerS + 380 && this.nextS < this.limit && guard++ < 4) this.pattern();
  }

  /** Swept pickup test. Returns indices collected this frame. */
  collect(prevS: number, curS: number, lat: number, halfWid: number, out: Coin[]): number {
    out.length = 0;
    const lo = Math.min(prevS, curS) - 1.6;
    const hi = Math.max(prevS, curS) + 1.6;
    const reach = halfWid + 1.15;
    for (const c of this.coins) {
      if (!c.active) continue;
      if (c.s < lo || c.s > hi) continue;
      if (Math.abs(c.lat - lat) > reach) continue;
      c.active = false;
      out.push(c);
    }
    return out.length;
  }

  reset(startS: number) {
    for (const c of this.coins) c.active = false;
    this.nextS = startS + 70;
  }
}
