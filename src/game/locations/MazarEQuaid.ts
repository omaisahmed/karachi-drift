import { fillRow, skyline } from "@/game/environment/BuildingGenerator";
import { Frame, sideEdge, type BuildCtx } from "@/game/environment/EnvironmentTypes";
import { fbox, hedge, inForbidden, leafyTree, lightRow, palmTree, PASTELS } from "@/game/environment/StreetProps";
import { roadYaw } from "@/data/locations";

const MARBLE: [number, number, number] = [1.3, 1.28, 1.22];
const MARBLE_DARK: [number, number, number] = [1.08, 1.07, 1.03];
const ARCH: [number, number, number] = [0.12, 0.26, 0.22];
const GOLD: [number, number, number] = [0.9, 0.74, 0.2];

const f = new Frame();

/** Chunk indices (mod LANDMARK_EVERY) that host the mausoleum. */
export const MAZAR_EVERY = 12;
export const MAZAR_OFFSET = 6;

function archOnFace(
  ctx: BuildCtx,
  cx: number, cz: number, // face centre in local frame
  tx: number, tz: number, // unit tangent along the face
  nx: number, nz: number, // outward normal
  y0: number, width: number, height: number,
) {
  const m = ctx.m.plain;
  const e = 0.06;
  const px = (u: number) => f.x(cx + tx * u + nx * e, cz + tz * u + nz * e);
  const pz = (u: number) => f.z(cx + tx * u + nx * e, cz + tz * u + nz * e);
  const hw = width / 2;
  const springY = y0 + height - hw;
  // rectangle part
  m.quad(px(-hw), y0, pz(-hw), px(hw), y0, pz(hw), px(hw), springY, pz(hw), px(-hw), springY, pz(-hw), ARCH[0], ARCH[1], ARCH[2], 0.7, 1);
  // pointed arch part (fan)
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI - (i / segs) * Math.PI;
    const a1 = Math.PI - ((i + 1) / segs) * Math.PI;
    const u0 = Math.cos(a0) * hw, h0 = Math.sin(a0) * hw;
    const u1 = Math.cos(a1) * hw, h1 = Math.sin(a1) * hw;
    m.tri(px(0), springY, pz(0), px(u0), springY + h0, pz(u0), px(u1), springY + h1, pz(u1), ARCH[0], ARCH[1], ARCH[2]);
  }
  // marble frame (slightly proud)
  const t = 0.6;
  const e2 = 0.35;
  const qx = (u: number) => f.x(cx + tx * u + nx * e2, cz + tz * u + nz * e2);
  const qz = (u: number) => f.z(cx + tx * u + nx * e2, cz + tz * u + nz * e2);
  m.quad(qx(-hw - t), y0, qz(-hw - t), qx(-hw), y0, qz(-hw), qx(-hw), springY + hw * 0.2, qz(-hw), qx(-hw - t), springY + hw * 0.2, qz(-hw - t), MARBLE_DARK[0], MARBLE_DARK[1], MARBLE_DARK[2]);
  m.quad(qx(hw), y0, qz(hw), qx(hw + t), y0, qz(hw + t), qx(hw + t), springY + hw * 0.2, qz(hw + t), qx(hw), springY + hw * 0.2, qz(hw), MARBLE_DARK[0], MARBLE_DARK[1], MARBLE_DARK[2]);
}

function mausoleum(ctx: BuildCtx) {
  const m = ctx.m.plain;
  const K = 1.55; // overall landmark scale
  const sC = ctx.s0 + 20;
  const latC = ctx.edge + 52;
  f.set(ctx.loc, sC, latC);

  // garden lawn + axial path leading to the monument from the road
  fbox(m, f, -4, 0, -0.03, 82, 0.04, 70, [0.33, 0.66, 0.29], [0.34, 0.68, 0.3]);
  fbox(m, f, -31, 0, 0.0, 28, 0.05, 4.4, [0.85, 0.82, 0.74], [0.88, 0.85, 0.78]);
  for (const lz of [-22, 22]) fbox(m, f, -31, lz, 0.0, 28, 0.05, 2, [0.85, 0.82, 0.74], [0.88, 0.85, 0.78]);
  // palms + clipped hedges flanking the path
  for (let i = 0; i < 5; i++) {
    const lx = -42 + i * 6;
    for (const lz of [-5.2, 5.2]) palmAt(ctx, f.x(lx, lz), f.z(lx, lz), 1.2);
    fbox(m, f, lx, -11, 0, 1.3, 0.8, 5, [0.2, 0.48, 0.24], [0.26, 0.58, 0.28]);
    fbox(m, f, lx, 11, 0, 1.3, 0.8, 5, [0.2, 0.48, 0.24], [0.26, 0.58, 0.28]);
  }

  // stepped marble platform
  fbox(m, f, 0, 0, 0, 44 * K, 0.9, 38 * K, MARBLE_DARK, MARBLE);
  fbox(m, f, 0, 0, 0.9, 36 * K, 0.9, 32 * K, MARBLE_DARK, MARBLE);
  fbox(m, f, 0, 0, 1.8, 30 * K, 1.0, 28 * K, MARBLE_DARK, MARBLE);
  // main body
  const base = 2.8;
  const B = 22 * K;
  const H = 12 * K;
  fbox(m, f, 0, 0, base, B, H, B, MARBLE, MARBLE);
  // pointed-arch entrances on four faces
  const half = B / 2;
  archOnFace(ctx, -half, 0, 0, 1, -1, 0, base + 0.6, 7 * K, 9 * K);
  archOnFace(ctx, half, 0, 0, 1, 1, 0, base + 0.6, 7 * K, 9 * K);
  archOnFace(ctx, 0, -half, 1, 0, 0, -1, base + 0.6, 7 * K, 9 * K);
  archOnFace(ctx, 0, half, 1, 0, 0, 1, base + 0.6, 7 * K, 9 * K);
  // cornice
  fbox(m, f, 0, 0, base + H, B + 1.6, 0.9, B + 1.6, MARBLE_DARK, MARBLE);
  // drum + great dome
  const drum = 16 * K;
  fbox(m, f, 0, 0, base + H + 0.9, drum, 5 * K, drum, MARBLE, MARBLE);
  const domeBase = base + H + 0.9 + 5 * K;
  m.dome(f.x(0, 0), domeBase, f.z(0, 0), 8.8 * K, 8.2 * K, 8.8 * K, 18, 6, 0.95, 0.96, 0.97);
  m.cyl(f.x(0, 0), domeBase + 8.1 * K, f.z(0, 0), 0.5 * K, 0.07, 4 * K, 6, GOLD[0], GOLD[1], GOLD[2]);
  // four corner kiosks (chhatris) with small domes
  const kc = half - 1.6 * K;
  for (const lx of [-kc, kc]) {
    for (const lz of [-kc, kc]) {
      fbox(m, f, lx, lz, base + H + 0.9, 3.4 * K, 4.2 * K, 3.4 * K, MARBLE, MARBLE);
      m.dome(f.x(lx, lz), base + H + 0.9 + 4.2 * K, f.z(lx, lz), 2.1 * K, 1.9 * K, 2.1 * K, 8, 3, 0.95, 0.96, 0.97);
    }
  }
  // lamp posts on the platform corners
  for (const lx of [-20 * K, 20 * K]) for (const lz of [-17 * K, 17 * K]) fbox(m, f, lx, lz, 0.9, 0.9, 2.4, 0.9, MARBLE);
}

/** Palm placed directly in world coordinates (used inside local frames). */
function palmAt(ctx: BuildCtx, x: number, z: number, scale: number) {
  const m = ctx.m.plain;
  const h = ctx.rng.range(5.5, 8) * scale;
  m.cyl(x, 0, z, 0.28 * scale, 0.17 * scale, h, 6, 0.55, 0.42, 0.28, 0.75, 1);
  const phase = ctx.rng.range(0, Math.PI);
  for (let i = 0; i < 7; i++) {
    const a = phase + (i / 7) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const len = 3.1 * scale;
    const px = -sa * 0.65 * scale, pz = ca * 0.65 * scale;
    const mx = x + ca * len * 0.5, mz = z + sa * len * 0.5;
    const tx = x + ca * len, tz = z + sa * len;
    const tone = 0.92 + (i % 3) * 0.08;
    m.tri(x, h, z, mx + px, h + 0.55, mz + pz, tx, h - 1.15, tz, 0.2 * tone, 0.55 * tone, 0.22 * tone);
    m.tri(x, h, z, tx, h - 1.15, tz, mx - px, h + 0.55, mz - pz, 0.18 * tone, 0.5 * tone, 0.2 * tone);
  }
}

/** The Quaid's white marble mausoleum set in palm gardens beside a tree-lined avenue. */
export function buildMazarEQuaid(ctx: BuildCtx) {
  const r = ctx.rng;
  lightRow(ctx);
  const isLandmark = ctx.chunk >= 0 && ctx.chunk % MAZAR_EVERY === MAZAR_OFFSET;

  for (const side of [-1, 1] as const) {
    const lat = sideEdge(ctx.loc, side) - 2.4;
    for (let k = 0; k < 3; k++) {
      const s = ctx.s0 + 4 + k * 14 + r.range(-1, 1);
      if (ctx.hasIntersection && s > ctx.s0 + 10 && s < ctx.s0 + 30) continue;
      palmTree(ctx, s, side * lat, 1.05);
    }
  }

  // left side: quiet low-rise city + garden hedges
  fillRow(ctx, {
    side: -1,
    gap: [10, 16],
    spacing: [4, 12],
    kinds: [
      ["plaza", 3],
      ["house", 3],
      ["apartment", 2],
    ],
    heightScale: 0.75,
    palette: PASTELS,
  });
  for (let k = 0; k < 3; k++) {
    const s = ctx.s0 + 6 + k * 13;
    if (inForbidden(ctx, s, 5)) continue;
    hedge(ctx, s, -(sideEdge(ctx.loc, -1) + 3), 9, 1.4, 1, 0);
    leafyTree(ctx, s + 4, -(sideEdge(ctx.loc, -1) + 6), 1.1, 0);
  }
  skyline(ctx, { side: -1, fromLat: sideEdge(ctx.loc, -1) + 70, bands: 2, heightRange: [30, 70], kinds: ["concrete", "glass"] });

  // right side: landmark or park
  if (isLandmark) {
    mausoleum(ctx);
  } else {
    for (let k = 0; k < 3; k++) {
      const s = ctx.s0 + 5 + k * 13 + r.range(-1, 1);
      if (inForbidden(ctx, s, 5)) continue;
      hedge(ctx, s, sideEdge(ctx.loc, 1) + 2.6, 9, 1.3, 0.9, 0);
      leafyTree(ctx, s + 5, sideEdge(ctx.loc, 1) + 8 + r.range(0, 6), r.range(1, 1.5), 0);
      palmTree(ctx, s + 2, sideEdge(ctx.loc, 1) + 14 + r.range(0, 8), 1.15, 0);
    }
    if (r.chance(0.5)) {
      fillRow(ctx, {
        side: 1,
        gap: [38, 60],
        spacing: [10, 24],
        kinds: [
          ["plaza", 2],
          ["apartment", 2],
        ],
        heightScale: 0.9,
      });
    }
  }
  skyline(ctx, { side: 1, fromLat: sideEdge(ctx.loc, 1) + 110, bands: 2, heightRange: [30, 80], kinds: ["glass", "concrete"] });
  void roadYaw;
}
