"use client";

import { useCallback, useRef } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Flame, Megaphone, Wind } from "lucide-react";
import { inputManager, type TouchControl } from "@/game/engine/InputManager";

interface PadProps {
  control: TouchControl;
  label: string;
  className?: string;
  children: React.ReactNode;
  tint?: string;
}

/** A multi-touch friendly hold button: pointer capture keeps it pressed until release. */
function Pad({ control, label, className = "", children, tint }: PadProps) {
  const active = useRef<Set<number>>(new Set());
  const el = useRef<HTMLButtonElement>(null);

  const down = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      active.current.add(e.pointerId);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      inputManager.setTouch(control, true);
      el.current?.setAttribute("data-down", "1");
      if (navigator.vibrate && (control === "nitro" || control === "drift")) navigator.vibrate(8);
    },
    [control],
  );
  const up = useCallback(
    (e: React.PointerEvent) => {
      active.current.delete(e.pointerId);
      if (active.current.size === 0) {
        inputManager.setTouch(control, false);
        el.current?.removeAttribute("data-down");
      }
    },
    [control],
  );

  return (
    <button
      ref={el}
      aria-label={label}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-auto grid touch-none place-items-center rounded-2xl border border-white/30 bg-[rgba(6,12,24,0.55)] text-white backdrop-blur-sm select-none data-[down=1]:scale-95 data-[down=1]:border-sr-cyan data-[down=1]:bg-[rgba(34,229,255,0.35)] ${className}`}
      style={tint ? { color: tint } : undefined}
    >
      {children}
    </button>
  );
}

/** On-screen controls for phones and tablets (landscape). Bottom-centre stays free for the HUD. */
export default function MobileControls() {
  return (
    <div className="pointer-events-none absolute inset-0 select-none" data-testid="mobile-controls">
      {/* steering: bottom-left */}
      <div className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex gap-3">
        <Pad control="left" label="Steer left" className="h-[clamp(4.2rem,22vh,6.2rem)] w-[clamp(4.6rem,13vw,6.8rem)]">
          <ArrowLeft size={34} />
        </Pad>
        <Pad control="right" label="Steer right" className="h-[clamp(4.2rem,22vh,6.2rem)] w-[clamp(4.6rem,13vw,6.8rem)]">
          <ArrowRight size={34} />
        </Pad>
      </div>

      {/* pedals + abilities: bottom-right */}
      <div className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex items-end gap-3">
        <div className="flex flex-col gap-3">
          <Pad control="nitro" label="Nitro" tint="#7df3ff" className="h-[clamp(3.4rem,16vh,4.8rem)] w-[clamp(3.8rem,10vw,5.2rem)]">
            <Flame size={26} />
            <span className="sr-display -mt-1 text-[10px] tracking-widest">NITRO</span>
          </Pad>
          <Pad control="drift" label="Drift" tint="#ffd23a" className="h-[clamp(3.4rem,16vh,4.8rem)] w-[clamp(3.8rem,10vw,5.2rem)]">
            <Wind size={26} />
            <span className="sr-display -mt-1 text-[10px] tracking-widest">DRIFT</span>
          </Pad>
        </div>
        <div className="flex flex-col gap-3">
          <Pad control="horn" label="Horn" className="h-[clamp(2.8rem,12vh,3.6rem)] w-[clamp(3.8rem,10vw,5.2rem)]">
            <Megaphone size={20} />
          </Pad>
          <Pad control="brake" label="Brake" tint="#ff8a8a" className="h-[clamp(3.4rem,16vh,4.8rem)] w-[clamp(3.8rem,10vw,5.2rem)]">
            <ChevronDown size={30} />
            <span className="sr-display -mt-2 text-[10px] tracking-widest">BRAKE</span>
          </Pad>
        </div>
        <Pad control="gas" label="Accelerator" tint="#7dff8a" className="h-[clamp(7rem,38vh,10.5rem)] w-[clamp(4.4rem,12vw,6.2rem)]">
          <ChevronUp size={40} />
          <span className="sr-display -mt-2 text-xs tracking-widest">GAS</span>
        </Pad>
      </div>
    </div>
  );
}
