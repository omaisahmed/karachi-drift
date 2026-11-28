import { clamp, damp, lerp } from "@/game/engine/rng";
import type { InputState } from "@/game/engine/InputManager";
import type { VehicleParams } from "@/game/vehicles/VehicleData";

/**
 * Road-space ("Frenet") arcade vehicle model.
 *   s     distance along the road
 *   lat   lateral offset from the road centreline (+ = right)
 *   psi   heading relative to the road (+ = pointing right)
 *   phi   direction the car is actually travelling relative to the road
 *   slip  psi - phi (the visible drift angle)
 * Tracking the road in this frame means the car follows curves on its own and
 * all gameplay (lanes, traffic, coins, walls) is simple 1-D / 2-D arithmetic.
 */
export interface PlayerState {
  s: number;
  lat: number;
  psi: number;
  phi: number;
  v: number;
  slip: number;
  accel: number;
  steerVis: number;
  roll: number;
  pitch: number;
  wheelSpin: number;
  braking: boolean;
  reversing: boolean;
  drifting: boolean;
  hitCooldown: number;
  bounce: number;
}

export function createPlayerState(s = 0, lat = 0): PlayerState {
  return {
    s, lat, psi: 0, phi: 0, v: 0, slip: 0, accel: 0, steerVis: 0, roll: 0, pitch: 0,
    wheelSpin: 0, braking: false, reversing: false, drifting: false, hitCooldown: 0, bounce: 0,
  };
}

export interface PhysicsEnv {
  /** lateral limit of the drivable area (asphalt + shoulder) */
  bound: number;
  nitro: boolean;
  drift: boolean;
  /** vehicle can accept input */
  live: boolean;
}

export interface PhysicsEvents {
  wallImpact: number; // lateral speed (m/s) of the hit, 0 if none
  scraping: boolean;
}

export function stepVehicle(
  p: PlayerState,
  inp: InputState,
  prm: VehicleParams,
  env: PhysicsEnv,
  dt: number,
  ev: PhysicsEvents,
) {
  ev.wallImpact = 0;
  ev.scraping = false;

  const throttleIn = env.live ? inp.throttle : 0;
  const brakeIn = env.live ? inp.brake : 0;
  const steerIn = env.live ? inp.steer : 0;
  const throttle = env.nitro ? 1 : throttleIn;
  const vCap = prm.vmax * (env.nitro ? 1.22 : 1);
  const spd = Math.abs(p.v);
  const speedK = clamp(spd / (prm.vmax * 0.85), 0, 1);

  // ---- longitudinal -------------------------------------------------------
  let a = 0;
  p.braking = false;
  if (throttle > 0) {
    if (p.v > -0.5) {
      const r = clamp(p.v / vCap, 0, 1);
      a = prm.accel * (env.nitro ? 1.85 : 1) * (1 - Math.pow(r, 2.2));
    } else {
      a = 28; // brake out of reverse
      p.braking = true;
    }
  }
  if (brakeIn > 0 && !env.nitro) {
    if (p.v > 0.6) {
      a -= 32;
      p.braking = true;
    } else {
      a -= 7 * clamp(1 + p.v / 9, 0, 1); // reverse up to ~32 km/h
    }
  }
  if (throttle === 0 && brakeIn === 0) {
    a -= Math.sign(p.v) * Math.min(spd / dt, 2.2 + spd * 0.045);
  }
  if (p.v > vCap) a -= (p.v - vCap) * 1.4;
  if (env.drift) a -= 1.2 + Math.abs(p.slip) * 7;
  a -= Math.abs(p.psi) * Math.max(0, p.v) * 0.18;
  p.v = Math.max(-9, p.v + a * dt);
  p.accel = damp(p.accel, a, 8, dt);
  p.reversing = p.v < -0.5;

  // ---- steering and grip ----------------------------------------------------
  let maxPsi = lerp(0.5, 0.16, speedK) * (0.78 + prm.handling * 0.045);
  if (env.drift && spd > 14) maxPsi = Math.min(0.78, maxPsi * 2.5);
  let target = steerIn * maxPsi * clamp(spd / 4, 0, 1);
  if (p.v < 0) target = -target;
  const steerRate = env.drift ? 5.2 : 6 + prm.handling * 0.7;
  p.psi = damp(p.psi, target, steerRate, dt);
  const grip = env.drift ? 1.5 : 10 + prm.handling * 0.8;
  p.phi = damp(p.phi, p.psi, grip, dt);
  p.slip = p.psi - p.phi;

  // ---- integrate -------------------------------------------------------------
  p.s += p.v * Math.cos(p.phi) * dt;
  p.lat += p.v * Math.sin(p.phi) * dt;

  // ---- walls -----------------------------------------------------------------
  const limit = env.bound - prm.halfWid - 0.12;
  if (Math.abs(p.lat) > limit) {
    const sign = Math.sign(p.lat);
    const outward = p.v * Math.sin(p.phi) * sign;
    p.lat = sign * limit;
    if (outward > 3.2) {
      ev.wallImpact = outward;
      p.v *= 0.9 - Math.min(0.25, outward * 0.012);
      p.phi = -sign * Math.min(0.1, Math.abs(p.phi) * 0.35);
      p.psi *= 0.35;
    } else {
      ev.scraping = p.v > 6;
      p.phi = damp(p.phi, 0, 9, dt);
      p.psi = damp(p.psi, p.psi * (sign * p.psi > 0 ? 0.2 : 1), 6, dt);
      p.v *= 1 - 0.28 * dt;
    }
  }

  // ---- visuals ----------------------------------------------------------------
  p.steerVis = damp(p.steerVis, steerIn * 0.5, 12, dt);
  const lean = steerIn * (0.035 + 0.045 * speedK) * (env.drift ? 1.7 : 1) * (prm.isBike ? 3.2 : 1);
  p.roll = damp(p.roll, lean, 6, dt);
  p.pitch = damp(p.pitch, clamp(p.accel * 0.0028, -0.06, 0.05), 7, dt);
  p.wheelSpin += (p.v / prm.wheelR) * dt;
  p.hitCooldown = Math.max(0, p.hitCooldown - dt);
}

/** Stand-still variant used while the countdown is running. */
export function idleVehicle(p: PlayerState, dt: number) {
  p.v = damp(p.v, 0, 6, dt);
  p.accel = damp(p.accel, 0, 6, dt);
  p.pitch = damp(p.pitch, 0, 6, dt);
  p.roll = damp(p.roll, 0, 6, dt);
}
