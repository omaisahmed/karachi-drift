"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { CAMERA_PRESETS, QUALITY } from "@/game/engine/GameConfig";
import { GameRun, runtime } from "@/game/engine/GameManager";
import { inputManager } from "@/game/engine/InputManager";
import { damp } from "@/game/engine/rng";
import { LOCATION_BY_ID, roadCenterX, roadYaw } from "@/data/locations";
import { VEHICLE_BY_ID } from "@/data/vehicles";
import KarachiEnvironment from "@/game/environment/KarachiEnvironment";
import SkyDome from "@/game/environment/SkyDome";
import RaceGates from "@/game/environment/RaceGates";
import PlayerVehicle, { type PoseHelpers } from "@/game/vehicles/PlayerVehicle";
import { buildPlayerVehicle } from "@/game/vehicles/VehicleFactory";
import TrafficVehicles from "@/game/traffic/TrafficVehicle";
import Coins from "@/game/systems/Coins";
import Effects from "@/game/systems/Effects";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { MODES } from "@/game/engine/GameConfig";

const tmpLook = new THREE.Vector3();

function RaceCamera({ run }: { run: GameRun }) {
  const { camera } = useThree();
  const state = useRef({ init: false, look: new THREE.Vector3(), fov: 58, roll: 0, dist: 9 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = state.current;
    const p = run.player;
    const settings = useGameStore.getState().settings;
    const preset = CAMERA_PRESETS[settings.cameraDistance];
    const loc = run.loc;

    const carX = roadCenterX(loc, p.s) + p.lat;
    const carZ = -p.s;
    const ratio = Math.min(1.25, Math.abs(p.v) / run.prm.vmax);
    const nitro = run.nitro.active;

    const targetDist = preset.dist + ratio * 1.8 + (nitro ? 1.1 : 0) - Math.max(-0.6, Math.min(0.6, p.accel * 0.03));
    st.dist = damp(st.dist, targetDist, 4, dt);
    const yaw = roadYaw(loc, p.s) - p.psi * 0.32;
    const height = preset.height + run.prm.camLift + ratio * 0.35;

    const dx = carX + Math.sin(yaw) * st.dist;
    const dz = carZ + Math.cos(yaw) * st.dist;

    if (!st.init) {
      st.init = true;
      camera.position.set(dx + 5, height + 6, dz + 12);
      st.look.set(carX, 1.2, carZ);
    }
    const posRate = 9;
    camera.position.x = damp(camera.position.x, dx, posRate, dt);
    camera.position.z = damp(camera.position.z, dz, posRate, dt);
    camera.position.y = damp(camera.position.y, height, 5, dt);

    const lx = carX - Math.sin(yaw) * preset.look;
    const lz = carZ - Math.cos(yaw) * preset.look;
    tmpLook.set(lx, 1.1, lz);
    st.look.x = damp(st.look.x, tmpLook.x, 11, dt);
    st.look.y = damp(st.look.y, tmpLook.y, 8, dt);
    st.look.z = damp(st.look.z, tmpLook.z, 11, dt);

    // shake: collisions + a light rumble while boosting
    const sh = run.shake;
    const rumble = nitro ? 0.035 : 0;
    const jx = (Math.random() - 0.5) * (sh * 0.55 + rumble);
    const jy = (Math.random() - 0.5) * (sh * 0.45 + rumble);
    camera.position.x += jx;
    camera.position.y += jy;

    camera.lookAt(st.look);
    st.roll = damp(st.roll, p.drifting ? -p.slip * 0.28 : 0, 5, dt);
    camera.rotateZ(st.roll + (Math.random() - 0.5) * sh * 0.015);

    const cam = camera as THREE.PerspectiveCamera;
    st.fov = damp(st.fov, 58 + ratio * 13 + (nitro ? 9 : 0), 3, dt);
    if (Math.abs(cam.fov - st.fov) > 0.01) {
      cam.fov = st.fov;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

function RunScene() {
  const store = useGameStore.getState();
  const spec = VEHICLE_BY_ID[store.selectedVehicle];
  const loc = LOCATION_BY_ID[store.selectedLocation];
  const tod = store.timeOfDay;
  const quality = QUALITY[store.settings.quality];
  const sky = loc.sky[tod];

  const run = useMemo(
    () =>
      new GameRun({
        location: loc,
        vehicle: spec,
        geo: buildPlayerVehicle(spec.model, spec.color, spec.accent),
        mode: store.mode,
        tod,
        quality,
        seed: (Date.now() & 0xffffff) | 1,
      }),
    // a new RunScene is mounted (keyed) for every run
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const focus = useRef(0);

  useEffect(() => {
    runtime.run = run;
    inputManager.attach();
    audio.init();
    audio.startEngine();
    audio.startMusic();
    const offPause = inputManager.onPause(() => {
      const s = useGameStore.getState();
      if (s.screen === "playing" && run.status !== "over") s.setPaused(!s.paused);
    });
    const onVis = () => {
      if (document.hidden) {
        const s = useGameStore.getState();
        if (s.screen === "playing" && run.status !== "over") s.setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onVis);
    return () => {
      offPause();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onVis);
      run.dispose();
      if (runtime.run === run) runtime.run = null;
    };
  }, [run]);

  // the pose callback runs after the run has been stepped
  const pose = useMemo(
    () => (g: THREE.Group, h: PoseHelpers) => {
      const p = run.player;
      g.rotation.order = "YXZ";
      g.position.set(roadCenterX(run.loc, p.s) + p.lat, 0, -p.s);
      g.rotation.set(p.pitch, run.yaw, p.roll);
      const front = h.geo.wheels;
      for (let i = 0; i < front.length; i++) {
        const grp = h.wheelGroups[i];
        const mesh = h.wheelMeshes[i];
        if (grp) grp.rotation.y = front[i].z < 0 ? -p.steerVis : 0;
        if (mesh) mesh.rotation.x = -p.wheelSpin;
      }
      const boost = run.nitro.active;
      for (const f of h.flames) {
        f.visible = boost;
        if (boost) {
          const k = 2.2 + Math.random() * 1.5;
          f.scale.set(0.9 + Math.random() * 0.3, 0.9 + Math.random() * 0.3, k);
        }
      }
      const braking = p.braking || p.reversing;
      for (const t of h.tailGlow) t.visible = braking;
    },
    [run],
  );

  useFrame((_, dt) => {
    run.step(dt);
    focus.current = run.player.s;
  });

  const lightDir = sky.sunDir.map((v) => v * 120) as [number, number, number];
  return (
    <>
      <color attach="background" args={[sky.fog]} />
      <fog attach="fog" args={[sky.fog, sky.fogNear, sky.fogFar]} />
      <hemisphereLight args={[sky.ambient, "#8c8878", sky.ambientIntensity]} />
      <directionalLight color={sky.sun} intensity={sky.sunIntensity} position={lightDir} />
      <SkyDome sky={sky} />
      <KarachiEnvironment location={loc} tod={tod} focus={focus} budget={quality.dpr >= 2 ? 2 : 1} />
      {MODES[store.mode].usesRouteLength && (
        <RaceGates loc={loc} every={MODES[store.mode].checkpointEvery} length={loc.routeLength} />
      )}
      <PlayerVehicle spec={spec} pose={pose} />
      <TrafficVehicles run={run} />
      <Coins run={run} />
      <Effects pool={run.particles} />
      <RaceCamera run={run} />
    </>
  );
}

export default function GameScene() {
  const runId = useGameStore((s) => s.runId);
  return <RunScene key={runId} />;
}
