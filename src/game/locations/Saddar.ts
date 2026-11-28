import { fillRow, skyline } from "@/game/environment/BuildingGenerator";
import { sideEdge, type BuildCtx } from "@/game/environment/EnvironmentTypes";
import { BRIGHTS, PASTELS, faceSign, lightRow, vendorStall } from "@/game/environment/StreetProps";
import { SIGN_SHOP } from "@/game/environment/textures";

const SADDAR_PALETTE = [...PASTELS, ...BRIGHTS.map((c) => [c[0] * 0.8 + 0.2, c[1] * 0.8 + 0.2, c[2] * 0.8 + 0.2] as const)];

/** Dense old-city shopping streets: colourful signboards, vendors and tightly packed frontages. */
export function buildSaddar(ctx: BuildCtx) {
  const r = ctx.rng;
  lightRow(ctx);

  for (const side of [-1, 1] as const) {
    const edge = sideEdge(ctx.loc, side);
    fillRow(ctx, {
      side,
      gap: [0.3, 1],
      spacing: [0, 0.6],
      kinds: [
        ["shop", 8],
        ["apartment", 2],
      ],
      palette: SADDAR_PALETTE,
      dims: {
        shop: { along: [6, 10], height: [10, 18] },
        apartment: { along: [10, 16], depth: [12, 16], height: [16, 26] },
      },
    });
    // street vendors on the pavement
    const n = r.int(1, 3);
    for (let i = 0; i < n; i++) {
      const s = ctx.s0 + 5 + i * 12 + r.range(-2, 2);
      if (ctx.hasIntersection && s > ctx.s0 + 8 && s < ctx.s0 + 32) continue;
      vendorStall(ctx, side, s, side * (edge - 1.3));
    }
    // hanging signboards across the street
    if (!ctx.hasIntersection && r.chance(0.6)) {
      faceSign(ctx, ctx.s0 + r.range(6, 34), side * (edge - 0.6), 6.2, 2.6, 1, r.pick(SIGN_SHOP));
    }
    skyline(ctx, { side, fromLat: edge + 20, bands: 2, heightRange: [22, 46], kinds: ["concrete", "concrete", "glass"], spread: 0.6 });
  }
}
