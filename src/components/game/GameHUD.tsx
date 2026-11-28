"use client";

import { Coins, Pause, Volume2, VolumeX, Megaphone, Heart } from "lucide-react";
import { VEHICLE_BY_ID } from "@/data/vehicles";
import { KMH_TO_MPH, MS_TO_KMH } from "@/game/engine/GameConfig";
import { inputManager } from "@/game/engine/InputManager";
import { useGameStore } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";
import { useUiStore } from "@/store/uiStore";
import MiniMap from "./MiniMap";

const fmtTime = (t: number) => {
  const s = Math.max(0, Math.ceil(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function KeyChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded border border-white/45 bg-white/10 px-1.5 py-px text-[10px] leading-4 font-bold tracking-wider text-white sm:text-xs">
      {children}
    </span>
  );
}

function Speedometer({ size }: { size: number }) {
  const speed = useHudStore((s) => s.speed);
  const gear = useHudStore((s) => s.gear);
  const boosting = useHudStore((s) => s.boosting);
  const selected = useGameStore((s) => s.selectedVehicle);
  const unit = useGameStore((s) => s.settings.speedUnit);
  const spec = VEHICLE_BY_ID[selected];
  const small = size < 150;

  const k = unit === "kmh" ? 1 : KMH_TO_MPH;
  const value = speed * MS_TO_KMH * k;
  const maxVal = Math.ceil((spec.maxSpeed * 1.3 * k) / 40) * 40;
  const START = 135; // degrees (bottom-left)
  const SWEEP = 270;
  const frac = Math.min(1, value / maxVal);
  const R = 46;
  const C = 50;
  const polar = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
  };
  const arc = (from: number, to: number, r: number) => {
    const [x0, y0] = polar(from, r);
    const [x1, y1] = polar(to, r);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const ticks = [];
  const step = maxVal > 240 ? 20 : 10;
  for (let v = 0; v <= maxVal; v += step) {
    const deg = START + (v / maxVal) * SWEEP;
    const major = v % (step * 2) === 0;
    const [x0, y0] = polar(deg, R - (major ? 7 : 4));
    const [x1, y1] = polar(deg, R - 1);
    ticks.push(<line key={v} x1={x0} y1={y0} x2={x1} y2={y1} stroke={v > maxVal * 0.82 ? "#ff5964" : "#ffffff"} strokeOpacity={major ? 0.9 : 0.45} strokeWidth={major ? 1.3 : 0.8} />);
    if (major && v % (step * 4) === 0) {
      const [tx, ty] = polar(deg, R - 14);
      ticks.push(
        <text key={`t${v}`} x={tx} y={ty + 2} fontSize="5.5" textAnchor="middle" fill="#ffffff" fillOpacity={0.8} fontWeight={700}>
          {v}
        </text>,
      );
    }
  }
  const needleDeg = START + frac * SWEEP;
  const [nx, ny] = polar(needleDeg, R - 6);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r="49" fill="rgba(5,10,20,0.72)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
        <path d={arc(START, START + SWEEP, R - 1)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d={arc(START, START + Math.max(0.5, frac * SWEEP), R - 1)}
          fill="none"
          stroke={boosting ? "#5ad2ff" : "#22e5ff"}
          strokeWidth="3.2"
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 3px #22e5ff)" }}
        />
        {ticks}
        <line x1={C} y1={C} x2={nx} y2={ny} stroke="#ffd23a" strokeWidth="1.8" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 2px #ffd23a)" }} />
        <circle cx={C} cy={C} r="3" fill="#ffd23a" />
      </svg>
      <div className={`absolute inset-0 flex flex-col items-center justify-center ${small ? "pt-1" : "pt-5"}`}>
        <div
          className={`sr-display leading-none tabular-nums ${small ? "text-2xl" : "text-[clamp(1.4rem,4.2vw,2.2rem)]"}`}
          data-testid="speed"
        >
          {Math.round(value)}
        </div>
        <div className="text-[9px] tracking-widest text-sr-cyan uppercase sm:text-[11px]">{unit === "kmh" ? "KM/H" : "MPH"}</div>
      </div>
      <div className={`absolute left-1/2 flex -translate-x-1/2 items-center gap-1 ${small ? "bottom-[9%]" : "bottom-[10%] flex-col gap-0"}`}>
        {!small && <span className="text-[8px] tracking-widest text-white/60 uppercase">Gear</span>}
        <span className={`sr-display leading-none text-sr-yellow ${small ? "text-sm" : "text-lg sm:text-xl"}`} data-testid="gear">
          {gear}
        </span>
      </div>
    </div>
  );
}

function NosMeter({ height }: { height: number }) {
  const nitro = useHudStore((s) => s.nitro);
  const active = useHudStore((s) => s.nitroActive);
  const locked = useHudStore((s) => s.nitroLocked);
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="relative w-3.5 overflow-hidden rounded-full border border-white/40 bg-black/50"
        style={{ height }}
      >
        <div
          className="absolute inset-x-0 bottom-0 rounded-full transition-[height] duration-100"
          style={{
            height: `${nitro * 100}%`,
            background: locked ? "linear-gradient(0deg,#ff5964,#ff8a5a)" : "linear-gradient(0deg,#1e9bff,#7df3ff)",
            boxShadow: active ? "0 0 10px #4fd8ff" : undefined,
          }}
        />
      </div>
      <span className="text-[9px] tracking-widest text-white/70 uppercase">NOS</span>
    </div>
  );
}

function Toasts() {
  const toasts = useHudStore((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute top-[24%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-1">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`sr-display sr-pop text-xl sm:text-3xl ${
            t.kind === "coin" || t.kind === "drift" || t.kind === "good" ? "text-sr-yellow sr-glow-yellow" : t.kind === "bad" ? "text-[#ff5964]" : "text-sr-cyan sr-glow-cyan"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

export default function GameHUD() {
  const distance = useHudStore((s) => s.distance);
  const routeLength = useHudStore((s) => s.routeLength);
  const timeLeft = useHudStore((s) => s.timeLeft);
  const elapsed = useHudStore((s) => s.elapsed);
  const runCoins = useHudStore((s) => s.runCoins);
  const nitro = useHudStore((s) => s.nitro);
  const nitroActive = useHudStore((s) => s.nitroActive);
  const nitroLocked = useHudStore((s) => s.nitroLocked);
  const drifting = useHudStore((s) => s.drifting);
  const driftScore = useHudStore((s) => s.driftScore);
  const health = useHudStore((s) => s.health);
  const countdown = useHudStore((s) => s.countdown);
  const banner = useHudStore((s) => s.banner);
  const flash = useHudStore((s) => s.flash);
  const cpFlash = useHudStore((s) => s.checkpointFlash);
  const coinPulse = useHudStore((s) => s.coinPulse);
  const speedRatio = useHudStore((s) => s.speedRatio);
  const boosting = useHudStore((s) => s.boosting);
  const sfx = useGameStore((s) => s.settings.sfx);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setPaused = useGameStore((s) => s.setPaused);
  const mode = useGameStore((s) => s.mode);
  const touch = useUiStore((s) => s.touch);

  const progress = routeLength > 0 ? Math.min(1, distance / routeLength) : (distance % 1000) / 1000;
  const lowTime = timeLeft >= 0 && timeLeft <= 10;
  const speedFx = Math.max(boosting ? 0.85 : 0, (speedRatio - 0.7) * 2.2);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden text-white">
      {/* speed lines + collision flash */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: Math.min(0.55, speedFx),
          background:
            "repeating-conic-gradient(from 0deg at 50% 52%, rgba(255,255,255,0.0) 0deg 5deg, rgba(255,255,255,0.55) 5.4deg 5.9deg, rgba(255,255,255,0) 6.3deg 11deg)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 52%, transparent 38%, black 78%)",
          maskImage: "radial-gradient(ellipse at 50% 52%, transparent 38%, black 78%)",
        }}
      />
      <div key={flash} className={flash ? "sr-flash absolute inset-0" : "hidden"} style={{ background: "radial-gradient(circle, transparent 35%, rgba(255,40,50,0.65))" }} />
      <div key={`c${cpFlash}`} className={cpFlash ? "sr-flash absolute inset-0" : "hidden"} style={{ background: "radial-gradient(circle, transparent 50%, rgba(255,210,58,0.35))" }} />

      {/* TOP LEFT: distance */}
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] w-[clamp(9rem,22vw,13rem)]">
        <div className="sr-panel rounded-md px-3 py-1.5">
          <div className="text-[10px] tracking-[0.3em] text-sr-cyan uppercase sm:text-xs">Distance</div>
          <div className="sr-display text-[clamp(1.3rem,3.4vw,2rem)] leading-none tabular-nums" data-testid="distance">
            {Math.floor(distance).toLocaleString()} <span className="text-sm text-white/70">m</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-gradient-to-r from-sr-cyan to-sr-yellow" style={{ width: `${progress * 100}%` }} />
          </div>
          {routeLength > 0 && <div className="mt-0.5 text-right text-[10px] text-white/60">{Math.floor(routeLength)} m route</div>}
        </div>
        {health >= 0 && (
          <div className="sr-panel mt-1.5 flex items-center gap-2 rounded-md px-3 py-1.5">
            <Heart size={14} className="text-[#ff5964]" fill="#ff5964" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full" style={{ width: `${Math.max(0, health)}%`, background: health > 35 ? "#5dff8a" : "#ff5964" }} />
            </div>
          </div>
        )}
      </div>

      {/* TOP CENTER: boost + drift */}
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 w-[clamp(10rem,26vw,17rem)] -translate-x-1/2">
        <div className="sr-panel rounded-md px-3 py-1.5">
          <div className="flex items-center justify-between">
            <span className={`sr-display text-sm sm:text-base ${nitroLocked ? "text-[#ff5964]" : "text-sr-cyan"}`}>
              Boost {nitroLocked ? "· Empty" : ""}
            </span>
            <KeyChip>SHIFT</KeyChip>
          </div>
          <div className="relative mt-1 h-2.5 overflow-hidden rounded-full border border-white/30 bg-black/40" data-testid="nitro-bar">
            <div
              className="h-full rounded-full transition-[width] duration-100"
              style={{
                width: `${nitro * 100}%`,
                background: nitroLocked ? "linear-gradient(90deg,#ff5964,#ff9a5a)" : "linear-gradient(90deg,#1e9bff,#7df3ff)",
                boxShadow: nitroActive ? "0 0 12px #4fd8ff" : undefined,
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className={`sr-display text-sm sm:text-base ${drifting ? "text-sr-yellow sr-glow-yellow" : "text-white/80"}`}>
              Drift {drifting ? <span className="tabular-nums">+{driftScore}</span> : null}
            </span>
            <span className="flex items-center gap-1">
              <KeyChip>SPACE</KeyChip>
              <span className="text-[10px] text-white/70">+ TURN</span>
            </span>
          </div>
        </div>
      </div>

      {/* TOP RIGHT: time, coins, buttons */}
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] flex flex-col items-end gap-1.5">
        <div className="flex items-start gap-1.5">
          <div className="sr-panel rounded-md px-3 py-1.5 text-right">
            <div className="text-[10px] tracking-[0.3em] text-sr-cyan uppercase sm:text-xs">{timeLeft >= 0 ? "Time left" : "Time"}</div>
            <div className={`sr-display text-[clamp(1.3rem,3.4vw,2rem)] leading-none tabular-nums ${lowTime ? "animate-pulse text-[#ff5964]" : ""}`} data-testid="time">
              {timeLeft >= 0 ? fmtTime(timeLeft) : fmtTime(elapsed)}
            </div>
          </div>
          <button
            aria-label="Pause"
            onClick={() => setPaused(true)}
            className="sr-panel pointer-events-auto grid h-11 w-11 place-items-center rounded-md hover:bg-white/15"
            data-testid="pause-btn"
          >
            <Pause size={20} />
          </button>
          <button
            aria-label={sfx ? "Mute" : "Unmute"}
            onClick={() => updateSettings({ sfx: !sfx })}
            className="sr-panel pointer-events-auto grid h-11 w-11 place-items-center rounded-md hover:bg-white/15"
          >
            {sfx ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
        <div key={coinPulse} className="sr-panel flex items-center gap-2 rounded-md px-3 py-1" data-testid="coins">
          <Coins size={18} className="text-sr-yellow" />
          <span className="sr-display text-xl text-sr-yellow tabular-nums sm:text-2xl">{runCoins.toLocaleString()}</span>
        </div>
        {mode === "coinhunt" && <div className="sr-panel rounded px-2 py-0.5 text-[10px] tracking-widest text-white/80 uppercase">Coin streaks pay extra</div>}
      </div>

      {/* RIGHT: horn */}
      {!touch && (
        <button
          aria-label="Horn"
          onPointerDown={() => inputManager.setTouch("horn", true)}
          onPointerUp={() => inputManager.setTouch("horn", false)}
          onPointerLeave={() => inputManager.setTouch("horn", false)}
          className="sr-panel pointer-events-auto absolute top-1/2 right-[max(0.5rem,env(safe-area-inset-right))] flex h-16 w-16 -translate-y-1/2 flex-col items-center justify-center rounded-full hover:bg-white/15 active:bg-sr-yellow/30"
        >
          <Megaphone size={22} />
          <KeyChip>H</KeyChip>
        </button>
      )}

      {/* BOTTOM RIGHT: minimap + nos + speedometer (bottom-centre on touch devices so pedals stay free) */}
      <div
        className={`absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] flex items-end gap-2 ${
          touch ? "left-1/2 -translate-x-1/2" : "right-[max(0.5rem,env(safe-area-inset-right))]"
        }`}
      >
        {touch ? (
          <>
            <MiniMap size={84} />
            <NosMeter height={70} />
            <Speedometer size={118} />
          </>
        ) : (
          <>
            <div className="hidden sm:block">
              <MiniMap size={150} />
            </div>
            <div className="sm:hidden">
              <MiniMap size={96} />
            </div>
            <NosMeter height={110} />
            <div className="hidden sm:block">
              <Speedometer size={190} />
            </div>
            <div className="sm:hidden">
              <Speedometer size={128} />
            </div>
          </>
        )}
      </div>

      {/* centre messages */}
      <Toasts />
      {countdown >= 0 && countdown <= 3 && (
        <div className="absolute inset-0 grid place-items-center">
          <div
            key={countdown}
            className={`sr-display sr-count text-[clamp(5rem,18vw,11rem)] ${countdown === 0 ? "text-sr-yellow sr-glow-yellow" : "text-sr-cyan sr-glow-cyan"}`}
          >
            {countdown === 0 ? "GO!" : countdown}
          </div>
        </div>
      )}
      {banner && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="sr-display sr-glow-yellow text-[clamp(3rem,12vw,8rem)] text-sr-yellow">{banner}</div>
        </div>
      )}
    </div>
  );
}

