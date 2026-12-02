/**
 * Music sources: the strategy registry, source config shapes and the source
 * kind presentation helpers.
 *
 * A source is where songs come from — a local folder, a synced device or a
 * remote Open Subsonic server. The strategies are transport-neutral; only the
 * icon helpers render React.
 *
 * @example
 * ```ts
 * const strategy = musicSourceStrategies.find((s) => s.kind === "subsonic");
 * ```
 *
 * @module
 */
export {
  allMusicSourceStrategies,
  musicSourceStrategies,
} from "@/lib/sources";
export type {
  IMusicSourceStrategy,
  MusicSourceConfigField,
  MusicSourceProbe,
  RegisteredPluginSource,
} from "@/lib/sources";
export { resyncAllSources } from "./resyncAllSources";
export { refreshPluginSourceStrategies } from "./refreshPluginSourceStrategies";
export { removeSourcesForPlugin } from "./removeSourcesForPlugin";
