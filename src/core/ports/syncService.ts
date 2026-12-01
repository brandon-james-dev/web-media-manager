import type { MusicSource } from "@/models";

/**
 * The device sync service, as the source layer needs it.
 *
 * A sync source's `sync()` re-reads the device's library. That work belongs to
 * the sync module, but `lib/sources` may not import a module, so the module
 * binds its implementation here at registration and the source layer calls
 * through the port.
 */
export interface ISyncService {
  refreshSource(source: MusicSource): Promise<void>;
}

let factory: (() => ISyncService) | null = null;

/**
 * Binds the sync service implementation. Called by the sync module when it
 * registers; returns a disposer that unbinds it.
 *
 * @example
 * ```ts
 * const dispose = setSyncServiceFactory(() => new SyncService());
 * ```
 */
export function setSyncServiceFactory(next: (() => ISyncService) | null): () => void {
  const previous = factory;
  factory = next;
  return () => {
    factory = previous;
  };
}

/**
 * The bound sync service factory, or null when the sync module is not
 * registered — a dropped sync feature leaves device sources inert rather than
 * failing.
 *
 * @example
 * ```ts
 * await getSyncServiceFactory()?.().refreshSource(source);
 * ```
 */
export function getSyncServiceFactory(): (() => ISyncService) | null {
  return factory;
}
