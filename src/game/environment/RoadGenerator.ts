import { roadCenterX, hasWater } from "@/data/locations";
import { CHUNK_SLICES } from "@/game/engine/GameConfig";
import { hexToRgb, mix, shade } from "@/game/engine/rng";
import { SIDEWALK_Y, barrierThickness, sideEdge, type BuildCtx } from "./EnvironmentTypes";

const GRAVEL: [number, number, number] = [0.52, 0.49, 0.44];
const FAR = 420;

/**
 * Writes the ground, road surface, markings, shoulders, barriers, sidewalks,
 * zebra crossings and (optionally) a cross street for one chunk.
 */
export function buildRoad(ctx: BuildCtx) {
  const { loc, s0, m } = ctx;
  const road = m.road;
  const R = loc.road;
  const W = ctx.W;
  const bound = ctx.bound;
  const water = hasWater(loc.id);
  const len = (ctx.s1 - ctx.s0) / CHUNK_SLICES;

  const bL = barrierThickness(R.barrierLeft);
  const bR = barrierThickness(R.barrierRight);
  const edgeL = sideEdge(loc, -1);
  const edgeR = sideEdge(loc, 1);

  const waterNear = hexToRgb(loc.sky[ctx.tod].water[0]);
  const waterFar = hexToRgb(loc.sky[ctx.tod].water[1]);

  const rib = (
    sA: number, sB: number, l1: number, l2: number, y: number,
    c: readonly [number, number, number], k = 1,
  ) => {
    const xa = roadCenterX(loc, sA);
    const xb = roadCenterX(loc, sB);
    road.quad(
      xa + l1, y, -sA, xa + l2, y, -sA,
      xb + l2, y, -sB, xb + l1, y, -sB,
      c[0] * k, c[1] * k, c[2] * k,
    );
  };

  const face = (
    sA: number, sB: number, lat: number, y0: number, y1: number,
    c: readonly [number, number, number], k0 = 0.8, k1 = 1,
  ) => {
    const xa = roadCenterX(loc, sA) + lat;
    const xb = roadCenterX(loc, sB) + lat;
    road.quad(xa, y0, -sA, xb, y0, -sB, xb, y1, -sB, xa, y1, -sA, c[0], c[1], c[2], k0, k1);
  };

  const interStart = s0 + len * 3;
  const interEnd = s0 + len * 7;

  for (let j = 0; j < CHUNK_SLICES; j++) {
    const sA = s0 + j * len;
    const sB = sA + len;
    const alt = (j + ctx.chunk) & 1;
    const k = alt ? 1 : 0.94;
    const inter = ctx.hasIntersection && sA >= interStart - 0.01 && sB <= interEnd + 0.01;

    // ---- ground left / right ------------------------------------------------
    rib(sA, sB, -FAR, -edgeL, -0.06, loc.groundLeft, k);
    if (water === "right") {
      const sand = loc.id === "clifton";
      if (sand) {
        rib(sA, sB, edgeR, edgeR + 26, -0.06, loc.groundRight, k);
        rib(sA, sB, edgeR + 26, edgeR + 29, -0.5, [0.95, 0.97, 0.98], 1);
        rib(sA, sB, edgeR + 29, edgeR + 90, -0.9, waterNear, 1);
        rib(sA, sB, edgeR + 90, edgeR + 200, -0.9, mix(waterNear, waterFar, 0.55), 1);
        rib(sA, sB, edgeR + 200, FAR + 200, -0.9, waterFar, 1);
      } else {
        // harbour: concrete quay then deep water
        rib(sA, sB, edgeR, edgeR + 34, -0.06, loc.groundRight, k);
        face(sA, sB, edgeR + 34, -2.4, -0.06, [0.4, 0.4, 0.42], 0.7, 1);
        rib(sA, sB, edgeR + 34, edgeR + 120, -2.4, waterNear, 1);
        rib(sA, sB, edgeR + 120, FAR + 200, -2.4, waterFar, 1);
      }
    } else {
      rib(sA, sB, edgeR, FAR, -0.06, loc.groundRight, k);
    }

    // ---- asphalt + shoulder -------------------------------------------------
    const asphaltK = alt ? 1 : 0.965;
    rib(sA, sB, -W, W, 0, R.asphalt, asphaltK);
    rib(sA, sB, -bound, -W, 0.004, GRAVEL, k);
    rib(sA, sB, W, bound, 0.004, GRAVEL, k);

    // ---- cross street at intersections -------------------------------------
    if (inter) {
      const ca = R.asphalt;
      rib(sA, sB, -160, -W, 0.03, ca, asphaltK);
      rib(sA, sB, W, 160, 0.03, ca, asphaltK);
      // cross-street centre dashes (run along lateral direction)
      if (j === 4 || j === 5) {
        const sm = sA + len * 0.5;
        for (let side = -1; side <= 1; side += 2) {
          for (let d = bound + 6; d < 150; d += 8) {
            rib(sm - 0.08, sm + 0.08, side * d, side * (d + 3.5), 0.045, R.marking);
          }
        }
      }
    } else {
      // ---- sidewalks, curbs and barriers -----------------------------------
      // left
      if (R.barrierLeft) {
        const bc = alt ? R.barrierA : R.barrierB;
        rib(sA, sB, -bound - bL, -bound, 0.9, bc);
        face(sA, sB, -bound, 0, 0.9, bc, 0.75, 1);
        face(sA, sB, -bound - bL, 0, 0.9, bc, 0.75, 1);
      } else {
        face(sA, sB, -bound, 0, SIDEWALK_Y + 0.02, R.sidewalkColor, 0.7, 0.9);
      }
      rib(sA, sB, -edgeL, -bound - bL, SIDEWALK_Y, R.sidewalkColor, alt ? 1 : 0.92);
      // right
      if (R.barrierRight) {
        const bc = alt ? R.barrierA : R.barrierB;
        if (water === "right" && loc.id === "clifton") {
          // sea wall: lower, wider, pale stone
          rib(sA, sB, bound, bound + bR + 0.2, 0.75, [0.88, 0.86, 0.8]);
          face(sA, sB, bound, 0, 0.75, bc, 0.75, 1);
          face(sA, sB, bound + bR + 0.2, 0, 0.75, [0.8, 0.77, 0.7], 0.7, 1);
        } else {
          rib(sA, sB, bound, bound + bR, 0.9, bc);
          face(sA, sB, bound, 0, 0.9, bc, 0.75, 1);
          face(sA, sB, bound + bR, 0, 0.9, bc, 0.75, 1);
        }
      } else {
        face(sA, sB, bound, 0, SIDEWALK_Y + 0.02, R.sidewalkColor, 0.7, 0.9);
      }
      rib(sA, sB, bound + bR, edgeR, SIDEWALK_Y, R.sidewalkColor, alt ? 1 : 0.92);
    }

    // ---- lane markings ------------------------------------------------------
    const dash = (j & 1) === 0;
    for (let i = 1; i < R.lanes; i++) {
      const lat = -W + i * R.laneWidth;
      if (dash) rib(sA + 0.4, sA + 0.4 + len * 0.75, lat - 0.08, lat + 0.08, 0.012, R.marking);
    }
    // edge lines
    rib(sA, sB, -W + 0.18, -W + 0.34, 0.012, R.edgeLine);
    rib(sA, sB, W - 0.34, W - 0.18, 0.012, R.marking);

    // ---- zebra crossings + stop lines at intersections -----------------------
    if (ctx.hasIntersection && (j === 2 || j === 7)) {
      const za = sA + 0.3;
      const zb = za + len * 0.65;
      const stripes = Math.floor((2 * W - 1) / 1.1);
      const startLat = -W + 0.5;
      for (let i = 0; i < stripes; i++) {
        const l = startLat + i * 1.1;
        rib(za, zb, l, l + 0.55, 0.02, R.marking);
      }
    }
    if (ctx.hasIntersection && j === 1) {
      rib(sA + len * 0.55, sA + len * 0.85, -W, W, 0.02, R.marking);
    }
  }
}

/** Faint road-surface colour used by props to blend (exported for mini-map). */
export function roadColor(ctx: BuildCtx) {
  return shade(ctx.loc.road.asphalt, 1);
}
