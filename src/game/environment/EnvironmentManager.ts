import { Mesher } from "@/game/engine/Mesher";
import { buildLandmark, landmarkFor } from "./Landmarks";
import { CHUNK_LEN } from "@/game/engine/GameConfig";
import { Rng, hash2 } from "@/game/engine/rng";
import type { LocationDef, TimeOfDay } from "@/game/engine/types";
import { buildRoad } from "./RoadGenerator";
import { directionGantry, flyoverStructure, trafficLights } from "./StreetProps";
import { roadMetrics, type BuildCtx, type ChunkMeshers } from "./EnvironmentTypes";
import { buildShahrahEFaisal } from "@/game/locations/ShahrahEFaisal";
import { buildMazarEQuaid } from "@/game/locations/MazarEQuaid";
import { buildClifton } from "@/game/locations/Clifton";
import { buildSaddar } from "@/game/locations/Saddar";
import { buildKarachiHarbour } from "@/game/locations/KarachiHarbour";

const mod = (a: number, n: number) => ((a % n) + n) % n;

const LOC_SEED: Record<string, number> = { faisal: 11, mazar: 23, clifton: 37, saddar: 51, harbour: 67, gulshan: 71, nazimabad: 83, site: 97, korangi: 101 };

/** Shared scratch buffers – every chunk is built here and then copied into a compact geometry. */
let scratch: ChunkMeshers | null = null;

export function getScratch(): ChunkMeshers {
  scratch ??= {
    road: new Mesher(60000),
    plain: new Mesher(260000),
    glass: new Mesher(120000, true),
    concrete: new Mesher(120000, true),
    industrial: new Mesher(80000, true),
    signs: new Mesher(20000, true),
  };
  return scratch;
}

export function chunkHasIntersection(loc: LocationDef, chunk: number): boolean {
  const n = loc.intersectionEvery;
  return chunk >= 3 && n > 0 && mod(chunk, n) === n - 2;
}

export function chunkHasFlyover(loc: LocationDef, chunk: number): boolean {
  const n = loc.flyoverEvery;
  return chunk >= 3 && n > 0 && mod(chunk, n) === n - 3 && !chunkHasIntersection(loc, chunk);
}

/** Absolute s positions covered by intersection zebra/cross street, used by the minimap. */
export function intersectionSpan(chunk: number): [number, number] {
  const s0 = chunk * CHUNK_LEN;
  return [s0 + 12, s0 + 28];
}

export function buildChunk(loc: LocationDef, chunk: number, tod: TimeOfDay): ChunkMeshers {
  const m = getScratch();
  m.road.reset();
  m.plain.reset();
  m.glass.reset();
  m.concrete.reset();
  m.industrial.reset();
  m.signs.reset();

  const s0 = chunk * CHUNK_LEN;
  const hasIntersection = chunkHasIntersection(loc, chunk);
  const hasFlyover = chunkHasFlyover(loc, chunk);
  const { W, bound, edge } = roadMetrics(loc);

  const ctx: BuildCtx = {
    loc,
    chunk,
    s0,
    s1: s0 + CHUNK_LEN,
    rng: new Rng(hash2(chunk, LOC_SEED[loc.id] ?? 1)),
    m,
    tod,
    W,
    bound,
    edge,
    hasIntersection,
    hasFlyover,
    forbidden: hasIntersection || hasFlyover ? [s0 + 10, s0 + 30] : null,
  };
  const landmark = landmarkFor(loc.id, chunk, hasIntersection || hasFlyover);
  if (landmark) ctx.forbidden = [s0 + 2, s0 + 38];

  buildRoad(ctx);

  switch (loc.id) {
    case "faisal":
    case "gulshan":
      buildShahrahEFaisal(ctx);
      break;
    case "mazar":
      buildMazarEQuaid(ctx);
      break;
    case "clifton":
      buildClifton(ctx);
      break;
    case "saddar":
    case "nazimabad":
      buildSaddar(ctx);
      break;
    case "harbour":
    case "site":
    case "korangi":
      buildKarachiHarbour(ctx);
      break;
  }

  if (landmark) buildLandmark(ctx, landmark);
  if (hasIntersection) trafficLights(ctx, s0 + 11);
  if (hasFlyover) flyoverStructure(ctx);
  else if (!hasIntersection && chunk > 2 && mod(chunk, 5) === 2 && loc.id !== "saddar") directionGantry(ctx, s0 + 6);

  return m;
}
