import { fillRow, skyline } from "@/game/environment/BuildingGenerator";
import { Frame, sideEdge, type BuildCtx } from "@/game/environment/EnvironmentTypes";
import {
  BRIGHTS,
  PASTELS,
  beachUmbrella,
  fbox,
  lightRow,
  palmTree,
  sailBoat,
  wallSign,
} from "@/game/environment/StreetProps";
import { SIGN_SHOP } from "@/game/environment/textures";

const f = new Frame();

/** A small beach restaurant with a sign and sunshades. */
function beachCafe(ctx: BuildCtx, s: number, lat: number) {
  const r = ctx.rng;
  const m = ctx.m.plain;
  f.set(ctx.loc, s, lat);
  const col = r.pick(PASTELS);
  fbox(m, f, 0, 0, 0, 9, 4.2, 14, col, [0.8, 0.45, 0.3]);
  // glazed front facing the road
  fbox(m, f, -4.55, 0, 0.4, 0.15, 2.8, 12, [0.2, 0.4, 0.55]);
  // pitched palm-leaf roof (wide overhang)
  fbox(m, f, 0, 0, 4.2, 11.5, 0.35, 16, [0.5, 0.33, 0.2], [0.62, 0.44, 0.26]);
  wallSign(ctx, 1, s, lat - 4.65, 3.2, 1.2, 9, r.pick(SIGN_SHOP));
  // outdoor tables with umbrellas on the road side
  for (let i = 0; i < 3; i++) {
    const lz = -5 + i * 5;
    const px = f.x(-7.5, lz);
    const pz = f.z(-7.5, lz);
    const c = r.pick(BRIGHTS);
    m.cyl(px, 0, pz, 0.05, 0.05, 2.3, 4, 0.9, 0.9, 0.9);
    m.cyl(px, 2.0, pz, 1.6, 0.06, 0.5, 8, c[0], c[1], c[2]);
    m.cyl(px, 0, pz, 0.5, 0.5, 0.7, 6, 0.9, 0.9, 0.88);
  }
}

/** Coastal road: Clifton-style apartments and cafés on one side, beach and Arabian Sea on the other. */
export function buildClifton(ctx: BuildCtx) {
  const r = ctx.rng;
  lightRow(ctx);
  const left = sideEdge(ctx.loc, -1);
  const right = sideEdge(ctx.loc, 1);

  // city side
  for (let k = 0; k < 3; k++) {
    const s = ctx.s0 + 4 + k * 13 + r.range(-1, 1);
    if (ctx.hasIntersection && s > ctx.s0 + 10 && s < ctx.s0 + 30) continue;
    palmTree(ctx, s, -(left - 2.5), 1.1);
  }
  fillRow(ctx, {
    side: -1,
    gap: [3, 6],
    spacing: [1.5, 6],
    kinds: [
      ["apartment", 4],
      ["plaza", 2],
      ["shop", 2],
      ["house", 2],
    ],
    heightScale: 0.85,
    palette: PASTELS,
    billboardChance: 0.12,
  });
  skyline(ctx, { side: -1, fromLat: left + 52, bands: 3, heightRange: [32, 80], kinds: ["concrete", "glass", "concrete"] });

  // sea side
  for (let k = 0; k < 3; k++) {
    const s = ctx.s0 + 5 + k * 13 + r.range(-1.5, 1.5);
    if (ctx.hasIntersection && s > ctx.s0 + 10 && s < ctx.s0 + 30) continue;
    palmTree(ctx, s, right - 2.2, 1.15);
  }
  // beach furniture and cafés on the sand
  if (!ctx.hasIntersection) {
    const n = r.int(1, 3);
    for (let i = 0; i < n; i++) beachUmbrella(ctx, ctx.s0 + r.range(4, 36), right + r.range(8, 20));
    if (r.chance(0.28)) beachCafe(ctx, ctx.s0 + 20, right + 7);
  }
  // boats and distant ships on the water
  if (r.chance(0.75)) sailBoat(ctx, ctx.s0 + r.range(8, 32), right + r.range(50, 110), r.range(5, 8));
  if (r.chance(0.35)) sailBoat(ctx, ctx.s0 + r.range(8, 32), right + r.range(130, 190), r.range(6, 9));
}
