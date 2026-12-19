"use client";

import { useEffect } from "react";
import { audio } from "@/game/systems/AudioManager";
import { cloudGet, cloudSet, initCrazy, loadingStart, loadingStop, setGameplay, watchPlatformMute } from "@/lib/crazy";
import { STORAGE_KEY } from "@/game/engine/GameConfig";
import { useGameStore } from "@/store/gameStore";

/** Connects the game to the CrazyGames SDK (cloud save, mute, gameplay events). Renders nothing. */
export default function CrazyBridge() {
  const screen = useGameStore((s) => s.screen);
  const paused = useGameStore((s) => s.paused);
  const settingsOpen = useGameStore((s) => s.settingsOpen);

  useEffect(() => {
    let cancelled = false;
    initCrazy().then((sdk) => {
      if (cancelled || !sdk) return;
      loadingStart();
      // account progress wins over what this browser has; otherwise upload the local save once
      const remote = cloudGet(STORAGE_KEY);
      if (remote) {
        try {
          localStorage.setItem(STORAGE_KEY, remote);
        } catch {}
        void useGameStore.persist.rehydrate();
      } else {
        try {
          const local = localStorage.getItem(STORAGE_KEY);
          if (local) cloudSet(STORAGE_KEY, local);
        } catch {}
      }
      watchPlatformMute((m) => audio.setPlatformMuted(m));
      loadingStop();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setGameplay(screen === "playing" && !paused && !settingsOpen);
  }, [screen, paused, settingsOpen]);

  return null;
}
