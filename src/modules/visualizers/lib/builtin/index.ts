import type { BuiltinPlugin } from "@/modules/plugins";
import type { VisualizerPluginManifest } from "@/core/plugins/contracts";
import thumbnailUrl from "./aurora/thumbnail.png?url";
import * as aurora from "./aurora";

/**
 * The visualizer manifest, kept in step with the settings the plugin reads.
 *
 * A built-in has no ZIP, so this object is the manifest: the same fields a
 * `manifest.json` would carry, validated by the same contract type.
 */
const auroraManifest: VisualizerPluginManifest = {
  id: "aurora",
  name: "Aurora",
  version: "0.1.1",
  runtime: "canvas2d-typescript",
  entry: "index.ts",
  author: "Web Media Manager",
  description:
    "Soft artwork-colored light fields, a dot grid and a bottom vignette — the now-playing backdrop, in motion.",
  kind: "visualizer",
  settings: [
    {
      key: "intensity",
      label: "Intensity",
      description: "How strongly the audio pushes the light fields.",
      type: "number",
      default: 1,
      min: 0.2,
      max: 2,
      step: 0.1,
    },
    {
      key: "speed",
      label: "Drift speed",
      type: "number",
      default: 0.6,
      min: 0.1,
      max: 2,
      step: 0.1,
    },
    {
      key: "dots",
      label: "Dot grid",
      type: "boolean",
      default: true,
    },
    {
      key: "ribbon",
      label: "Oscilloscope ribbon",
      description: "The fire-like waveform across the center.",
      type: "boolean",
      default: true,
    },
    {
      key: "warp",
      label: "Heat warp",
      description: "How far the ribbon refracts the background behind it.",
      type: "number",
      default: 1,
      min: 0,
      max: 2,
      step: 0.1,
    },
    {
      key: "vignette",
      label: "Bottom vignette",
      type: "boolean",
      default: true,
    },
  ],
};

/** Visualizers compiled into the app, listed alongside installed plugins. */
export const BUILTIN_VISUALIZERS: readonly BuiltinPlugin[] = [
  {
    manifest: auroraManifest,
    module: { createPlugin: aurora.createPlugin, default: aurora.default },
    thumbnailUrl,
  },
];
