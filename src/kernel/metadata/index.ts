/**
 * The tag and audio-property shape a file describes, plus the key list that
 * separates the two.
 *
 * @example
 * ```ts
 * const tags: ITagData = { title: "Song", artist: "Artist" };
 * ```
 * @example
 * ```ts
 * const audio = pickAudioProperties(metadata);
 * ```
 *
 * @module
 */
export {
  AUDIO_PROPERTY_KEYS,
  Metadata,
  type MetadataRating,
} from "./Metadata";
export { isFiveStarRated, ratingsForFavorite } from "./rating";
export {
  normalizeSongFields,
  normalizeText,
  songSearchText,
  withNormalizedFields,
  type NormalizableSong,
  type RequiredSongNormalizedFields,
  type SongNormalizedFields,
} from "./normalize";
