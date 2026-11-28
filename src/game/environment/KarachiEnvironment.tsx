"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CHUNKS_AHEAD, CHUNKS_BEHIND, CHUNK_LEN, CHUNK_POOL } from "@/game/engine/GameConfig";
import type { LocationDef, TimeOfDay } from "@/game/engine/types";
import { buildChunk } from "./EnvironmentManager";
import { getTextures } from "./textures";

interface Slot {
  chunk: number;
  meshes: THREE.Mesh[]; // road, plain, glass, concrete, industrial, signs
}

interface Props {
  location: LocationDef;
  tod: TimeOfDay;
  /** current focus distance along the road (metres) */
  focus: { current: number };
  /** how many chunks may be rebuilt per frame once initial fill is done */
  budget?: number;
  receiveShadow?: boolean;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Pool of road chunks that are rebuilt in place as the focus point advances.
 * Only CHUNK_POOL chunks ever exist; each is 6 draw calls.
 */
export default function KarachiEnvironment({ location, tod, focus, budget = 1, receiveShadow = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const filled = useRef(false);

  const { materials, slots } = useMemo(() => {
    const tex = getTextures();
    const base = {
      vertexColors: true,
      flatShading: true,
      side: THREE.DoubleSide,
    } as const;
    const mats = [
      new THREE.MeshLambertMaterial({ ...base }),
      new THREE.MeshLambertMaterial({ ...base }),
      new THREE.MeshLambertMaterial({ ...base, map: tex.glass }),
      new THREE.MeshLambertMaterial({ ...base, map: tex.concrete }),
      new THREE.MeshLambertMaterial({ ...base, map: tex.industrial }),
      new THREE.MeshLambertMaterial({ ...base, map: tex.signs }),
    ];
    const list: Slot[] = [];
    for (let i = 0; i < CHUNK_POOL; i++) {
      const meshes = mats.map((mat) => {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
        mesh.frustumCulled = true;
        mesh.visible = false;
        return mesh;
      });
      list.push({ chunk: Number.NaN, meshes });
    }
    return { materials: mats, slots: list };
  }, []);

  // attach meshes to the group once
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    for (const s of slots) for (const m of s.meshes) g.add(m);
    return () => {
      for (const s of slots) {
        for (const m of s.meshes) {
          g.remove(m);
          m.geometry.dispose();
        }
      }
      materials.forEach((m) => m.dispose());
    };
  }, [slots, materials]);

  useEffect(() => {
    for (const s of slots) for (const m of s.meshes) m.receiveShadow = receiveShadow;
  }, [receiveShadow, slots]);

  // invalidate everything when location / time of day changes
  useEffect(() => {
    filled.current = false;
    for (const s of slots) {
      s.chunk = Number.NaN;
      for (const m of s.meshes) m.visible = false;
    }
  }, [location, tod, slots]);

  const rebuild = (slot: Slot, chunk: number) => {
    const built = buildChunk(location, chunk, tod);
    const parts = [built.road, built.plain, built.glass, built.concrete, built.industrial, built.signs];
    parts.forEach((p, i) => {
      const mesh = slot.meshes[i];
      mesh.geometry.dispose();
      if (p.count === 0) {
        mesh.visible = false;
        mesh.geometry = new THREE.BufferGeometry();
      } else {
        mesh.geometry = p.toGeometry();
        mesh.visible = true;
      }
    });
    slot.chunk = chunk;
  };

  useFrame(() => {
    const first = Math.floor(focus.current / CHUNK_LEN) - CHUNKS_BEHIND;
    const last = first + CHUNKS_BEHIND + CHUNKS_AHEAD;
    let left = filled.current ? budget : 1e9;
    // build nearest-first so the road under the car is ready immediately
    const order: number[] = [];
    const mid = first + CHUNKS_BEHIND;
    for (let i = first; i <= last; i++) order.push(i);
    order.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    for (const c of order) {
      const slot = slots[mod(c, CHUNK_POOL)];
      if (slot.chunk === c) continue;
      if (left <= 0) break;
      rebuild(slot, c);
      left--;
    }
    if (!filled.current) filled.current = true;
  });

  return <group ref={group} />;
}
