"use client";

import { Flag, Play, RotateCcw, Settings } from "lucide-react";
import Button from "@/components/ui/Button";
import { MODES } from "@/game/engine/GameConfig";
import { runtime } from "@/game/engine/GameManager";
import { useGameStore } from "@/store/gameStore";

export default function PauseMenu() {
  const paused = useGameStore((s) => s.paused);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const mode = useGameStore((s) => s.mode);
  const setPaused = useGameStore((s) => s.setPaused);
  const startRun = useGameStore((s) => s.startRun);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  if (!paused || settingsOpen) return null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid place-items-center bg-black/55 p-3 backdrop-blur-sm" data-testid="pause-menu">
      <div className="sr-panel flex w-full max-w-xs flex-col gap-3 rounded-lg p-5 short:max-w-sm short:gap-1.5 short:p-3">
        <h2 className="sr-display text-center text-4xl text-sr-cyan short:text-2xl">Paused</h2>
        <p className="text-center text-xs tracking-widest text-white/60 uppercase short:hidden">{MODES[mode].name}</p>
        <Button variant="primary" icon={<Play size={18} fill="currentColor" />} onClick={() => setPaused(false)} data-testid="resume">
          Resume
        </Button>
        <Button icon={<RotateCcw size={18} />} onClick={() => startRun()}>
          Restart
        </Button>
        <Button icon={<Settings size={18} />} onClick={() => setSettingsOpen(true)}>
          Settings
        </Button>
        <Button variant="danger" icon={<Flag size={18} />} onClick={() => runtime.run?.end("quit")} data-testid="quit">
          Finish &amp; collect
        </Button>
        <p className="text-center text-[11px] leading-snug text-white/50 short:hidden">
          Finishing ends the run and banks the coins you earned so far.
        </p>
      </div>
    </div>
  );
}
