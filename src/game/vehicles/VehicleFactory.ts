import * as THREE from "three";
import { Mesher } from "@/game/engine/Mesher";
import { hexToRgb, shade } from "@/game/engine/rng";
import type { TrafficType, VehicleModel } from "@/game/engine/types";

type RGB = readonly [number, number, number];

export interface WheelPoint {
  x: number;
  y: number;
  z: number;
  r: number;
  w: number;
}

export interface VehicleGeo {
  body: THREE.BufferGeometry;
  trim: THREE.BufferGeometry;
  wheel: THREE.BufferGeometry | null;
  wheels: WheelPoint[];
  /** exhaust tip positions (for nitro flames) */
  exhaust: Array<[number, number, number]>;
  length: number;
  width: number;
  height: number;
  /** rear light glow positions (brake lights) */
  tail: Array<[number, number, number]>;
}

const GLASS: RGB = [0.1, 0.17, 0.26];
const GLASS_LIGHT: RGB = [0.22, 0.34, 0.46];
const BLACK: RGB = [0.07, 0.07, 0.08];
const DARK: RGB = [0.14, 0.14, 0.16];
const CHROME: RGB = [0.72, 0.74, 0.78];
const HEAD: RGB = [1, 0.96, 0.78];
const TAIL: RGB = [0.85, 0.08, 0.08];
const AMBER: RGB = [1, 0.62, 0.1];

let scratchBody: Mesher | null = null;
let scratchTrim: Mesher | null = null;
let scratchWheel: Mesher | null = null;

function scratch() {
  scratchBody ??= new Mesher(30000);
  scratchTrim ??= new Mesher(30000);
  scratchWheel ??= new Mesher(3000);
  scratchBody.reset();
  scratchTrim.reset();
  scratchWheel.reset();
  return { body: scratchBody, trim: scratchTrim, wheel: scratchWheel };
}

class Builder {
  body: Mesher;
  trim: Mesher;
  wheelM: Mesher;
  wheels: WheelPoint[] = [];
  exhaust: Array<[number, number, number]> = [];
  tail: Array<[number, number, number]> = [];
  separateWheels: boolean;

  constructor(separateWheels: boolean) {
    const s = scratch();
    this.body = s.body;
    this.trim = s.trim;
    this.wheelM = s.wheel;
    this.separateWheels = separateWheels;
  }

  /** Box centred at (x, z) with base y. */
  b(m: Mesher, x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, roof?: RGB) {
    m.box(x, y, z, w, h, d, 0, c[0], c[1], c[2], null, 3.4, roof);
  }

  wheel(x: number, y: number, z: number, r: number, w: number) {
    this.wheels.push({ x, y, z, r, w });
    if (!this.separateWheels) {
      const tireC: RGB = [0.06, 0.06, 0.07];
      this.trim.cylX(x, y, z, r, w, 8, tireC[0], tireC[1], tireC[2]);
      this.trim.cylX(x + Math.sign(x) * (w / 2 + 0.01), y, z, r * 0.55, 0.04, 8, 0.7, 0.72, 0.76);
    }
  }

  finish(len: number, wid: number, hgt: number): VehicleGeo {
    let wheel: THREE.BufferGeometry | null = null;
    if (this.separateWheels && this.wheels.length > 0) {
      const wm = this.wheelM;
      const w0 = this.wheels[0];
      wm.reset();
      wm.cylX(0, 0, 0, w0.r, w0.w, 10, 0.06, 0.06, 0.07);
      wm.cylX(0.0, 0, 0, w0.r * 0.58, w0.w + 0.04, 8, 0.72, 0.74, 0.78);
      wheel = wm.toGeometry();
    }
    return {
      body: this.body.toGeometry(),
      trim: this.trim.toGeometry(),
      wheel,
      wheels: this.wheels,
      exhaust: this.exhaust,
      tail: this.tail,
      length: len,
      width: wid,
      height: hgt,
    };
  }
}

function lights(g: Builder, zFront: number, zRear: number, hw: number, y: number, size = 0.3) {
  g.b(g.trim, -hw * 0.72, y, zFront, size * 1.5, size * 0.7, 0.1, HEAD);
  g.b(g.trim, hw * 0.72, y, zFront, size * 1.5, size * 0.7, 0.1, HEAD);
  g.b(g.trim, -hw * 0.74, y, zRear, size * 1.7, size * 0.6, 0.1, TAIL);
  g.b(g.trim, hw * 0.74, y, zRear, size * 1.7, size * 0.6, 0.1, TAIL);
  g.tail.push([-hw * 0.74, y + size * 0.3, zRear + 0.06], [hw * 0.74, y + size * 0.3, zRear + 0.06]);
}

// ---------------------------------------------------------------------------
// Player cars
// ---------------------------------------------------------------------------

function sportsCar(color: RGB, accent: RGB, sepWheels: boolean): VehicleGeo {
  const g = new Builder(sepWheels);
  const hw = 0.93;
  // lower hull
  g.body.prism(
    [
      [-2.25, 0.3, hw], [-2.31, 0.56, hw], [-1.9, 0.72, hw], [-1.05, 0.85, hw],
      [0.0, 0.89, hw], [1.2, 0.92, hw], [1.9, 0.98, hw], [2.26, 0.9, hw], [2.28, 0.56, hw], [2.2, 0.3, hw],
    ],
    0, color[0], color[1], color[2],
  );
  // cabin (glass) with tumblehome
  g.trim.prism(
    [[-0.75, 0.88, 0.8], [-0.12, 1.32, 0.6], [0.95, 1.34, 0.6], [1.55, 0.94, 0.8]],
    0, GLASS[0], GLASS[1], GLASS[2],
  );
  // roof slab
  g.b(g.body, 0, 1.31, 0.42, 1.22, 0.07, 1.0, color, shade(color, 1.1));
  // racing stripe on hood / roof / deck
  g.b(g.body, 0, 0.865, -1.15, 0.34, 0.02, 1.7, accent);
  g.b(g.body, 0, 1.375, 0.42, 0.3, 0.02, 1.0, accent);
  g.b(g.body, 0, 0.94, 1.55, 0.34, 0.02, 0.7, accent);
  // front splitter, side skirts, diffuser
  g.b(g.trim, 0, 0.26, -2.26, 1.76, 0.1, 0.35, BLACK);
  g.b(g.trim, -0.93, 0.28, 0, 0.1, 0.18, 2.6, BLACK);
  g.b(g.trim, 0.93, 0.28, 0, 0.1, 0.18, 2.6, BLACK);
  g.b(g.trim, 0, 0.28, 2.2, 1.7, 0.16, 0.3, BLACK);
  // grille
  g.b(g.trim, 0, 0.5, -2.31, 1.0, 0.18, 0.06, BLACK);
  // lights
  lights(g, -2.3, 2.28, hw, 0.64);
  // mirrors
  g.b(g.body, -1.02, 1.0, -0.62, 0.18, 0.14, 0.22, color);
  g.b(g.body, 1.02, 1.0, -0.62, 0.18, 0.14, 0.22, color);
  // rear wing
  g.b(g.body, -0.68, 0.98, 1.95, 0.08, 0.5, 0.2, accent);
  g.b(g.body, 0.68, 0.98, 1.95, 0.08, 0.5, 0.2, accent);
  g.b(g.body, 0, 1.46, 2.05, 1.95, 0.07, 0.62, accent, shade(accent, 1.25));
  g.b(g.body, -1.0, 1.4, 2.05, 0.06, 0.2, 0.62, accent);
  g.b(g.body, 1.0, 1.4, 2.05, 0.06, 0.2, 0.62, accent);
  // exhausts
  g.b(g.trim, -0.45, 0.34, 2.32, 0.2, 0.2, 0.18, CHROME);
  g.b(g.trim, 0.45, 0.34, 2.32, 0.2, 0.2, 0.18, CHROME);
  g.exhaust.push([-0.45, 0.44, 2.42], [0.45, 0.44, 2.42]);
  for (const x of [-0.9, 0.9]) {
    g.wheel(x, 0.36, -1.4, 0.36, 0.3);
    g.wheel(x, 0.37, 1.38, 0.37, 0.32);
  }
  return g.finish(4.6, 1.95, 1.5);
}

function racerCar(color: RGB, accent: RGB, sepWheels: boolean): VehicleGeo {
  const g = new Builder(sepWheels);
  const hw = 1.0;
  g.body.prism(
    [
      [-2.5, 0.26, hw], [-2.55, 0.46, hw], [-1.9, 0.6, hw], [-0.9, 0.72, hw],
      [0.2, 0.78, hw], [1.4, 0.82, hw], [2.2, 0.86, hw], [2.45, 0.7, hw], [2.45, 0.28, hw],
    ],
    0, color[0], color[1], color[2],
  );
  g.trim.prism(
    [[-0.55, 0.76, 0.66], [0.0, 1.14, 0.46], [0.75, 1.14, 0.5], [1.2, 0.84, 0.72]],
    0, GLASS[0], GLASS[1], GLASS[2],
  );
  g.b(g.body, 0, 1.13, 0.4, 0.9, 0.06, 0.8, color);
  // central stripes
  g.b(g.body, -0.2, 0.74, -1.3, 0.18, 0.02, 1.8, accent);
  g.b(g.body, 0.2, 0.74, -1.3, 0.18, 0.02, 1.8, accent);
  // air intakes
  g.b(g.trim, -0.55, 0.78, -0.2, 0.3, 0.14, 0.7, BLACK);
  g.b(g.trim, 0.55, 0.78, -0.2, 0.3, 0.14, 0.7, BLACK);
  // aero: splitter, skirts, diffuser
  g.b(g.body, 0, 0.18, -2.6, 2.1, 0.07, 0.55, accent);
  g.b(g.trim, -1.0, 0.24, 0, 0.1, 0.2, 3.2, BLACK);
  g.b(g.trim, 1.0, 0.24, 0, 0.1, 0.2, 3.2, BLACK);
  g.b(g.trim, 0, 0.28, 2.42, 1.9, 0.2, 0.2, BLACK);
  lights(g, -2.52, 2.47, hw, 0.52, 0.28);
  // huge rear wing
  g.b(g.body, -0.8, 0.88, 2.1, 0.1, 0.75, 0.25, accent);
  g.b(g.body, 0.8, 0.88, 2.1, 0.1, 0.75, 0.25, accent);
  g.b(g.body, 0, 1.6, 2.2, 2.3, 0.08, 0.8, accent, shade(accent, 1.3));
  g.b(g.body, 0, 1.52, 2.2, 2.3, 0.07, 0.6, color);
  g.b(g.body, -1.2, 1.45, 2.2, 0.07, 0.35, 0.85, accent);
  g.b(g.body, 1.2, 1.45, 2.2, 0.07, 0.35, 0.85, accent);
  g.b(g.trim, -0.35, 0.44, 2.5, 0.22, 0.22, 0.2, CHROME);
  g.b(g.trim, 0.35, 0.44, 2.5, 0.22, 0.22, 0.2, CHROME);
  g.exhaust.push([-0.35, 0.55, 2.62], [0.35, 0.55, 2.62]);
  for (const x of [-1.0, 1.0]) {
    g.wheel(x, 0.38, -1.55, 0.38, 0.36);
    g.wheel(x, 0.4, 1.5, 0.4, 0.4);
  }
  return g.finish(5.1, 2.2, 1.7);
}

function compactCar(color: RGB, accent: RGB, sepWheels: boolean): VehicleGeo {
  const g = new Builder(sepWheels);
  const hw = 0.82;
  g.body.prism(
    [
      [-1.8, 0.3, hw], [-1.84, 0.62, hw], [-1.5, 0.8, hw], [-0.6, 0.9, hw],
      [0.9, 0.95, hw], [1.7, 1.0, hw], [1.82, 0.7, hw], [1.78, 0.3, hw],
    ],
    0, color[0], color[1], color[2],
  );
  g.trim.prism(
    [[-0.7, 0.92, 0.72], [-0.2, 1.5, 0.64], [1.2, 1.56, 0.66], [1.72, 0.98, 0.76]],
    0, GLASS[0], GLASS[1], GLASS[2],
  );
  g.b(g.body, 0, 1.52, 0.52, 1.28, 0.07, 1.4, color, shade(color, 1.1));
  g.b(g.body, 0, 0.95, -1.0, 0.7, 0.02, 1.3, accent);
  g.b(g.body, 0, 1.585, 0.52, 0.6, 0.02, 1.4, accent);
  g.b(g.trim, 0, 0.42, -1.85, 0.9, 0.2, 0.06, BLACK);
  lights(g, -1.84, 1.82, hw, 0.62, 0.3);
  g.b(g.body, -0.9, 1.05, -0.55, 0.16, 0.13, 0.2, color);
  g.b(g.body, 0.9, 1.05, -0.55, 0.16, 0.13, 0.2, color);
  g.b(g.trim, -0.35, 0.34, 1.86, 0.18, 0.16, 0.14, CHROME);
  g.exhaust.push([-0.35, 0.4, 1.95]);
  for (const x of [-0.8, 0.8]) {
    g.wheel(x, 0.32, -1.12, 0.32, 0.26);
    g.wheel(x, 0.32, 1.1, 0.32, 0.26);
  }
  return g.finish(3.7, 1.7, 1.6);
}

// ---------------------------------------------------------------------------
// Motorcycles
// ---------------------------------------------------------------------------

function bike(model: "sportbike" | "standardbike" | "streetbike", color: RGB, accent: RGB, sepWheels: boolean, rider = true): VehicleGeo {
  const g = new Builder(sepWheels);
  const sport = model === "sportbike";
  const std = model === "standardbike";
  const wr = sport ? 0.34 : std ? 0.33 : 0.34;
  const wb = 1.0; // half wheel base
  g.wheel(0, wr, -wb, wr, 0.2);
  g.wheel(0, wr, wb, wr + (sport ? 0.01 : 0), sport ? 0.26 : 0.22);
  // fork + handlebar
  g.b(g.trim, 0, 0.36, -wb + 0.04, 0.1, 0.62, 0.1, CHROME);
  g.b(g.trim, 0, 0.98, -wb + 0.1, 0.78, 0.07, 0.07, BLACK);
  // engine block
  g.b(g.trim, 0, 0.32, -0.05, 0.42, 0.5, 0.62, [0.22, 0.23, 0.26]);
  // frame / tank
  if (sport) {
    // fairing
    g.body.prism([[-1.05, 0.52, 0.2], [-0.82, 1.02, 0.22], [-0.2, 0.98, 0.26], [0.35, 0.8, 0.22], [0.35, 0.42, 0.2]], 0, color[0], color[1], color[2]);
    g.b(g.trim, 0, 0.9, -0.82, 0.3, 0.3, 0.06, GLASS_LIGHT); // screen
    g.b(g.body, 0, 0.82, 0.1, 0.36, 0.34, 0.6, color); // tank
    g.b(g.body, 0, 0.7, 0.88, 0.22, 0.18, 0.5, accent); // tail
    g.b(g.trim, 0, 0.66, 0.34, 0.3, 0.1, 0.55, BLACK); // seat
  } else if (std) {
    g.b(g.body, 0, 0.78, -0.18, 0.34, 0.3, 0.55, color); // tank
    g.b(g.trim, 0, 0.74, 0.5, 0.3, 0.1, 0.8, BLACK); // long seat
    g.b(g.body, 0, 0.62, 0.62, 0.34, 0.1, 0.55, accent); // rear cover
  } else {
    g.b(g.body, 0, 0.8, -0.15, 0.34, 0.34, 0.5, color);
    g.b(g.trim, 0, 0.72, 0.5, 0.3, 0.1, 0.6, BLACK);
    g.b(g.body, 0, 0.66, 0.88, 0.2, 0.14, 0.4, accent);
  }
  g.b(g.trim, 0, 0.7, -0.78, 0.34, 0.3, 0.18, HEAD); // headlight pod
  g.b(g.trim, 0, 0.62, wb + 0.28, 0.22, 0.1, 0.1, TAIL);
  g.tail.push([0, 0.68, wb + 0.34]);
  // exhaust
  g.b(g.trim, 0.2, 0.28, 0.9, 0.12, 0.12, 0.7, CHROME);
  g.exhaust.push([0.2, 0.34, 1.28]);
  // swing arm
  g.b(g.trim, 0, 0.3, 0.55, 0.1, 0.1, 0.9, DARK);

  if (rider) {
    const suit: RGB = shade(accent, 1.2);
    const helmet: RGB = sport ? [0.9, 0.9, 0.92] : [0.12, 0.12, 0.14];
    // legs
    g.b(g.body, -0.2, 0.55, 0.1, 0.16, 0.5, 0.5, suit);
    g.b(g.body, 0.2, 0.55, 0.1, 0.16, 0.5, 0.5, suit);
    // torso leaning forward
    g.body.prism([[0.45, 0.92, 0.22], [0.05, 1.5, 0.22], [-0.2, 1.46, 0.2], [0.05, 0.9, 0.22]], 0, suit[0], suit[1], suit[2]);
    // arms
    g.b(g.body, -0.34, 1.04, -0.35, 0.12, 0.12, 0.7, suit);
    g.b(g.body, 0.34, 1.04, -0.35, 0.12, 0.12, 0.7, suit);
    // helmet
    g.body.dome(0, 1.46, -0.3, 0.24, 0.28, 0.26, 8, 3, helmet[0], helmet[1], helmet[2]);
    g.b(g.trim, 0, 1.52, -0.54, 0.3, 0.1, 0.05, GLASS);
  }
  return g.finish(2.3, 0.7, 1.8);
}

// ---------------------------------------------------------------------------
// Traffic
// ---------------------------------------------------------------------------

function trafficHatch(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const hw = 0.8;
  const c: RGB = [1, 1, 1];
  g.body.prism(
    [[-1.75, 0.28, hw], [-1.8, 0.62, hw], [-1.4, 0.8, hw], [-0.5, 0.88, hw], [0.9, 0.9, hw], [1.7, 0.95, hw], [1.78, 0.65, hw], [1.75, 0.28, hw]],
    0, c[0], c[1], c[2],
  );
  g.trim.prism(
    [[-0.65, 0.88, 0.72], [-0.15, 1.42, 0.62], [1.1, 1.46, 0.64], [1.65, 0.94, 0.74]],
    0, GLASS[0], GLASS[1], GLASS[2],
  );
  g.b(g.body, 0, 1.43, 0.5, 1.24, 0.06, 1.3, c);
  lights(g, -1.8, 1.78, hw, 0.6);
  for (const x of [-0.78, 0.78]) {
    g.wheel(x, 0.3, -1.05, 0.3, 0.24);
    g.wheel(x, 0.3, 1.05, 0.3, 0.24);
  }
  return g.finish(3.6, 1.65, 1.5);
}

function trafficSedan(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const hw = 0.88;
  const c: RGB = [1, 1, 1];
  g.body.prism(
    [[-2.2, 0.3, hw], [-2.26, 0.62, hw], [-1.7, 0.82, hw], [-0.7, 0.9, hw], [1.4, 0.92, hw], [2.1, 0.98, hw], [2.22, 0.72, hw], [2.18, 0.3, hw]],
    0, c[0], c[1], c[2],
  );
  g.trim.prism(
    [[-0.8, 0.9, 0.78], [-0.2, 1.38, 0.64], [0.9, 1.38, 0.64], [1.4, 0.94, 0.78]],
    0, GLASS[0], GLASS[1], GLASS[2],
  );
  g.b(g.body, 0, 1.37, 0.35, 1.28, 0.06, 1.0, c);
  lights(g, -2.26, 2.22, hw, 0.64);
  for (const x of [-0.86, 0.86]) {
    g.wheel(x, 0.33, -1.35, 0.33, 0.26);
    g.wheel(x, 0.33, 1.35, 0.33, 0.26);
  }
  return g.finish(4.5, 1.8, 1.45);
}

function trafficVan(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const c: RGB = [1, 1, 1];
  g.b(g.body, 0, 0.4, 0.55, 1.85, 1.6, 3.4, c, shade(c, 1.05)); // cargo box
  g.body.prism([[-2.4, 0.35, 0.92], [-2.45, 0.8, 0.92], [-1.7, 1.0, 0.92], [-1.0, 1.9, 0.92], [-1.0, 0.35, 0.92]], 0, c[0], c[1], c[2]);
  g.trim.prism([[-1.55, 1.0, 0.86], [-0.95, 1.85, 0.86], [-0.95, 1.0, 0.86]], 0, GLASS[0], GLASS[1], GLASS[2]);
  g.b(g.trim, 0, 0.3, -2.4, 1.8, 0.2, 0.15, BLACK);
  lights(g, -2.44, 2.28, 0.9, 0.7);
  g.b(g.trim, 0, 0.9, 2.26, 0.05, 1.0, 0.04, DARK);
  g.b(g.trim, -0.92, 1.4, 0.55, 0.04, 0.5, 2.2, [0.8, 0.12, 0.12]); // stripe
  g.b(g.trim, 0.92, 1.4, 0.55, 0.04, 0.5, 2.2, [0.8, 0.12, 0.12]);
  for (const x of [-0.9, 0.9]) {
    g.wheel(x, 0.36, -1.5, 0.36, 0.28);
    g.wheel(x, 0.36, 1.45, 0.36, 0.28);
  }
  return g.finish(4.9, 1.9, 2.1);
}

function trafficRickshaw(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const c: RGB = [1, 1, 1];
  const black: RGB = [0.08, 0.08, 0.09];
  // floor + body
  g.b(g.body, 0, 0.3, 0.2, 1.2, 0.5, 1.9, c);
  g.b(g.trim, 0, 0.8, 0.6, 1.1, 0.5, 0.9, [0.78, 0.2, 0.2]); // seat back
  // front nose + windscreen
  g.body.prism([[-1.3, 0.3, 0.42], [-1.35, 0.7, 0.42], [-0.9, 0.95, 0.46], [-0.7, 0.3, 0.5]], 0, c[0], c[1], c[2]);
  g.trim.prism([[-0.85, 0.95, 0.5], [-0.62, 1.55, 0.5], [-0.62, 0.95, 0.5]], 0, GLASS_LIGHT[0], GLASS_LIGHT[1], GLASS[2]);
  // canopy: black vinyl roof on poles
  g.b(g.trim, 0, 1.58, 0.1, 1.4, 0.08, 2.1, black, [0.14, 0.14, 0.16]);
  g.b(g.body, 0, 1.54, 0.1, 1.3, 0.05, 1.9, c);
  for (const x of [-0.58, 0.58]) {
    g.b(g.trim, x, 0.8, -0.8, 0.06, 0.8, 0.06, BLACK);
    g.b(g.trim, x, 0.8, 1.05, 0.06, 0.8, 0.06, BLACK);
  }
  // headlight, tail
  g.b(g.trim, 0, 0.55, -1.36, 0.3, 0.2, 0.1, HEAD);
  g.b(g.trim, 0, 0.6, 1.17, 0.5, 0.18, 0.08, TAIL);
  g.tail.push([0, 0.7, 1.22]);
  // decorative stripe + fender
  g.b(g.trim, 0, 0.46, -0.2, 1.24, 0.1, 1.2, [1, 0.82, 0.15]);
  g.wheel(0, 0.28, -1.0, 0.28, 0.14);
  g.wheel(-0.6, 0.28, 0.85, 0.28, 0.2);
  g.wheel(0.6, 0.28, 0.85, 0.28, 0.2);
  return g.finish(2.7, 1.45, 1.7);
}

function trafficChingchi(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const c: RGB = [1, 1, 1];
  // motorbike front
  g.b(g.trim, 0, 0.3, -1.3, 0.12, 0.2, 0.6, DARK);
  g.b(g.body, 0, 0.7, -1.4, 0.4, 0.3, 0.6, c);
  g.b(g.trim, 0, 0.98, -1.5, 0.7, 0.06, 0.06, BLACK);
  g.b(g.trim, 0, 0.62, -1.85, 0.3, 0.26, 0.14, HEAD);
  // driver
  g.b(g.body, 0, 0.7, -0.8, 0.5, 0.12, 0.5, [0.1, 0.1, 0.1]);
  g.b(g.trim, 0, 0.82, -0.7, 0.45, 0.8, 0.3, [0.25, 0.4, 0.55]);
  g.body.dome(0, 1.55, -0.75, 0.2, 0.24, 0.2, 7, 3, 0.85, 0.7, 0.55);
  // passenger cart
  g.b(g.body, 0, 0.45, 0.65, 1.55, 0.35, 2.2, c);
  g.b(g.trim, 0, 0.8, 0.65, 1.45, 0.1, 2.0, [0.65, 0.4, 0.2], [0.75, 0.5, 0.3]); // bench
  g.b(g.trim, 0, 1.2, 1.7, 1.4, 0.7, 0.1, [0.65, 0.4, 0.2]); // backrest
  // canopy
  g.b(g.body, 0, 1.95, 0.7, 1.7, 0.08, 2.3, c, shade(c, 1.1));
  g.b(g.trim, 0, 1.88, 0.7, 1.74, 0.08, 2.34, [0.95, 0.75, 0.1]);
  for (const x of [-0.75, 0.75]) {
    g.b(g.trim, x, 0.8, -0.35, 0.05, 1.15, 0.05, BLACK);
    g.b(g.trim, x, 0.8, 1.7, 0.05, 1.15, 0.05, BLACK);
  }
  g.b(g.trim, 0, 0.55, 1.78, 1.2, 0.18, 0.08, TAIL);
  g.tail.push([-0.4, 0.63, 1.83], [0.4, 0.63, 1.83]);
  g.wheel(0, 0.3, -1.3, 0.3, 0.14);
  g.wheel(-0.75, 0.3, 1.3, 0.3, 0.18);
  g.wheel(0.75, 0.3, 1.3, 0.3, 0.18);
  return g.finish(3.8, 1.8, 2.1);
}

function trafficBus(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const c: RGB = [1, 1, 1];
  const L = 10.4;
  const z0 = -L / 2;
  // main body
  g.b(g.body, 0, 0.55, 0, 2.5, 2.4, L, c, shade(c, 1.05));
  // window band, both sides
  g.b(g.trim, -1.255, 1.5, 0.3, 0.05, 0.95, L - 2.4, GLASS);
  g.b(g.trim, 1.255, 1.5, 0.3, 0.05, 0.95, L - 2.4, GLASS);
  // windscreen
  g.b(g.trim, 0, 1.45, z0 - 0.02, 2.2, 1.2, 0.05, GLASS);
  // painted stripes (static, bright)
  g.b(g.trim, -1.26, 0.95, 0, 0.04, 0.2, L - 0.2, [1, 0.82, 0.1]);
  g.b(g.trim, 1.26, 0.95, 0, 0.04, 0.2, L - 0.2, [1, 0.82, 0.1]);
  g.b(g.trim, -1.26, 2.4, 0, 0.04, 0.18, L - 0.2, [0.9, 0.1, 0.15]);
  g.b(g.trim, 1.26, 2.4, 0, 0.04, 0.18, L - 0.2, [0.9, 0.1, 0.15]);
  g.b(g.trim, -1.26, 0.6, 0, 0.04, 0.2, L - 0.2, [0.1, 0.5, 0.25]);
  g.b(g.trim, 1.26, 0.6, 0, 0.04, 0.2, L - 0.2, [0.1, 0.5, 0.25]);
  // destination board
  g.b(g.trim, 0, 2.55, z0 - 0.03, 1.8, 0.3, 0.06, [0.05, 0.05, 0.06]);
  g.b(g.trim, 0, 2.6, z0 - 0.07, 1.5, 0.2, 0.03, [1, 0.7, 0.1]);
  // front bumper + grille + lights
  g.b(g.trim, 0, 0.35, z0 - 0.06, 2.55, 0.35, 0.18, [0.85, 0.85, 0.85]);
  g.b(g.trim, -0.9, 0.85, z0 - 0.03, 0.35, 0.3, 0.06, HEAD);
  g.b(g.trim, 0.9, 0.85, z0 - 0.03, 0.35, 0.3, 0.06, HEAD);
  // rear
  g.b(g.trim, 0, 0.35, -z0 + 0.06, 2.55, 0.3, 0.18, [0.85, 0.85, 0.85]);
  g.b(g.trim, -0.9, 0.95, -z0 + 0.03, 0.35, 0.35, 0.06, TAIL);
  g.b(g.trim, 0.9, 0.95, -z0 + 0.03, 0.35, 0.35, 0.06, TAIL);
  g.b(g.trim, 0, 1.6, -z0 + 0.03, 1.8, 0.9, 0.05, GLASS);
  g.tail.push([-0.9, 1.1, -z0 + 0.06], [0.9, 1.1, -z0 + 0.06]);
  // roof rack + luggage
  g.b(g.trim, 0, 2.97, 0.2, 2.2, 0.14, L - 2.5, [0.25, 0.25, 0.28]);
  g.b(g.trim, -0.4, 3.11, 1.0, 0.9, 0.5, 2.2, [0.75, 0.55, 0.3]);
  g.b(g.trim, 0.5, 3.11, -0.8, 1.1, 0.4, 1.6, [0.3, 0.45, 0.7]);
  for (const x of [-1.2, 1.2]) {
    g.wheel(x, 0.5, -3.1, 0.5, 0.3);
    g.wheel(x, 0.5, 2.9, 0.5, 0.34);
  }
  return g.finish(L, 2.55, 3.1);
}

function trafficTruck(sep: boolean): VehicleGeo {
  const g = new Builder(sep);
  const c: RGB = [1, 1, 1];
  const art: RGB[] = [[0.9, 0.12, 0.18], [1, 0.82, 0.1], [0.1, 0.55, 0.3], [0.15, 0.4, 0.85], [0.95, 0.5, 0.1]];
  // cab
  g.b(g.body, 0, 0.7, -3.3, 2.3, 2.1, 1.9, c);
  g.b(g.trim, 0, 1.55, -4.26, 2.0, 0.85, 0.05, GLASS);
  g.b(g.trim, -1.16, 1.55, -3.4, 0.04, 0.7, 1.0, GLASS);
  g.b(g.trim, 1.16, 1.55, -3.4, 0.04, 0.7, 1.0, GLASS);
  g.b(g.trim, 0, 0.55, -4.3, 2.3, 0.5, 0.15, [0.82, 0.82, 0.84]); // bumper
  g.b(g.trim, -0.8, 0.95, -4.28, 0.35, 0.3, 0.05, HEAD);
  g.b(g.trim, 0.8, 0.95, -4.28, 0.35, 0.3, 0.05, HEAD);
  // chassis + flatbed
  g.b(g.trim, 0, 0.5, 0.0, 1.6, 0.35, 8.6, [0.18, 0.18, 0.2]);
  g.b(g.body, 0, 0.9, 0.9, 2.45, 0.28, 6.4, c);
  // decorated side panels (truck art)
  for (let i = 0; i < 5; i++) {
    const z = -1.6 + i * 1.3;
    const col = art[i % art.length];
    g.b(g.trim, -1.24, 1.18, z, 0.06, 1.15, 1.15, col);
    g.b(g.trim, 1.24, 1.18, z, 0.06, 1.15, 1.15, art[(i + 2) % art.length]);
    g.b(g.trim, -1.27, 1.55, z, 0.04, 0.35, 0.8, [1, 1, 1]);
    g.b(g.trim, 1.27, 1.55, z, 0.04, 0.35, 0.8, [1, 1, 1]);
  }
  g.b(g.body, 0, 2.35, 0.9, 2.5, 0.12, 6.5, c); // top rail
  g.b(g.trim, 0, 1.0, -2.3, 2.4, 1.5, 0.12, art[0]); // bulkhead
  // tail
  g.b(g.trim, -0.9, 0.85, 4.18, 0.35, 0.22, 0.06, TAIL);
  g.b(g.trim, 0.9, 0.85, 4.18, 0.35, 0.22, 0.06, TAIL);
  g.tail.push([-0.9, 0.95, 4.22], [0.9, 0.95, 4.22]);
  g.b(g.trim, 0, 0.42, 4.3, 2.3, 0.28, 0.14, [0.8, 0.8, 0.82]);
  for (const x of [-1.15, 1.15]) {
    g.wheel(x, 0.5, -3.3, 0.5, 0.3);
    g.wheel(x, 0.5, 2.0, 0.5, 0.34);
    g.wheel(x, 0.5, 3.3, 0.5, 0.34);
  }
  return g.finish(8.6, 2.5, 2.6);
}

function trafficBike(sep: boolean): VehicleGeo {
  const b = bike("standardbike", [1, 1, 1], [0.28, 0.4, 0.55], sep, true);
  return b;
}

const cache = new Map<string, VehicleGeo>();

function key(parts: Array<string | boolean>) {
  return parts.join("|");
}

/** Player vehicle (body paint baked into vertex colours, wheels separate so they can spin). */
export function buildPlayerVehicle(model: VehicleModel, colorHex: string, accentHex: string): VehicleGeo {
  const k = key(["p", model, colorHex, accentHex]);
  const hit = cache.get(k);
  if (hit) return hit;
  const c = hexToRgb(colorHex);
  const a = hexToRgb(accentHex);
  let geo: VehicleGeo;
  switch (model) {
    case "sports":
      geo = sportsCar(c, a, true);
      break;
    case "racer":
      geo = racerCar(c, a, true);
      break;
    case "compact":
      geo = compactCar(c, a, true);
      break;
    case "sportbike":
    case "standardbike":
    case "streetbike":
      geo = bike(model, c, a, true);
      break;
  }
  cache.set(k, geo);
  return geo;
}

/** Traffic vehicle geometry: body is white (tinted per instance), wheels merged into the trim. */
export function buildTrafficVehicle(type: TrafficType): VehicleGeo {
  const k = key(["t", type]);
  const hit = cache.get(k);
  if (hit) return hit;
  let geo: VehicleGeo;
  switch (type) {
    case "hatch":
      geo = trafficHatch(false);
      break;
    case "sedan":
      geo = trafficSedan(false);
      break;
    case "van":
      geo = trafficVan(false);
      break;
    case "rickshaw":
      geo = trafficRickshaw(false);
      break;
    case "chingchi":
      geo = trafficChingchi(false);
      break;
    case "bus":
      geo = trafficBus(false);
      break;
    case "truck":
      geo = trafficTruck(false);
      break;
    case "bike":
      geo = trafficBike(false);
      break;
  }
  cache.set(k, geo);
  return geo;
}

export function disposeVehicleCache() {
  cache.forEach((g) => {
    g.body.dispose();
    g.trim.dispose();
    g.wheel?.dispose();
  });
  cache.clear();
}

export const _unused = { AMBER };
