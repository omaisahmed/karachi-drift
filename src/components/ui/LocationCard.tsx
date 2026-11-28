"use client";

import type { LocationDef } from "@/game/engine/types";
import { audio } from "@/game/systems/AudioManager";

interface Props {
  location: LocationDef;
  selected: boolean;
  best?: number;
  onClick: () => void;
}

export default function LocationCard({ location, selected, best, onClick }: Props) {
  return (
    <button
      onClick={() => {
        audio.click();
        onClick();
      }}
      className={`pointer-events-auto relative min-w-[9.5rem] shrink-0 rounded-md border px-3 py-2 text-left transition sm:min-w-[11rem] short:min-w-[8.5rem] short:px-2 short:py-1 ${
        selected ? "bg-[rgba(8,16,30,0.9)]" : "border-white/12 bg-[rgba(8,14,26,0.6)] hover:bg-white/10"
      }`}
      style={selected ? { borderColor: location.accent, boxShadow: `0 0 18px ${location.accent}55` } : undefined}
    >
      <span className="block h-1 w-8 rounded-full" style={{ background: location.accent }} />
      <span className="sr-display mt-1 block text-[15px] leading-tight sm:text-base short:mt-0.5 short:text-sm">{location.name}</span>
      <span className="block text-[11px] tracking-wider text-white/55 uppercase short:hidden">{location.tagline}</span>
      {best ? <span className="mt-0.5 block text-[11px] text-sr-yellow">BEST {best.toLocaleString()} m</span> : null}
    </button>
  );
}
