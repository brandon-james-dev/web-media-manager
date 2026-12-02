/**
 * The batch id for an album's downloads. Album cards watch this so a card can
 * show how many of its tracks are cached without knowing who started the work.
 *
 * @example
 * ```ts
 * const id = albumOfflineBatchId({ title: "Kid A", artist: "Radiohead" });
 * ```
 *
 * @module
 */
export function albumOfflineBatchId(album: {
  title: string;
  artist: string;
}): string {
  return `album:${album.title}:${album.artist}`;
}
