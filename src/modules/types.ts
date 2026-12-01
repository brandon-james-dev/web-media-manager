import type { WorkerStrategy } from "@/core/jobs";
import type { DbTableSpec } from "@/lib/persistence/dexie/dbTables";

/**
 * The folders a module may contain: exactly the folders found at the root of
 * `src`. A module mirrors the application's own layout, so a developer moving
 * into a module finds the same places to put code they already know.
 *
 * @example
 * ```ts
 * const folder: ModuleFolder = "components";
 * ```
 */
export const MODULE_FOLDERS = [
  "assets",
  "components",
  "core",
  "dto",
  "events",
  "hooks",
  "i18n",
  "kernel",
  "layout",
  "lib",
  "models",
  "pages",
  "providers",
  "styles",
  "workers",
] as const;

/**
 * One of the folders a module may contain.
 *
 * @example
 * ```ts
 * const folders: readonly ModuleFolder[] = ["core", "lib", "components"];
 * ```
 */
export type ModuleFolder = (typeof MODULE_FOLDERS)[number];

/**
 * A module's declaration: its id, the folders it owns, and the API its
 * components are allowed to reach.
 *
 * `folders` is the module's boundary. A folder it does not list is a folder it
 * does not own, and the architecture test fails if one appears on disk.
 *
 * @example
 * ```ts
 * export const visualizersModule: ModuleManifest = {
 *   id: "visualizers",
 *   folders: ["core", "lib", "components", "hooks", "providers"],
 * };
 * ```
 */
export interface ModuleManifest {
  /** Stable module id, matching its folder under `src/modules`. */
  readonly id: string;
  /** The `src` root folders this module owns. */
  readonly folders: readonly ModuleFolder[];
  /** Dexie tables the module adds to the schema. */
  readonly tables?: readonly DbTableSpec[];
  /**
   * Worker job strategies the module contributes, keyed by job type. The
   * strategy pattern already carries `run` and `resume`, so a module owns its
   * job body without editing `workers/shared/workerStrategies.ts`.
   */
  readonly workers?: Record<string, WorkerStrategy>;
  /**
   * Binds the module's ports at boot. Returns a disposer, or nothing when the
   * module has nothing to unbind.
   */
  readonly register?: () => (() => void) | void;
}

/**
 * Whether a value is one of the folders a module may contain.
 *
 * @example
 * ```ts
 * isModuleFolder("components"); // true
 * isModuleFolder("feature"); // false
 * ```
 */
export function isModuleFolder(value: string): value is ModuleFolder {
  return (MODULE_FOLDERS as readonly string[]).includes(value);
}
