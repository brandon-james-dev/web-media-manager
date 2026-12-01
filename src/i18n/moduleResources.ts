import { sync, syncResources } from "../modules/sync/i18n";
import { visualizer, visualizerResources } from "../modules/visualizers/i18n";

/**
 * Module text, pulled into the application registry.
 *
 * A module owns its own `i18n/` folder and contributes its namespace here, so
 * adding text to a feature touches that module instead of the application-wide
 * registry. Adding a module means adding one spread to each record below.
 *
 * @example
 * ```ts
 * MODULE_RESOURCE_DESCRIPTORS["visualizer.title"].kind; // "text"
 * ```
 */
export const MODULE_RESOURCE_DESCRIPTORS = {
  ...syncResources,
  ...visualizerResources,
};

/**
 * Module English text, pulled into the default language pack.
 *
 * @example
 * ```ts
 * MODULE_EN_US_TEXT["visualizer.title"]; // "Visualizer"
 * ```
 */
export const MODULE_EN_US_TEXT = {
  ...sync,
  ...visualizer,
};
