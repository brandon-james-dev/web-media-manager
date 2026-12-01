import type { Song } from "@/models/Song";

/**
 * How a platform persists a song edit. The core write path picks a strategy
 * per store kind (file, Dexie) and combines them, so the caller does not know
 * where the edit landed.
 *
 * It lives here rather than in the kernel because it names `Song`, and the
 * kernel may not depend on a model.
 *
 * @example
 * ```ts
 * const strategy: IMetadataWriteStrategy = createFileWriteStrategy();
 * ```
 */
export interface IMetadataWriteStrategy {
  write(id: string, updated: Partial<Song>): Promise<Song | null>;
}
