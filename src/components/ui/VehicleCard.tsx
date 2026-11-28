"use client";

import { Check, Lock } from "lucide-react";
import type { VehicleSpec } from "@/game/engine/types";
import { audio } from "@/game/systems/AudioManager";

interface Props {
  vehicle: VehicleSpec;
  unlocked: boolean;
  selected: boolean;
  previewing: boolean;
  affordable: boolean;
  onClick: () => void;
}

export default function VehicleCard({ vehicle, unlocked, selected, previewing, affordable, onClick }: Props) {
  return (
    <button
      onClick={() => {
        audio.click();
        onClick();
      }}
      className={`pointer-events-auto relative flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left transition ${
        previewing
          ? "border-sr-cyan bg-[rgba(34,229,255,0.14)] shadow-[0_0_16px_rgba(34,229,255,0.25)]"
          : "border-white/12 bg-[rgba(8,14,26,0.62)] hover:bg-white/10"
      }`}
    >
      <span
        className="h-9 w-9 shrink-0 rounded-sm border border-white/25"
        style={{ background: `linear-gradient(135deg, ${vehicle.color} 55%, ${vehicle.accent})` }}
      />
      <span className="min-w-0 flex-1">
        <span className="sr-display block truncate text-base leading-tight">{vehicle.name}</span>
        <span className="block text-[11px] tracking-widest text-white/55 uppercase">
          {vehicle.kind === "bike" ? "Motorcycle" : "Car"} · {vehicle.maxSpeed} km/h
        </span>
      </span>
      {selected ? (
        <span className="flex items-center gap-1 text-xs text-sr-cyan">
          <Check size={14} /> USING
        </span>
      ) : unlocked ? (
        <span className="text-xs text-white/55">OWNED</span>
      ) : (
        <span className={`flex items-center gap-1 text-sm font-semibold ${affordable ? "text-sr-yellow" : "text-white/45"}`}>
          <Lock size={13} /> {vehicle.price.toLocaleString()}
        </span>
      )}
    </button>
  );
}
