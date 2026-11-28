export interface InputState {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. 1 (right)
  nitro: boolean;
  drift: boolean;
  horn: boolean;
}

export type TouchControl = "left" | "right" | "gas" | "brake" | "nitro" | "drift" | "horn";

type Listener = () => void;

const PREVENT = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "ShiftLeft",
  "ShiftRight",
]);

/**
 * Keyboard + touch input. Plain mutable state, read once per frame by the
 * game loop (no React re-renders in the hot path).
 */
class InputManager {
  private keys = new Set<string>();
  private touch: Record<TouchControl, boolean> = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    nitro: false,
    drift: false,
    horn: false,
  };
  private pauseListeners = new Set<Listener>();
  private cameraListeners = new Set<Listener>();
  private attached = false;
  private hornDown = false;

  private onKeyDown = (e: KeyboardEvent) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === "Escape" || e.code === "KeyP") {
      this.pauseListeners.forEach((l) => l());
      return;
    }
    if (e.code === "KeyC") this.cameraListeners.forEach((l) => l());
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    (Object.keys(this.touch) as TouchControl[]).forEach((k) => (this.touch[k] = false));
  };

  attach() {
    if (this.attached || typeof window === "undefined") return;
    this.attached = true;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.onBlur();
  }

  setTouch(control: TouchControl, down: boolean) {
    this.touch[control] = down;
  }

  clearAll() {
    this.onBlur();
  }

  onPause(l: Listener) {
    this.pauseListeners.add(l);
    return () => this.pauseListeners.delete(l);
  }

  onCameraCycle(l: Listener) {
    this.cameraListeners.add(l);
    return () => this.cameraListeners.delete(l);
  }

  /** True on the frame the horn goes down (edge). */
  hornEdge(horn: boolean): boolean {
    const edge = horn && !this.hornDown;
    this.hornDown = horn;
    return edge;
  }

  read(out: InputState): InputState {
    const k = this.keys;
    const t = this.touch;
    const left = k.has("KeyA") || k.has("ArrowLeft") || t.left;
    const right = k.has("KeyD") || k.has("ArrowRight") || t.right;
    out.steer = (right ? 1 : 0) - (left ? 1 : 0);
    out.throttle = k.has("KeyW") || k.has("ArrowUp") || t.gas ? 1 : 0;
    out.brake = k.has("KeyS") || k.has("ArrowDown") || t.brake ? 1 : 0;
    out.nitro = k.has("ShiftLeft") || k.has("ShiftRight") || t.nitro;
    out.drift = k.has("Space") || t.drift;
    out.horn = k.has("KeyH") || t.horn;
    return out;
  }
}

export const inputManager = new InputManager();

export function createInputState(): InputState {
  return { throttle: 0, brake: 0, steer: 0, nitro: false, drift: false, horn: false };
}
