"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { VehicleSpec } from "@/game/engine/types";
import { buildPlayerVehicle, type VehicleGeo } from "./VehicleFactory";

export interface PlayerVehicleHandle {
  group: THREE.Group;
  geo: VehicleGeo;
}

interface Props {
  spec: VehicleSpec;
  /** called every frame to pose the vehicle; omit for a static showcase model */
  pose?: (g: THREE.Group, h: PoseHelpers) => void;
}

export interface PoseHelpers {
  wheelGroups: THREE.Group[];
  wheelMeshes: THREE.Mesh[];
  flames: THREE.Mesh[];
  tailGlow: THREE.Mesh[];
  shadow: THREE.Mesh;
  geo: VehicleGeo;
}

/** Low-poly player car / motorcycle assembled from the procedural vehicle factory. */
const PlayerVehicle = forwardRef<PlayerVehicleHandle, Props>(function PlayerVehicle({ spec, pose }, ref) {
  const root = useRef<THREE.Group>(null);
  const geo = useMemo(() => buildPlayerVehicle(spec.model, spec.color, spec.accent), [spec]);

  const mats = useMemo(
    () => ({
      body: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
      trim: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
      flame: new THREE.MeshBasicMaterial({ color: "#46b8ff", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ color: "#ff2a2a", transparent: true, opacity: 0.95 }),
      shadow: new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.32, depthWrite: false }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const helpers = useRef<PoseHelpers | null>(null);
  const wheelGroups = useRef<THREE.Group[]>([]);
  const wheelMeshes = useRef<THREE.Mesh[]>([]);
  const flames = useRef<THREE.Mesh[]>([]);
  const tailGlow = useRef<THREE.Mesh[]>([]);
  const shadow = useRef<THREE.Mesh>(null);

  const flameGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.13, 1, 6, 1, true);
    g.rotateX(Math.PI / 2); // cone points towards +z (rearwards)
    g.translate(0, 0, 0.5);
    return g;
  }, []);
  const glowGeo = useMemo(() => new THREE.BoxGeometry(0.34, 0.13, 0.05), []);
  const shadowGeo = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 16);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  useEffect(
    () => () => {
      flameGeo.dispose();
      glowGeo.dispose();
      shadowGeo.dispose();
    },
    [flameGeo, glowGeo, shadowGeo],
  );

  useImperativeHandle(ref, () => ({ group: root.current as THREE.Group, geo }), [geo]);

  useFrame(() => {
    if (!pose || !root.current || !shadow.current) return;
    helpers.current ??= {
      wheelGroups: wheelGroups.current,
      wheelMeshes: wheelMeshes.current,
      flames: flames.current,
      tailGlow: tailGlow.current,
      shadow: shadow.current,
      geo,
    };
    helpers.current.geo = geo;
    pose(root.current, helpers.current);
  });

  return (
    <group ref={root}>
      <mesh geometry={geo.body} material={mats.body} />
      <mesh geometry={geo.trim} material={mats.trim} />
      {geo.wheel &&
        geo.wheels.map((w, i) => {
          const front = w.z < 0;
          return (
            <group
              key={i}
              position={[w.x, w.y, w.z]}
              ref={(el) => {
                if (el) wheelGroups.current[i] = el;
              }}
              userData={{ front }}
            >
              <mesh
                geometry={geo.wheel as THREE.BufferGeometry}
                material={mats.trim}
                ref={(el) => {
                  if (el) wheelMeshes.current[i] = el;
                }}
              />
            </group>
          );
        })}
      {geo.exhaust.map((e, i) => (
        <mesh
          key={`f${i}`}
          geometry={flameGeo}
          material={mats.flame}
          position={[e[0], e[1], e[2]]}
          scale={[1, 1, 0.001]}
          visible={false}
          ref={(el) => {
            if (el) flames.current[i] = el;
          }}
        />
      ))}
      {geo.tail.map((t, i) => (
        <mesh
          key={`t${i}`}
          geometry={glowGeo}
          material={mats.glow}
          position={[t[0], t[1], t[2] + 0.03]}
          visible={false}
          ref={(el) => {
            if (el) tailGlow.current[i] = el;
          }}
        />
      ))}
      <mesh
        ref={shadow}
        geometry={shadowGeo}
        material={mats.shadow}
        position={[0, 0.03, 0]}
        scale={[geo.width * 0.62, 1, geo.length * 0.58]}
        renderOrder={1}
      />
    </group>
  );
});

export default PlayerVehicle;
