"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MAX_COINS } from "@/game/engine/GameConfig";
import type { GameRun } from "@/game/engine/GameManager";
import { roadCenterX, roadYaw } from "@/data/locations";

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p3 = new THREE.Vector3();
const s3 = new THREE.Vector3(1, 1, 1);

/** Spinning, bobbing gold coins drawn as one instanced mesh. */
export default function Coins({ run }: { run: GameRun }) {
  const mesh = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 12);
    g.rotateZ(Math.PI / 2); // faces along ±x so a y-spin shows the face to the driver
    return g;
  }, []);
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: "#ffc61a", emissive: "#a86a00", emissiveIntensity: 0.9, flatShading: true }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    let n = 0;
    for (const c of run.coins.coins) {
      if (!c.active) continue;
      const x = roadCenterX(run.loc, c.s) + c.lat;
      const y = c.y + Math.sin(t * 3 + c.phase) * 0.12;
      q.setFromEuler(e.set(0, roadYaw(run.loc, c.s) + t * 3.2 + c.phase, 0));
      m4.compose(p3.set(x, y, -c.s), q, s3);
      m.setMatrixAt(n++, m4);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geo, mat, MAX_COINS]} frustumCulled={false} />;
}
