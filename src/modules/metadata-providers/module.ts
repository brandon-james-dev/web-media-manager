import { defineModule } from "../defineModule";

/**
 * The metadata-providers module: online album and song lookups.
 *
 * @example
 * ```ts
 * APP_MODULES.includes(metadataProvidersModule); // true
 * ```
 */
export const metadataProvidersModule = defineModule({
  id: "metadata-providers",
  folders: ["core", "lib"],
});
