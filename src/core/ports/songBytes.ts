import type { Song } from "@/models";

/** Reads a song's audio, whatever source it comes from. */
export type SongBytesResolver = (song: Song) => Promise<ArrayBuffer | null>;

let provider: (() => SongBytesResolver) | undefined;

/**
 * Bind the implementation that resolves a song's audio bytes.
 *
 * The offline module owns the implementation (cache first, then the source),
 * but the sync writers run in a worker and must not import that module: its
 * barrel re-exports React components and hooks, and a worker that pulls React
 * in dies at boot. A port keeps the dependency pointing at `core` instead.
 *
 * @example
 * ```ts
 * setSongBytesResolverProvider(() => resolveCachedSongBytes);
 * ```
 */
export function setSongBytesResolverProvider(
  factory: () => SongBytesResolver
): void {
  provider = factory;
}

/**
 * The registered song-bytes resolver.
 *
 * Throws when nothing is registered: a silent fallback would write tracks with
 * no audio, which is worse than a job that reports why it could not run.
 *
 * @example
 * ```ts
 * const bytes = await getSongBytesResolver()(song);
 * ```
 */
export function getSongBytesResolver(): SongBytesResolver {
  if (!provider) {
    throw new Error("Song bytes resolver is not registered");
  }
  return provider();
}
