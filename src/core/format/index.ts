/**
 * Presentation formatters: byte sizes and track durations. Pure functions with
 * no platform dependency, shared by the browser app, the native app and any
 * server-rendered view.
 *
 * @example
 * ```ts
 * formatBytes(1536); // "1.5 KB"
 * formatTrackDuration(215); // "3:35"
 * ```
 *
 * @module
 */
export { formatBytes } from "@/lib/format/formatBytes";
export {
  formatTrackDuration,
  type DurationUnit,
} from "@/lib/format/formatTrackDuration";
