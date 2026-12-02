import { layout, layoutResources } from "../modules/themes/i18n";
import { oauth, oauthResources } from "../modules/plugins/i18n";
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
  ...layoutResources,
  ...oauthResources,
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
  ...layout,
  ...oauth,
  ...sync,
  ...visualizer,
};

/**
 * Each module's i18n namespace, keyed by module id.
 *
 * A module folder is named for the feature (`visualizers`) while its namespace
 * is singular (`visualizer`), so the CSV loader needs the mapping to know which
 * keys a module's own language file carries.
 *
 * @example
 * ```ts
 * MODULE_I18N_NAMESPACES.visualizers; // "visualizer"
 * ```
 */
export const MODULE_I18N_NAMESPACES: Readonly<Record<string, string>> = {
  plugins: "oauth",
  themes: "layout",
  sync: "sync",
  visualizers: "visualizer",
};
