import type { Playlist, Song } from "@/models";
import type { SyncDevice } from "@/modules/sync/models";
import type { DbSession, ISyncStrategy, SyncProgressHandler, SyncSummary } from "./ISyncStrategy";
import { createDbSession } from "./ISyncStrategy";
import type { CombinedMetadataStore } from "@/lib/persistence/browser/CombinedMetadataStore";
import { getMetadataStore } from "@/lib/persistence/initMetadataStore";
import {
  detectDevice,
  Itdb,
  createBrowserFs,
  type ItdbFileSystem,
  type TrackMeta,
} from "itunesdb-ts";
import { trackIdentity } from "../helpers";
// Resolved through a port rather than the offline module: that module's barrel
// re-exports React components and hooks, and this strategy is loaded in the
// worker, where pulling React in kills the worker at boot.
import { getSongBytesResolver } from "@/core/ports";

/**
 * Songs written between database saves during a sync.
 *
 * A save rewrites iTunesDB, iTunesDB.bak, ArtworkDB and ArtworkDB.bak — about
 * 670 KB — plus one append per artwork format, so saving after every song spent
 * roughly a megabyte of device writes per song and made a long run crawl on a
 * slow USB device. Batching keeps the database within this many tracks of the
 * media; the final save sweeps audio a killed run left unreferenced.
 */
const COMMIT_EVERY = 10;

/**
 * Convert an iPod track location to a path the filesystem port understands.
 *
 * The database stores locations colon-separated and rooted
 * (`:iPod_Control:Music:F03:Song.mp3`); the port takes `/`-separated paths
 * relative to the device root.
 */
export function ipodLocationToPath(location: string): string {
  return location.replace(/^:/, "").replace(/:/g, "/");
}

/** Reads a song's audio, whatever source it comes from. */
export type SongBytesResolver = (song: Song) => Promise<ArrayBuffer | null>;

/** Reads a song's cover art bytes, when it has any. */
export type SongArtworkResolver = (song: Song) => Promise<Uint8Array | null>;

/**
 * Resolve a song's bytes, preferring the offline cache.
 *
 * A sync job runs in a worker, where a remote source's credentials
 * (localStorage-backed) are unreachable — so a Subsonic song that is not
 * cached cannot be read there at all. The cache is checked first for every
 * source, which also keeps a local song readable if its folder is gone.
 */
const resolveCachedFirst: SongBytesResolver = async (song) => await getSongBytesResolver()(song);

/**
 * Read a song's front cover from the artwork store.
 *
 * IndexedDB is reachable from a worker, so the same rows the library shows are
 * available here. A song with no stored cover returns null and is written
 * without artwork, which is what the device shows for it today.
 */
const resolveStoredArtwork: SongArtworkResolver = async (song) => {
  try {
    const [{ getPictureOfType }, { ArtworkType }] = await Promise.all([
      import("@/core/media"),
      import("@/kernel/contracts"),
    ]);
    const picture = await getPictureOfType(song.id, ArtworkType.FrontCover);
    return picture?.data ?? null;
  } catch {
    return null;
  }
};

export class IpodSyncStrategy implements ISyncStrategy {
  private readonly resolveBytes: SongBytesResolver;
  private readonly resolveArtwork: SongArtworkResolver;

  constructor(
    resolveBytes: SongBytesResolver = resolveCachedFirst,
    resolveArtwork: SongArtworkResolver = resolveStoredArtwork,
  ) {
    this.resolveBytes = resolveBytes;
    this.resolveArtwork = resolveArtwork;
  }

  canHandle(device: SyncDevice): boolean {
    return device.type === "iPod";
  }

  /**
   * Add songs to the device. Additive: tracks already on the device are left
   * alone, and tracks not in the queue are never removed (use
   * {@link removeTracks} for that).
   */
  /**
   * Sync a device in one pass: add missing songs and write playlists
   * together — both concerns in one write.
   */
  async sync(
    device: SyncDevice,
    songs: Song[],
    playlists: Playlist[],
    onProgress?: SyncProgressHandler,
  ): Promise<SyncSummary> {
    const summary: SyncSummary = {
      added: [],
      unverified: [],
      alreadyPresent: [],
      skipped: [],
    };

    // One extra step for the final save, which writes the database, the cover
    // art and the media sweep after the last song. Counting it keeps the bar
    // short of 100% until that write lands, so a run never looks finished
    // while the device is still being written.
    const progressTotal = songs.length + 1;

    await this.withDatabase(device, async (itdb, fs, session) => {
      // -- Songs -----------------------------------------------------------
      const existing = new Map<string, (typeof itdb.tracks)[number]>();
      for (const track of itdb.tracks) {
        existing.set(trackIdentity(track.title, track.album, track.artist), track);
      }

      const canStoreArtwork = (itdb.artworkFormats?.length ?? 0) > 0;
      const deviceFormatIds = new Set((itdb.artworkFormats ?? []).map((format) => format.formatId));
      const artworkImages = new Map(
        (itdb.artwork?.getImages() ?? []).map((image) => [image.imageId, image]),
      );

      // A track counts as having usable art only when its linked image carries
      // a thumbnail for every format this device displays. An image written for
      // another generation (a run that misresolved the model wrote VIDEO
      // formats 1028/1029 onto a classic) links fine but renders blank, so
      // checking `mhiiLink > 0` alone left that art broken forever.
      const hasDeviceArtwork = (mhiiLink: number): boolean => {
        if (!(mhiiLink > 0)) return false;
        const image = artworkImages.get(mhiiLink);
        if (!image) return false;
        const formats = new Set(image.thumbnails.map((thumb) => thumb.formatId));
        return [...deviceFormatIds].every((id) => formats.has(id));
      };

      let written = 0;
      // Songs written since the last database save; see COMMIT_EVERY.
      let sinceCommit = 0;

      for (const song of songs) {
        const key = trackIdentity(song.title, song.album, song.artist);
        const present = existing.get(key);

        if (present) {
          // Already on the device: it still counts as done for the run. A
          // track written before cover art was carried, by another tool, or
          // with art for a different generation has no usable image yet; give
          // it the stored cover now.
          if (canStoreArtwork && !hasDeviceArtwork(present.mhiiLink)) {
            this.lastSteps = `setArtwork("${song.title ?? song.filename}")`;
            try {
              const art = await this.resolveArtwork(song);
              if (art) {
                await itdb.setArtwork(present.trackId, art);
                session.markDirty();
              }
            } catch (err) {
              console.warn(
                `[IpodSyncStrategy] could not add cover art to "${song.title ?? song.filename}"`,
                err,
              );
            }
          }
          summary.alreadyPresent.push(song.id);
          written += 1;
          onProgress?.(written, progressTotal, {
            songId: song.id,
            status: "present",
          });
          continue;
        }

        this.lastSteps = `addTrack("${song.title ?? song.filename}")`;

        const bytes = await this.resolveBytes(song);

        if (!bytes) {
          // The audio could not be read (file moved, server unreachable).
          // Skip it and keep syncing the rest, but record it: the caller
          // reports skipped songs and keeps them queued for a retry.
          console.warn(
            `[IpodSyncStrategy] skipping "${song.title ?? song.filename}": audio not available`,
          );
          summary.skipped.push(song.id);
          written += 1;
          onProgress?.(written, progressTotal, {
            songId: song.id,
            status: "skipped",
          });
          continue;
        }

        // Cover art travels with the track: without it the device shows a
        // blank tile for every song written from here. A device with no
        // artwork formats configured rejects explicit art, so it is only
        // passed when the device can store it, and a failure to read the
        // cover must not cost the track.
        let artwork: Uint8Array | undefined;
        if (canStoreArtwork) {
          try {
            artwork = (await this.resolveArtwork(song)) ?? undefined;
          } catch {
            artwork = undefined;
          }
        }

        const track = await itdb.addTrack(
          this.mapSongToTrackStrings(song),
          new Uint8Array(bytes),
          artwork,
        );

        // `addTrack` writes the audio file immediately but only adds the record
        // to the in-memory database, so the database has to be saved for the
        // track to survive an interruption. Saving after every song cost about
        // a megabyte of device writes per song — iTunesDB and its .bak (204 KB
        // each), ArtworkDB and its .bak (130 KB each) and six artwork appends —
        // which dominated a run on a slow USB device. Commit every
        // COMMIT_EVERY songs instead: the database stays within a batch of the
        // media, and the final save's sweep deletes any audio a killed run left
        // unreferenced.
        session.markDirty();
        sinceCommit += 1;
        if (sinceCommit >= COMMIT_EVERY) {
          sinceCommit = 0;
          await session.commit();
        }

        // Take this track back if a later song fails, so a failed run leaves
        // the device as it found it. `removeTrack` also deletes the audio file
        // on save, so the copy is undone too.
        session.onRollback(() => {
          itdb.removeTrack(track.trackId);
        });

        // Confirm the write landed on the device before calling it done: the
        // record has to be in the saved database, and its audio file has to
        // exist on the device. A write that silently did neither used to be
        // reported as synced.
        const recorded = itdb.tracks.some((t) => t.trackId === track.trackId);
        // `track.path` is an iPod location (`:iPod_Control:Music:F03:x.mp3`),
        // but the filesystem port takes `/`-separated paths. Passing the
        // location straight through made `exists` look for one directory
        // literally named ":iPod_Control:Music:F03:x.mp3", so every write was
        // reported as unverified even though it had landed.
        const onDisk = track.path ? await fs.exists(ipodLocationToPath(track.path)) : false;
        const verified = recorded && onDisk;

        existing.set(key, track);
        written += 1;

        if (verified) {
          summary.added.push(song.id);
        } else {
          summary.unverified.push(song.id);
          console.warn(
            `[IpodSyncStrategy] "${song.title ?? song.filename}" was written but not found on the device (record: ${recorded}, file: ${onDisk})`,
          );
        }

        onProgress?.(written, progressTotal, {
          songId: song.id,
          status: verified ? "verified" : "unverified",
        });
      }

      // -- Artwork repair for tracks outside this run's queue ---------------
      // The loop above only visits queued songs, so a track already on the
      // device keeps whatever art it was written with — including art for a
      // different generation (VIDEO formats 1028/1029 on a classic), which
      // links fine but renders blank. Those tracks are never queued again, so
      // without this pass they stay broken forever.
      if (canStoreArtwork) {
        const broken = itdb.tracks.filter((track) => !hasDeviceArtwork(track.mhiiLink));

        if (broken.length > 0) {
          const metadataStore = getMetadataStore() as CombinedMetadataStore;
          const library = await metadataStore.getAll();
          const songByIdentity = new Map(
            library.map((entry) => [trackIdentity(entry.title, entry.album, entry.artist), entry]),
          );

          for (const track of broken) {
            const song = songByIdentity.get(trackIdentity(track.title, track.album, track.artist));
            if (!song) continue;

            this.lastSteps = `setArtwork("${track.title}")`;
            try {
              const art = await this.resolveArtwork(song);
              if (!art) continue;
              await itdb.setArtwork(track.trackId, art);
              session.markDirty();
            } catch (err) {
              console.warn(
                `[IpodSyncStrategy] could not repair cover art for "${track.title}"`,
                err,
              );
            }
          }
        }
      }

      // -- Playlists -------------------------------------------------------
      // The database only stores a playlist's name as a title data object,
      // and `addPlaylist` does not create one: earlier syncs left a nameless
      // playlist behind on every run. Drop those leftovers.
      for (const leftover of itdb.playlists.filter(
        (p) => !p.isMaster && !p.name && (p.mhsdIndex ?? 2) === 2,
      )) {
        itdb.removePlaylist(leftover.playlistId);
        session.markDirty();
      }

      if (playlists.length > 0) {
        // Map by identity for matching on-device tracks to playlist entries.
        const onDevice = new Map(
          itdb.tracks.map((track) => [
            trackIdentity(track.title, track.album, track.artist),
            track.trackId,
          ]),
        );

        for (const playlist of playlists) {
          const name = typeof playlist.name === "string" ? playlist.name.trim() : "";
          if (!name) continue;

          this.lastSteps = `syncPlaylists("${name}")`;
          let target = itdb.playlists.find((p) => !p.isMaster && p.name === name);

          if (!target) {
            target = itdb.addPlaylist(name);
            session.markDirty();
          }

          if (!target.dataObjects.some((o) => o.type === 1 && o.stringValue)) {
            target.dataObjects.push({ type: 1, stringValue: name });
            session.markDirty();
          }

          // Resolve each entry to an on-device track id (skip if absent).
          const items: number[] = [];
          for (const entry of playlist.songs) {
            const meta = await this.resolveSong(entry.songId);
            if (!meta) continue;
            const id = onDevice.get(trackIdentity(meta.title, meta.album, meta.artist));
            if (id != null) items.push(id);
          }

          // Clear existing items, then set the new order (adds are
          // idempotent by trackId so re-adding the same id is safe).
          for (const item of target.items) {
            itdb.removeTrackFromPlaylist(item.trackId, target.playlistId);
          }
          for (const id of items) {
            itdb.addTrackToPlaylist(id, target.playlistId);
            session.markDirty();
          }
        }
      }

      // Nothing new: leave the databases untouched rather than rewriting them.
      return session.isDirty();
    });

    // The last step: the database, cover art and sweep are on the device. A
    // cancel arriving now has nothing left to stop, so it must not turn a
    // finished run into a cancelled one.
    try {
      onProgress?.(progressTotal, progressTotal);
    } catch {
      // Nothing left to cancel.
    }

    return summary;
  }

  /** Load a song by id from the metadata store (title/album/artist for identity). */
  private async resolveSong(songId: string) {
    const metadataStore = getMetadataStore() as CombinedMetadataStore;
    const song = await metadataStore.get(songId);
    if (!song) return null;
    return {
      title: song.title,
      album: song.album,
      artist: song.artist,
    };
  }

  /**
   * Delete tracks from the device by their on-device ids (`SyncTrack.id`,
   * i.e. the iTunesDB trackId).
   */
  async removeTracks(
    device: SyncDevice,
    trackIds: number[],
    onProgress?: (completed: number, total: number) => void,
  ): Promise<void> {
    if (trackIds.length === 0) return;

    await this.withDatabase(device, (itdb, _fs, session) => {
      const knownTrackIds = new Set(itdb.tracks.map((track) => track.trackId));

      let removed = 0;

      for (const [index, trackId] of trackIds.entries()) {
        if (!knownTrackIds.has(trackId)) {
          // Stale id: the track is already gone (removed elsewhere, or the
          // listing predates a rescan). Skipping keeps the rest deleting.
          console.warn(`[IpodSyncStrategy] cannot remove track ${trackId}: not on device`);
          onProgress?.(index + 1, trackIds.length);
          continue;
        }

        this.lastSteps = `removeTrack(${trackId})`;

        itdb.removeTrack(trackId);
        // `commit()` is a no-op unless the session is dirty, so without this
        // the removals stayed in memory and the next open read every track
        // back — the removal appeared to do nothing.
        session.markDirty();
        removed++;

        onProgress?.(index + 1, trackIds.length);
      }

      return removed > 0;
    });
  }

  /**
   * Open the device database, run a unit of work, and persist whatever it
   * leaves unsaved. The work may commit partway through — a song sync commits
   * every few tracks — and the final commit covers anything after the last
   * one. `using` disposes the handle (closing any open file adapters) even
   * when the work throws.
   */
  private async withDatabase(
    device: SyncDevice,
    work: (
      itdb: Itdb,
      fs: ItdbFileSystem,
      session: DbSession,
    ) => boolean | void | Promise<boolean | void>,
  ): Promise<void> {
    const root = device.rootHandle;
    if (!root) throw new Error("Device root missing.");

    this.lastSteps = "open";

    const fs = createBrowserFs(root);

    // Rebuild the device from what the detector stored. The FireWire GUID
    // needed by the hash58 checksum is the device's USB serial number —
    // prefer the persisted one (SysInfo is often empty on nano 4G/classic).
    // Itdb.open will also enrich from on-device SysInfo when present.
    const detected = device.productId != null ? detectDevice(device.productId) : undefined;
    const guid = device.firewireGuid ?? device.usb?.serialNumber;
    const iPod = detected
      ? {
          ...detected,
          firewireGuid: guid ?? detected.firewireGuid,
          serialNumber: device.serialNumber ?? detected.serialNumber,
        }
      : undefined;

    const itdb = await Itdb.open(fs, { device: iPod });

    // Set once the run reaches its last commit, so that commit performs the
    // sweep the intermediate ones skipped.
    let finalCommit = false;
    // Set when an intermediate commit skipped the cover-art write and sweep,
    // so the run must still make the final commit even if nothing changed
    // after its last song. Without it a run with no playlist changes ended
    // clean and its cover art was never written.
    let deferred = false;

    const session = createDbSession(async () => {
      if (!finalCommit) deferred = true;
      this.lastSteps = "save()";
      // Intermediate commits persist the database alone. They skip the
      // unreferenced-media sweep, which lists every music folder on the
      // device, and the cover-art write, which appends a thumbnail per format
      // and rewrites ArtworkDB — together about 640 KB of the 1 MB a save
      // costs. The final commit below does both once, so a run writes the
      // artwork in one pass instead of paying for it on every batch.
      await itdb.save({ skipCleanup: !finalCommit, skipArtwork: !finalCommit });
    });

    try {
      const changed = await work(itdb, fs, session);

      if (changed === false && !deferred) return;

      finalCommit = true;
      if (deferred) session.markDirty();
      await this.commitFinal(itdb, session);
    } catch (err) {
      console.error(`[IpodSyncStrategy] failed at ${this.lastSteps}`, err);

      // The run's songs were each saved and verified before the final commit
      // started; only that commit (cover art, playlists, sweep) failed. Rolling
      // back here deleted every track the run had already landed, because the
      // device was ejected while the cover-art files were being written.
      if (finalCommit) throw this.describe(err);

      // Undo what this run wrote, then persist the undo. A device left with
      // half a sync is worse than one left untouched.
      try {
        finalCommit = true;
        await session.rollback();
        session.markDirty();
        await session.commit();
      } catch (rollbackError) {
        console.error(`[IpodSyncStrategy] rollback failed at ${this.lastSteps}`, rollbackError);
      }

      throw this.describe(err);
    } finally {
      itdb[Symbol.dispose]();
    }
  }

  /**
   * The run's last save: database, cover art and the unreferenced-media sweep.
   * When it fails, save the database alone so playlist and track changes made
   * since the last per-song commit survive; the tracks left without art are
   * picked up by the artwork repair pass on the next sync. The original
   * failure is still thrown so the run reports it.
   */
  private async commitFinal(itdb: Itdb, session: DbSession): Promise<void> {
    try {
      await session.commit();
    } catch (err) {
      if (session.isDirty()) {
        try {
          await itdb.save({ skipCleanup: true, skipArtwork: true });
        } catch (fallbackError) {
          console.error("[IpodSyncStrategy] database-only save failed too", fallbackError);
        }
      }
      throw err;
    }
  }

  /**
   * Add the failing step to an error and hand back the SAME object: a
   * cancelled run is detected by `instanceof` in the worker, so wrapping it in
   * a new Error turned a cancel into a reported failure.
   *
   * The step is appended only when the message is writable. A `DOMException`
   * (what the File System Access API throws) exposes `message` as a getter
   * with no setter, so assigning it threw "Cannot set property message of
   * which has only a getter" and replaced the real failure with that TypeError.
   */
  private describe(err: unknown): unknown {
    if (err instanceof Error) {
      try {
        err.message = `[IpodSyncStrategy] ${err.name}: ${err.message} (step: ${this.lastSteps})`;
      } catch {
        // Read-only message: the original error still carries its own text.
      }
    }
    return err;
  }

  /** Last step label, used to pinpoint where a sync failed. */
  private lastSteps = "open";

  private mapSongToTrackStrings(song: Song): TrackMeta {
    return {
      title: song.title ?? "Untitled Song",
      album: song.album,
      artist: song.artist,
      genre: song.genre,
      comment: song.comment,
      composer: song.composer,
      albumArtist: song.albumArtist,
      year: song.year,
      bitrate: song.bitrate,
      trackNumber: song.track,
      trackTotal: song.totalTracks,
      discNumber: song.discNumber,
      discTotal: typeof song.totalDiscs === "number" ? song.totalDiscs : undefined,
    };
  }
}
