"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { LOCATION_BY_ID, roadCenterX, roadYaw } from "@/data/locations";
import { VEHICLE_BY_ID } from "@/data/vehicles";
import { CHUNK_LEN } from "@/game/engine/GameConfig";
import { damp } from "@/game/engine/rng";
import KarachiEnvironment from "@/game/environment/KarachiEnvironment";
import SkyDome from "@/game/environment/SkyDome";
import { MAZAR_OFFSET } from "@/game/locations/MazarEQuaid";
import PlayerVehicle, { type PoseHelpers } from "@/game/vehicles/PlayerVehicle";
import { useGameStore } from "@/store/gameStore";
import { showcaseInput, useUiStore } from "@/store/uiStore";

/** Where along the road the showcase car stands (the Mazar sits next to the mausoleum). */
function stageDistance(id: string): number {
  return id === "mazar" ? MAZAR_OFFSET * CHUNK_LEN + 24 : 4 * CHUNK_LEN + 14;
}

function Podium({ accent }: { accent: string }) {
  const parts = useMemo(
    () => ({
      disc: new THREE.CylinderGeometry(3.3, 3.5, 0.24, 48),
      ring: new THREE.TorusGeometry(3.35, 0.045, 6, 64),
      inner: new THREE.CylinderGeometry(2.7, 2.7, 0.02, 48),
      discMat: new THREE.MeshLambertMaterial({ color: "#0d1422" }),
      innerMat: new THREE.MeshLambertMaterial({ color: "#16213a" }),
      ringMat: new THREE.MeshBasicMaterial({ color: accent }),
    }),
    [accent],
  );
  return (
    <group>
      <mesh geometry={parts.disc} material={parts.discMat} position={[0, 0.12, 0]} />
      <mesh geometry={parts.inner} material={parts.innerMat} position={[0, 0.25, 0]} />
      <mesh geometry={parts.ring} material={parts.ringMat} position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

export default function ShowcaseScene({ view }: { view: "menu" | "garage" }) {
  const selected = useGameStore((s) => s.selectedVehicle);
  const locId = useGameStore((s) => s.selectedLocation);
  const tod = useGameStore((s) => s.timeOfDay);
  const quality = useGameStore((s) => s.settings.quality);
  const preview = useUiStore((s) => s.previewVehicle);
  const spec = VEHICLE_BY_ID[view === "garage" ? preview : selected] ?? VEHICLE_BY_ID[selected];
  const loc = LOCATION_BY_ID[locId];
  const sky = loc.sky[tod];
  const S = stageDistance(locId);
  const focus = useMemo(() => ({ current: S }), [S]);

  const { camera, size } = useThree();
  const cam = useRef({ yaw: 0.7, t: 0, look: new THREE.Vector3(), init: false });
  const isBike = spec.kind === "bike";

  const pose = useMemo(
    () => (g: THREE.Group, _h: PoseHelpers) => {
      void _h;
      g.rotation.order = "YXZ";
      g.position.set(roadCenterX(loc, S), 0.25, -S);
      g.rotation.set(0, roadYaw(loc, S) + showcaseInput.yaw + (view === "menu" ? cam.current.yaw * 0 : 0), 0);
    },
    [loc, S, view],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const c = cam.current;
    c.t += dt;

    // car spin: drag velocity with inertia, gentle auto rotation otherwise
    const now = performance.now();
    if (!showcaseInput.dragging) {
      const idle = now - showcaseInput.lastInteract > 1800;
      const target = idle ? 0.45 : 0;
      showcaseInput.velocity = damp(showcaseInput.velocity, target, idle ? 1.2 : 3.5, dt);
      showcaseInput.yaw += showcaseInput.velocity * dt;
    }

    const cx = roadCenterX(loc, S);
    const cz = -S;
    const wide = size.width / size.height > 1.25;
    const r = view === "menu" ? (isBike ? 7.4 : 9.6) : isBike ? 5.8 : 7.8;
    let ang: number;
    let h: number;
    let rad = r;
    if (view === "menu" && locId === "mazar") {
      // look across the road towards the mausoleum on the right-hand side
      ang = -2.3 + Math.sin(c.t * 0.18) * 0.12;
      h = 3.6;
      rad = isBike ? 11 : 13;
    } else if (view === "menu") {
      ang = 2.35 + Math.sin(c.t * 0.18) * 0.45;
      h = 2.3 + Math.sin(c.t * 0.11) * 0.3;
    } else {
      ang = 2.55;
      h = 2.1;
    }
    const base = roadYaw(loc, S);
    const px = cx + Math.sin(base + ang) * rad;
    const pz = cz + Math.cos(base + ang) * rad;
    if (!c.init) {
      camera.position.set(px, h, pz);
      c.init = true;
    }
    camera.position.x = damp(camera.position.x, px, 4, dt);
    camera.position.y = damp(camera.position.y, h, 4, dt);
    camera.position.z = damp(camera.position.z, pz, 4, dt);

    // shift the look target so the car sits right of the menu panel on wide screens
    const shift = view === "menu" && wide ? -2.6 : 0;
    const rx = Math.cos(base + ang);
    const rz = -Math.sin(base + ang);
    c.look.set(cx + rx * shift, view === "menu" && locId === "mazar" ? 8 : 0.85, cz + rz * shift);
    camera.lookAt(c.look);
    const pc = camera as THREE.PerspectiveCamera;
    const fov = view === "menu" && locId === "mazar" ? 58 : wide ? 44 : 58;
    if (Math.abs(pc.fov - fov) > 0.01) {
      pc.fov = fov;
      pc.updateProjectionMatrix();
    }
  });

  const lightDir = sky.sunDir.map((v) => v * 120) as [number, number, number];
  return (
    <>
      <color attach="background" args={[sky.fog]} />
      <fog attach="fog" args={[sky.fog, sky.fogNear * 0.8, sky.fogFar]} />
      <hemisphereLight args={[sky.ambient, "#8c8878", sky.ambientIntensity]} />
      <directionalLight color={sky.sun} intensity={sky.sunIntensity} position={lightDir} />
      <SkyDome sky={sky} />
      <KarachiEnvironment
        key={`${locId}:${tod}:${quality}`}
        location={loc}
        tod={tod}
        focus={focus}
        budget={2}
      />
      <group position={[roadCenterX(loc, S), 0, -S]} rotation={[0, roadYaw(loc, S), 0]}>
        <Podium accent={loc.accent} />
      </group>
      <PlayerVehicle key={spec.id} spec={spec} pose={pose} />
    </>
  );
}
