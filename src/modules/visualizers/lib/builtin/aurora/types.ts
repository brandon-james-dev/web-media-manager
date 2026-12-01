import type { VisualizerPalette } from "@/modules/visualizers/core/contracts";

/** Settings the manifest exposes, resolved to concrete values. */
export interface Settings {
  intensity: number;
  speed: number;
  dots: boolean;
  vignette: boolean;
  ribbon: boolean;
  warp: number;
}

/** One rising spark above the ribbon. */
export interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  tone: "secondary" | "tertiary" | "white";
}

/** One drifting light field behind the ribbon. */
export interface Blob {
  color: "primary" | "secondary" | "tertiary";
  x: number;
  y: number;
  radius: number;
  driftX: number;
  driftY: number;
  phase: number;
}

export const DEFAULTS: Settings = {
  intensity: 1,
  speed: 0.6,
  dots: true,
  vignette: true,
  ribbon: true,
  warp: 1,
};

/** Used until the palette store has a palette to hand over. */
export const FALLBACK_PALETTE: VisualizerPalette = {
  primary: "#1b1030",
  secondary: "#3b1d63",
  tertiary: "#0d2a4a",
};

export const DOT_SPACING = 18;

/**
 * Frequency bands, as normalized slices of the analyser spectrum. Each band
 * drives its own flame layer, so the fire shows which part of the track is
 * moving instead of one averaged shape.
 */
export const BANDS = [
  { from: 0, to: 0.08 },
  { from: 0.08, to: 0.2 },
  { from: 0.2, to: 0.4 },
  { from: 0.4, to: 0.65 },
  { from: 0.65, to: 1 },
] as const;
