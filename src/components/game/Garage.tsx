"use client";

import { useRef } from "react";
import { ArrowLeft, Check, Coins, Lock, MoveHorizontal } from "lucide-react";
import Button from "@/components/ui/Button";
import StatBar from "@/components/ui/StatBar";
import VehicleCard from "@/components/ui/VehicleCard";
import { VEHICLES, VEHICLE_BY_ID } from "@/data/vehicles";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { showcaseInput, useUiStore } from "@/store/uiStore";

export default function Garage() {
  const coins = useGameStore((s) => s.coins);
  const unlocked = useGameStore((s) => s.unlocked);
  const selected = useGameStore((s) => s.selectedVehicle);
  const select = useGameStore((s) => s.selectVehicle);
  const buy = useGameStore((s) => s.buyVehicle);
  const setScreen = useGameStore((s) => s.setScreen);
  const preview = useUiStore((s) => s.previewVehicle);
  const setPreview = useUiStore((s) => s.setPreview);

  const drag = useRef<{ x: number; id: number } | null>(null);
  const v = VEHICLE_BY_ID[preview] ?? VEHICLE_BY_ID[selected];
  const owned = unlocked.includes(v.id);
  const canAfford = coins >= v.price;

  const cars = VEHICLES.filter((x) => x.kind === "car");
  const bikes = VEHICLES.filter((x) => x.kind === "bike");

  const card = (x: (typeof VEHICLES)[number]) => (
    <VehicleCard
      key={x.id}
      vehicle={x}
      unlocked={unlocked.includes(x.id)}
      selected={selected === x.id}
      previewing={preview === x.id}
      affordable={coins >= x.price}
      onClick={() => setPreview(x.id)}
    />
  );

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col p-3 sm:p-5">
      {/* drag-to-rotate surface */}
      <div
        className="pointer-events-auto absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, id: e.pointerId };
          showcaseInput.dragging = true;
          showcaseInput.velocity = 0;
          showcaseInput.lastInteract = performance.now();
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current || drag.current.id !== e.pointerId) return;
          const dx = e.clientX - drag.current.x;
          drag.current.x = e.clientX;
          showcaseInput.yaw += dx * 0.011;
          showcaseInput.velocity = dx * 0.011 * 60 * 0.5;
          showcaseInput.lastInteract = performance.now();
        }}
        onPointerUp={() => {
          drag.current = null;
          showcaseInput.dragging = false;
          showcaseInput.lastInteract = performance.now();
        }}
        onPointerCancel={() => {
          drag.current = null;
          showcaseInput.dragging = false;
        }}
        data-testid="garage-drag"
      />

      <div className="relative z-10 flex items-center justify-between">
        <Button variant="secondary" size="sm" icon={<ArrowLeft size={18} />} onClick={() => setScreen("menu")} data-testid="garage-back">
          Back
        </Button>
        <h2 className="sr-display text-3xl text-sr-cyan sm:text-4xl">Garage</h2>
        <div className="sr-panel pointer-events-auto flex items-center gap-2 rounded-md px-3 py-2">
          <Coins size={18} className="text-sr-yellow" />
          <span className="sr-display text-xl text-sr-yellow tabular-nums">{coins.toLocaleString()}</span>
        </div>
      </div>

      <div className="relative z-10 mt-3 flex min-h-0 flex-1 flex-col gap-3 sm:flex-row sm:justify-between">
        {/* vehicle list */}
        <div className="sr-panel pointer-events-auto sr-scroll order-2 max-h-[38%] w-full overflow-y-auto rounded-lg p-2 sm:order-1 sm:max-h-full sm:w-72 short:max-h-full short:w-60">
          <div className="px-1 pb-1 text-[11px] tracking-[0.3em] text-white/55 uppercase">Cars</div>
          <div className="flex flex-col gap-1.5">{cars.map(card)}</div>
          <div className="px-1 pt-3 pb-1 text-[11px] tracking-[0.3em] text-white/55 uppercase">Motorcycles</div>
          <div className="flex flex-col gap-1.5">{bikes.map(card)}</div>
        </div>

        {/* details */}
        <div className="sr-panel pointer-events-auto order-1 flex w-full flex-col gap-3 rounded-lg p-4 sm:order-2 sm:w-80 sm:self-start short:w-64 short:gap-1.5 short:p-2.5">
          <div>
            <div className="text-[11px] tracking-[0.3em] text-white/55 uppercase">{v.kind === "bike" ? "Motorcycle" : "Car"}</div>
            <div className="sr-display text-3xl leading-tight short:text-xl" data-testid="vehicle-name">
              {v.name}
            </div>
            <p className="mt-1 text-sm leading-snug text-white/70 short:hidden">{v.blurb}</p>
          </div>
          <div className="flex flex-col gap-1.5 short:gap-1">
            <StatBar label="Top speed" value={Math.min(10, (v.maxSpeed / 290) * 10)} display={`${v.maxSpeed} km/h`} />
            <StatBar label="Acceleration" value={v.acceleration} display={`${v.acceleration}/10`} color="#ffd23a" />
            <StatBar label="Handling" value={v.handling} display={`${v.handling}/10`} color="#7dff8a" />
            <StatBar label="Nitro" value={v.nitro} display={`${v.nitro}/10`} color="#5aa8ff" />
          </div>

          {owned ? (
            selected === v.id ? (
              <div className="sr-display flex items-center justify-center gap-2 rounded border border-sr-cyan/60 bg-[rgba(34,229,255,0.12)] py-2.5 text-lg text-sr-cyan">
                <Check size={18} /> Selected
              </div>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  select(v.id);
                  audio.confirm();
                }}
                data-testid="select-vehicle"
                silent
              >
                Select vehicle
              </Button>
            )
          ) : (
            <Button
              variant={canAfford ? "primary" : "secondary"}
              icon={canAfford ? <Coins size={18} /> : <Lock size={18} />}
              onClick={() => {
                if (buy(v.id)) {
                  audio.confirm();
                } else {
                  audio.denied();
                }
              }}
              data-testid="buy-vehicle"
              silent
            >
              {canAfford ? `Unlock · ${v.price.toLocaleString()}` : `Need ${(v.price - coins).toLocaleString()} more`}
            </Button>
          )}
          <div className="flex items-center justify-center gap-1.5 text-[11px] tracking-widest text-white/45 uppercase short:hidden">
            <MoveHorizontal size={13} /> Drag to rotate
          </div>
        </div>
      </div>
    </div>
  );
}
