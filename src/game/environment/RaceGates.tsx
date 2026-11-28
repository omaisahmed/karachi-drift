"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { roadCenterX, roadYaw } from "@/data/locations";
import { roadMetrics } from "./EnvironmentTypes";
import type { LocationDef } from "@/game/engine/types";

function bannerTexture(kind: "finish" | "checkpoint"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) throw new Error("2D canvas unavailable");
  if (kind === "finish") {
    const n = 32;
    const sz = 128 / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? "#ffffff" : "#111111";
        g.fillRect(x * sz, y * sz, sz, sz);
      }
    }
    g.fillStyle = "rgba(0,0,0,0.65)";
    g.fillRect(96, 24, 320, 80);
    g.fillStyle = "#ffd23a";
    g.font = "bold 64px Arial Black, Impact, sans-serif";
  } else {
    g.fillStyle = "#0a5bd8";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#22e5ff";
    g.fillRect(0, 0, 512, 12);
    g.fillRect(0, 116, 512, 12);
    g.fillStyle = "#ffffff";
    g.font = "bold 52px Arial Black, Impact, sans-serif";
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(kind === "finish" ? "FINISH" : "CHECKPOINT", 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Checkpoint arches every `every` metres and a chequered finish arch at the end of the route. */
export default function RaceGates({ loc, every, length }: { loc: LocationDef; every: number; length: number }) {
  const { bound } = roadMetrics(loc);
  const span = bound + 0.6;

  const { finishMat, cpMat, postMat, postGeo, bannerGeo } = useMemo(
    () => ({
      finishMat: new THREE.MeshBasicMaterial({ map: bannerTexture("finish"), side: THREE.DoubleSide }),
      cpMat: new THREE.MeshBasicMaterial({ map: bannerTexture("checkpoint"), side: THREE.DoubleSide }),
      postMat: new THREE.MeshLambertMaterial({ color: "#2a2f3a", flatShading: true }),
      postGeo: new THREE.BoxGeometry(0.7, 9, 0.7),
      bannerGeo: new THREE.BoxGeometry(1, 2.6, 0.25),
    }),
    [],
  );
  useEffect(
    () => () => {
      finishMat.map?.dispose();
      cpMat.map?.dispose();
      finishMat.dispose();
      cpMat.dispose();
      postMat.dispose();
      postGeo.dispose();
      bannerGeo.dispose();
    },
    [finishMat, cpMat, postMat, postGeo, bannerGeo],
  );

  const gates: Array<{ s: number; finish: boolean }> = [];
  for (let s = every; s < length; s += every) gates.push({ s, finish: false });
  gates.push({ s: length, finish: true });

  return (
    <group>
      {gates.map((g) => {
        const x = roadCenterX(loc, g.s);
        const yaw = roadYaw(loc, g.s);
        return (
          <group key={g.s} position={[x, 0, -g.s]} rotation={[0, yaw, 0]}>
            <mesh geometry={postGeo} material={postMat} position={[-span, 4.5, 0]} />
            <mesh geometry={postGeo} material={postMat} position={[span, 4.5, 0]} />
            <mesh geometry={bannerGeo} material={g.finish ? finishMat : cpMat} position={[0, 8.2, 0]} scale={[span * 2, 1, 1]} />
          </group>
        );
      })}
    </group>
  );
}
