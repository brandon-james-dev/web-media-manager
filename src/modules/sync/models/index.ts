/**
 * Device sync models: the device, its library, playlists, tracks and artwork,
 * plus the persisted device record.
 *
 * These live in the sync module because nothing outside device sync reads
 * them; the shared `@/models` folder keeps only what the library and playback
 * surfaces use.
 *
 * @example
 * ```ts
 * import type { SyncDevice } from "@/modules/sync";
 * ```
 *
 * @module
 */
export * from "./SyncArtwork";
export * from "./SyncDevice";
export * from "./SyncDeviceRecord";
export * from "./SyncLibrary";
export * from "./SyncPlaylist";
export * from "./SyncTrack";
