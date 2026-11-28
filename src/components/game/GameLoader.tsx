"use client";

import dynamic from "next/dynamic";

function Splash() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-sr-bg">
      <div className="sr-display sr-glow-cyan text-5xl text-sr-cyan sm:text-7xl">Karachi Drift</div>
      <div className="mt-3 text-sm tracking-[0.35em] text-white/60">LOADING KARACHI…</div>
    </div>
  );
}

// The whole game (Three.js, WebGL, localStorage, WebAudio) is client-only.
const GameRoot = dynamic(() => import("./GameRoot"), {
  ssr: false,
  loading: () => <Splash />,
});

export default function GameLoader() {
  return <GameRoot />;
}
