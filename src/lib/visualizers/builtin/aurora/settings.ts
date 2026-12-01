import type { PluginSettingsValues } from "@/core/plugins";
import { DEFAULTS, type Settings } from "./types";

/** Resolve stored values onto the manifest defaults, one key at a time. */
export function readSettings(values: PluginSettingsValues): Settings {
  return {
    intensity:
      typeof values.intensity === "number"
        ? values.intensity
        : DEFAULTS.intensity,
    speed: typeof values.speed === "number" ? values.speed : DEFAULTS.speed,
    dots: typeof values.dots === "boolean" ? values.dots : DEFAULTS.dots,
    vignette:
      typeof values.vignette === "boolean" ? values.vignette : DEFAULTS.vignette,
    ribbon:
      typeof values.ribbon === "boolean" ? values.ribbon : DEFAULTS.ribbon,
    warp: typeof values.warp === "number" ? values.warp : DEFAULTS.warp,
  };
}
