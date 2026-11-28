"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MAX_TRAFFIC } from "@/game/engine/GameConfig";
import type { GameRun } from "@/game/engine/GameManager";
import type { TrafficType } from "@/game/engine/types";
import { roadCenterX, roadYaw } from "@/data/locations";
import { buildTrafficVehicle } from "@/game/vehicles/VehicleFactory";
import { TRAFFIC_PALETTE, TRAFFIC_TYPES } from "./TrafficManager";

interface TypeBatch {
  type: TrafficType;
  body: THREE.InstancedMesh;
  trim: THREE.InstancedMesh;
  tail: Array<[number, number, number]>;
}

const MAX_GLOW = MAX_TRAFFIC * 3;

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v3 = new THREE.Vector3();
const s3 = new THREE.Vector3(1, 1, 1);
const col = new THREE.Color();

/**
 * Renders all AI traffic with one InstancedMesh pair per vehicle type
 * (paint colour is a per-instance colour on the body; trim keeps glass / lights / tyres).
 */
export default function TrafficVehicles({ run }: { run: GameRun }) {
  const { batches, glow, materials } = useMemo(() => {
    const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    const trimMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    const glowMat = new THREE.MeshBasicMaterial({ color: "#ff2020" });
    const list: TypeBatch[] = TRAFFIC_TYPES.map((type) => {
      const g = buildTrafficVehicle(type);
      const body = new THREE.InstancedMesh(g.body, bodyMat, MAX_TRAFFIC);
      const trim = new THREE.InstancedMesh(g.trim, trimMat, MAX_TRAFFIC);
      for (const m of [body, trim]) {
        m.count = 0;
        m.frustumCulled = false;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      }
      body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TRAFFIC * 3), 3);
      body.instanceColor.setUsage(THREE.DynamicDrawUsage);
      return { type, body, trim, tail: g.tail };
    });
    const glowGeo = new THREE.BoxGeometry(0.4, 0.16, 0.06);
    const glowMesh = new THREE.InstancedMesh(glowGeo, glowMat, MAX_GLOW);
    glowMesh.count = 0;
    glowMesh.frustumCulled = false;
    glowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return { batches: list, glow: glowMesh, materials: [bodyMat, trimMat, glowMat, glowGeo] as Array<THREE.Material | THREE.BufferGeometry> };
  }, []);

  useEffect(
    () => () => {
      materials.forEach((m) => m.dispose());
      batches.forEach((b) => {
        b.body.dispose();
        b.trim.dispose();
      });
      glow.dispose();
    },
    [materials, batches, glow],
  );

  useFrame(() => {
    const loc = run.loc;
    const counts: Record<string, number> = {};
    let glowN = 0;
    for (const b of batches) counts[b.type] = 0;

    for (const c of run.traffic.cars) {
      if (!c.active) continue;
      const b = batches.find((x) => x.type === c.type);
      if (!b) continue;
      const i = counts[c.type]++;
      const x = roadCenterX(loc, c.s) + c.lat;
      const z = -c.s;
      const yaw = roadYaw(loc, c.s) - c.yaw;
      q.setFromEuler(e.set(0, yaw, c.hit > 0 ? Math.sin(c.spin * 2) * 0.08 : 0, "YXZ"));
      m4.compose(v3.set(x, 0, z), q, s3);
      b.body.setMatrixAt(i, m4);
      b.trim.setMatrixAt(i, m4);
      const rgb = TRAFFIC_PALETTE[c.type][c.color];
      col.setRGB(rgb[0], rgb[1], rgb[2]);
      b.body.setColorAt(i, col);

      if (c.brake && glowN + b.tail.length <= MAX_GLOW) {
        for (const t of b.tail) {
          v3.set(t[0], t[1], t[2] + 0.04).applyMatrix4(m4);
          glow.setMatrixAt(glowN++, m4.clone().setPosition(v3));
        }
      }
    }

    for (const b of batches) {
      const n = counts[b.type];
      b.body.count = n;
      b.trim.count = n;
      b.body.instanceMatrix.needsUpdate = true;
      b.trim.instanceMatrix.needsUpdate = true;
      if (b.body.instanceColor) b.body.instanceColor.needsUpdate = true;
    }
    glow.count = glowN;
    glow.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {batches.map((b) => (
        <group key={b.type}>
          <primitive object={b.body} />
          <primitive object={b.trim} />
        </group>
      ))}
      <primitive object={glow} />
    </group>
  );
}
