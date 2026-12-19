"use client";

import { Car, Coins, Flag, Moon, Play, Settings, Sun, Timer, Volume2, VolumeX, Zap, Gauge } from "lucide-react";
import Button from "@/components/ui/Button";
import LocationCard from "@/components/ui/LocationCard";
import { LOCATIONS, LOCATION_BY_ID } from "@/data/locations";
import { VEHICLE_BY_ID } from "@/data/vehicles";
import { MODES } from "@/game/engine/GameConfig";
import type { GameMode } from "@/game/engine/types";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";

const MODE_ICON: Record<GameMode, React.ReactNode> = {
  freedrive: <Car size={16} />,
  timetrial: <Timer size={16} />,
  trafficrush: <Zap size={16} />,
  coinhunt: <Coins size={16} />,
};

export default function MainMenu() {
  const coins = useGameStore((s) => s.coins);
  const mode = useGameStore((s) => s.mode);
  const locId = useGameStore((s) => s.selectedLocation);
  const tod = useGameStore((s) => s.timeOfDay);
  const selected = useGameStore((s) => s.selectedVehicle);
  const best = useGameStore((s) => s.bestDistance);
  const sfx = useGameStore((s) => s.settings.sfx);
  const setMode = useGameStore((s) => s.setMode);
  const setLocation = useGameStore((s) => s.setLocation);
  const setTod = useGameStore((s) => s.setTimeOfDay);
  const setScreen = useGameStore((s) => s.setScreen);
  const startRun = useGameStore((s) => s.startRun);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setPreview = useUiStore((s) => s.setPreview);

  const spec = VEHICLE_BY_ID[selected];
  const loc = LOCATION_BY_ID[locId];
  const cfg = MODES[mode];

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-6 short:p-2">
      {/* top bar */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="sr-display sr-glow-cyan text-4xl leading-none text-sr-cyan sm:text-6xl short:text-3xl">
            Karachi <span className="text-sr-yellow sr-glow-yellow">Drift</span>
          </h1>
          <p className="mt-1 text-xs tracking-[0.35em] text-white/70 uppercase sm:text-sm short:hidden">3D arcade racing</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="sr-panel flex items-center gap-2 rounded-md px-3 py-2">
            <Coins size={18} className="text-sr-yellow" />
            <span className="sr-display text-xl text-sr-yellow tabular-nums" data-testid="coin-balance">
              {coins.toLocaleString()}
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            aria-label={sfx ? "Mute sound" : "Unmute sound"}
            onClick={() => updateSettings({ sfx: !sfx })}
            icon={sfx ? <Volume2 size={18} /> : <VolumeX size={18} />}
          />
          <Button size="sm" variant="ghost" aria-label="Settings" onClick={() => setSettingsOpen(true)} icon={<Settings size={18} />} />
        </div>
      </div>

      {/* left: play panel */}
      <div className="pointer-events-none flex min-h-0 flex-1 items-center py-1">
        <div className="sr-panel sr-scroll pointer-events-auto flex max-h-full w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-lg p-4 short:max-w-md short:gap-1.5 short:p-2.5">
          <div>
            <div className="text-[11px] tracking-[0.3em] text-white/55 uppercase short:hidden">Vehicle</div>
            <div className="sr-display text-2xl leading-tight short:text-lg">{spec.name}</div>
            <div className="text-xs text-white/60 uppercase tracking-wider short:hidden">
              Top {spec.maxSpeed} km/h · Accel {spec.acceleration}/10 · Handling {spec.handling}/10
            </div>
          </div>

          <div>
            <div className="mb-1 text-[11px] tracking-[0.3em] text-white/55 uppercase short:hidden">Game mode</div>
            <div className="grid grid-cols-2 gap-1.5 short:grid-cols-4 short:gap-1">
              {(Object.keys(MODES) as GameMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    audio.click();
                    setMode(m);
                  }}
                  className={`pointer-events-auto flex items-center gap-1.5 rounded border px-2 py-1.5 text-left text-sm uppercase tracking-wide transition short:px-1 short:py-1 ${
                    mode === m ? "border-sr-yellow bg-[rgba(255,210,58,0.16)] text-sr-yellow" : "border-white/15 bg-white/5 text-white/75 hover:bg-white/12"
                  }`}
                >
                  {MODE_ICON[m]}
                  <span className="sr-display text-[15px] short:text-xs">{MODES[m].name}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs leading-snug text-white/65 short:mt-1 short:text-[10px] short:leading-tight">{cfg.objective}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                audio.click();
                setTod(tod === "day" ? "sunset" : "day");
              }}
              className="pointer-events-auto flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 text-sm uppercase tracking-wider hover:bg-white/12"
            >
              {tod === "day" ? <Sun size={15} className="text-sr-yellow" /> : <Moon size={15} className="text-orange-300" />}
              {tod === "day" ? "Daytime" : "Sunset"}
            </button>
            <span className="text-xs text-white/55 uppercase tracking-wider">
              {loc.name}
            </span>
          </div>

          <div className="flex gap-2">
            <Button
              variant="primary"
              size="lg"
              className="flex-1 short:py-1.5 short:text-xl"
              icon={<Play size={22} fill="currentColor" />}
              onClick={() => {
                audio.confirm();
                startRun();
              }}
              data-testid="play"
              silent
            >
              Play
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="short:py-1.5 short:text-xl"
              icon={<Gauge size={22} />}
              onClick={() => {
                setPreview(selected);
                setScreen("garage");
              }}
              data-testid="garage"
            >
              Garage
            </Button>
          </div>
        </div>
      </div>

      {/* bottom: locations */}
      <div className="pointer-events-auto">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] tracking-[0.3em] text-white/70 uppercase short:hidden">
          <Flag size={12} /> Select location
        </div>
        <div className="sr-scroll flex gap-2 overflow-x-auto pb-1" style={{ touchAction: "pan-x" }}>
          {LOCATIONS.map((l) => (
            <LocationCard
              key={l.id}
              location={l}
              selected={l.id === locId}
              best={best[`${l.id}:${mode}`]}
              onClick={() => setLocation(l.id)}
            />
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-white/50">
        Road shapes © OpenStreetMap contributors
      </div>
    </div>
  );
}
