import {
  CLEAN_RUN_BONUS,
  COIN_VALUE,
  COMPLETION_BONUS,
  COUNTDOWN_SECONDS,
  DRIFT_COIN_PER_POINTS,
  MAX_DT,
  MAX_TRAFFIC,
  MODES,
  MS_TO_KMH,
  type ModeConfig,
  type QualityPreset,
} from "./GameConfig";
import { inputManager, createInputState, type InputState } from "./InputManager";
import { Rng } from "./rng";
import type { GameMode, LocationDef, TimeOfDay, VehicleSpec } from "./types";
import { laneCenter, roadCenterX, roadYaw } from "@/data/locations";
import { roadMetrics } from "@/game/environment/EnvironmentTypes";
import { gearFor, vehicleParams, type VehicleParams } from "@/game/vehicles/VehicleData";
import type { VehicleGeo } from "@/game/vehicles/VehicleFactory";
import { createPlayerState, idleVehicle, stepVehicle, type PhysicsEvents, type PlayerState } from "@/game/systems/PhysicsSystem";
import { NitroSystem } from "@/game/systems/NitroSystem";
import { DriftSystem } from "@/game/systems/DriftSystem";
import { CoinSystem, type Coin } from "@/game/systems/CoinSystem";
import { ParticlePool } from "@/game/systems/Particles";
import { collidePlayerTraffic, createCollisionEvents } from "@/game/systems/CollisionSystem";
import { audio } from "@/game/systems/AudioManager";
import { TrafficManager } from "@/game/traffic/TrafficManager";
import { updateTraffic, type PlayerProbe } from "@/game/traffic/TrafficAI";
import { useGameStore, type RunResult } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";

export interface RunConfig {
  location: LocationDef;
  vehicle: VehicleSpec;
  geo: VehicleGeo;
  mode: GameMode;
  tod: TimeOfDay;
  quality: QualityPreset;
  seed: number;
}

export type RunStatus = "countdown" | "running" | "over";

const END_DELAY = 1.6;
const HUD_INTERVAL = 0.05;

/** One race. Plain mutable state advanced once per frame by <GameScene/>. */
export class GameRun {
  readonly loc: LocationDef;
  readonly spec: VehicleSpec;
  readonly prm: VehicleParams;
  readonly mode: ModeConfig;
  readonly geo: VehicleGeo;
  readonly quality: QualityPreset;
  readonly bound: number;
  readonly routeLength: number;

  status: RunStatus = "countdown";
  player: PlayerState;
  nitro = new NitroSystem();
  drift = new DriftSystem();
  traffic: TrafficManager;
  coins: CoinSystem;
  particles: ParticlePool;

  time = 0;
  timeLeft = -1;
  maxS = 0;
  coinsCollected = 0;
  coinValue = 0;
  nearMisses = 0;
  nearMissReward = 0;
  crashes = 0;
  maxSpeed = 0;
  health = 100;
  shake = 0;
  /** world yaw of the car, updated every frame for rendering and effects */
  yaw = 0;

  private input: InputState = createInputState();
  private physEv: PhysicsEvents = { wallImpact: 0, scraping: false };
  private colEv = createCollisionEvents();
  private picked: Coin[] = [];
  private rng: Rng;
  private countdownT = COUNTDOWN_SECONDS + 0.35;
  private lastCount = 99;
  private goT = 0;
  private overT = 0;
  private result: RunResult | null = null;
  private reason: RunResult["reason"] = "quit";
  private finished = false;
  private hudT = 0;
  private hornOn = false;
  private nextCheckpoint = 0;
  private streak = 0;
  private sinceCoin = 99;
  private scrapeT = 0;
  private trafficT = 0;
  private smokeAcc = 0;
  private flameAcc = 0;

  constructor(cfg: RunConfig) {
    this.loc = cfg.location;
    this.spec = cfg.vehicle;
    this.prm = vehicleParams(cfg.vehicle);
    this.mode = MODES[cfg.mode];
    this.geo = cfg.geo;
    this.quality = cfg.quality;
    this.rng = new Rng(cfg.seed);
    this.bound = roadMetrics(cfg.location).bound;
    this.routeLength = this.mode.usesRouteLength ? cfg.location.routeLength : 0;

    const lane = Math.max(0, Math.floor(cfg.location.road.lanes / 2) - (cfg.location.road.lanes % 2 === 0 ? 1 : 0));
    this.player = createPlayerState(0, laneCenter(cfg.location, lane));

    this.timeLeft = cfg.mode === "timetrial" ? Math.round(cfg.location.routeTime * 0.75) : this.mode.timer > 0 ? this.mode.timer : -1;
    this.nextCheckpoint = this.mode.checkpointEvery;

    this.traffic = new TrafficManager(cfg.location, cfg.seed ^ 0x9e3779b9);
    this.traffic.onHonk = (type, dist) => audio.honk(type, dist);
    this.coins = new CoinSystem(cfg.location, cfg.seed ^ 0x85ebca6b, 0, this.mode.coinDensity);
    if (this.routeLength > 0) this.coins.limit = this.routeLength - 20;
    this.particles = new ParticlePool(cfg.quality.particles);

    this.traffic.target = this.trafficTarget();
    this.traffic.prefill(90, 430, this.traffic.target);
    this.coins.update(0);

    const hud = useHudStore.getState();
    hud.reset();
    hud.set({
      routeLength: this.routeLength,
      timeLeft: this.timeLeft,
      health: this.mode.health ? 100 : -1,
      countdown: 3,
    });
  }

  // ------------------------------------------------------------------ helpers
  private trafficTarget(): number {
    const lanes = this.loc.road.lanes;
    const difficulty = 1 + Math.min(0.5, this.maxS / 6000);
    const narrow = 1 + (6 - lanes) * 0.1;
    const n = lanes * 4.4 * narrow * this.mode.trafficDensity * difficulty * this.quality.trafficScale;
    return Math.round(Math.min(MAX_TRAFFIC * this.quality.trafficScale + 2, n));
  }

  /** local->world helper for effects: position of a point offset from the car origin. */
  worldPoint(lx: number, lz: number, out: { x: number; z: number }) {
    const p = this.player;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    out.x = roadCenterX(this.loc, p.s) + p.lat + lx * c + lz * s;
    out.z = -p.s - lx * s + lz * c;
  }

  private tmp = { x: 0, z: 0 };

  private toast(text: string, kind: "coin" | "drift" | "info" | "bad" | "good" = "info") {
    useHudStore.getState().pushToast(text, kind);
  }

  // ------------------------------------------------------------------ step
  step(rawDt: number) {
    const dt = Math.min(rawDt, MAX_DT);
    const store = useGameStore.getState();
    const paused = store.paused;
    const p = this.player;

    if (paused) {
      audio.updateEngine(0, 1, 0, 0, false, 0, true);
      if (this.hornOn) {
        audio.horn(false);
        this.hornOn = false;
      }
      return;
    }

    inputManager.read(this.input);
    const inp = this.input;
    const live = this.status === "running";
    if (this.status === "over") {
      inp.throttle = 0;
      inp.steer = 0;
      inp.nitro = false;
      inp.drift = false;
    }

    // ---- countdown -----------------------------------------------------------
    if (this.status === "countdown") {
      this.countdownT -= dt;
      const n = Math.ceil(this.countdownT - 0.35);
      if (n !== this.lastCount && n >= 1 && n <= 3) {
        this.lastCount = n;
        audio.countdownBeep(false);
        useHudStore.getState().set({ countdown: n });
      }
      if (this.countdownT <= 0.35 && this.lastCount !== 0) {
        this.lastCount = 0;
        this.status = "running";
        this.goT = 0.9;
        audio.countdownBeep(true);
        useHudStore.getState().set({ countdown: 0 });
      }
      idleVehicle(p, dt);
    }
    if (this.goT > 0) {
      this.goT -= dt;
      if (this.goT <= 0) useHudStore.getState().set({ countdown: -1 });
    }

    // ---- horn --------------------------------------------------------------------
    const hornWanted = live && inp.horn;
    if (hornWanted !== this.hornOn) {
      this.hornOn = hornWanted;
      audio.horn(hornWanted);
    }

    // ---- driving -------------------------------------------------------------------
    const prevS = p.s;
    if (this.status !== "countdown") {
      const wantDrift = live && inp.drift && (Math.abs(inp.steer) > 0.1 || Math.abs(p.slip) > 0.1) && p.v > 15;
      p.drifting = wantDrift;
      const emptied = this.nitro.update(dt, live && inp.nitro, this.prm.nitroDuration, this.drift.active);
      if (emptied) this.toast("NOS EMPTY", "bad");
      stepVehicle(p, inp, this.prm, { bound: this.bound, nitro: this.nitro.active, drift: wantDrift, live }, dt, this.physEv);
      const end = this.drift.update(dt, p.slip, p.v, wantDrift);
      if (end) this.toast(`DRIFT +${end.score}`, "drift");
      this.time += live ? dt : 0;
      this.maxSpeed = Math.max(this.maxSpeed, p.v * MS_TO_KMH);
    }
    this.yaw = roadYaw(this.loc, p.s) - p.psi;

    // ---- walls -----------------------------------------------------------------------
    if (this.physEv.wallImpact > 0 && p.hitCooldown <= 0) {
      this.onCrash(this.physEv.wallImpact * 0.8, p.s, p.lat + Math.sign(p.lat) * this.prm.halfWid, 0.5);
    }
    this.scrapeT -= dt;
    if (this.physEv.scraping) {
      this.shake = Math.max(this.shake, 0.12);
      if (this.scrapeT <= 0) {
        this.scrapeT = 0.12;
        audio.scrape();
      }
      this.emitSparks(p.s, p.lat + Math.sign(p.lat) * this.prm.halfWid, 1);
    }

    // ---- traffic -------------------------------------------------------------------------
    const probe: PlayerProbe = {
      s: p.s, lat: p.lat, v: p.v, halfWid: this.prm.halfWid, halfLen: this.prm.halfLen, horn: this.hornOn,
    };
    this.trafficT -= dt;
    if (this.trafficT <= 0) {
      this.trafficT = 1;
      this.traffic.target = this.trafficTarget();
    }
    updateTraffic(this.traffic, probe, dt, () => this.rng.f());
    this.traffic.maintain(p.s, 250, 430);

    if (this.status !== "countdown") {
      collidePlayerTraffic(p, this.prm, this.traffic.cars, this.colEv);
      const ce = this.colEv;
      if (ce.impact > 2.5 && p.hitCooldown <= 0) this.onCrash(ce.impact, ce.hitS, ce.hitLat, 1);
      if (ce.nearMisses > 0 && live) {
        const reward = this.mode.nearMiss * ce.nearMisses;
        this.nearMisses += ce.nearMisses;
        this.nearMissReward += reward;
        this.nitro.add(0.08);
        this.toast(`NEAR MISS +${reward}`, "good");
        audio.nearMiss();
      }
    }

    // ---- coins ---------------------------------------------------------------------------------
    this.coins.update(p.s);
    this.sinceCoin += dt;
    if (live && this.coins.collect(prevS, p.s, p.lat, this.prm.halfWid, this.picked) > 0) {
      for (const c of this.picked) this.onCoin(c);
    }

    // ---- mode rules ------------------------------------------------------------------------------
    this.maxS = Math.max(this.maxS, p.s);
    if (live) this.updateMode(dt);

    // ---- effects ---------------------------------------------------------------------------------------
    this.updateEffects(dt, inp);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.particles.update(dt);

    // ---- audio ---------------------------------------------------------------------------------------------
    const ratio = Math.abs(p.v) / this.prm.vmax;
    const g = gearFor(ratio);
    const load = this.nitro.active ? 1 : inp.throttle;
    const screech = p.drifting ? Math.min(1, Math.abs(p.slip) * 2.4) : p.braking && p.v > 22 ? 0.45 : 0;
    audio.updateEngine(g.rpm, g.gear, load, ratio, this.nitro.active, this.status === "over" ? 0 : screech, false);

    // ---- end-of-run delay -------------------------------------------------------------------------------------
    if (this.status === "over" && !this.finished) {
      this.overT -= dt;
      if (this.overT <= 0 && this.result) {
        this.finished = true;
        audio.stopEngine();
        useGameStore.getState().finishRun(this.result);
      }
    }

    // ---- HUD ---------------------------------------------------------------------------------------------------------
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = HUD_INTERVAL;
      this.pushHud(ratio, g.gear);
    }
  }

  private updateMode(dt: number) {
    if (this.timeLeft >= 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }
    if (this.mode.id === "timetrial") {
      if (this.nextCheckpoint > 0 && this.nextCheckpoint < this.routeLength && this.maxS >= this.nextCheckpoint) {
        this.timeLeft += this.mode.checkpointBonus;
        this.nextCheckpoint += this.mode.checkpointEvery;
        this.toast(`CHECKPOINT  +${this.mode.checkpointBonus}s`, "good");
        audio.checkpoint();
        useHudStore.getState().set({ checkpointFlash: performance.now() });
      }
      if (this.maxS >= this.routeLength) this.end("finish");
      else if (this.timeLeft <= 0) this.end("time");
    } else if (this.mode.id === "coinhunt") {
      if (this.timeLeft <= 0) this.end("time");
    }
  }

  private onCoin(c: Coin) {
    this.streak = this.sinceCoin < 1.4 ? this.streak + 1 : 1;
    this.sinceCoin = 0;
    let mult = 1;
    if (this.mode.id === "coinhunt") mult = Math.min(3, 1 + Math.floor(this.streak / 6) * 0.5);
    const value = Math.round(COIN_VALUE * mult);
    this.coinValue += value;
    this.coinsCollected++;
    this.nitro.add(0.015);
    audio.coin(1 + Math.min(this.streak, 12) * 0.025);
    const hud = useHudStore.getState();
    hud.set({ coinPulse: hud.coinPulse + 1 });
    if (mult > 1 && this.streak % 6 === 0) this.toast(`COIN STREAK x${mult}`, "coin");
    // gold sparkle burst
    const x = roadCenterX(this.loc, c.s) + c.lat;
    const z = -c.s;
    for (let i = 0; i < 7 * this.quality.particles / 320; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(2, 5);
      this.particles.spawn("gold", x, c.y, z, Math.cos(a) * sp, this.rng.range(2, 5), Math.sin(a) * sp, 0.55, 0.28, 0.02, 1, 0.82, 0.18, 9, 1.5);
    }
  }

  private onCrash(impact: number, s: number, lat: number, spark: number) {
    const p = this.player;
    p.hitCooldown = 0.4;
    this.crashes++;
    this.drift.cancel();
    const k = Math.min(1, impact / 14);
    this.shake = Math.max(this.shake, 0.3 + k * 0.7);
    audio.crash(k);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(Math.round(30 + k * 70));
    const hud = useHudStore.getState();
    hud.set({ flash: hud.flash + 1 });
    this.emitSparks(s, lat, 6 + Math.round(10 * k * spark));
    if (this.mode.health) {
      this.health = Math.max(0, this.health - Math.max(6, impact * 2.4));
      if (this.health <= 0 && this.status === "running") this.end("destroyed");
    }
  }

  private emitSparks(s: number, lat: number, n: number) {
    const x = roadCenterX(this.loc, s) + lat;
    const z = -s;
    const count = Math.max(1, Math.round(n * this.quality.particles / 320));
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(3, 9);
      this.particles.spawn("spark", x, this.rng.range(0.3, 0.9), z, Math.cos(a) * sp, this.rng.range(1, 5), Math.sin(a) * sp - this.player.v * 0.2, 0.45, 0.14, 0.02, 1, 0.8, 0.3, 14, 1);
    }
  }

  private updateEffects(dt: number, inp: InputState) {
    const p = this.player;
    const pool = this.particles;
    const spawnScale = this.quality.particles / 320;
    const sliding = Math.abs(p.slip) > 0.14 && p.v > 10 && p.drifting;
    const hardBrake = p.braking && p.v > 18;

    if (sliding || hardBrake) {
      this.smokeAcc += dt * (sliding ? 55 : 22) * spawnScale;
      const rear = this.geo.wheels.filter((w) => w.z > 0);
      while (this.smokeAcc >= 1) {
        this.smokeAcc -= 1;
        for (const w of rear) {
          this.worldPoint(w.x, w.z, this.tmp);
          const g = this.rng.range(0.78, 0.9);
          pool.spawn("smoke", this.tmp.x, 0.15, this.tmp.z, this.rng.range(-0.6, 0.6), this.rng.range(0.8, 1.6), -p.v * 0.35 + this.rng.range(-1, 1), 0.9, 0.5, 2.2, g, g, g, 0, 1.2);
        }
      }
    } else {
      this.smokeAcc = 0;
    }

    if (this.nitro.active) {
      this.flameAcc += dt * 70 * spawnScale;
      while (this.flameAcc >= 1) {
        this.flameAcc -= 1;
        for (const e of this.geo.exhaust) {
          this.worldPoint(e[0], e[2] + 0.2, this.tmp);
          pool.spawn("flame", this.tmp.x, e[1], this.tmp.z, this.rng.range(-0.5, 0.5), this.rng.range(-0.2, 0.5), -p.v * 0.45 + this.rng.range(0, 5), 0.28, 0.32, 0.04, 0.35, 0.65, 1, 0, 2);
        }
      }
    } else {
      this.flameAcc = 0;
    }
    void inp;
  }

  // ------------------------------------------------------------------ end
  end(reason: RunResult["reason"]) {
    if (this.status === "over" && reason !== "quit") return;
    const was = this.status;
    this.status = "over";
    this.reason = reason;
    this.overT = reason === "quit" ? 0 : END_DELAY;
    if (this.hornOn) {
      audio.horn(false);
      this.hornOn = false;
    }
    void was;

    const m = this.mode;
    const distance = Math.floor(this.maxS);
    const distanceReward = Math.floor(distance * m.distanceRate);
    const driftReward = Math.floor(this.drift.total / DRIFT_COIN_PER_POINTS);
    const completed = reason === "finish" || (m.id === "coinhunt" && reason === "time");
    let bonus = 0;
    const labels: string[] = [];
    if (reason === "finish") {
      bonus += COMPLETION_BONUS + Math.floor(Math.max(0, this.timeLeft)) * 4;
      labels.push("Race complete + time bonus");
    }
    if (this.crashes === 0 && distance >= 500) {
      bonus += CLEAN_RUN_BONUS;
      labels.push("Clean run");
    }
    const total = this.coinValue + distanceReward + driftReward + this.nearMissReward + bonus;

    this.result = {
      mode: m.id,
      location: this.loc.id,
      vehicle: this.spec.id,
      distance,
      time: this.time,
      coinsCollected: this.coinsCollected,
      coinReward: this.coinValue,
      distanceReward,
      driftReward,
      nearMissReward: this.nearMissReward,
      bonus,
      bonusLabel: labels.join(" + "),
      total,
      driftScore: Math.floor(this.drift.total),
      nearMisses: this.nearMisses,
      maxSpeed: Math.round(this.maxSpeed),
      completed,
      reason,
      newBest: false,
    };

    const banner =
      reason === "finish" ? "FINISH!" : reason === "destroyed" ? "WRECKED" : reason === "time" ? (m.id === "coinhunt" ? "TIME!" : "TIME UP") : "";
    useHudStore.getState().set({ banner });
    if (reason !== "quit") audio.finish(completed);

    if (reason === "quit") {
      this.finished = true;
      audio.stopEngine();
      useGameStore.getState().finishRun(this.result);
    }
  }

  /** Leave the run without a results screen (e.g. restart / unmount). */
  dispose() {
    audio.stopEngine();
    audio.horn(false);
    inputManager.clearAll();
  }

  // ------------------------------------------------------------------ hud
  private pushHud(ratio: number, gear: number) {
    const p = this.player;
    const g = p.v < -0.5 ? "R" : Math.abs(p.v) < 0.8 && this.input.throttle === 0 ? "N" : String(gear);
    useHudStore.getState().set({
      speed: Math.max(0, p.v),
      speedRatio: Math.min(1.25, Math.abs(ratio)),
      gear: g,
      distance: Math.max(0, this.maxS),
      routeLength: this.routeLength,
      timeLeft: this.timeLeft,
      elapsed: this.time,
      runCoins: this.coinValue,
      nitro: this.nitro.level,
      nitroActive: this.nitro.active,
      nitroLocked: this.nitro.locked,
      drifting: p.drifting && this.drift.active,
      driftScore: Math.floor(this.drift.current),
      health: this.mode.health ? this.health : -1,
      boosting: this.nitro.active,
    });
  }
}

/** Live handle for read-only consumers (mini-map). */
export const runtime: { run: GameRun | null } = { run: null };

export { roadCenterX };
