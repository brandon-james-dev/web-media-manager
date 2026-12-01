import type { ModuleSpace } from "./types";

/**
 * Creates a module's own contribution table.
 *
 * The space is the module's private namespace: it registers into it, and
 * callers read from it by namespace and id. Nothing else can write to it, so a
 * module's contributions stay its own.
 *
 * @example
 * ```ts
 * const widgets = createModuleSpace<ElementComponent>("themes.widgets");
 * const dispose = widgets.register("SeekBar", ThemeSeekBar);
 * widgets.get("SeekBar"); // ThemeSeekBar
 * ```
 */
export function createModuleSpace<T>(namespace: string): ModuleSpace<T> {
  const items = new Map<string, T>();

  return {
    namespace,
    register: (id, value) => {
      items.set(id, value);
      return () => {
        if (items.get(id) === value) items.delete(id);
      };
    },
    get: (id) => items.get(id),
    list: () => new Map(items),
    clear: () => items.clear(),
  };
}
