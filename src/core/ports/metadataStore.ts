import type { Song } from "@/models";
import type { IRepository } from "@/kernel";

/**
 * The catalog store contract: a repository of songs.
 *
 * It lives here rather than in the kernel because it names `Song`, and the
 * kernel may not depend on a model. `CatalogStore` extends it with the
 * source-listing and change-subscription methods the core needs.
 *
 * @example
 * ```ts
 * const store: IMetadataStore = getStore();
 * ```
 */
export interface IMetadataStore extends IRepository<Song> {}
