import { clamp, smoothstep } from "@/game/engine/rng";
import { laneCenter } from "@/data/locations";
import { STOPPERS, type TrafficCar, type TrafficManager } from "./TrafficManager";

export interface PlayerProbe {
  s: number;
  lat: number;
  v: number;
  halfWid: number;
  halfLen: number;
  horn: boolean;
}

const LANE_CHANGE_TIME = 1.3;

function laneOf(loc: TrafficManager["loc"], lat: number): number {
  const w = loc.road.laneWidth;
  const half = (loc.road.lanes * w) / 2;
  return clamp(Math.floor((lat + half) / w), 0, loc.road.lanes - 1);
}

/** Is `lane` clear around `car` so it can merge there? */
function canMerge(tm: TrafficManager, car: TrafficCar, lane: number, pl: PlayerProbe): boolean {
  const lat = laneCenter(tm.loc, lane);
  for (const o of tm.cars) {
    if (!o.active || o === car) continue;
    const olat = o.changing ? laneCenter(tm.loc, o.targetLane) : o.lat;
    if (Math.abs(olat - lat) > 2.4 && Math.abs(o.lat - lat) > 2.4) continue;
    const ds = o.s - car.s;
    // need room ahead and enough room behind (more if the car behind is faster)
    const behindRoom = car.len / 2 + o.len / 2 + 6 + Math.max(0, o.v - car.v) * 1.4;
    const aheadRoom = car.len / 2 + o.len / 2 + 9 + Math.max(0, car.v - o.v) * 1.2;
    if (ds < 0 && -ds < behindRoom) return false;
    if (ds >= 0 && ds < aheadRoom) return false;
  }
  // don't cut across the player
  if (Math.abs(pl.lat - lat) < 2.6) {
    const ds = pl.s - car.s;
    if (ds < 0 && -ds < 14 + Math.max(0, pl.v - car.v) * 1.1) return false;
    if (ds >= 0 && ds < 14) return false;
  }
  return true;
}

export function updateTraffic(tm: TrafficManager, pl: PlayerProbe, dt: number, rand: () => number) {
  const cars = tm.cars;
  for (const c of cars) {
    if (!c.active) continue;

    // ---- collision aftermath: free movement + spin, then rejoin a lane --------
    if (c.hit > 0) {
      c.hit -= dt;
      c.lat += c.latV * dt;
      c.latV *= Math.exp(-2.5 * dt);
      c.spin += c.spinV * dt;
      c.spinV *= Math.exp(-1.8 * dt);
      c.v = Math.max(4, c.v - 6 * dt);
      c.s += c.v * dt;
      c.yaw = c.spin;
      c.brake = true;
      if (c.hit <= 0) {
        c.lane = laneOf(tm.loc, c.lat);
        c.targetLane = c.lane;
        c.changing = true;
        c.changeFrom = c.lat;
        c.changeT = 0;
        c.spin = 0;
        c.spinV = 0;
      }
      continue;
    }

    // ---- find the leader in our (target) lane --------------------------------
    const latRef = c.changing ? laneCenter(tm.loc, c.targetLane) : c.lat;
    let leader: TrafficCar | null = null;
    let gap = Infinity;
    for (const o of cars) {
      if (!o.active || o === c) continue;
      const ds = o.s - c.s;
      if (ds <= 0) continue;
      if (o.split !== 0 || c.split !== 0) {
        // lane-splitting bikes weave through gaps: only a vehicle truly in their way counts
        if (o.split !== 0 && c.split === 0) continue;
        if (Math.abs(o.lat - c.lat) > (c.wid + o.wid) / 2 - 0.05) continue;
      } else if (Math.abs(o.lat - latRef) > (c.wid + o.wid) / 2 + 0.35 && Math.abs(o.lat - c.lat) > (c.wid + o.wid) / 2 + 0.35) continue;
      const g = ds - (o.len + c.len) / 2;
      if (g < gap) {
        gap = g;
        leader = o;
      }
    }
    // player ahead in the lane also counts as an obstacle
    const pds = pl.s - c.s;
    if (pds > 0 && Math.abs(pl.lat - latRef) < (c.wid / 2 + pl.halfWid + 0.3)) {
      const g = pds - (c.len / 2 + pl.halfLen);
      if (g < gap) {
        gap = g;
        leader = null;
      }
    }

    // ---- speed control ------------------------------------------------------------
    let desired = c.targetV;
    if (gap < 8 + c.v * 1.1) {
      const lv = leader ? leader.v : Math.max(0, pl.v);
      desired = Math.min(desired, gap < 3 ? lv * 0.4 : lv * 0.95);
      if (gap < 1.5) desired = 0;
    }
    // buses, vans and rickshaws sometimes stop dead for passengers: only well ahead of the player, with brake lights on
    if (c.stopT > 0) {
      c.stopT -= dt;
      desired = Math.min(desired, 1.5);
    } else if (STOPPERS.has(c.type)) {
      c.stopCd -= dt;
      if (c.stopCd <= 0) {
        const ahead = c.s - pl.s;
        if (ahead > 90 && ahead < 220 && !c.changing) {
          c.stopT = 1.2 + rand() * 1.3;
          c.stopCd = 14 + rand() * 16;
        } else c.stopCd = 1;
      }
    }
    const dv = desired - c.v;
    const before = c.v;
    c.v += clamp(dv, -10 * dt, 3.2 * dt);
    c.brake = c.v < before - 0.02 || desired < c.v - 1;

    // ---- lane change decision ---------------------------------------------------------
    c.changeCd -= dt;
    const slowLeader = leader !== null && leader.v < c.targetV - 2 && gap < 22;
    c.blockedT = slowLeader ? c.blockedT + dt : Math.max(0, c.blockedT - dt * 0.5);

    // player pressure: fast car right behind in our lane, or horn within range
    const behind = c.s - pl.s;
    const sameLane = Math.abs(pl.lat - c.lat) < 2.3;
    const pressured =
      sameLane && behind > 2 && behind < 30 && pl.v > c.v + 5 && !c.changing;
    const hornedAt = pl.horn && sameLane && behind > 0 && behind < 42;

    if (!c.changing && c.changeCd <= 0 && (c.blockedT > 1.3 || pressured || hornedAt)) {
      const lanes = tm.loc.road.lanes;
      const cur = laneOf(tm.loc, c.lat);
      // faster cars go left when blocked, everyone moves aside for the player
      const prefer = pressured || hornedAt
        ? (pl.lat > c.lat ? [-1, 1] : [1, -1])
        : c.targetV > 16 ? [-1, 1] : [1, -1];
      for (const d of prefer) {
        const nl = cur + d;
        if (nl < 0 || nl >= lanes) continue;
        if (canMerge(tm, c, nl, pl)) {
          c.targetLane = nl;
          c.changing = true;
          c.changeT = 0;
          c.changeFrom = c.lat;
          c.changeCd = 3 + rand() * 4;
          c.blockedT = 0;
          break;
        }
      }
      if (!c.changing) c.changeCd = 0.6;
    }

    // ---- lateral motion --------------------------------------------------------------------
    const prevLat = c.lat;
    if (c.changing) {
      c.changeT += dt / LANE_CHANGE_TIME;
      const k = smoothstep(clamp(c.changeT, 0, 1));
      const target = laneCenter(tm.loc, c.targetLane);
      c.lat = c.changeFrom + (target - c.changeFrom) * k;
      if (c.changeT >= 1) {
        c.changing = false;
        c.lane = c.targetLane;
        c.lat = target;
      }
    }
    // weaving inside the lane (and riding the line between lanes for some bikes)
    if (c.changing) {
      c.wob = 0;
    } else {
      c.wobPhase += dt * c.wobFreq * (1 + c.v * 0.03);
      const goal = c.split + Math.sin(c.wobPhase) * c.wobAmp;
      const next = c.wob + (goal - c.wob) * Math.min(1, dt * 4);
      c.lat += next - c.wob;
      c.wob = next;
    }

    // honking: nearby traffic honks now and then, more when you push in behind it
    c.honkCd -= dt;
    if (c.honkCd <= 0 && tm.onHonk) {
      const dist = Math.abs(c.s - pl.s);
      if (dist < 45 && Math.abs(c.lat - pl.lat) < 6) {
        tm.onHonk(c.type, dist);
        c.honkCd = (pressured ? 1.5 : 4) + rand() * 7;
      } else c.honkCd = 0.8;
    }

    // heading follows the lateral velocity
    const latV = (c.lat - prevLat) / Math.max(dt, 1e-4);
    const targetYaw = c.changing ? Math.atan2(latV, Math.max(c.v, 3)) : 0;
    c.yaw += (targetYaw - c.yaw) * Math.min(1, dt * 8);

    c.s += c.v * dt;
  }
}
