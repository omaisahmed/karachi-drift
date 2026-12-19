import type { LocationId } from "@/game/engine/types";
import { Frame, sideEdge, type BuildCtx } from "./EnvironmentTypes";
import { fbox } from "./StreetProps";

type RGB = readonly [number, number, number];
const f = new Frame();

const SAND: RGB = [0.88, 0.76, 0.54];
const SAND_DARK: RGB = [0.72, 0.58, 0.38];
const CREAM: RGB = [0.96, 0.93, 0.84];
const GREEN: RGB = [0.1, 0.5, 0.3];
const LAWN: RGB = [0.34, 0.62, 0.3];
const DARK: RGB = [0.16, 0.12, 0.1];
const GOLD: RGB = [0.92, 0.76, 0.22];

/** One landmark every LM_EVERY chunks (40 m each), never on intersection or flyover chunks. */
const LM_EVERY = 11;
const LM_OFFSET = 7;

export type LandmarkKind = "frere" | "talwar" | "lighthouse" | "mosque";

const KIND_BY_LOCATION: Partial<Record<LocationId, LandmarkKind>> = {
  saddar: "frere",
  clifton: "talwar",
  harbour: "lighthouse",
  faisal: "mosque",
  gulshan: "mosque",
  nazimabad: "mosque",
};

export function landmarkFor(locId: LocationId, chunk: number, blocked: boolean): LandmarkKind | null {
  if (blocked || chunk < 4) return null;
  if (chunk % LM_EVERY !== LM_OFFSET) return null;
  return KIND_BY_LOCATION[locId] ?? null;
}

/** Frere Hall style colonial hall: long arched facade, clock tower, lawn. */
function frereHall(ctx: BuildCtx, lat: number, sC: number) {
  const m = ctx.m.plain;
  f.set(ctx.loc, sC, lat);
  fbox(m, f, 0, 0, -0.02, 15, 0.06, 36, LAWN, LAWN); // garden
  fbox(m, f, 0.5, 0, 0, 11, 9, 30, SAND, SAND_DARK); // main hall
  fbox(m, f, -5.3, 0, 0, 1.4, 0.7, 30, SAND_DARK); // plinth step
  // arched windows on the road-facing facade
  for (let i = -6; i <= 6; i++) {
    if (Math.abs(i) < 2) continue;
    fbox(m, f, -5.08, i * 2.2, 2.4, 0.2, 3.4, 1.2, DARK);
    fbox(m, f, -5.08, i * 2.2, 6.2, 0.2, 1.6, 1.2, DARK);
  }
  fbox(m, f, -5.1, 0, 0.7, 0.3, 4.2, 4.4, DARK); // central entrance
  // gabled roof strips and corner turrets
  fbox(m, f, 0.5, 0, 9, 12, 1.2, 31, SAND_DARK, [0.55, 0.3, 0.22]);
  for (const lz of [-15, 15]) {
    m.cyl(f.x(-4.6, lz), 0, f.z(-4.6, lz), 1.6, 1.6, 12, 8, SAND[0], SAND[1], SAND[2]);
    m.cyl(f.x(-4.6, lz), 12, f.z(-4.6, lz), 2.0, 0.1, 3.4, 8, 0.55, 0.3, 0.22);
  }
  // clock tower
  fbox(m, f, 0.5, 0, 9, 5, 13, 5, SAND, SAND_DARK);
  fbox(m, f, -2.04, 0, 15.5, 0.12, 2.6, 2.6, CREAM); // clock face
  m.cyl(f.x(0.5, 0), 22, f.z(0.5, 0), 3.9, 0.1, 6.5, 4, 0.5, 0.28, 0.2);
}

/** Three-sword roundabout monument with fountain ring. */
function teenTalwar(ctx: BuildCtx, lat: number, sC: number) {
  const m = ctx.m.plain;
  f.set(ctx.loc, sC, lat);
  fbox(m, f, 0, 0, -0.02, 22, 0.06, 22, LAWN, LAWN);
  m.cyl(f.cx, 0, f.cz, 8.5, 8.5, 0.8, 18, 0.82, 0.8, 0.76);
  m.cyl(f.cx, 0.8, f.cz, 7.2, 7.2, 0.4, 18, 0.25, 0.55, 0.75); // water ring
  m.cyl(f.cx, 0, f.cz, 3.6, 3.2, 2.2, 12, 0.9, 0.88, 0.84);
  // three blades, slightly splayed with different heights
  const blades: Array<[number, number, number]> = [[-1.6, 0.0, 24], [0.8, -1.4, 21], [0.8, 1.4, 21]];
  for (const [bx, bz, h] of blades) {
    const x = f.x(bx, bz);
    const z = f.z(bx, bz);
    m.cyl(x, 2.2, z, 1.1, 0.55, h * 0.6, 8, 0.9, 0.9, 0.92);
    m.cyl(x, 2.2 + h * 0.6, z, 0.55, 0.05, h * 0.4, 8, 0.95, 0.95, 0.97);
    m.cyl(x, 2.2, z, 1.3, 1.3, 0.4, 8, GOLD[0], GOLD[1], GOLD[2]); // gold guard
  }
}

/** Striped harbour lighthouse with glass lantern room. */
function lighthouse(ctx: BuildCtx, lat: number, sC: number) {
  const m = ctx.m.plain;
  f.set(ctx.loc, sC, lat);
  const x = f.cx;
  const z = f.cz;
  m.cyl(x, 0, z, 6.5, 6.5, 1.2, 12, 0.7, 0.7, 0.68);
  const bands = 6;
  const bh = 4.5;
  for (let i = 0; i < bands; i++) {
    const r0 = 4.4 - i * 0.42;
    const r1 = 4.4 - (i + 1) * 0.42;
    const red = i % 2 === 0;
    m.cyl(x, 1.2 + i * bh, z, r0, r1, bh, 14, red ? 0.85 : 0.95, red ? 0.15 : 0.95, red ? 0.12 : 0.93);
  }
  const top = 1.2 + bands * bh;
  m.cyl(x, top, z, 3.2, 3.2, 0.5, 14, 0.15, 0.15, 0.17); // gallery
  m.cyl(x, top + 0.5, z, 1.9, 1.9, 2.4, 10, 0.95, 0.9, 0.55, 1, 1); // lantern
  m.dome(x, top + 2.9, z, 2.3, 1.6, 2.3, 10, 4, 0.8, 0.12, 0.1);
}

/** Large mosque: prayer hall, central dome, four minarets. */
function mosque(ctx: BuildCtx, lat: number, sC: number) {
  const m = ctx.m.plain;
  f.set(ctx.loc, sC, lat);
  fbox(m, f, 0, 0, -0.02, 22, 0.06, 36, [0.8, 0.77, 0.7], [0.82, 0.8, 0.72]); // courtyard
  fbox(m, f, 2, 0, 0, 14, 10, 20, CREAM, [0.9, 0.88, 0.8]);
  fbox(m, f, -5.1, 0, 0.1, 0.3, 5.4, 9, GREEN); // arched portal
  m.dome(f.x(2, 0), 10, f.z(2, 0), 6.5, 6, 6.5, 14, 6, 0.12, 0.55, 0.38);
  m.cyl(f.x(2, 0), 15.8, f.z(2, 0), 0.2, 0.05, 2.4, 6, GOLD[0], GOLD[1], GOLD[2]);
  for (const lx of [-4.5, 8.5]) {
    for (const lz of [-11, 11]) {
      const x = f.x(lx, lz);
      const z = f.z(lx, lz);
      m.cyl(x, 0, z, 1.1, 0.85, 22, 8, 0.97, 0.95, 0.88);
      m.cyl(x, 17, z, 1.5, 1.5, 0.5, 8, GREEN[0], GREEN[1], GREEN[2]);
      m.cyl(x, 22, z, 1.2, 1.2, 0.5, 8, GREEN[0], GREEN[1], GREEN[2]);
      m.dome(x, 22.5, z, 1.0, 2.2, 1.0, 8, 3, 0.12, 0.55, 0.38);
    }
  }
}

export function buildLandmark(ctx: BuildCtx, kind: LandmarkKind) {
  const sC = ctx.s0 + 20;
  const left = kind === "talwar"; // Clifton: the sea is on the right
  const base = sideEdge(ctx.loc, left ? -1 : 1);
  const sign = left ? -1 : 1;
  switch (kind) {
    case "frere":
      return frereHall(ctx, sign * (base + 11), sC);
    case "talwar":
      return teenTalwar(ctx, sign * (base + 13), sC);
    case "lighthouse":
      return lighthouse(ctx, sign * (base + 14), sC);
    case "mosque":
      return mosque(ctx, sign * (base + 13), sC);
  }
}
