import { getJobService } from "@/core/jobs";
import type { Song } from "@/models";

/**
 * Domain: Media annotation.
 *
 * Rebuild a song's stored thumbnails from its current `pictures`.
 *
 * The UI reads covers from the artwork store, not from the song row, so a
 * cover written by `updateTags` stays invisible until this job runs and posts
 * `artwork-complete:<songId>`. Pass the song `updateTags` returned — the
 * pre-edit copy still carries the old pictures, and the job would rebuild the
 * old artwork from them.
 *
 * Silent, because the edit that triggered it already reported itself.
 *
 * @example
 * ```ts
 * const updated = await updateTags(song, edits, { coverFront });
 * refreshSongArtwork(updated);
 * ```
 */
export function refreshSongArtwork(song: Song): void {
  getJobService().enqueue({
    type: "Thumbnail Generation",
    silent: true,
    payload: { song },
  });
}
