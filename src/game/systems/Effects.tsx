"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { ParticlePool } from "./Particles";

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const p3 = new THREE.Vector3();
const s3 = new THREE.Vector3();
const c3 = new THREE.Color();

/** Renders a ParticlePool: smoke / dust as normal blended puffs, flames / sparks / gold as additive. */
export default function Effects({ pool }: { pool: ParticlePool }) {
  const soft = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 0), []);
  const softMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, fog: true }), []);
  const glowMat = useMemo(
    () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      softMat.dispose();
      glowMat.dispose();
    },
    [geo, softMat, glowMat],
  );

  useFrame(() => {
    const a = soft.current;
    const b = glow.current;
    if (!a || !b) return;
    let na = 0;
    let nb = 0;
    for (const p of pool.list) {
      if (!p.alive) continue;
      const t = 1 - p.life / p.maxLife;
      const size = p.size0 + (p.size1 - p.size0) * t;
      p3.set(p.x, p.y, p.z);
      s3.setScalar(Math.max(0.001, size));
      m4.compose(p3, q, s3);
      const additive = p.kind !== "smoke" && p.kind !== "dust";
      // fade by darkening towards black (additive) or by shrinking (soft)
      if (additive) {
        const k = 1 - t * 0.7;
        c3.setRGB(p.r * k, p.g * k, p.b * k);
        b.setMatrixAt(nb, m4);
        b.setColorAt(nb, c3);
        nb++;
      } else {
        const fade = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
        s3.setScalar(Math.max(0.001, size * (0.35 + 0.65 * fade)));
        m4.compose(p3, q, s3);
        c3.setRGB(p.r, p.g, p.b);
        a.setMatrixAt(na, m4);
        a.setColorAt(na, c3);
        na++;
      }
    }
    a.count = na;
    b.count = nb;
    a.instanceMatrix.needsUpdate = true;
    b.instanceMatrix.needsUpdate = true;
    if (a.instanceColor) a.instanceColor.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  });

  const cap = pool.capacity;
  return (
    <group>
      <instancedMesh ref={soft} args={[geo, softMat, cap]} frustumCulled={false} />
      <instancedMesh ref={glow} args={[geo, glowMat, cap]} frustumCulled={false} />
    </group>
  );
}
