/**
 * The change listeners of one external store, so every store subscribes and
 * notifies the same way instead of repeating the set bookkeeping.
 *
 * @example
 * ```ts
 * const listeners = createListenerSet();
 * const unsubscribe = listeners.subscribe(() => render());
 * listeners.emit();
 * unsubscribe();
 * ```
 */
export interface ListenerSet {
  /** Adds a listener and returns the function that removes it. */
  subscribe(listener: () => void): () => void;
  /** Calls every listener once, for a store that just changed. */
  emit(): void;
}

/** A fresh, empty listener set. */
export function createListenerSet(): ListenerSet {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit() {
      for (const listener of listeners) listener();
    },
  };
}
