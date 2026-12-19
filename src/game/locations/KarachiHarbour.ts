import { fillRow, skyline } from "@/game/environment/BuildingGenerator";
import { Frame, sideEdge, type BuildCtx } from "@/game/environment/EnvironmentTypes";
import {
  cargoShip,
  containerStack,
  fbox,
  gantryCrane,
  lightRow,
} from "@/game/environment/StreetProps";

const f = new Frame();

function chimney(ctx: BuildCtx, s: number, lat: number) {
  const m = ctx.m.plain;
  f.set(ctx.loc, s, lat);
  const h = ctx.rng.range(38, 56);
  m.cyl(f.cx, 0, f.cz, 3, 1.8, h, 8, 0.85, 0.85, 0.85);
  m.cyl(f.cx, h * 0.6, f.cz, 2.3, 1.9, h * 0.1, 8, 0.8, 0.15, 0.12);
  m.cyl(f.cx, h * 0.8, f.cz, 1.95, 1.85, h * 0.1, 8, 0.8, 0.15, 0.12);
}

/** Industrial harbour: warehouses and container yards on land, gantry cranes and ships on the quay. */
export function buildKarachiHarbour(ctx: BuildCtx) {
  const r = ctx.rng;
  lightRow(ctx, false);
  const left = sideEdge(ctx.loc, -1);
  const right = sideEdge(ctx.loc, 1);
  const free = (s: number) => !(ctx.forbidden && s > ctx.forbidden[0] - 6 && s < ctx.forbidden[1] + 6);

  // land side: warehouses + container yards
  if (r.chance(0.55)) {
    fillRow(ctx, {
      side: -1,
      gap: [5, 10],
      spacing: [2, 8],
      kinds: [["warehouse", 1]],
      billboardChance: 0.2,
    });
  } else if (!ctx.forbidden) {
    for (let i = 0; i < 3; i++) {
      containerStack(ctx, ctx.s0 + 6 + i * 13, -(left + 12), r.int(2, 3), 3);
    }
  } else {
    fillRow(ctx, { side: -1, gap: [5, 8], spacing: [2, 6], kinds: [["warehouse", 1]] });
  }
  if (r.chance(0.18)) chimney(ctx, ctx.s0 + r.range(8, 32), -(left + 60));
  skyline(ctx, { side: -1, fromLat: left + 55, bands: 2, heightRange: [14, 28], kinds: ["industrial", "industrial", "concrete"] });

  // inland industrial estates (SITE, Korangi): factories on both sides, no quay
  if (ctx.loc.id !== "harbour") {
    fillRow(ctx, {
      side: 1,
      gap: [5, 10],
      spacing: [2, 8],
      kinds: [["warehouse", 1]],
      billboardChance: 0.25,
    });
    if (r.chance(0.2)) chimney(ctx, ctx.s0 + r.range(8, 32), right + 60);
    skyline(ctx, { side: 1, fromLat: right + 55, bands: 2, heightRange: [14, 30], kinds: ["industrial", "industrial", "concrete"] });
    return;
  }

  // quay side
  if (!ctx.forbidden) {
    containerStack(ctx, ctx.s0 + 20, right + 8, r.int(3, 5), 4);
    // cranes every other chunk
    if (ctx.chunk % 2 === 0) gantryCrane(ctx, ctx.s0 + 20, right + 24);
    // low guard hut
    fbox(ctx.m.plain, f.set(ctx.loc, ctx.s0 + 6, right + 3.5), 0, 0, 0, 3, 3, 3, [0.9, 0.9, 0.85], [0.7, 0.2, 0.15]);
  }
  if (free(ctx.s0 + 20) && r.chance(0.55)) cargoShip(ctx, ctx.s0 + 20, right + 34 + 10);
  skyline(ctx, { side: 1, fromLat: right + 160, bands: 1, heightRange: [30, 50], kinds: ["industrial", "concrete"] });
}
