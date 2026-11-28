import type { Mesher } from "@/game/engine/Mesher";
import { hexToRgb } from "@/game/engine/rng";
import { roadYaw } from "@/data/locations";
import {
  Frame,
  SIDEWALK_Y,
  barrierThickness,
  sideEdge,
  type BuildCtx,
} from "./EnvironmentTypes";
import { SIGN_BILLBOARD, SIGN_DIRECTION, SIGN_SHOP, signUV } from "./textures";

export const PASTELS = ["#f4ead2", "#f2d6b3", "#e9c9c0", "#d6e6d2", "#cfe0ee", "#efe2a8", "#e8d0e2", "#f7f1e6"].map(hexToRgb);
export const EARTH = ["#d9b98a", "#c9a27a", "#e4cfa9", "#bf8f6a", "#d8c0a0", "#c7b08f"].map(hexToRgb);
export const BRIGHTS = ["#e63946", "#ffb703", "#2a9d8f", "#3a86ff", "#ff7b00", "#8338ec", "#06d6a0", "#ef476f"].map(hexToRgb);
export const GLASS_TINTS = ["#a9c9e6", "#8fb8c9", "#b7c6d4", "#9dd0d6", "#c8d6e2", "#d3c4a4", "#9bb4d8"].map(hexToRgb);
export const INDUSTRIAL = ["#dfe3e6", "#c9d3da", "#e8dfc9", "#b9c6cf", "#d6e0d4"].map(hexToRgb);
export const CONTAINER = ["#c1272d", "#1f5fa8", "#e07b1a", "#2f8f5b", "#d8d8d2", "#d6b312", "#6b3fa0", "#3a3f46"].map(hexToRgb);

const STEEL: [number, number, number] = [0.36, 0.38, 0.42];
const TRUNK: [number, number, number] = [0.42, 0.3, 0.2];

const frame = new Frame();
const frame2 = new Frame();

type RGB = readonly [number, number, number];

/** Box placed in a road-aligned frame. */
export function fbox(
  m: Mesher, f: Frame,
  lx: number, lz: number, by: number,
  w: number, h: number, d: number,
  c: RGB, roofC?: RGB,
) {
  m.box(f.x(lx, lz), by, f.z(lx, lz), w, h, d, f.yaw, c[0], c[1], c[2], null, 3.4, roofC);
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------

/** Sign on a facade plane (reads left to right as seen from the road). Args: base height y, then height h and width w. */
export function wallSign(
  ctx: BuildCtx, side: -1 | 1, s: number, lat: number, y: number, h: number, w: number, idx: number,
) {
  const f = frame.set(ctx.loc, s, lat);
  const [u0, v0, u1, v1] = signUV(idx);
  const a = side > 0 ? -w / 2 : w / 2;
  const b = -a;
  ctx.m.signs.quadAtlas(
    f.x(0, a), y, f.z(0, a),
    f.x(0, b), y, f.z(0, b),
    f.x(0, b), y + h, f.z(0, b),
    f.x(0, a), y + h, f.z(0, a),
    1, 1, 1, u0, v0, u1, v1,
  );
}

/** Sign facing oncoming drivers (perpendicular to the road). */
export function faceSign(
  ctx: BuildCtx, s: number, lat: number, y: number, w: number, h: number, idx: number,
) {
  const f = frame.set(ctx.loc, s, lat);
  const [u0, v0, u1, v1] = signUV(idx);
  ctx.m.signs.quadAtlas(
    f.x(-w / 2, 0), y, f.z(-w / 2, 0),
    f.x(w / 2, 0), y, f.z(w / 2, 0),
    f.x(w / 2, 0), y + h, f.z(w / 2, 0),
    f.x(-w / 2, 0), y + h, f.z(-w / 2, 0),
    1, 1, 1, u0, v0, u1, v1,
  );
}

export function billboard(ctx: BuildCtx, side: -1 | 1, s: number) {
  const lat = side * (ctx.edge + 3.2);
  const f = frame2.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const idx = ctx.rng.pick(SIGN_BILLBOARD);
  const h0 = 5.5;
  fbox(m, f, -4.5, 0, SIDEWALK_Y, 0.35, h0, 0.35, STEEL);
  fbox(m, f, 4.5, 0, SIDEWALK_Y, 0.35, h0, 0.35, STEEL);
  fbox(m, f, 0, 0, SIDEWALK_Y + h0 - 0.2, 10.4, 5.6, 0.3, [0.2, 0.2, 0.22]);
  faceSign(ctx, s + 0.2, lat, SIDEWALK_Y + h0, 10, 5, idx);
}

/** Overhead green direction gantry spanning the road. */
export function directionGantry(ctx: BuildCtx, s: number) {
  const f = frame2.set(ctx.loc, s, 0);
  const m = ctx.m.plain;
  const span = ctx.bound + barrierThickness(true) + 0.4;
  const hPost = 7.6;
  fbox(m, f, -span, 0, 0, 0.45, hPost, 0.45, STEEL);
  fbox(m, f, span, 0, 0, 0.45, hPost, 0.45, STEEL);
  fbox(m, f, 0, 0, hPost - 0.35, span * 2 + 0.5, 0.35, 0.35, STEEL);
  const boards = 2;
  const bw = Math.min(8.2, (span * 2 - 2) / boards);
  for (let i = 0; i < boards; i++) {
    const lat = (i - (boards - 1) / 2) * (bw + 0.6);
    const idx = ctx.rng.pick(SIGN_DIRECTION);
    fbox(m, f, lat, -0.2, hPost - 2.7, bw + 0.2, 2.2, 0.2, [0.07, 0.3, 0.17]);
    faceSign(ctx, s + 0.1, lat, hPost - 2.6, bw, 2, idx);
  }
}

// ---------------------------------------------------------------------------
// Lighting / traffic furniture
// ---------------------------------------------------------------------------

export function streetLight(ctx: BuildCtx, side: -1 | 1, s: number, latPos: number, height = 8.6) {
  const f = frame.set(ctx.loc, s, side * latPos);
  const m = ctx.m.plain;
  m.cyl(f.cx, SIDEWALK_Y, f.cz, 0.15, 0.09, height, 5, STEEL[0], STEEL[1], STEEL[2]);
  fbox(m, f, -side * 1.7, 0, SIDEWALK_Y + height - 0.25, 3.4, 0.14, 0.14, STEEL);
  fbox(m, f, -side * 3.2, 0, SIDEWALK_Y + height - 0.4, 1.0, 0.2, 0.45, [1, 0.94, 0.7], [1, 0.97, 0.8]);
}

export function trafficLights(ctx: BuildCtx, s: number) {
  const m = ctx.m.plain;
  for (const side of [-1, 1] as const) {
    const lat = side * (ctx.bound + barrierThickness(true) + 0.9);
    const f = frame.set(ctx.loc, s, lat);
    m.cyl(f.cx, SIDEWALK_Y, f.cz, 0.14, 0.11, 5.2, 5, STEEL[0], STEEL[1], STEEL[2]);
    fbox(m, f, -side * 2.2, 0, SIDEWALK_Y + 5.0, 4.4, 0.14, 0.14, STEEL);
    for (const off of [2.0, 4.1]) {
      const lx = -side * off;
      fbox(m, f, lx, 0, SIDEWALK_Y + 3.9, 0.5, 1.4, 0.5, [0.08, 0.08, 0.09]);
      // red, amber, green lenses facing the driver (+lz)
      fbox(m, f, lx, 0.27, SIDEWALK_Y + 4.95, 0.3, 0.3, 0.06, [0.35, 0.05, 0.05]);
      fbox(m, f, lx, 0.27, SIDEWALK_Y + 4.55, 0.3, 0.3, 0.06, [0.4, 0.3, 0.05]);
      fbox(m, f, lx, 0.27, SIDEWALK_Y + 4.15, 0.3, 0.3, 0.06, [0.15, 1, 0.35]);
    }
  }
}

// ---------------------------------------------------------------------------
// Vegetation
// ---------------------------------------------------------------------------

const GREENS = ["#3f8f3c", "#4ea044", "#2f7a38", "#5aa84b", "#6fb552"].map(hexToRgb);

export function leafyTree(ctx: BuildCtx, s: number, lat: number, scale = 1, y = SIDEWALK_Y) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const g = ctx.rng.pick(GREENS);
  m.cyl(f.cx, y, f.cz, 0.2 * scale, 0.14 * scale, 2.6 * scale, 5, TRUNK[0], TRUNK[1], TRUNK[2]);
  m.dome(f.cx, y + 2.2 * scale, f.cz, 2.3 * scale, 2.1 * scale, 2.3 * scale, 7, 3, g[0], g[1], g[2]);
  m.dome(f.cx + 0.6 * scale, y + 3.6 * scale, f.cz - 0.3 * scale, 1.5 * scale, 1.4 * scale, 1.5 * scale, 6, 2, g[0] * 1.08, g[1] * 1.08, g[2] * 1.05);
}

export function palmTree(ctx: BuildCtx, s: number, lat: number, scale = 1, y = SIDEWALK_Y) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const h = ctx.rng.range(5.5, 8) * scale;
  m.cyl(f.cx, y, f.cz, 0.28 * scale, 0.17 * scale, h, 6, 0.55, 0.42, 0.28, 0.75, 1);
  const top = y + h;
  const fronds = 7;
  const phase = ctx.rng.range(0, Math.PI);
  for (let i = 0; i < fronds; i++) {
    const a = phase + (i / fronds) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const len = 3.1 * scale;
    const tipX = f.cx + ca * len;
    const tipZ = f.cz + sa * len;
    const midX = f.cx + ca * len * 0.5;
    const midZ = f.cz + sa * len * 0.5;
    const px = -sa * 0.65 * scale;
    const pz = ca * 0.65 * scale;
    const tone = 0.92 + (i % 3) * 0.08;
    m.tri(f.cx, top, f.cz, midX + px, top + 0.55 * scale, midZ + pz, tipX, top - 1.15 * scale, tipZ, 0.2 * tone, 0.55 * tone, 0.22 * tone);
    m.tri(f.cx, top, f.cz, tipX, top - 1.15 * scale, tipZ, midX - px, top + 0.55 * scale, midZ - pz, 0.18 * tone, 0.5 * tone, 0.2 * tone);
  }
  // coconut cluster
  m.dome(f.cx, top - 0.35, f.cz, 0.35, 0.35, 0.35, 5, 2, 0.35, 0.28, 0.16);
}

export function hedge(ctx: BuildCtx, s: number, lat: number, along: number, w = 1.2, h = 0.9, y = SIDEWALK_Y) {
  const f = frame.set(ctx.loc, s, lat);
  fbox(ctx.m.plain, f, 0, 0, y, w, h, along, [0.22, 0.5, 0.25], [0.28, 0.6, 0.3]);
}

// ---------------------------------------------------------------------------
// Street life
// ---------------------------------------------------------------------------

export function vendorStall(ctx: BuildCtx, side: -1 | 1, s: number, lat: number) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const col = ctx.rng.pick(BRIGHTS);
  fbox(m, f, 0, 0, SIDEWALK_Y, 1.5, 0.85, 1.0, [0.55, 0.38, 0.22]);
  // produce
  const prod = ctx.rng.pick(BRIGHTS);
  fbox(m, f, 0, 0, SIDEWALK_Y + 0.85, 1.3, 0.2, 0.8, prod);
  m.cyl(f.cx + f.s * 0.0, SIDEWALK_Y, f.cz, 0.05, 0.05, 2.3, 4, 0.3, 0.3, 0.3);
  m.cyl(f.cx, SIDEWALK_Y + 2.1, f.cz, 1.55, 0.05, 0.55, 8, col[0], col[1], col[2]);
  // vendor
  fbox(m, f, -side * 1.2, 0, SIDEWALK_Y, 0.5, 0.9, 0.35, [0.25, 0.35, 0.6]);
  m.dome(f.x(-side * 1.2, 0), SIDEWALK_Y + 0.95, f.z(-side * 1.2, 0), 0.22, 0.28, 0.22, 5, 2, 0.8, 0.6, 0.45);
  // wheels
  fbox(m, f, 0, 0.5, SIDEWALK_Y, 0.9, 0.55, 0.12, [0.1, 0.1, 0.1]);
}

export function beachUmbrella(ctx: BuildCtx, s: number, lat: number) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const col = ctx.rng.pick(BRIGHTS);
  m.cyl(f.cx, 0, f.cz, 0.05, 0.05, 2.4, 4, 0.9, 0.9, 0.9);
  m.cyl(f.cx, 2.1, f.cz, 1.5, 0.08, 0.55, 8, col[0], col[1], col[2]);
  fbox(ctx.m.plain, f, 1.6, 0.6, 0, 1.2, 0.18, 0.6, [0.95, 0.92, 0.85], [1, 0.98, 0.9]);
}

export function sailBoat(ctx: BuildCtx, s: number, lat: number, along: number) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const hull = ctx.rng.pick(BRIGHTS);
  fbox(m, f, 0, 0, -0.9, 3.2, 0.9, along, hull, [0.9, 0.9, 0.9]);
  m.cyl(f.cx, -0.1, f.cz, 0.1, 0.07, 9, 4, 0.7, 0.7, 0.7);
  m.tri(f.cx, 0.5, f.cz, f.cx, 8.2, f.cz, f.x(0, along * 0.45), 0.5, f.z(0, along * 0.45), 0.97, 0.97, 0.95);
}

export function containerStack(
  ctx: BuildCtx, s: number, lat: number, rows: number, layers: number, flip = false,
) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  for (let r = 0; r < rows; r++) {
    const col = ctx.rng.pick(CONTAINER);
    const l = flip ? 6 : 12;
    const d = flip ? 12 : 6; // keep along-road orientation consistent
    const stackH = ctx.rng.int(1, layers);
    for (let y = 0; y < stackH; y++) {
      const c = y % 2 ? [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9] as const : col;
      const lz = (r - (rows - 1) / 2) * 2.7;
      fbox(m, f, 0, lz, 0 + y * 2.65, l, 2.55, 2.45, c, [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1]);
      void d;
    }
  }
}

export function gantryCrane(ctx: BuildCtx, s: number, lat: number) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const orange: RGB = [0.92, 0.42, 0.1];
  const grey: RGB = [0.82, 0.84, 0.86];
  const H = 32;
  for (const lx of [-8, 8]) {
    for (const lz of [-7, 7]) {
      fbox(m, f, lx, lz, 0, 1.3, H, 1.3, orange);
    }
  }
  // cross beams
  fbox(m, f, 0, -7, H - 3, 17, 1.2, 1.2, orange);
  fbox(m, f, 0, 7, H - 3, 17, 1.2, 1.2, orange);
  fbox(m, f, -8, 0, H - 3, 1.2, 1.2, 15, orange);
  fbox(m, f, 8, 0, H - 3, 1.2, 1.2, 15, orange);
  // boom out over the water (towards +lx for right-hand quay)
  fbox(m, f, 14, 0, H - 1.6, 44, 1.6, 2.4, grey, [0.9, 0.9, 0.92]);
  fbox(m, f, -14, 0, H - 1.6, 12, 1.6, 2.4, grey);
  // cabin + trolley
  fbox(m, f, 18, 0, H - 4.2, 3.6, 2.4, 3.2, [0.15, 0.35, 0.7]);
  fbox(m, f, 18, 0, H - 11, 0.25, 7, 0.25, [0.1, 0.1, 0.1]);
  fbox(m, f, 18, 0, H - 14.5, 5, 0.6, 2.4, [0.2, 0.2, 0.22]);
  // backstays
  fbox(m, f, -17, 0, H, 0.5, 6, 0.5, orange);
}

export function cargoShip(ctx: BuildCtx, s: number, lat: number) {
  const f = frame.set(ctx.loc, s, lat);
  const m = ctx.m.plain;
  const hullCol = ctx.rng.pick([[0.16, 0.2, 0.3], [0.5, 0.1, 0.1], [0.12, 0.3, 0.28]] as RGB[]);
  fbox(m, f, 0, 0, -2.4, 16, 8, 34, hullCol, [0.45, 0.45, 0.45]);
  fbox(m, f, 0, 0, -2.4, 16.2, 1.2, 34.2, [0.7, 0.12, 0.12]);
  // deck containers
  for (let i = 0; i < 4; i++) {
    const col = ctx.rng.pick(CONTAINER);
    fbox(m, f, ctx.rng.range(-2, 2), -9 + i * 4.6, 5.6, 12, 2.6, 4.2, col);
    if (ctx.rng.chance(0.6)) {
      const c2 = ctx.rng.pick(CONTAINER);
      fbox(m, f, ctx.rng.range(-2, 2), -9 + i * 4.6, 8.25, 12, 2.6, 4.2, c2);
    }
  }
  // bridge tower
  fbox(m, f, 0, 14.5, 5.6, 12, 10, 4, [0.92, 0.92, 0.9]);
  fbox(m, f, 0, 14.5, 15.6, 13, 1.6, 4.5, [0.2, 0.3, 0.5]);
  fbox(m, f, 3, 15, 17.2, 2.2, 3, 2.2, [0.8, 0.15, 0.12]);
}

// ---------------------------------------------------------------------------
// Flyover / overhead bridge
// ---------------------------------------------------------------------------

export function flyoverStructure(ctx: BuildCtx) {
  const sMid = ctx.s0 + 20;
  const f = frame.set(ctx.loc, sMid, 0);
  const m = ctx.m.plain;
  const half = ctx.edge + 80;
  const clear = 6.4;
  const deck: RGB = [0.66, 0.66, 0.64];
  const L = ctx.edge + 0;
  // deck (roof = asphalt)
  fbox(m, f, 0, 0, clear, half * 2, 1.3, 13, deck, ctx.loc.road.asphalt);
  // side parapets
  fbox(m, f, 0, -6.3, clear + 1.3, half * 2, 0.9, 0.4, [0.78, 0.78, 0.76]);
  fbox(m, f, 0, 6.3, clear + 1.3, half * 2, 0.9, 0.4, [0.78, 0.78, 0.76]);
  // columns at the edge of the road and beyond
  for (const side of [-1, 1]) {
    const lat = side * (ctx.bound + barrierThickness(true) + 1.1);
    fbox(m, f, lat, 0, 0, 1.6, clear, 2.4, [0.7, 0.7, 0.68]);
    fbox(m, f, side * (L + 30), 0, 0, 1.8, clear, 2.4, [0.7, 0.7, 0.68]);
  }
  // overhead lane stripe
  const g = ctx.loc.road.marking;
  fbox(m, f, 0, 0, clear + 1.31, half * 2 - 4, 0.01, 0.2, g);
  // ramps sloping down to the ground at both ends
  const rampLen = 46;
  for (const side of [-1, 1]) {
    const x0 = side * half;
    const x1 = side * (half + rampLen);
    for (const lz of [-6.5, 6.5]) {
      m.quad(
        f.x(x0, lz - 6.5), clear + 1.3, f.z(x0, lz - 6.5),
        f.x(x1, lz - 6.5), 0, f.z(x1, lz - 6.5),
        f.x(x1, lz + 6.5), 0, f.z(x1, lz + 6.5),
        f.x(x0, lz + 6.5), clear + 1.3, f.z(x0, lz + 6.5),
        0.3, 0.3, 0.32,
      );
      break;
    }
    // ramp side walls (triangles)
    for (const lz of [-6.5, 6.5]) {
      m.tri(
        f.x(x0, lz), clear + 1.3, f.z(x0, lz),
        f.x(x0, lz), clear, f.z(x0, lz),
        f.x(x1, lz), 0, f.z(x1, lz),
        0.7, 0.7, 0.68,
      );
    }
  }
}

/** Convenience used by locations to place a row of lights along both sides. */
export function lightRow(ctx: BuildCtx, both = true) {
  const lat = (side: -1 | 1) => sideEdge(ctx.loc, side) - 0.9;
  for (let k = 0; k < 2; k++) {
    const s = ctx.s0 + 6 + k * 20;
    if (ctx.hasIntersection && s > ctx.s0 + 10 && s < ctx.s0 + 30) continue;
    streetLight(ctx, 1, s, lat(1));
    if (both) streetLight(ctx, -1, s + 10, lat(-1));
  }
}

export { roadYaw };
export const SHOP_SIGNS = SIGN_SHOP;

/** True when s lies inside the intersection / flyover exclusion zone of this chunk. */
export function inForbidden(ctx: BuildCtx, s: number, pad = 0): boolean {
  return !!ctx.forbidden && s > ctx.forbidden[0] - pad && s < ctx.forbidden[1] + pad;
}
