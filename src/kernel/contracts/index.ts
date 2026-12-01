/**
 * Kernel contracts: the tag, audio-property and artwork shapes the metadata
 * layer speaks in.
 *
 * These are the lowest layer of the application. They import nothing from
 * `src` except each other and {@link Metadata}, which is what lets every other
 * layer — core, lib, workers, components — depend on them without a cycle.
 *
 * @example
 * ```ts
 * const tags: ITagData = { title: "Song", artist: "Artist" };
 * ```
 * @example
 * ```ts
 * const picture: IPicture = { artworkType: ArtworkType.FrontCover, bytes };
 * ```
 *
 * @module
 */
export { ArtworkType, type IPicture } from "../artwork";
export type { IAudioProperties } from "./IAudioProperties";
export type { IMetadata } from "./IMetadata";
export type { IMetadataReader } from "./IMetadataReader";
export type { IMetadataWriter } from "./IMedataWriter";
export type { ITagData } from "./ITagData";
