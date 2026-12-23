import type { SongBytesResolver } from "./songBytes";

let provider: ((kind: string) => SongBytesResolver | undefined) | undefined;

/**
 * Bind the lookup that turns a source kind into its byte-reading strategy.
 *
 * The offline module resolves a song's audio through its own source, but it
 * must not import `@/lib/sources`: that barrel reaches `core/scanning` and
 * `modules/lyrics`, which import the offline module back, so a static import
 * closes a folder cycle. A port keeps the dependency pointing at `core`.
 *
 * @example
 * ```ts
 * setSourceStrategyProvider(
 *   (kind) => allMusicSourceStrategies.find((s) => s.kind === kind)?.resolveSongBytes
 * );
 * ```
 */
export function setSourceStrategyProvider(
  factory: (kind: string) => SongBytesResolver | undefined
): void {
  provider = factory;
}

/**
 * The registered byte reader for a source kind, or undefined when that kind
 * has no strategy.
 *
 * @example
 * ```ts
 * const resolve = getSourceStrategy(source.kind);
 * const bytes = resolve ? await resolve(song) : null;
 * ```
 */
export function getSourceStrategy(
  kind: string
): SongBytesResolver | undefined {
  return provider?.(kind);
}
