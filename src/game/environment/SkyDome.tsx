"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { SkyPreset } from "@/game/engine/types";

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // pin to far plane
}`;

const frag = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y, 0.0, 1.0);
  float t = pow(h, 0.55);
  vec3 c = mix(uHorizon, uTop, t);
  gl_FragColor = vec4(c, 1.0);
}`;

/** Gradient sky + sun + low-poly clouds that follow the camera. */
export default function SkyDome({ sky }: { sky: SkyPreset }) {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() } },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );

  useEffect(() => {
    mat.uniforms.uTop.value.set(sky.top);
    mat.uniforms.uHorizon.value.set(sky.horizon);
  }, [mat, sky]);

  const clouds = useMemo(() => {
    const list: Array<{ p: [number, number, number]; s: number }> = [];
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 500 + rnd() * 300;
      list.push({ p: [Math.cos(a) * d, 120 + rnd() * 120, Math.sin(a) * d], s: 22 + rnd() * 30 });
    }
    return list;
  }, []);

  const sunPos = useMemo(() => {
    const d = new THREE.Vector3(...sky.sunDir).normalize().multiplyScalar(800);
    return d;
  }, [sky]);

  useFrame(() => {
    if (group.current) group.current.position.copy(camera.position);
  });

  const cloudColor = sky.top === "#3a3f9a" ? "#ffc9a0" : "#ffffff";

  return (
    <group ref={group}>
      <mesh renderOrder={-10} frustumCulled={false} material={mat}>
        <sphereGeometry args={[900, 24, 12]} />
      </mesh>
      <mesh position={sunPos} renderOrder={-9} frustumCulled={false}>
        <sphereGeometry args={[44, 14, 10]} />
        <meshBasicMaterial color={sky.sun} fog={false} depthWrite={false} />
      </mesh>
      {clouds.map((c, i) => (
        <group key={i} position={c.p} scale={c.s} renderOrder={-8}>
          <mesh scale={[1.6, 0.45, 0.9]} frustumCulled={false}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={cloudColor} fog={false} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0.9, -0.05, 0.2]} scale={[1.1, 0.38, 0.7]} frustumCulled={false}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={cloudColor} fog={false} transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
