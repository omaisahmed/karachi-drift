"use client";

import "@/game/engine/silenceThreeWarnings";
import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { inputManager } from "@/game/engine/InputManager";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";
import CrazyBridge from "./CrazyBridge";
import ControlsHint from "./ControlsHint";
import GameCanvas from "./GameCanvas";
import GameHUD from "./GameHUD";
import Garage from "./Garage";
import MainMenu from "./MainMenu";
import MobileControls from "./MobileControls";
import PauseMenu from "./PauseMenu";
import ResultsScreen from "./ResultsScreen";
import SettingsPanel from "./SettingsPanel";

const CAMERA_ORDER = ["near", "mid", "far"] as const;

export default function GameRoot() {
  const screen = useGameStore((s) => s.screen);
  const settings = useGameStore((s) => s.settings);
  const touch = useUiStore((s) => s.touch);
  const portrait = useUiStore((s) => s.portrait);

  // device detection (touch + orientation)
  useEffect(() => {
    const ui = useUiStore.getState();
    const coarse = window.matchMedia("(pointer: coarse)");
    const update = () => {
      const isTouch = coarse.matches || navigator.maxTouchPoints > 0 && window.innerWidth < 1100;
      ui.setTouch(isTouch);
      ui.setPortrait(isTouch && window.innerHeight > window.innerWidth);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  // keyboard input + camera-distance hotkey
  useEffect(() => {
    inputManager.attach();
    const off = inputManager.onCameraCycle(() => {
      const s = useGameStore.getState();
      if (s.screen !== "playing") return;
      const i = CAMERA_ORDER.indexOf(s.settings.cameraDistance);
      s.updateSettings({ cameraDistance: CAMERA_ORDER[(i + 1) % CAMERA_ORDER.length] });
    });
    return () => {
      off();
      inputManager.detach();
    };
  }, []);

  // browsers only allow audio after a gesture: unlock on first interaction, then start the music
  useEffect(() => {
    const unlock = () => {
      audio.init();
      audio.startMusic();
    };
    window.addEventListener("pointerdown", unlock, { once: false });
    window.addEventListener("keydown", unlock, { once: false });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // keep the audio engine in sync with settings
  useEffect(() => {
    audio.setSfx(settings.sfx, settings.sfxVolume);
    audio.setMusic(settings.music, settings.musicVolume);
  }, [settings.sfx, settings.sfxVolume, settings.music, settings.musicVolume]);

  // block page scroll / pinch / context menu while in the game
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("gesturestart", prevent);
    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("gesturestart", prevent);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-sr-bg" style={{ touchAction: "none" }}>
      <CrazyBridge />
      <GameCanvas />
      {screen === "menu" && <MainMenu />}
      {screen === "garage" && <Garage />}
      {screen === "playing" && (
        <>
          <GameHUD />
          <ControlsHint />
          {touch && <MobileControls />}
          <PauseMenu />
        </>
      )}
      {screen === "results" && <ResultsScreen />}
      <SettingsPanel />
      {touch && portrait && (
        <div className="pointer-events-auto absolute inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-sr-bg/95 p-8 text-center">
          <RotateCw size={56} className="text-sr-cyan" />
          <div className="sr-display text-3xl text-sr-yellow">Rotate your device</div>
          <p className="max-w-xs text-sm text-white/70">Karachi Drift plays in landscape. Turn your phone sideways to continue.</p>
        </div>
      )}
    </div>
  );
}
