/**
 * Builtin plugin list and example seeder, bound through `@/core/plugins`.
 *
 * The ports live in core so the module that owns the builtins (visualizers)
 * can bind them without importing this module. This file keeps the module's
 * own import path working.
 *
 * @example
 * ```ts
 * import { getBuiltinPlugins } from "@/modules/plugins";
 * ```
 *
 * @module
 */
export {
  getBuiltinPlugins,
  runExampleSeeder,
  setBuiltinPluginsProvider,
  setExampleSeederProvider,
} from "@/core/plugins";
export type { BuiltinPlugin } from "@/core/plugins";
