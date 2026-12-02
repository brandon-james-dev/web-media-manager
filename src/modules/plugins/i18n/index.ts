/**
 * Plugin module text: the `oauth.*` resource descriptors and their English
 * strings.
 *
 * The module owns its own namespace, so adding a string to the plugin OAuth
 * flow touches this folder instead of the application-wide registry.
 *
 * @example
 * ```ts
 * import { oauthResources } from "@/modules/plugins/i18n";
 * ```
 *
 * @module
 */
export { oauthResources } from "./resources";
export { oauth } from "./en-US";
