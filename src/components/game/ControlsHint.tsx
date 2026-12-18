"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";

const KEY = "karachi-drift-hint-v1";
const MAX_SHOWS = 2;
const SHOW_MS = 9000;

function readCount() {
  try {
    return Number(localStorage.getItem(KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}
function writeCount(n: number) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    /* storage may be blocked */
  }
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="sr-display inline-block min-w-8 rounded border border-white/60 bg-white/10 px-2 py-0.5 text-center text-sm text-white">
      {children}
    </kbd>
  );
}

/** Short, skippable "how to play" overlay shown during the first two races. */
export default function ControlsHint() {
  const runId = useGameStore((s) => s.runId);
  const touch = useUiStore((s) => s.touch);
  const [visibleRun, setVisibleRun] = useState<number | null>(null);

  useEffect(() => {
    const n = readCount();
    if (n >= MAX_SHOWS) return;
    writeCount(n + 1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibleRun(runId);
    const t = window.setTimeout(() => setVisibleRun(null), SHOW_MS);
    return () => window.clearTimeout(t);
  }, [runId]);

  if (visibleRun !== runId) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[22%] z-30 flex justify-center px-3 short:top-[26%]" data-testid="controls-hint">
      <div className="sr-panel pointer-events-auto flex max-w-md flex-col items-center gap-2 rounded-lg px-4 py-3 text-center short:gap-1 short:py-2">
        <div className="sr-display text-xl text-sr-yellow short:text-base">Reach the end – dodge the traffic!</div>
        {touch ? (
          <p className="text-sm text-white/85 short:text-xs">
            Hold the <b>arrows</b> to steer, <b>gas</b> to go, <b>NITRO</b> to boost and <b>DRIFT</b> in corners.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/85 short:text-xs">
            <span className="flex items-center gap-1"><Key>W</Key><Key>A</Key><Key>S</Key><Key>D</Key> drive</span>
            <span className="flex items-center gap-1"><Key>Shift</Key> nitro</span>
            <span className="flex items-center gap-1"><Key>Space</Key> drift</span>
            <span className="flex items-center gap-1"><Key>P</Key> pause</span>
          </div>
        )}
        <button
          onClick={() => setVisibleRun(null)}
          className="rounded border border-white/40 px-3 py-0.5 text-xs uppercase tracking-widest text-white/80 hover:bg-white/10"
          data-testid="hint-skip"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
