import type { AppModule } from "./types";

const registered = new Map<string, AppModule>();

/**
 * Registers every module once, in order, at application start.
 *
 * A module already registered is skipped, so a hot reload or a second call
 * does not double-register. Returns a disposer that unregisters the modules
 * this call added, in reverse order.
 *
 * @example
 * ```ts
 * const dispose = registerModules([themeWidgets, visualizers]);
 * import.meta.hot?.dispose(dispose);
 * ```
 */
export function registerModules(modules: readonly AppModule[]): () => void {
  const disposers: (() => void)[] = [];

  for (const module of modules) {
    if (registered.has(module.id)) continue;
    const dispose = module.register?.();
    registered.set(module.id, module);
    disposers.push(() => {
      if (typeof dispose === "function") dispose();
      registered.delete(module.id);
    });
  }

  return () => {
    for (const dispose of disposers.reverse()) dispose();
  };
}

/** The modules registered so far, in registration order. */
export function listModules(): readonly AppModule[] {
  return [...registered.values()];
}

/** One registered module, or undefined when it is not registered. */
export function getModule(id: string): AppModule | undefined {
  return registered.get(id);
}
