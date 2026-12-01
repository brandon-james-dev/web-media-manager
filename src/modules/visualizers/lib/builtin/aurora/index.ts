import type {
  AnalysisFrame,
  VisualizationApi,
  VisualizerPalette,
  VisualizerPlugin,
} from "@/modules/visualizers/core/contracts";
import { createAnalysisState } from "./analysis";
import {
  paintBlob,
  paintCircles,
  paintDots,
  paintEmbers,
  paintFires,
  paintHighlight,
  paintVignette,
  paintWarp,
  type PaintState,
} from "./paint";
import { readSettings } from "./settings";
import { FALLBACK_PALETTE, type Blob, type Settings } from "./types";

/**
 * Aurora — the built-in `canvas2d-typescript` visualizer.
 *
 * It reproduces the now-playing backdrop in motion: artwork-colored light
 * fields, a masked dot grid, drifting translucent circles and a bottom
 * vignette, all breathing with the audio. Colors come from
 * `api.getPalette()`, the same palette the backdrop paints with.
 */
export function createPlugin(api: VisualizationApi): VisualizerPlugin {
  const canvas = api.canvas;
  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let settings: Settings = readSettings(api.getSettings());
  let blobs: Blob[] = [];
  let elapsed = 0;
  let lastTimestamp = 0;
  let pixelRatio = 1;
  let warpCanvas: HTMLCanvasElement | null = null;
  let warpContext: CanvasRenderingContext2D | null = null;
  let unsubscribe: (() => void) | null = null;

  const analysis = createAnalysisState();
  const state: PaintState = {
    ctx: context as CanvasRenderingContext2D,
    width: 0,
    height: 0,
    pixelRatio: 1,
    settings,
    elapsed: 0,
    analysis,
    embers: [],
    emberAccumulator: 0,
    warp: null,
  };

  function layout(): void {
    const shortest = Math.min(width, height) || 1;
    blobs = [
      {
        color: "tertiary",
        x: width * 0.78,
        y: height * 0.82,
        radius: shortest * 0.85,
        driftX: 0.06,
        driftY: 0.04,
        phase: 0.4,
      },
      {
        color: "secondary",
        x: width * 0.82,
        y: height * 0.18,
        radius: shortest * 0.7,
        driftX: 0.05,
        driftY: 0.07,
        phase: 2.1,
      },
      {
        color: "primary",
        x: width * 0.18,
        y: height * 0.3,
        radius: shortest * 0.95,
        driftX: 0.04,
        driftY: 0.05,
        phase: 4.3,
      },
    ];
  }

  function resize(nextWidth: number, nextHeight: number): void {
    width = nextWidth;
    height = nextHeight;
    pixelRatio = api.getSize().pixelRatio;
    context?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    // The warp pass copies the frame into a device-pixel buffer, so it is sized
    // once per resize rather than per frame.
    if (!warpCanvas) {
      warpCanvas = document.createElement("canvas");
      warpContext = warpCanvas.getContext("2d");
    }
    const bufferWidth = Math.max(1, Math.round(width * pixelRatio));
    const bufferHeight = Math.max(1, Math.round(height * pixelRatio));
    if (warpCanvas.width !== bufferWidth) {
      warpCanvas.width = bufferWidth;
    }
    if (warpCanvas.height !== bufferHeight) {
      warpCanvas.height = bufferHeight;
    }

    state.width = width;
    state.height = height;
    state.pixelRatio = pixelRatio;
    state.warp =
      warpCanvas && warpContext
        ? { canvas: warpCanvas, ctx: warpContext }
        : null;

    layout();
  }

  function render(frame: AnalysisFrame): void {
    if (!context || width === 0 || height === 0) {
      return;
    }

    const now = performance.now();
    const delta =
      lastTimestamp === 0
        ? 1 / 60
        : Math.min(0.1, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    elapsed += delta;
    analysis.update(frame, delta);

    state.settings = settings;
    state.elapsed = elapsed;

    const palette: VisualizerPalette = api.getPalette() ?? FALLBACK_PALETTE;
    const energy = frame.bass * 0.6 + frame.mid * 0.25 + frame.volume * 0.35;

    context.fillStyle = palette.primary;
    context.fillRect(0, 0, width, height);

    for (const blob of blobs) {
      paintBlob(state, blob, palette, energy);
    }

    paintHighlight(state);
    paintCircles(state);

    if (settings.dots) {
      paintDots(state, frame);
    }

    if (settings.vignette) {
      paintVignette(state);
    }

    paintWarp(state);
    paintFires(state, frame, palette);
    paintEmbers(state, frame, palette);
  }

  return {
    async initialize(): Promise<void> {
      settings = readSettings(api.getSettings());
      unsubscribe = api.onSettingsChange((values) => {
        settings = readSettings(values);
      });
    },
    render,
    resize,
    dispose(): void {
      unsubscribe?.();
      unsubscribe = null;
      blobs = [];
      state.embers = [];
      warpCanvas = null;
      warpContext = null;
      state.warp = null;
      context?.clearRect(0, 0, width, height);
    },
  };
}

export default createPlugin;
