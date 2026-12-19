import type { LocationDef, LocationId, SkyPreset } from "@/game/engine/types";
import {
  FAISAL_PROFILE,
  CLIFTON_PROFILE,
  SADDAR_PROFILE,
  HARBOUR_PROFILE,
  MAZAR_PROFILE,
  SITE_PROFILE,
  NAZIMABAD_PROFILE,
  GULSHAN_PROFILE,
  KORANGI_PROFILE,
} from "./realRoads";

const daySky = (over: Partial<SkyPreset> = {}): SkyPreset => ({
  top: "#3d8ee8",
  horizon: "#bfe6ff",
  fog: "#cfe9fb",
  fogNear: 70,
  fogFar: 430,
  sun: "#fff3d6",
  sunIntensity: 2.1,
  ambient: "#cfe4ff",
  ambientIntensity: 1.25,
  sunDir: [-0.4, 0.85, 0.35],
  water: ["#35c6d6", "#1668a8"],
  ...over,
});

const sunsetSky = (over: Partial<SkyPreset> = {}): SkyPreset => ({
  top: "#3a3f9a",
  horizon: "#ff9a4d",
  fog: "#f0a074",
  fogNear: 60,
  fogFar: 400,
  sun: "#ffb067",
  sunIntensity: 1.8,
  ambient: "#ffd2b0",
  ambientIntensity: 0.95,
  sunDir: [0.2, 0.28, -0.9],
  water: ["#ff9f6b", "#3a3a86"],
  ...over,
});

const BASE_LOCATIONS: LocationDef[] = [
  {
    id: "faisal",
    name: "Shahrah-e-Faisal",
    tagline: "The main artery",
    description:
      "Karachi's wide commercial highway: office towers, plazas, flyovers and fast local traffic.",
    accent: "#22e5ff",
    road: {
      lanes: 6,
      laneWidth: 3.5,
      sidewalk: 5,
      shoulder: 1.4,
      curve: { a1: 26, l1: 620, a2: 9, l2: 230, p1: 0.4, p2: 1.7 },
      profile: FAISAL_PROFILE,
      asphalt: [0.2, 0.21, 0.24],
      marking: [0.95, 0.95, 0.92],
      edgeLine: [1, 0.84, 0.2],
      sidewalkColor: [0.62, 0.62, 0.6],
      barrierA: [0.92, 0.92, 0.9],
      barrierB: [0.78, 0.12, 0.12],
      barrierLeft: true,
      barrierRight: true,
    },
    groundLeft: [0.36, 0.5, 0.26],
    groundRight: [0.4, 0.52, 0.28],
    traffic: { hatch: 4, sedan: 4, van: 2, rickshaw: 1, chingchi: 0.5, bus: 2, truck: 1, bike: 2 },
    trafficSpeed: 1.1,
    routeLength: 3200,
    routeTime: 80,
    intersectionEvery: 11,
    flyoverEvery: 7,
    sky: { day: daySky(), sunset: sunsetSky() },
  },
  {
    id: "mazar",
    name: "Mazar-e-Quaid",
    tagline: "The white marble landmark",
    description:
      "Drive past the Quaid's iconic white marble mausoleum, set in manicured gardens and palms.",
    accent: "#ffd23a",
    road: {
      lanes: 4,
      laneWidth: 3.6,
      sidewalk: 4,
      shoulder: 1.2,
      curve: { a1: 34, l1: 540, a2: 8, l2: 210, p1: 1.1, p2: 0.2 },
      profile: MAZAR_PROFILE,
      asphalt: [0.22, 0.23, 0.26],
      marking: [0.96, 0.96, 0.94],
      edgeLine: [0.96, 0.96, 0.94],
      sidewalkColor: [0.78, 0.76, 0.7],
      barrierA: [0.9, 0.9, 0.88],
      barrierB: [0.2, 0.55, 0.3],
      barrierLeft: true,
      barrierRight: true,
    },
    groundLeft: [0.27, 0.55, 0.24],
    groundRight: [0.3, 0.58, 0.26],
    traffic: { hatch: 5, sedan: 4, van: 1.5, rickshaw: 1.5, chingchi: 1, bus: 1.5, truck: 0.5, bike: 2 },
    trafficSpeed: 1,
    routeLength: 3000,
    routeTime: 78,
    intersectionEvery: 14,
    flyoverEvery: 0,
    sky: { day: daySky(), sunset: sunsetSky() },
  },
  {
    id: "clifton",
    name: "Clifton & Sea View",
    tagline: "Coastal cruising",
    description:
      "A sweeping seaside road along the Arabian Sea: palms, beach, cafés and golden sunsets.",
    accent: "#ff9a4d",
    road: {
      lanes: 4,
      laneWidth: 3.6,
      sidewalk: 4.5,
      shoulder: 1.3,
      curve: { a1: 42, l1: 480, a2: 12, l2: 190, p1: 2.3, p2: 0.9 },
      profile: CLIFTON_PROFILE,
      asphalt: [0.23, 0.24, 0.27],
      marking: [0.97, 0.97, 0.95],
      edgeLine: [0.97, 0.97, 0.95],
      sidewalkColor: [0.84, 0.8, 0.7],
      barrierA: [0.95, 0.95, 0.93],
      barrierB: [0.18, 0.6, 0.75],
      barrierLeft: true,
      barrierRight: true,
    },
    groundLeft: [0.7, 0.66, 0.5],
    groundRight: [0.86, 0.78, 0.58],
    traffic: { hatch: 5, sedan: 5, van: 1, rickshaw: 0.8, chingchi: 0.5, bus: 1, truck: 0.3, bike: 2.5 },
    trafficSpeed: 1.05,
    routeLength: 3400,
    routeTime: 84,
    intersectionEvery: 13,
    flyoverEvery: 0,
    sky: {
      day: daySky(),
      sunset: sunsetSky({ sunDir: [0.55, 0.25, -0.8] }),
    },
  },
  {
    id: "saddar",
    name: "Saddar",
    tagline: "Old Karachi, full speed",
    description:
      "Dense colonial-era streets: narrow lanes, bright signboards, vendors, rickshaws and chaos.",
    accent: "#ff4fa0",
    road: {
      lanes: 3,
      laneWidth: 3.4,
      sidewalk: 3.2,
      shoulder: 0.8,
      curve: { a1: 30, l1: 380, a2: 10, l2: 150, p1: 0.2, p2: 2.6 },
      profile: SADDAR_PROFILE,
      asphalt: [0.2, 0.2, 0.22],
      marking: [0.92, 0.92, 0.88],
      edgeLine: [0.92, 0.92, 0.88],
      sidewalkColor: [0.55, 0.52, 0.48],
      barrierA: [0.85, 0.8, 0.7],
      barrierB: [0.6, 0.5, 0.4],
      barrierLeft: false,
      barrierRight: false,
    },
    groundLeft: [0.5, 0.45, 0.4],
    groundRight: [0.5, 0.45, 0.4],
    traffic: { hatch: 3, sedan: 2, van: 2, rickshaw: 5, chingchi: 3, bus: 2.5, truck: 0.8, bike: 5 },
    trafficSpeed: 0.85,
    routeLength: 2600,
    routeTime: 80,
    intersectionEvery: 8,
    flyoverEvery: 0,
    sky: {
      day: daySky({ horizon: "#e8dcc4", fog: "#e6dcc8", fogNear: 50, fogFar: 340 }),
      sunset: sunsetSky({ fogNear: 45, fogFar: 330 }),
    },
  },
  {
    id: "harbour",
    name: "Karachi Harbour",
    tagline: "Cranes, containers, cargo",
    description:
      "Industrial harbour roads: container yards, shipping cranes, warehouses and heavy trucks.",
    accent: "#5ee08c",
    road: {
      lanes: 4,
      laneWidth: 3.8,
      sidewalk: 3,
      shoulder: 1.5,
      curve: { a1: 22, l1: 700, a2: 7, l2: 260, p1: 0.9, p2: 1.2 },
      profile: HARBOUR_PROFILE,
      asphalt: [0.18, 0.19, 0.2],
      marking: [0.95, 0.95, 0.9],
      edgeLine: [1, 0.84, 0.2],
      sidewalkColor: [0.5, 0.5, 0.5],
      barrierA: [1, 0.84, 0.2],
      barrierB: [0.15, 0.15, 0.16],
      barrierLeft: true,
      barrierRight: true,
    },
    groundLeft: [0.5, 0.5, 0.48],
    groundRight: [0.46, 0.48, 0.5],
    traffic: { hatch: 2, sedan: 2, van: 2, rickshaw: 0.5, chingchi: 0.3, bus: 1, truck: 5, bike: 1.5 },
    trafficSpeed: 0.95,
    routeLength: 3000,
    routeTime: 78,
    intersectionEvery: 12,
    flyoverEvery: 0,
    sky: {
      day: daySky({ horizon: "#cfe0ee", fog: "#d4e2ec" }),
      sunset: sunsetSky(),
    },
  },
];

const baseOf = (id: LocationId): LocationDef => BASE_LOCATIONS.find((l) => l.id === id)!;

const NEW_LOCATIONS: LocationDef[] = [
  {
    ...baseOf("faisal"),
    id: "gulshan",
    name: "Gulshan & University Road",
    tagline: "Students, buses, flyovers",
    description:
      "The busy University Road corridor through Gulshan-e-Iqbal: packed buses, rickshaws, campuses and wide flyovers.",
    accent: "#b46bff",
    road: { ...baseOf("faisal").road, lanes: 5, profile: GULSHAN_PROFILE },
    traffic: { hatch: 4, sedan: 3, van: 2, rickshaw: 2, chingchi: 1, bus: 3, truck: 0.8, bike: 3 },
    trafficSpeed: 1.05,
    routeLength: 3000,
    routeTime: 78,
    flyoverEvery: 8,
  },
  {
    ...baseOf("saddar"),
    id: "nazimabad",
    name: "North Nazimabad",
    tagline: "Neighbourhood rush hour",
    description:
      "Tight residential avenues, bakeries and tailors, chingchis and bikes weaving between school vans.",
    accent: "#4fd1c5",
    road: { ...baseOf("saddar").road, lanes: 4, laneWidth: 3.5, profile: NAZIMABAD_PROFILE },
    traffic: { hatch: 4, sedan: 3, van: 2.5, rickshaw: 2, chingchi: 1.5, bus: 1, truck: 0.5, bike: 3.5 },
    trafficSpeed: 1,
    routeLength: 3000,
    routeTime: 80,
    intersectionEvery: 8,
    flyoverEvery: 0,
  },
  {
    ...baseOf("harbour"),
    id: "site",
    name: "SITE Industrial Area",
    tagline: "Factories and freight",
    description:
      "Karachi's oldest industrial estate: factory walls, loaded trucks, dusty shoulders and long straights.",
    accent: "#f5a524",
    road: { ...baseOf("harbour").road, lanes: 4, profile: SITE_PROFILE },
    traffic: { hatch: 1.5, sedan: 1.5, van: 2, rickshaw: 0.6, chingchi: 0.5, bus: 1, truck: 5.5, bike: 2 },
    trafficSpeed: 0.95,
    routeLength: 3000,
    routeTime: 78,
    intersectionEvery: 10,
  },
  {
    ...baseOf("harbour"),
    id: "korangi",
    name: "Korangi & Landhi",
    tagline: "Container-truck country",
    description:
      "Korangi Road and the Landhi industrial belt: heavy trucks, buses and long, open carriageways.",
    accent: "#ff6b6b",
    road: { ...baseOf("harbour").road, lanes: 4, profile: KORANGI_PROFILE },
    traffic: { hatch: 2, sedan: 2, van: 2, rickshaw: 0.6, chingchi: 0.4, bus: 2, truck: 4.5, bike: 2 },
    trafficSpeed: 1,
    routeLength: 3000,
    routeTime: 76,
    intersectionEvery: 11,
  },
];

export const LOCATIONS: LocationDef[] = [...BASE_LOCATIONS, ...NEW_LOCATIONS];

export const LOCATION_BY_ID: Record<LocationId, LocationDef> = Object.fromEntries(
  LOCATIONS.map((l) => [l.id, l]),
) as Record<LocationId, LocationDef>;

export const DEFAULT_LOCATION: LocationId = "faisal";

/** Where the sea / water lies relative to the road. */
export function hasWater(id: LocationId): "right" | "none" {
  return id === "clifton" || id === "harbour" ? "right" : "none";
}

export function roadHalfWidth(loc: LocationDef): number {
  return (loc.road.lanes * loc.road.laneWidth) / 2;
}

/** Lateral position of the centre of lane i (0 = leftmost). */
export function laneCenter(loc: LocationDef, i: number): number {
  const w = roadHalfWidth(loc);
  return -w + loc.road.laneWidth * (i + 0.5);
}

/** Cubic Hermite sample of a real-road profile: returns [x, dx/ds]. */
function profileAt(pr: { step: number; x: number[] }, s: number): [number, number] {
  const n = pr.x.length;
  const f = Math.max(0, s) / pr.step;
  let i = Math.floor(f);
  if (i >= n - 2) {
    // past the end: continue straight along the last heading
    const slope = (pr.x[n - 1] - pr.x[n - 2]) / pr.step;
    return [pr.x[n - 1] + slope * (s - (n - 1) * pr.step), slope];
  }
  if (i < 0) i = 0;
  const t = f - i;
  const at = (k: number) => pr.x[Math.min(n - 1, Math.max(0, k))];
  const m0 = (at(i + 1) - at(i - 1)) / (2 * pr.step);
  const m1 = (at(i + 2) - at(i)) / (2 * pr.step);
  const p0 = at(i);
  const p1 = at(i + 1);
  const t2 = t * t;
  const t3 = t2 * t;
  const x = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * pr.step * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * pr.step * m1;
  const dx = ((6 * t2 - 6 * t) * p0 + (3 * t2 - 4 * t + 1) * pr.step * m0 + (-6 * t2 + 6 * t) * p1 + (3 * t2 - 2 * t) * pr.step * m1) / pr.step;
  return [x, dx];
}

/** Road centreline x offset at distance s. */
export function roadCenterX(loc: LocationDef, s: number): number {
  const c = loc.road.curve;
  const pr = loc.road.profile;
  if (pr) return profileAt(pr, s)[0];
  return c.a1 * Math.sin(s / c.l1 + c.p1) + c.a2 * Math.sin(s / c.l2 + c.p2) - c.a1 * Math.sin(c.p1) - c.a2 * Math.sin(c.p2);
}

/** d(centerX)/ds */
export function roadSlope(loc: LocationDef, s: number): number {
  const c = loc.road.curve;
  const pr = loc.road.profile;
  if (pr) return profileAt(pr, s)[1];
  return (c.a1 / c.l1) * Math.cos(s / c.l1 + c.p1) + (c.a2 / c.l2) * Math.cos(s / c.l2 + c.p2);
}

/** World yaw so that an object's -Z axis points along the road. */
export function roadYaw(loc: LocationDef, s: number): number {
  return -Math.atan(roadSlope(loc, s));
}
