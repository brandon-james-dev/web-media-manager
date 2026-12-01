/**
 * Artwork shapes: the picture kind enum and the picture record a tag carries.
 *
 * Its own kernel module so `contracts` and `metadata` can both depend on it
 * without depending on each other.
 *
 * @example
 * ```ts
 * const picture: IPicture = { mimeType: "image/jpeg", type: ArtworkType.FrontCover };
 * ```
 *
 * @module
 */
export { ArtworkType } from "./ArtworkType";
export type { IPicture } from "./IPicture";
