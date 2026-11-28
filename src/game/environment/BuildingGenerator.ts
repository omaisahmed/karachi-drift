import type { Mesher } from "@/game/engine/Mesher";
import { shade } from "@/game/engine/rng";
import {
  Frame,
  SIDEWALK_Y,
  sideEdge,
  type BuildCtx,
} from "./EnvironmentTypes";
import {
  BRIGHTS,
  EARTH,
  GLASS_TINTS,
  INDUSTRIAL,
  PASTELS,
  fbox,
  faceSign,
  wallSign,
} from "./StreetProps";
import { SIGN_BILLBOARD, SIGN_SHOP, signUV } from "./textures";

export type BuildingKind = "tower" | "apartment" | "plaza" | "shop" | "house" | "warehouse";

interface Dim {
  along: [number, number];
  depth: [number, number];
  height: [number, number];
}

export const DIMS: Record<BuildingKind, Dim> = {
  tower: { along: [18, 28], depth: [18, 26], height: [46, 110] },
  apartment: { along: [16, 26], depth: [14, 20], height: [20, 38] },
  plaza: { along: [22, 34], depth: [16, 24], height: [16, 30] },
  shop: { along: [7, 12], depth: [12, 16], height: [9, 16] },
  house: { along: [11, 17], depth: [11, 15], height: [6, 10] },
  warehouse: { along: [24, 38], depth: [22, 32], height: [9, 14] },
};

type RGB = readonly [number, number, number];

const f1 = new Frame();

/** Box on a facade mesher (windows tile through uv repeat); roof goes to `plain`. */
function fx(
  ctx: BuildCtx, mesher: Mesher, f: Frame,
  lx: number, lz: number, by: number,
  w: number, h: number, d: number,
  c: RGB, tile = 3.4, roofC?: RGB,
) {
  mesher.box(f.x(lx, lz), by, f.z(lx, lz), w, h, d, f.yaw, c[0], c[1], c[2], ctx.m.plain, tile, roofC);
}

function roofClutter(ctx: BuildCtx, f: Frame, y: number, depth: number, along: number, tanks: boolean) {
  const r = ctx.rng;
  const m = ctx.m.plain;
  // parapet slab
  fbox(m, f, 0, 0, y - 0.05, depth + 0.5, 0.5, along + 0.5, [0.8, 0.78, 0.74], [0.6, 0.6, 0.58]);
  const n = r.int(1, 3);
  for (let i = 0; i < n; i++) {
    const lx = r.range(-depth * 0.3, depth * 0.3);
    const lz = r.range(-along * 0.3, along * 0.3);
    fbox(m, f, lx, lz, y + 0.45, r.range(1.4, 2.6), r.range(1, 1.6), r.range(1.4, 2.6), [0.7, 0.72, 0.74], [0.82, 0.84, 0.86]);
  }
  if (tanks) {
    const tn = r.int(1, 2);
    for (let i = 0; i < tn; i++) {
      const lx = r.range(-depth * 0.25, depth * 0.25);
      const lz = r.range(-along * 0.3, along * 0.3);
      fbox(m, f, lx, lz, y + 0.45, 0.4, 0.8, 0.4, [0.35, 0.35, 0.38]);
      m.cyl(f.x(lx, lz), y + 1.25, f.z(lx, lz), 0.95, 0.95, 1.5, 8, 0.92, 0.93, 0.95, 0.85, 1);
      m.cyl(f.x(lx, lz), y + 2.75, f.z(lx, lz), 0.95, 0.0, 0.5, 8, 0.2, 0.45, 0.75, 1, 1);
    }
  }
  if (r.chance(0.5)) {
    // antenna
    const lx = r.range(-depth * 0.3, depth * 0.3);
    const lz = r.range(-along * 0.3, along * 0.3);
    m.cyl(f.x(lx, lz), y + 0.45, f.z(lx, lz), 0.07, 0.04, r.range(4, 8), 4, 0.5, 0.5, 0.52);
  }
}

function roofBillboard(ctx: BuildCtx, f: Frame, y: number, depth: number) {
  const m = ctx.m.plain;
  const [u0, v0, u1, v1] = signUV(ctx.rng.pick(SIGN_BILLBOARD));
  const w = Math.min(depth * 0.9, 11);
  // posts + backing board; the face looks at oncoming drivers (+lz)
  fbox(m, f, -w * 0.32, 0, y, 0.3, 1.6, 0.3, [0.3, 0.3, 0.33]);
  fbox(m, f, w * 0.32, 0, y, 0.3, 1.6, 0.3, [0.3, 0.3, 0.33]);
  fbox(m, f, 0, 0.1, y + 1.4, w + 0.3, 3.6, 0.25, [0.15, 0.15, 0.17]);
  ctx.m.signs.quadAtlas(
    f.x(-w / 2, 0.28), y + 1.5, f.z(-w / 2, 0.28),
    f.x(w / 2, 0.28), y + 1.5, f.z(w / 2, 0.28),
    f.x(w / 2, 0.28), y + 5, f.z(w / 2, 0.28),
    f.x(-w / 2, 0.28), y + 5, f.z(-w / 2, 0.28),
    1, 1, 1, u0, v0, u1, v1,
  );
}

interface PlaceOpts {
  shopSign?: boolean;
  billboardChance?: number;
  palette?: readonly RGB[];
}

export function placeBuilding(
  ctx: BuildCtx, kind: BuildingKind, sC: number, side: -1 | 1, latFront: number,
  along: number, depth: number, height: number, opts: PlaceOpts = {},
) {
  const r = ctx.rng;
  const f = f1.set(ctx.loc, sC, side * (latFront + depth / 2));
  const m = ctx.m;
  const towardRoad = -side; // local x direction from the building towards the road
  const faceLx = towardRoad * (depth / 2);
  const facadeLat = side * latFront;
  const pal = opts.palette ?? PASTELS;

  switch (kind) {
    case "tower": {
      const tint = r.pick(GLASS_TINTS);
      const pod = r.pick(pal);
      const podiumH = r.range(8, 12);
      fx(ctx, m.concrete, f, 0, 0, 0, depth, podiumH, along, pod);
      fx(ctx, m.glass, f, 0, 0, podiumH, depth * 0.8, height, along * 0.84, tint);
      const top = podiumH + height;
      const crownH = r.range(5, 9);
      fx(ctx, m.concrete, f, 0, 0, top, depth * 0.5, crownH, along * 0.5, shade(tint, 0.85));
      m.plain.cyl(f.x(0, 0), top + crownH, f.z(0, 0), 0.35, 0.08, r.range(12, 22), 5, 0.62, 0.62, 0.65);
      fbox(m.plain, f, 0, 0, top + crownH + 12, 0.5, 0.5, 0.5, [1, 0.15, 0.1]);
      roofClutter(ctx, f, top, depth * 0.8, along * 0.84, false);
      wallSign(ctx, side, sC, facadeLat - side * 0.06, podiumH - 3.4, 2.6, Math.min(along * 0.8, 15), r.pick(SIGN_SHOP));
      break;
    }
    case "apartment": {
      const col = r.pick(pal);
      fx(ctx, m.concrete, f, 0, 0, 0, depth, height, along, col);
      const floors = Math.floor(height / 3.4);
      const balc = shade(col, 0.82);
      for (let i = 1; i < floors; i++) {
        const y = i * 3.4;
        const lz = r.range(-along * 0.18, along * 0.18);
        fbox(m.plain, f, faceLx + towardRoad * 0.7, lz, y, 1.4, 0.16, along * 0.55, balc, [0.9, 0.88, 0.84]);
        fbox(m.plain, f, faceLx + towardRoad * 1.35, lz, y + 0.16, 0.08, 0.9, along * 0.55, [0.35, 0.36, 0.4]);
        if (i % 2 === 0 && r.chance(0.7)) {
          fbox(m.plain, f, faceLx + towardRoad * 0.4, r.range(-along * 0.4, along * 0.4), y + 1.4, 0.7, 0.6, 0.9, [0.82, 0.84, 0.86], [0.9, 0.92, 0.94]);
        }
      }
      roofClutter(ctx, f, height, depth, along, true);
      if (r.chance(0.55)) wallSign(ctx, side, sC, facadeLat - side * 0.06, 1.2, 1.8, Math.min(along * 0.7, 8), r.pick(SIGN_SHOP));
      if (r.chance(opts.billboardChance ?? 0)) roofBillboard(ctx, f, height + 0.4, depth);
      break;
    }
    case "plaza": {
      const col = r.pick(pal);
      const tint = r.pick(GLASS_TINTS);
      const lowH = height * 0.45;
      fx(ctx, m.concrete, f, 0, 0, 0, depth, lowH, along, col);
      fx(ctx, m.glass, f, towardRoad * -0.3, 0, lowH, depth * 0.92, height - lowH, along * 0.94, tint);
      roofClutter(ctx, f, height, depth * 0.9, along * 0.9, false);
      wallSign(ctx, side, sC, facadeLat - side * 0.06, lowH - 3.2, 2.6, Math.min(along * 0.85, 16), r.pick(SIGN_SHOP));
      // entrance canopy
      fbox(m.plain, f, faceLx + towardRoad * 1.6, 0, 3.6, 3.2, 0.3, Math.min(along * 0.5, 10), [0.25, 0.28, 0.32], [0.4, 0.42, 0.46]);
      if (r.chance(opts.billboardChance ?? 0)) roofBillboard(ctx, f, height + 0.4, depth);
      break;
    }
    case "shop": {
      const col = r.pick(pal);
      fx(ctx, m.concrete, f, 0, 0, 0, depth, height, along, col);
      // shutter band / shopfront
      const shut = r.pick(BRIGHTS);
      fbox(m.plain, f, faceLx + towardRoad * 0.08, 0, 0, 0.2, 3.1, along - 0.4, [shut[0] * 0.7, shut[1] * 0.7, shut[2] * 0.7]);
      // awning
      const aw = r.pick(BRIGHTS);
      const lzA = -along / 2 + 0.2;
      const lzB = along / 2 - 0.2;
      const xo = faceLx + towardRoad * 0.1;
      const xi = faceLx + towardRoad * 1.9;
      m.plain.quad(
        f.x(xo, lzA), 3.7, f.z(xo, lzA),
        f.x(xo, lzB), 3.7, f.z(xo, lzB),
        f.x(xi, lzB), 3.0, f.z(xi, lzB),
        f.x(xi, lzA), 3.0, f.z(xi, lzA),
        aw[0], aw[1], aw[2],
      );
      // painted sign band
      wallSign(ctx, side, sC, facadeLat - side * 0.12, 3.9, 1.5, Math.min(along - 0.6, 8), r.pick(SIGN_SHOP));
      // blade sign facing drivers
      if (r.chance(0.55)) faceSign(ctx, sC - along * 0.4, facadeLat - side * 1.0, 5.6, 2.2, 0.9, r.pick(SIGN_SHOP));
      // wooden overhanging balcony
      if (height > 9 && r.chance(0.7)) {
        fbox(m.plain, f, faceLx + towardRoad * 0.55, 0, 6.6, 1.1, 1.7, along * 0.6, [0.5, 0.33, 0.2], [0.6, 0.42, 0.28]);
      }
      roofClutter(ctx, f, height, depth, along, true);
      break;
    }
    case "house": {
      const col = r.pick(opts.palette ?? EARTH);
      fx(ctx, m.concrete, f, 0, 0, 0, depth, height, along, col);
      fbox(m.plain, f, faceLx + towardRoad * 0.5, along * 0.28, 0, 1.0, 2.3, 3.0, [0.25, 0.27, 0.3]); // gate
      fbox(m.plain, f, faceLx + towardRoad * 0.9, 0, 0, 0.5, 1.3, along - 0.2, shade(col, 0.88), [0.9, 0.88, 0.82]); // wall
      roofClutter(ctx, f, height, depth, along, true);
      break;
    }
    case "warehouse": {
      const tint = r.pick(INDUSTRIAL);
      fx(ctx, m.industrial, f, 0, 0, 0, depth, height, along, tint);
      // roof vents + loading doors
      const vents = r.int(2, 4);
      for (let i = 0; i < vents; i++) {
        fbox(m.plain, f, r.range(-depth * 0.3, depth * 0.3), -along / 2 + ((i + 0.5) / vents) * along, height, 1.6, 1.1, 1.6, [0.6, 0.62, 0.65], [0.75, 0.77, 0.8]);
      }
      const doors = r.int(1, 3);
      for (let i = 0; i < doors; i++) {
        fbox(m.plain, f, faceLx + towardRoad * 0.08, -along / 2 + ((i + 0.5) / doors) * along, 0, 0.18, 4.4, 4.6, [0.22, 0.28, 0.36]);
      }
      wallSign(ctx, side, sC, facadeLat - side * 0.12, height - 3, 2, Math.min(along * 0.6, 12), r.pick(SIGN_SHOP));
      if (r.chance(opts.billboardChance ?? 0)) roofBillboard(ctx, f, height, depth);
      break;
    }
  }
}

export interface RowOptions {
  side: -1 | 1;
  gap: [number, number];
  spacing: [number, number];
  kinds: ReadonlyArray<readonly [BuildingKind, number]>;
  heightScale?: number;
  dims?: Partial<Record<BuildingKind, Partial<Dim>>>;
  palette?: readonly RGB[];
  billboardChance?: number;
}

function pickKind(ctx: BuildCtx, kinds: RowOptions["kinds"]): BuildingKind {
  let total = 0;
  for (const k of kinds) total += k[1];
  let t = ctx.rng.f() * total;
  for (const k of kinds) {
    t -= k[1];
    if (t <= 0) return k[0];
  }
  return kinds[0][0];
}

/** Fills one side of a chunk with a continuous frontage of buildings. */
export function fillRow(ctx: BuildCtx, o: RowOptions) {
  const r = ctx.rng;
  const hs = o.heightScale ?? 1;
  const latFront = sideEdge(ctx.loc, o.side) + r.range(o.gap[0], o.gap[1]);
  let cursor = ctx.s0 + r.range(0.3, 2.5);
  const end = ctx.s1 - 0.3;
  let guard = 0;
  while (cursor < end - 5 && guard++ < 12) {
    const kind = pickKind(ctx, o.kinds);
    const d = { ...DIMS[kind], ...(o.dims?.[kind] ?? {}) } as Dim;
    let along = r.range(d.along[0], d.along[1]);
    const depth = r.range(d.depth[0], d.depth[1]);
    const height = r.range(d.height[0], d.height[1]) * hs;

    // keep intersections / flyovers clear
    if (ctx.forbidden) {
      const [fa, fb] = ctx.forbidden;
      if (cursor + along > fa && cursor < fb) {
        cursor = fb + 0.5;
        continue;
      }
    }
    if (cursor + along > end) {
      along = end - cursor;
      if (along < d.along[0] * 0.6) break;
    }
    const sC = cursor + along / 2;
    // do not straddle the forbidden zone
    if (ctx.forbidden && sC + along / 2 > ctx.forbidden[0] && sC - along / 2 < ctx.forbidden[1]) {
      cursor = ctx.forbidden[1] + 0.5;
      continue;
    }
    placeBuilding(ctx, kind, sC, o.side, latFront, along, depth, height, {
      palette: o.palette,
      billboardChance: o.billboardChance,
    });
    cursor += along + r.range(o.spacing[0], o.spacing[1]);
  }
  return latFront;
}

export interface SkylineOptions {
  side: -1 | 1;
  fromLat: number;
  bands: number;
  heightRange: [number, number];
  kinds?: ReadonlyArray<"glass" | "concrete" | "industrial">;
  spread?: number;
}

/** Distant building clusters: simple tall boxes in bands behind the front row. */
export function skyline(ctx: BuildCtx, o: SkylineOptions) {
  const r = ctx.rng;
  const kinds = o.kinds ?? ["glass", "concrete"];
  let lat = o.fromLat;
  for (let b = 0; b < o.bands; b++) {
    const depth = r.range(20, 34);
    const along = r.range(16, 28);
    const sC = r.range(ctx.s0 + 2 + along / 2, ctx.s1 - 2 - along / 2);
    if (ctx.forbidden && sC + along / 2 > ctx.forbidden[0] && sC - along / 2 < ctx.forbidden[1]) {
      lat += depth + r.range(10, 36) * (o.spread ?? 1);
      continue;
    }
    const bandFactor = 1 + b * 0.25;
    const h = r.range(o.heightRange[0], o.heightRange[1]) * bandFactor;
    const kind = r.pick(kinds);
    const f = f1.set(ctx.loc, sC, o.side * (lat + depth / 2));
    if (kind === "glass") {
      fx(ctx, ctx.m.glass, f, 0, 0, 0, depth, h, along, r.pick(GLASS_TINTS), 4);
    } else if (kind === "industrial") {
      fx(ctx, ctx.m.industrial, f, 0, 0, 0, depth, h * 0.5, along, r.pick(INDUSTRIAL), 4);
    } else {
      fx(ctx, ctx.m.concrete, f, 0, 0, 0, depth, h, along, r.pick(PASTELS), 4);
    }
    if (h > 60 && r.chance(0.6)) {
      ctx.m.plain.cyl(f.x(0, 0), h, f.z(0, 0), 0.4, 0.1, r.range(10, 20), 4, 0.6, 0.6, 0.64);
    }
    lat += depth + r.range(10, 36) * (o.spread ?? 1);
  }
}

export { SIDEWALK_Y };
