import type { SongArtwork } from "@/models";
import type { ArtworkType } from "@/kernel/contracts";

export interface ISongArtworkStore {
  getBySong(songId: string): Promise<SongArtwork[]>;
  getBySongAndType(songId: string, type: ArtworkType): Promise<SongArtwork | undefined>;
  /** Insert a row, or replace it when `artwork.id` is set. Returns the saved row. */
  save(artwork: SongArtwork): Promise<SongArtwork>;
  /**
   * Delete the song's artwork rows, or only the rows of one type.
   *
   * Removing a cover has to drop the row: leaving it behind keeps serving the
   * old image, because the artwork store is what every tile reads from.
   */
  removeBySong(songId: string, type?: ArtworkType): Promise<void>;
  /** Ids of every song that has at least one artwork row. */
  listSongIdsWithArtwork(): Promise<Set<string>>;
}
