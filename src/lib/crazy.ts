/**
 * CrazyGames SDK bridge. Everything here is a safe no-op when the SDK is missing
 * (local dev, Vercel preview, blocked script), so the game runs the same anywhere.
 */

interface CgSettings {
  muteAudio?: boolean;
}
interface CgSdk {
  init: () => Promise<void>;
  game: {
    gameplayStart: () => void;
    gameplayStop: () => void;
    loadingStart: () => void;
    loadingStop: () => void;
    settings?: CgSettings;
    addSettingsChangeListener?: (l: (s: CgSettings) => void) => void;
  };
  data: {
    getItem: (k: string) => string | null;
    setItem: (k: string, v: string) => void;
    removeItem: (k: string) => void;
  };
}

const SDK_URL = "https://sdk.crazygames.com/crazygames-sdk-v3.js";

let sdk: CgSdk | null = null;
let ready: Promise<CgSdk | null> | null = null;
let playing = false;

function getGlobal(): CgSdk | null {
  return (window as unknown as { CrazyGames?: { SDK?: CgSdk } }).CrazyGames?.SDK ?? null;
}

/** Loads and initialises the SDK once. Resolves with null if it is unavailable. */
export function initCrazy(): Promise<CgSdk | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  ready ??= new Promise<CgSdk | null>((resolve) => {
    const done = (v: CgSdk | null) => {
      sdk = v;
      resolve(v);
    };
    const timer = window.setTimeout(() => done(null), 5000);
    const start = () => {
      const g = getGlobal();
      if (!g) return done(null);
      g.init()
        .then(() => {
          window.clearTimeout(timer);
          done(g);
        })
        .catch(() => {
          window.clearTimeout(timer);
          done(null);
        });
    };
    if (getGlobal()) return start();
    const el = document.createElement("script");
    el.src = SDK_URL;
    el.async = true;
    el.onload = start;
    el.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    document.head.appendChild(el);
  });
  return ready;
}

export function crazyActive(): boolean {
  return sdk !== null;
}

export function loadingStart() {
  try {
    sdk?.game.loadingStart();
  } catch {}
}
export function loadingStop() {
  try {
    sdk?.game.loadingStop();
  } catch {}
}

/** Call with true while the player is actively driving, false in menus / pause / results. */
export function setGameplay(active: boolean) {
  if (!sdk || active === playing) return;
  playing = active;
  try {
    if (active) sdk.game.gameplayStart();
    else sdk.game.gameplayStop();
  } catch {}
}

/** Platform-requested mute. Calls back now and whenever CrazyGames changes it. */
export function watchPlatformMute(cb: (muted: boolean) => void): () => void {
  if (!sdk) return () => {};
  const g = sdk.game;
  const listener = (s: CgSettings) => cb(!!s.muteAudio);
  cb(!!g.settings?.muteAudio);
  try {
    g.addSettingsChangeListener?.(listener);
  } catch {}
  return () => {};
}

/** Cloud save (Data Module). Falls back to nothing when the SDK is absent. */
export function cloudGet(key: string): string | null {
  try {
    return sdk?.data.getItem(key) ?? null;
  } catch {
    return null;
  }
}
export function cloudSet(key: string, value: string) {
  try {
    sdk?.data.setItem(key, value);
  } catch {}
}
export function cloudRemove(key: string) {
  try {
    sdk?.data.removeItem(key);
  } catch {}
}
