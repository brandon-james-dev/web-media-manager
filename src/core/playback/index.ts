/**
 * Playback domain: the scrobble rule and the tracker that applies it.
 *
 * Open Subsonic equivalent: `scrobble()`. The tracker decides *when* a play
 * counts; the host decides where the resulting entry is stored.
 *
 * @example
 * ```ts
 * const tracker = new ScrobbleTracker();
 * tracker.start(song.id, song.duration, Date.now());
 * const entry = tracker.advance(positionSeconds);
 * ```
 *
 * @module
 */
export {
  SCROBBLE_MAX_SECONDS,
  ScrobbleTracker,
  scrobbleThreshold,
} from "./scrobble";
