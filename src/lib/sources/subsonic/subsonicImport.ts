/**
 * Subsonic library reading: query an Open Subsonic server for its music
 * data and persist it into the app's catalog, plus byte-level streaming
 * for playback.
 *
 * The full-library walk is `getIndexes` → (root songs) + `getArtist` per
 * index entry → `getAlbum` per artist album → songs. Every fetched song is
 * persisted with a source-qualified id (`wmm://<uriDomain>/<sourceId>/<remoteId>`)
 * so the same remote id on two servers never collides, and re-importing a
 * source is a natural upsert (stable remote ids).
 *
 * Passwords never leave the secret store: the client is constructed from the
 * persisted source config plus username, and the credential is read from
 * localStorage at call time.
 */
import type { Playlist, Song, SubsonicMusicSource } from "@/models";
import {
  SubsonicClient,
  type SubsonicCredentials,
  type SubsonicStructuredLyrics,
} from "./SubsonicClient";
import { getSubsonicSecret } from "./subsonicSecrets";
import { getPlaylistStore } from "@/core/ports";
import { parseSourceUri, sourceUri } from "@/core/contracts/sources";
import { ArtworkType } from "@/kernel/contracts";
import { serializeLrc } from "@/modules/lyrics/lib/lrc";

/** The Open Subsonic `<song>`/`<child>` shape we read. */
interface SubsonicChild {
  id?: string;
  isDir?: boolean;
  title?: string;
  album?: string;
  artist?: string;
  genre?: string;
  coverArt?: string;
  size?: number;
  suffix?: string;
  duration?: number;
  bitRate?: number;
  year?: number;
  track?: number;
  discNumber?: number;
  /** ISO 8601 timestamps the server keeps for the item (Open Subsonic). */
  created?: string;
  changed?: string;
}

/** Dir context for a child (artist/album the walk is currently in). */
interface SubsonicDir {
  artist?: string;
  album?: string;
}

export function childToSong(
  source: SubsonicMusicSource,
  child: SubsonicChild,
  dir: SubsonicDir
): Song {
  const title = child.title ?? String(child.id ?? "Unknown");
  const artist = child.artist ?? dir.artist;
  const album = child.album ?? dir.album;
  const filename = `${title}${child.suffix ? "." + child.suffix : ""}`;
  const relativePath = `${artist ?? "Unknown"}/${album ?? "Unknown"}/${filename}`;

  // A server-provided coverArt id becomes a URL picture. runArtworkProcess
  // downloads the largest available image and resizes locally into the
  // thumbnail sizes (the Song.pictures contract).
  const pictures = child.coverArt
    ? [
        {
          type: ArtworkType.FrontCover,
          mimeType: "image/jpeg",
          url: `subsonic://coverart/${child.coverArt}`,
        },
      ]
    : undefined;

  return {
    id: sourceUri(source, child.id ?? title),
    sourceId: source.id,
    relativePath,
    filename,
    filesize: child.size ?? 0,
    title,
    artist,
    album,
    genre: child.genre,
    year: child.year,
    track: child.track,
    discNumber: child.discNumber,
    duration: child.duration,
    bitrate: child.bitRate,
    pictures,
  };
}

async function credentialsFor(
  source: SubsonicMusicSource
): Promise<SubsonicCredentials> {
  const password = await getSubsonicSecret(source.id);
  if (!password) {
    throw new Error(
      `No stored credentials for Subsonic source "${source.name}".`
    );
  }
  return { username: source.config.username ?? "", password };
}

/** Extract the Open Subsonic error code from a thrown client error, if any. */
function subsonicErrorCode(error: unknown): number | undefined {
  const message = error instanceof Error ? error.message : String(error);
  const match = /\((\d+)\)/.exec(message);
  return match ? Number(match[1]) : undefined;
}

/**
 * Normalize the two `getIndexes` shapes servers use: a flat artist list
 * (`index: [{id, name}]`) or letter buckets wrapping artist children
 * (`index: [{name: "A", artist: [{id, name}]}]`). Entries without an id
 * cannot resolve and are dropped.
 */
function normalizeIndexEntries(
  index: Array<{ id?: string; name?: string; artist?: unknown[] }>
): Array<{ id: string; name?: string }> {
  const entries: Array<{ id: string; name?: string }> = [];
  for (const entry of index) {
    if (Array.isArray(entry.artist)) {
      for (const raw of entry.artist) {
        const artist = raw as { id?: string; name?: string };
        if (artist.id) entries.push({ id: artist.id, name: artist.name });
      }
    } else if (entry.id) {
      entries.push({ id: entry.id, name: entry.name });
    }
  }
  return entries;
}

/**
 * Run `mapFn` over `items` with bounded concurrency, preserving order.
 */
async function asyncPool<T, R>(
  items: T[],
  limit: number,
  mapFn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = Array.from({ length: items.length }) as R[];
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await mapFn(items[i]);
    }
  }
  const workerCount = Math.min(limit, items.length);
  const workers: Promise<void>[] = [];
  for (let w = 0; w < workerCount; w++) workers.push(worker());
  await Promise.all(workers);
  return results;
}

/**
 * Whether the server recorded a change to this child after `since`. A child
 * without timestamps cannot be told apart, so it counts as changed.
 */
function childChangedSince(child: SubsonicChild, since: number): boolean {
  const stamp = Date.parse(child.changed ?? child.created ?? "");
  return Number.isNaN(stamp) || stamp > since;
}

/**
 * Whether an album is provably older than `since`, so its songs need not be
 * read. The opposite default to `childChangedSince`: an album without a
 * timestamp is fetched, because skipping it would silently drop its songs.
 */
function albumUnchangedSince(
  album: { changed?: string; created?: string },
  since: number
): boolean {
  const stamp = Date.parse(album.changed ?? album.created ?? "");
  return !Number.isNaN(stamp) && stamp <= since;
}

/** Options for an incremental library walk. */
export interface SubsonicWalkOptions {
  /** Epoch ms of the last successful import; enables the incremental walk. */
  since?: number;
  /** Filled in with what the walk left out. */
  stats?: SubsonicWalkStats;
}

/** What an incremental walk left out, so the caller can avoid pruning. */
export interface SubsonicWalkStats {
  /** Albums whose server timestamp predates `since`, so they were not read. */
  skippedAlbums: number;
}

/**
 * Walk the server's full library and map every song to the app's Song
 * model (source-qualified ids, no persistence yet).
 *
 * Some servers index entries that do not resolve as real artists (e.g.
 * Navidrome can return stale or bucket entries); `getArtist` then answers
 * error 70 ("data not found"). Those entries are skipped with a console
 * warning instead of aborting the whole walk.
 *
 * `since` is the last successful import. When it is set, lyrics are only
 * looked up for songs the server reports as new or changed, so a re-walk of a
 * large library does not cost one request per track. A song whose lookup
 * failed earlier is retried the next time the server reports it changed.
 */
export async function collectSubsonicSongs(
  source: SubsonicMusicSource,
  credentials?: SubsonicCredentials,
  onProgress?: (resolved: number, total: number) => void,
  options?: SubsonicWalkOptions
): Promise<Song[]> {
  const since = options?.since;
  const stats = options?.stats;
  const client = new SubsonicClient(source.config);
  // Credentials may be passed explicitly (main thread resolves the secret,
  // which web workers can't read from localStorage); otherwise fall back to
  // the stored secret when running on the main thread.
  const creds =
    credentials ?? (await credentialsFor(source).catch(() => undefined));
  if (!creds) return [];

  const songs: Song[] = [];
  const seen = new Set<string>();
  // Songs whose lyrics are worth asking for: everything on a full import,
  // only the new or changed ones on an incremental walk.
  const lyricsNeeded: Song[] = [];

  const push = (child: SubsonicChild, dir: SubsonicDir) => {
    if (child.isDir) return;
    const song = childToSong(source, child, dir);
    if (seen.has(song.id)) return;
    seen.add(song.id);
    songs.push(song);
    if (since === undefined || childChangedSince(child, since)) {
      lyricsNeeded.push(song);
    }
  };

  const { index, child: rootChildren } = await client.getIndexes(creds);
  for (const rootChild of rootChildren) push(rootChild as SubsonicChild, {});

  // Fetch album songs in parallel (bounded concurrency) so a large library
  // is collected far faster than one album at a time close.
  const indexEntries = normalizeIndexEntries(index);
  const MAX_CONCURRENCY = 6;

  // Gather every album across all artists, keeping the server timestamps so
  // an unchanged album's songs need not be read.
  const albumsByArtist = await asyncPool(
    indexEntries,
    MAX_CONCURRENCY,
    async (artist) => {
      try {
        const { album: albums } = await client.getArtist(creds, artist.id);
        return (albums ?? []) as Array<{
          id?: string;
          name?: string;
          changed?: string;
          created?: string;
        }>;
      } catch (error) {
        if (subsonicErrorCode(error) !== 70) throw error;
        return [];
      }
    }
  );

  type AlbumDef = {
    id: string;
    name?: string;
    artist?: string;
    changed?: string;
    created?: string;
  };
  const albumsDefs: AlbumDef[] = [];
  for (let a = 0; a < albumsByArtist.length; a++) {
    for (const album of albumsByArtist[a] ?? []) {
      if (album.id)
        albumsDefs.push({
          id: album.id,
          name: album.name,
          artist: indexEntries[a]?.name,
          changed: album.changed,
          created: album.created,
        });
    }
  }

  // Fetch each album's songs in parallel, reporting progress by album page.
  // On an incremental walk an album the server reports as older than `since`
  // is skipped instead of fetched, which is what turns a full re-listing into
  // one request per changed album.
  const totalAlbums = albumsDefs.length;
  let resolved = 0;
  const results = await asyncPool(
    albumsDefs,
    MAX_CONCURRENCY,
    async (album) => {
      try {
        if (since !== undefined && albumUnchangedSince(album, since)) {
          if (stats) stats.skippedAlbums++;
          return {
            albumName: album.name,
            artistName: album.artist,
            children: [] as unknown[],
          };
        }
        const { name: albumName, song: children } = await client.getAlbum(
          creds,
          album.id
        );
        return {
          albumName: albumName ?? album.name,
          artistName: album.artist,
          children: (children ?? []) as unknown[],
        };
      } catch (error) {
        if (subsonicErrorCode(error) !== 70) throw error;
        return {
          albumName: album.name,
          artistName: album.artist,
          children: [] as unknown[],
        };
      } finally {
        resolved++;
        onProgress?.(resolved, totalAlbums);
      }
    }
  );

  for (const result of results) {
    for (const rawChild of result.children) {
      push(rawChild as SubsonicChild, {
        artist: result.artistName ?? "Unknown",
        album: result.albumName ?? "",
      });
    }
  }

  // Lyrics the server holds are not in the file tags, so they are read here
  // and stored with the song. Gated on the extension the probe recorded, so a
  // server without it costs no extra requests.
  if (sourceHasSongLyrics(source)) {
    await attachSubsonicLyrics(client, creds, lyricsNeeded);
  }

  return songs;
}

/**
 * Whether the source advertised the `songLyrics` extension when it was added.
 * Sources added before the probe existed have no extension list, so they are
 * skipped rather than paying a failed request per song.
 */
function sourceHasSongLyrics(source: SubsonicMusicSource): boolean {
  const extensions = (source.config as { extensions?: { name: string }[] })
    .extensions;
  return extensions?.some((e) => e.name === "songLyrics") === true;
}

/** Prefer a synced record; otherwise take the first one offered. */
function pickLyricsRecord(
  records: SubsonicStructuredLyrics[]
): SubsonicStructuredLyrics | undefined {
  return records.find((r) => r.synced) ?? records[0];
}

/**
 * Attach the lyrics the server holds for each song.
 *
 * The server is the authority here: a song can carry lyrics that were never
 * written into its tags, which is exactly what `getLyricsBySongId` returns.
 * Synced records become LRC in `syncedLyrics` plus plain text in `lyrics`, so
 * the timed editor opens on them instead of starting from nothing.
 *
 * A song whose lookup fails keeps no lyrics rather than failing the import —
 * most of a library legitimately has none.
 *
 * The caller passes only the songs worth asking about: all of them on a full
 * import, the new or changed ones on an incremental walk.
 */
async function attachSubsonicLyrics(
  client: SubsonicClient,
  creds: SubsonicCredentials,
  songs: Song[]
): Promise<void> {
  const LYRICS_CONCURRENCY = 4;

  await asyncPool(songs, LYRICS_CONCURRENCY, async (song) => {
    const remoteId = parseSourceUri(song.id)?.itemId ?? song.id;

    try {
      const record = pickLyricsRecord(
        await client.getLyricsBySongId(creds, remoteId)
      );
      if (!record) return;

      // The API names the array `line`; `offset` shifts every timestamp.
      const offset = record.offset ?? 0;
      const lines = (record.line ?? [])
        .map((line) => ({
          timeMs: Math.max(0, (line.start ?? 0) + offset),
          text: line.value.trim(),
        }))
        .filter((line) => line.text !== "");

      if (lines.length === 0) return;

      song.lyrics = lines.map((line) => line.text).join("\n");

      if (record.synced) {
        song.syncedLyrics = serializeLrc(lines);
      }
    } catch (error) {
      // No lyrics for this song, or the server does not implement the
      // endpoint despite advertising it. Warn rather than fail the import,
      // but leave a trace: a silent catch hid a wrong response field once.
      console.warn(
        `[subsonic] lyrics lookup failed for ${song.id}:`,
        error instanceof Error ? error.message : error
      );
    }
  });
}

/**
 * Ask the server whether its library changed since `since`. Unchanged yields
 * no songs; otherwise the changed albums are read. Returns null when no
 * credentials are available.
 *
 * Two signals answer the question. `getIndexes` carries `lastModified`, which
 * is the cheap one. Servers that omit it still report the last scan through
 * `getScanStatus`, so that is asked as a fallback — without it such a server
 * forced a full walk on every launch.
 *
 * When the library did change, each album's own timestamp decides whether its
 * songs are read, so one changed track costs one `getAlbum` rather than one
 * per album in the library.
 */
export async function collectSubsonicSongChanges(
  source: SubsonicMusicSource,
  since: number,
  credentials?: SubsonicCredentials,
  onProgress?: (resolved: number, total: number) => void
): Promise<{
  songs: Song[];
  unchanged: boolean;
  note: string;
  partial?: boolean;
} | null> {
  const creds =
    credentials ?? (await credentialsFor(source).catch(() => undefined));
  if (!creds) return null;

  const client = new SubsonicClient(source.config);
  const { unchanged, lastModified, index } = await client.getIndexes(
    creds,
    since
  );
  if (unchanged) {
    return {
      songs: [],
      unchanged,
      note: "Library unchanged since the last import",
    };
  }

  const stamp = lastModified ?? (await lastScanAt(client, creds));
  if (stamp !== undefined && stamp <= since) {
    return {
      songs: [],
      unchanged: true,
      note: `Library unchanged since the last import: server last scan ${stamp}, last import ${since}`,
    };
  }

  // Albums the walk skips are not read, so their songs are absent from the
  // result without having been removed. `partial` tells the import not to
  // prune, or every song in an unchanged album would be deleted.
  const stats: SubsonicWalkStats = { skippedAlbums: 0 };
  const songs = await collectSubsonicSongs(source, creds, onProgress, {
    since,
    stats,
  });

  return {
    songs,
    unchanged,
    partial: stats.skippedAlbums > 0,
    note: `Reading changed albums: server lastModified ${lastModified ?? "missing"}, last scan ${stamp ?? "missing"}, last import ${since}, ${index.length} index groups, ${stats.skippedAlbums} unchanged album(s) skipped`,
  };
}

/**
 * The server's last completed scan time, or undefined when it does not report
 * one. A server without `getScanStatus` must not fail the import, so the
 * lookup is best-effort.
 *
 * A scan in progress means the library is changing right now, so the last
 * completed scan says nothing about the current state and is not returned.
 */
async function lastScanAt(
  client: SubsonicClient,
  creds: SubsonicCredentials
): Promise<number | undefined> {
  try {
    const status = await client.getScanStatus(creds);
    return status.scanning ? undefined : status.lastScan;
  } catch {
    return undefined;
  }
}

/** Stable app-side id for a server playlist (re-sync upserts the same row). */
export function subsonicPlaylistId(
  source: SubsonicMusicSource,
  remoteId: string
): string {
  return sourceUri(source, `playlist/${remoteId}`);
}

/**
 * Map a server playlist to the app's Playlist model. Entry song ids use the
 * same source-qualified scheme as imported songs, so they resolve against
 * the catalog without a lookup. Entries without an id are dropped.
 */
export function subsonicPlaylistToPlaylist(
  source: SubsonicMusicSource,
  remote: { id: string; name?: string; created?: string; changed?: string },
  entries: unknown[]
): Playlist {
  const created = remote.created ? Date.parse(remote.created) : NaN;
  const changed = remote.changed ? Date.parse(remote.changed) : NaN;
  const createdAt = Number.isNaN(created) ? Date.now() : created;

  return {
    id: subsonicPlaylistId(source, remote.id),
    name: remote.name ?? "Untitled playlist",
    sourceId: source.id,
    songs: (entries as SubsonicChild[])
      .filter((entry) => entry.id)
      .map((entry) => ({
        songId: sourceUri(source, entry.id as string),
        addedAt: createdAt,
      })),
    createdAt,
    updatedAt: Number.isNaN(changed) ? createdAt : changed,
  };
}

/**
 * Fetch the server's playlists and map them to the app's Playlist model
 * (no persistence — the bulk-import job stores them). Worker-safe: pass the
 * main-thread-resolved credentials, since workers can't read the secret
 * store. Returns null when no credentials are available, so the caller
 * leaves existing playlists untouched rather than pruning them.
 */
export async function collectSubsonicPlaylists(
  source: SubsonicMusicSource,
  credentials?: SubsonicCredentials,
  onProgress?: (resolved: number, total: number) => void
): Promise<Playlist[] | null> {
  const client = new SubsonicClient(source.config);
  const creds =
    credentials ?? (await credentialsFor(source).catch(() => undefined));
  if (!creds) return null;

  const remote = await client.getPlaylists(creds);
  let resolved = 0;

  return asyncPool(remote, 4, async (item) => {
    try {
      const { entry } = await client.getPlaylist(creds, item.id);
      return subsonicPlaylistToPlaylist(source, item, entry);
    } finally {
      onProgress?.(++resolved, remote.length);
    }
  });
}

/**
 * Fetch the songs the user has starred on the server as app song ids (same
 * source-qualified scheme as imported songs). Worker-safe like
 * collectSubsonicPlaylists. Returns null when no credentials are available.
 */
export async function collectSubsonicFavoriteIds(
  source: SubsonicMusicSource,
  credentials?: SubsonicCredentials
): Promise<string[] | null> {
  const client = new SubsonicClient(source.config);
  const creds =
    credentials ?? (await credentialsFor(source).catch(() => undefined));
  if (!creds) return null;

  const starred = await client.getStarredSongs(creds);
  return (starred as SubsonicChild[])
    .filter((song) => song.id)
    .map((song) => sourceUri(source, song.id as string));
}

/** Drop every playlist imported from a source (used when it is removed). */
export async function removeSubsonicPlaylists(
  source: Pick<SubsonicMusicSource, "id">
): Promise<void> {
  const store = getPlaylistStore();
  for (const existing of await store.getAll()) {
    if (existing.sourceId === source.id) await store.delete(existing.id);
  }
}

/**
 * Fetch the playable audio bytes of a subsonic song via the `stream`
 * endpoint (used by playback; the URL is authenticated, so the bytes come
 * straight from the server).
 */
export async function fetchSubsonicSongBytes(
  source: SubsonicMusicSource,
  song: Song
): Promise<ArrayBuffer> {
  const client = new SubsonicClient(source.config);
  const parsed = parseSourceUri(song.id);
  const remoteId = parsed?.itemId ?? song.id;

  const creds = await credentialsFor(source);
  const url = await client.streamUrl(creds, remoteId);
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Subsonic stream failed: HTTP ${res.status}`);
  }

  return await res.arrayBuffer();
}
