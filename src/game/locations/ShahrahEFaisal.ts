import { fillRow, skyline } from "@/game/environment/BuildingGenerator";
import { sideEdge, type BuildCtx } from "@/game/environment/EnvironmentTypes";
import { leafyTree, lightRow } from "@/game/environment/StreetProps";

/** Wide commercial highway: office towers, plazas, apartments and roadside trees. */
export function buildShahrahEFaisal(ctx: BuildCtx) {
  const r = ctx.rng;
  lightRow(ctx);

  for (const side of [-1, 1] as const) {
    const lat = sideEdge(ctx.loc, side) - 2.7;
    for (let k = 0; k < 2; k++) {
      const s = ctx.s0 + 3 + k * 20 + r.range(-1, 1);
      if (ctx.hasIntersection && s > ctx.s0 + 10 && s < ctx.s0 + 30) continue;
      leafyTree(ctx, s, side * lat, r.range(0.9, 1.2));
    }
    fillRow(ctx, {
      side,
      gap: [2.5, 5],
      spacing: [1, 5],
      kinds: [
        ["tower", 4],
        ["plaza", 3],
        ["apartment", 2],
      ],
      billboardChance: 0.3,
    });
    skyline(ctx, {
      side,
      fromLat: sideEdge(ctx.loc, side) + 46,
      bands: 3,
      heightRange: [55, 120],
      kinds: ["glass", "glass", "concrete"],
    });
  }
}
