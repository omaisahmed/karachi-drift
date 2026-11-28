"use client";

import { Canvas } from "@react-three/fiber";
import { QUALITY } from "@/game/engine/GameConfig";
import { useGameStore } from "@/store/gameStore";
import GameScene from "./GameScene";
import ShowcaseScene from "./ShowcaseScene";

/** One persistent WebGL canvas: showcase stage for menu/garage, the race scene while playing. */
export default function GameCanvas() {
  const quality = useGameStore((s) => s.settings.quality);
  const screen = useGameStore((s) => s.screen);
  const q = QUALITY[quality];
  const inRace = screen === "playing" || screen === "results";

  return (
    <Canvas
      key={quality}
      dpr={[1, q.dpr]}
      gl={{ antialias: q.antialias, powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 50, near: 0.3, far: 1100, position: [0, 5, 10] }}
      flat
      className="!absolute inset-0"
      style={{ touchAction: "none" }}
    >
      {inRace ? <GameScene /> : <ShowcaseScene view={screen === "garage" ? "garage" : "menu"} />}
    </Canvas>
  );
}
