import type { Metadata } from "@/kernel/metadata/Metadata";
import type { SongNormalizedFields } from "@/kernel/metadata/normalize";

/**
 * UI binding model for a song. The tag and audio fields are inherited from
 * `Metadata`; the translation from low-level tag reads happens in the mappers
 * in `core/contracts/mappers.ts`.
 *
 * Cover art is not carried here — it is resolved on demand via
 * `core.media` (`getCoverArt`/`getPictureOfType`) and persisted by the
 * artwork store.
 *
 * The folded `*Norm` columns are derived from the tag fields and written by
 * the store on every save, so filtering and sorting compare prepared strings
 * instead of re-folding text per row.
 */
export interface Song extends Metadata, SongNormalizedFields {
  /**
   * Unique identifier for the song.
   */
  id: string;

  /** The music source this song belongs to (e.g. an "on device" source). */
  sourceId: string;

  /** Path of the song relative to its source root. */
  relativePath: string;

  /** File name. */
  filename: string;

  /** File size in bytes. */
  filesize: number;

  /**
   * Direct audio URL for a song served by a streaming source, when the
   * provider exposes one. Playback fetches this instead of reading a file
   * from disk; a source without it cannot be played.
   */
  streamUrl?: string;

  /**
   * When the app first imported this song (epoch ms). Set by the import,
   * unrelated to any date in the tags.
   */
  addedAt?: number;

  /**
   * When the app last changed this song's stored record, e.g. a re-import
   * that found different data (epoch ms). Unrelated to tag dates.
   */
  updatedAt?: number;
}
