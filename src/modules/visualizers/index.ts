/**
 * Visualizers module: the plugin runtime, the built-in visualizers and the
 * views that mount them.
 *
 * This file is the module's only public API. Code outside the module imports
 * from `@/modules/visualizers` and nothing deeper, so the surface a component
 * may reach is exactly what is listed here.
 *
 * The module owns `core/`, `lib/`, `components/`, `hooks/` and `providers/` —
 * the same folder names as the root of `src`.
 *
 * @example
 * ```ts
 * import { VisualizerProvider, VisualizationHost } from "@/modules/visualizers";
 * ```
 * @example
 * ```ts
 * import type { VisualizerPalette } from "@/modules/visualizers";
 * ```
 *
 * @module
 */
export * from "./core";
export * from "./lib";
export * from "./components";
export * from "./hooks/useVisualizer";
export * from "./hooks/useVisualizerPlugins";
export * from "./providers/VisualizerProvider";
