export type GameMode = "freedrive" | "timetrial" | "trafficrush" | "coinhunt";
export type TimeOfDay = "day" | "sunset";
export type VehicleKind = "car" | "bike";
export type QualityLevel = "low" | "medium" | "high";
export type CameraDistance = "near" | "mid" | "far";

export type VehicleModel =
  | "sports"
  | "compact"
  | "racer"
  | "sportbike"
  | "standardbike"
  | "streetbike";

export interface VehicleSpec {
  id: string;
  name: string;
  kind: VehicleKind;
  model: VehicleModel;
  color: string;
  accent: string;
  price: number;
  /** km/h */
  maxSpeed: number;
  /** 1..10 */
  acceleration: number;
  /** 1..10 */
  handling: number;
  /** 1..10 */
  nitro: number;
  blurb: string;
}

export type TrafficType =
  | "hatch"
  | "sedan"
  | "van"
  | "rickshaw"
  | "chingchi"
  | "bus"
  | "truck"
  | "bike";

export type LocationId = "faisal" | "mazar" | "clifton" | "saddar" | "harbour" | "gulshan" | "nazimabad" | "site" | "korangi";

export interface RoadProfile {
  lanes: number;
  laneWidth: number;
  sidewalk: number;
  /** gravel shoulder between asphalt and the barrier */
  shoulder: number;
  curve: { a1: number; l1: number; a2: number; l2: number; p1: number; p2: number };
  /** optional real-world centreline (OpenStreetMap); overrides `curve` when present */
  profile?: { step: number; x: number[] };
  asphalt: [number, number, number];
  marking: [number, number, number];
  edgeLine: [number, number, number];
  sidewalkColor: [number, number, number];
  barrierA: [number, number, number];
  barrierB: [number, number, number];
  /** which side(s) have a hard barrier */
  barrierLeft: boolean;
  barrierRight: boolean;
}

export interface LocationDef {
  id: LocationId;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  road: RoadProfile;
  /** ground colours left / right (rgb 0..1) */
  groundLeft: [number, number, number];
  groundRight: [number, number, number];
  /** relative weights for traffic types */
  traffic: Record<TrafficType, number>;
  /** traffic speed multiplier */
  trafficSpeed: number;
  /** length of the time-trial route in metres */
  routeLength: number;
  /** base time for the time trial in seconds */
  routeTime: number;
  intersectionEvery: number;
  flyoverEvery: number;
  sky: Record<TimeOfDay, SkyPreset>;
}

export interface SkyPreset {
  top: string;
  horizon: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sun: string;
  sunIntensity: number;
  ambient: string;
  ambientIntensity: number;
  sunDir: [number, number, number];
  water: [string, string];
}

export interface Settings {
  sfx: boolean;
  music: boolean;
  sfxVolume: number;
  musicVolume: number;
  quality: QualityLevel;
  cameraDistance: CameraDistance;
  speedUnit: "kmh" | "mph";
}
