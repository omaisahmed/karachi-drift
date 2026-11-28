import type { TrafficCar } from "@/game/traffic/TrafficManager";
import type { PlayerState } from "./PhysicsSystem";
import type { VehicleParams } from "@/game/vehicles/VehicleData";

export interface CollisionEvents {
  /** strongest impact speed (m/s) this frame, 0 if none */
  impact: number;
  /** car that was hit */
  hitCar: TrafficCar | null;
  /** worldspace-ish location of the hit (road space) */
  hitS: number;
  hitLat: number;
  nearMisses: number;
  nearMissCar: TrafficCar | null;
}

export function createCollisionEvents(): CollisionEvents {
  return { impact: 0, hitCar: null, hitS: 0, hitLat: 0, nearMisses: 0, nearMissCar: null };
}

/**
 * Player vs traffic, resolved in road space with a rotated-footprint AABB.
 * Rear-end hits transfer momentum, side hits push both vehicles apart.
 */
export function collidePlayerTraffic(
  p: PlayerState,
  prm: VehicleParams,
  cars: TrafficCar[],
  ev: CollisionEvents,
) {
  ev.impact = 0;
  ev.hitCar = null;
  ev.nearMisses = 0;
  ev.nearMissCar = null;

  // footprint grows a little while the car is pointing across the road
  const sp = Math.abs(Math.sin(p.psi));
  const effW = prm.halfWid + prm.halfLen * sp * 0.55;
  const effL = prm.halfLen - prm.halfLen * sp * 0.25;

  for (const c of cars) {
    if (!c.active || c.hit > 0) continue;
    const ds = c.s - p.s;
    const dl = c.lat - p.lat;
    const needS = c.len / 2 + effL;
    const needL = c.wid / 2 + effW;
    const adsS = Math.abs(ds);
    const adsL = Math.abs(dl);

    if (adsS < needS && adsL < needL) {
      const overS = needS - adsS;
      const overL = needL - adsL;
      const pv = p.v * Math.cos(p.phi);
      const lateralSide = overL / needL < overS / needS * 1.1;
      c.touched = true;

      if (!lateralSide) {
        // longitudinal contact
        if (ds > 0) {
          const rel = Math.max(0, pv - c.v);
          p.s -= overS + 0.02;
          p.v = c.v + (pv - c.v) * 0.12;
          c.v += rel * 0.55;
          if (rel > ev.impact) {
            ev.impact = rel;
            ev.hitCar = c;
          }
          c.latV = Math.sign(dl || 1) * Math.min(5, rel * 0.2);
          c.spinV = Math.sign(dl || 1) * Math.min(2.2, rel * 0.1);
          if (rel > 3) c.hit = 0.9;
        } else {
          // traffic ran into the back of the player
          const rel = Math.max(0, c.v - pv);
          p.s += overS + 0.02;
          p.v += rel * 0.4;
          c.v = Math.max(2, c.v - rel * 0.5);
          if (rel > ev.impact) {
            ev.impact = rel;
            ev.hitCar = c;
          }
        }
      } else {
        // side contact: push both away from each other
        const dir = Math.sign(dl || (c.lat >= p.lat ? 1 : -1));
        p.lat -= dir * (overL * 0.62 + 0.01);
        c.lat += dir * overL * 0.38;
        const rel = Math.abs(p.v * Math.sin(p.phi) - c.latV) + Math.abs(pv - c.v) * 0.25;
        p.phi -= dir * 0.05;
        p.psi -= dir * 0.1;
        p.v *= 1 - Math.min(0.3, 0.06 + rel * 0.01);
        c.latV = dir * Math.min(4, 1 + rel * 0.3);
        c.spinV = dir * Math.min(1.6, rel * 0.1);
        if (rel > 2) c.hit = 0.7;
        if (rel > ev.impact) {
          ev.impact = rel;
          ev.hitCar = c;
        }
      }
      ev.hitS = (p.s + c.s) / 2;
      ev.hitLat = (p.lat + c.lat) / 2;
      continue;
    }

    // ---- near miss: pass close alongside a car at speed without touching it ----------
    if (!c.nearMissed && !c.touched && adsS < c.len / 2 + prm.halfLen + 0.5 && p.v > 24) {
      const gap = adsL - (c.wid / 2 + prm.halfWid);
      if (gap > 0 && gap < 1.15) {
        c.nearMissed = true;
        ev.nearMisses++;
        ev.nearMissCar = c;
      }
    }
  }
}
