/**
 * Sync module text: the `sync.*` resource descriptors and their English
 * strings.
 *
 * The module owns its own namespace, so adding a string to sync touches this
 * folder instead of the application-wide registry.
 *
 * @example
 * ```ts
 * import { syncResources } from "@/modules/sync/i18n";
 * ```
 *
 * @module
 */
export { syncResources } from "./resources";
export { sync } from "./en-US";
