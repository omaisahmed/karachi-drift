"use client";

import { useEffect, useRef } from "react";
import { roadCenterX } from "@/data/locations";
import { CHUNK_LEN } from "@/game/engine/GameConfig";
import { runtime } from "@/game/engine/GameManager";
import { chunkHasIntersection, intersectionSpan } from "@/game/environment/EnvironmentManager";

const BEHIND = 50;
const AHEAD = 300;

/** Lightweight 2D-canvas map: road ahead (forward = up), traffic, coins, intersections, finish line. */
export default function MiniMap({ size = 150 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 50) return;
      last = now;
      const run = runtime.run;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      if (!run) return;

      const loc = run.loc;
      const p = run.player;
      const W = (loc.road.lanes * loc.road.laneWidth) / 2;
      const pyOff = size * 0.74; // player's y on the map
      const yScale = (size * 0.72) / AHEAD; // px per metre ahead
      const yBack = (size * 0.26) / BEHIND;
      const xScale = 1.35; // exaggerate bends so the road shape reads clearly
      const cx0 = roadCenterX(loc, p.s);
      const mapX = (s: number, lat: number) => size / 2 + (roadCenterX(loc, s) - cx0 + lat) * xScale;
      const mapY = (s: number) => {
        const d = s - p.s;
        return pyOff - (d >= 0 ? d * yScale : d * yBack);
      };

      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(6,12,24,0.78)";
      ctx.fillRect(0, 0, size, size);

      // road ribbon
      const step = 8;
      const s0 = p.s - BEHIND;
      const s1 = p.s + AHEAD;
      const halfPx = W * xScale;
      ctx.beginPath();
      for (let s = s0; s <= s1; s += step) ctx.lineTo(mapX(s, -W), mapY(s));
      for (let s = s1; s >= s0; s -= step) ctx.lineTo(mapX(s, W), mapY(s));
      ctx.closePath();
      ctx.fillStyle = "rgba(92,104,128,0.92)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(34,229,255,0.8)";
      ctx.stroke();

      // centre dashes
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      for (let s = s0; s <= s1; s += step) {
        const x = mapX(s, 0);
        const y = mapY(s);
        if (s === s0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // intersections / cross streets
      const c0 = Math.floor(s0 / CHUNK_LEN);
      const c1 = Math.floor(s1 / CHUNK_LEN);
      ctx.fillStyle = "rgba(150,162,186,0.75)";
      for (let c = c0; c <= c1; c++) {
        if (!chunkHasIntersection(loc, c)) continue;
        const [a, b] = intersectionSpan(c);
        const ya = mapY(b);
        const yb = mapY(a);
        ctx.fillRect(0, Math.min(ya, yb), size, Math.abs(yb - ya));
      }

      // route: finish line + checkpoints
      if (run.routeLength > 0) {
        const every = run.mode.checkpointEvery;
        if (every > 0) {
          ctx.strokeStyle = "rgba(255,210,58,0.95)";
          ctx.lineWidth = 2;
          for (let s = every; s < run.routeLength; s += every) {
            if (s < s0 || s > s1) continue;
            ctx.beginPath();
            ctx.moveTo(mapX(s, -W) - 2, mapY(s));
            ctx.lineTo(mapX(s, W) + 2, mapY(s));
            ctx.stroke();
          }
        }
        if (run.routeLength >= s0 && run.routeLength <= s1) {
          const y = mapY(run.routeLength);
          const xl = mapX(run.routeLength, -W);
          const w = halfPx * 2;
          const n = 8;
          for (let i = 0; i < n; i++) {
            ctx.fillStyle = i % 2 ? "#ffffff" : "#111111";
            ctx.fillRect(xl + (i * w) / n, y - 3, w / n, 3);
            ctx.fillStyle = i % 2 ? "#111111" : "#ffffff";
            ctx.fillRect(xl + (i * w) / n, y, w / n, 3);
          }
        }
      }

      // coins
      ctx.fillStyle = "#ffd23a";
      for (const c of run.coins.coins) {
        if (!c.active || c.s < s0 || c.s > s1) continue;
        ctx.fillRect(mapX(c.s, c.lat) - 1, mapY(c.s) - 1, 2, 2);
      }

      // traffic
      for (const t of run.traffic.cars) {
        if (!t.active || t.s < s0 || t.s > s1) continue;
        const slower = t.v < p.v - 6;
        ctx.fillStyle = slower ? "#ff5964" : "#e8eefc";
        const w = Math.max(2.5, t.wid * xScale);
        const h = Math.max(3, t.len * yScale * 1.3);
        ctx.fillRect(mapX(t.s, t.lat) - w / 2, mapY(t.s) - h / 2, w, h);
      }

      // player arrow
      const px = mapX(p.s, p.lat);
      ctx.save();
      ctx.translate(px, pyOff);
      ctx.rotate(Math.max(-0.7, Math.min(0.7, p.psi)));
      ctx.fillStyle = "#22e5ff";
      ctx.shadowColor = "#22e5ff";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
      ctx.stroke();
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return <canvas ref={ref} style={{ width: size, height: size }} className="block rounded-full" aria-label="Mini-map" />;
}
