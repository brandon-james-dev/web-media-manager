/**
 * Folded text keys for filtering and sorting.
 *
 * Comparing raw tag text costs a `toLowerCase()` per row per keystroke and a
 * collation pass per comparison. Folding each field once, when the row is
 * written, turns both into plain string work: a stored key is already
 * lowercase and diacritic-free, so a substring test is a substring test and a
 * sort is a comparison of two prepared strings.
 *
 * @example
 * ```ts
 * normalizeText("Édith Piaf"); // "edith piaf"
 * ```
 * @example
 * ```ts
 * const row = withNormalizedFields(song);
 * row.titleNorm; // "edith piaf"
 * ```
 *
 * @module
 */

/**
 * The folded form of one text field: diacritics stripped, lowercased and
 * trimmed. A missing field folds to the empty string, so a caller never has to
 * guard before comparing.
 *
 * @example
 * ```ts
 * normalizeText("  Björk "); // "bjork"
 * normalizeText(undefined); // ""
 * ```
 */
export function normalizeText(value: string | null | undefined): string {
  if (!value) return "";

  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/** The song fields a folded key is derived from. */
export interface NormalizableSong {
  title?: string;
  artist?: string;
  album?: string;
  albumArtist?: string;
  genre?: string;
}

/**
 * The folded columns stored alongside a song row.
 *
 * Optional because a row can reach a view without having been through the
 * store — an on-device track is mapped to a `Song` in memory and never
 * persisted — and because a library written before the columns existed has
 * none. Readers fall back to folding the source field.
 */
export interface SongNormalizedFields {
  titleNorm?: string;
  artistNorm?: string;
  albumNorm?: string;
  albumArtistNorm?: string;
  genreNorm?: string;
  /**
   * Every text field joined into one key, so a library-wide search is a single
   * substring test per row. Joined with a newline, which no field contains, so
   * a match can never span two fields.
   */
  searchNorm?: string;
}

/** The folded columns with every key present. */
export type RequiredSongNormalizedFields = Required<SongNormalizedFields>;

/**
 * Folds every text field a song sorts or filters by.
 *
 * @example
 * ```ts
 * normalizeSongFields({ title: "Ámbar" }).titleNorm; // "ambar"
 * ```
 */
export function normalizeSongFields(
  song: NormalizableSong
): RequiredSongNormalizedFields {
  const titleNorm = normalizeText(song.title);
  const artistNorm = normalizeText(song.artist);
  const albumNorm = normalizeText(song.album);
  const albumArtistNorm = normalizeText(song.albumArtist);
  const genreNorm = normalizeText(song.genre);

  return {
    titleNorm,
    artistNorm,
    albumNorm,
    albumArtistNorm,
    genreNorm,
    searchNorm: [
      titleNorm,
      artistNorm,
      albumNorm,
      albumArtistNorm,
      genreNorm,
    ].join("\n"),
  };
}

/**
 * A song with its folded columns filled in, recomputed from the source fields
 * so a stale key from an earlier write cannot survive an edit.
 *
 * @example
 * ```ts
 * const row = withNormalizedFields({ ...song, title: "New title" });
 * ```
 */
export function withNormalizedFields<T extends NormalizableSong>(
  song: T
): T & RequiredSongNormalizedFields {
  return { ...song, ...normalizeSongFields(song) };
}

/**
 * The search key of a song: the stored one when the row has it, otherwise
 * folded on the spot for a row that never went through the store.
 *
 * @example
 * ```ts
 * songSearchText(song).includes(normalizeText(query));
 * ```
 */
export function songSearchText(
  song: NormalizableSong & SongNormalizedFields
): string {
  return song.searchNorm ?? normalizeSongFields(song).searchNorm;
}
