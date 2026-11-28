import type { LocationDef, TimeOfDay } from "@/game/engine/types";
import type { Mesher } from "@/game/engine/Mesher";
import type { Rng } from "@/game/engine/rng";
import { roadCenterX, roadYaw } from "@/data/locations";

export interface ChunkMeshers {
  road: Mesher;
  plain: Mesher;
  glass: Mesher;
  concrete: Mesher;
  industrial: Mesher;
  signs: Mesher;
}

export interface BuildCtx {
  loc: LocationDef;
  chunk: number;
  s0: number;
  s1: number;
  rng: Rng;
  m: ChunkMeshers;
  tod: TimeOfDay;
  /** half width of the asphalt */
  W: number;
  /** lateral limit for vehicles (asphalt + shoulder) */
  bound: number;
  /** lateral distance from centre to the outer edge of the sidewalk */
  edge: number;
  hasIntersection: boolean;
  hasFlyover: boolean;
  /** s-interval (absolute) kept free of buildings, or null */
  forbidden: [number, number] | null;
}

/** Local frame at a point of the road: lx = lateral (right +), lz = along (backwards +). */
export class Frame {
  cx = 0;
  cz = 0;
  yaw = 0;
  c = 1;
  s = 0;

  set(loc: LocationDef, sCenter: number, lat: number): this {
    this.cx = roadCenterX(loc, sCenter) + lat;
    this.cz = -sCenter;
    this.yaw = roadYaw(loc, sCenter);
    this.c = Math.cos(this.yaw);
    this.s = Math.sin(this.yaw);
    return this;
  }

  x(lx: number, lz: number): number {
    return this.cx + lx * this.c + lz * this.s;
  }

  z(lx: number, lz: number): number {
    return this.cz - lx * this.s + lz * this.c;
  }
}

export const SIDEWALK_Y = 0.15;

export function barrierThickness(has: boolean): number {
  return has ? 0.55 : 0.25;
}

/** Lateral distance from road centre to the outer sidewalk edge on a given side. */
export function sideEdge(loc: LocationDef, side: -1 | 1): number {
  const W = (loc.road.lanes * loc.road.laneWidth) / 2;
  const has = side < 0 ? loc.road.barrierLeft : loc.road.barrierRight;
  return W + loc.road.shoulder + barrierThickness(has) + loc.road.sidewalk;
}

export function roadMetrics(loc: LocationDef) {
  const W = (loc.road.lanes * loc.road.laneWidth) / 2;
  const bound = W + loc.road.shoulder;
  const edge = Math.max(sideEdge(loc, -1), sideEdge(loc, 1));
  return { W, bound, edge };
}
