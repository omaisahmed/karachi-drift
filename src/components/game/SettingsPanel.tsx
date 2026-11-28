"use client";

import { Music, Volume2, VolumeX, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { useGameStore } from "@/store/gameStore";
import type { CameraDistance, QualityLevel } from "@/game/engine/types";

function Toggle({ on, onChange, label, icon }: { on: boolean; onChange: (v: boolean) => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`pointer-events-auto flex items-center gap-2 rounded border px-3 py-2 text-sm tracking-wider uppercase transition ${
        on ? "border-sr-cyan bg-[rgba(34,229,255,0.15)] text-white" : "border-white/20 bg-white/5 text-white/55"
      }`}
    >
      {icon}
      {label}: {on ? "ON" : "OFF"}
    </button>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded border border-white/20">
      {options.map(([v, label]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`pointer-events-auto flex-1 px-3 py-1.5 text-sm tracking-wider uppercase ${
            value === v ? "bg-sr-cyan text-black" : "bg-white/5 text-white/70 hover:bg-white/12"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-3 text-sm tracking-wider text-white/75 uppercase">
      <span className="w-24 shrink-0">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="pointer-events-auto h-1 flex-1 cursor-pointer accent-[#22e5ff]"
      />
      <span className="w-9 text-right tabular-nums">{Math.round(value * 100)}</span>
    </label>
  );
}

export default function SettingsPanel() {
  const open = useGameStore((s) => s.settingsOpen);
  const settings = useGameStore((s) => s.settings);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const update = useGameStore((s) => s.updateSettings);
  const reset = useGameStore((s) => s.resetProgress);
  if (!open) return null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <div className="sr-panel max-h-full w-full max-w-lg overflow-y-auto rounded-lg p-5 sr-scroll">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="sr-display text-3xl text-sr-cyan">Settings</h2>
          <button aria-label="Close settings" onClick={() => setOpen(false)} className="rounded p-1 text-white/70 hover:bg-white/10">
            <X />
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Toggle on={settings.sfx} onChange={(v) => update({ sfx: v })} label="Sound FX" icon={settings.sfx ? <Volume2 size={16} /> : <VolumeX size={16} />} />
            <Toggle on={settings.music} onChange={(v) => update({ music: v })} label="Music" icon={<Music size={16} />} />
          </div>
          <Slider label="FX volume" value={settings.sfxVolume} onChange={(v) => update({ sfxVolume: v })} />
          <Slider label="Music volume" value={settings.musicVolume} onChange={(v) => update({ musicVolume: v })} />
          <div>
            <div className="mb-1 text-xs tracking-widest text-white/55 uppercase">Graphics quality</div>
            <Segmented<QualityLevel>
              value={settings.quality}
              onChange={(v) => update({ quality: v })}
              options={[["low", "Low"], ["medium", "Medium"], ["high", "High"]]}
            />
          </div>
          <div>
            <div className="mb-1 text-xs tracking-widest text-white/55 uppercase">Camera distance (C in race)</div>
            <Segmented<CameraDistance>
              value={settings.cameraDistance}
              onChange={(v) => update({ cameraDistance: v })}
              options={[["near", "Near"], ["mid", "Mid"], ["far", "Far"]]}
            />
          </div>
          <div>
            <div className="mb-1 text-xs tracking-widest text-white/55 uppercase">Speed unit</div>
            <Segmented<"kmh" | "mph">
              value={settings.speedUnit}
              onChange={(v) => update({ speedUnit: v })}
              options={[["kmh", "km/h"], ["mph", "mph"]]}
            />
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-xs tracking-wider text-white/50 uppercase">Progress is saved on this device</span>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm("Reset all coins, unlocked vehicles and best scores?")) reset();
              }}
            >
              Reset progress
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
