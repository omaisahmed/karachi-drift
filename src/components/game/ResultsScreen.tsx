"use client";

import { Coins, Home, RotateCcw, Trophy } from "lucide-react";
import Button from "@/components/ui/Button";
import { LOCATION_BY_ID } from "@/data/locations";
import { MODES } from "@/game/engine/GameConfig";
import { useGameStore } from "@/store/gameStore";

const REASON: Record<string, string> = {
  finish: "Race complete!",
  time: "Time's up",
  destroyed: "Car wrecked",
  quit: "Run finished",
};

function Row({ label, value, strong }: { label: string; value: string | number; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between border-b border-white/10 py-1.5 ${strong ? "text-sr-yellow" : "text-white/85"}`}>
      <span className="text-sm tracking-wider uppercase">{label}</span>
      <span className={`tabular-nums ${strong ? "sr-display text-2xl" : "text-lg font-semibold"}`}>{value}</span>
    </div>
  );
}

export default function ResultsScreen() {
  const r = useGameStore((s) => s.result);
  const coins = useGameStore((s) => s.coins);
  const setScreen = useGameStore((s) => s.setScreen);
  const startRun = useGameStore((s) => s.startRun);
  if (!r) return null;

  const mins = Math.floor(r.time / 60);
  const secs = Math.floor(r.time % 60);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm" data-testid="results">
      <div className="sr-panel my-auto w-full max-w-md rounded-lg p-5">
        <div className="text-center">
          <div className={`sr-display text-4xl sm:text-5xl ${r.completed ? "text-sr-yellow sr-glow-yellow" : "text-sr-cyan sr-glow-cyan"}`}>{REASON[r.reason]}</div>
          <div className="mt-1 text-xs tracking-[0.3em] text-white/60 uppercase">
            {MODES[r.mode].name} · {LOCATION_BY_ID[r.location].name}
          </div>
          {r.newBest && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded border border-sr-yellow/60 bg-[rgba(255,210,58,0.15)] px-2 py-0.5 text-sm text-sr-yellow uppercase">
              <Trophy size={14} /> New best distance
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-white/6 py-2">
            <div className="text-[10px] tracking-widest text-white/55 uppercase">Distance</div>
            <div className="sr-display text-xl">{r.distance.toLocaleString()} m</div>
          </div>
          <div className="rounded bg-white/6 py-2">
            <div className="text-[10px] tracking-widest text-white/55 uppercase">Time</div>
            <div className="sr-display text-xl">
              {mins}:{String(secs).padStart(2, "0")}
            </div>
          </div>
          <div className="rounded bg-white/6 py-2">
            <div className="text-[10px] tracking-widest text-white/55 uppercase">Top speed</div>
            <div className="sr-display text-xl">{r.maxSpeed}</div>
          </div>
        </div>

        <div className="mt-3">
          <Row label={`Coins collected (${r.coinsCollected})`} value={`+${r.coinReward}`} />
          <Row label="Distance reward" value={`+${r.distanceReward}`} />
          <Row label={`Drift score (${r.driftScore})`} value={`+${r.driftReward}`} />
          <Row label={`Near misses (${r.nearMisses})`} value={`+${r.nearMissReward}`} />
          {r.bonus > 0 && <Row label={r.bonusLabel || "Bonus"} value={`+${r.bonus}`} />}
          <Row label="Total earned" value={`+${r.total}`} strong />
        </div>

        <div className="mt-3 flex items-center justify-center gap-2 text-sr-yellow">
          <Coins size={18} /> <span className="sr-display text-xl tabular-nums">{coins.toLocaleString()}</span>
          <span className="text-xs tracking-widest text-white/55 uppercase">balance</span>
        </div>

        <div className="mt-4 flex gap-2">
          <Button variant="primary" className="flex-1" icon={<RotateCcw size={18} />} onClick={() => startRun()} data-testid="race-again">
            Race again
          </Button>
          <Button className="flex-1" icon={<Home size={18} />} onClick={() => setScreen("menu")} data-testid="to-menu">
            Menu
          </Button>
        </div>
      </div>
    </div>
  );
}
