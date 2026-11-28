import { create } from "zustand";

interface UiState {
  /** vehicle currently previewed in the garage (may be locked) */
  previewVehicle: string;
  /** coarse pointer / touch device */
  touch: boolean;
  /** portrait orientation on a small touch device */
  portrait: boolean;
  setPreview: (id: string) => void;
  setTouch: (touch: boolean) => void;
  setPortrait: (p: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  previewVehicle: "green-sports",
  touch: false,
  portrait: false,
  setPreview: (previewVehicle) => set({ previewVehicle }),
  setTouch: (touch) => set({ touch }),
  setPortrait: (portrait) => set({ portrait }),
}));

/** Mutable drag state shared between the garage overlay and the 3D showcase (no re-renders). */
export const showcaseInput = {
  yaw: 0,
  velocity: 0,
  dragging: false,
  lastInteract: 0,
};
