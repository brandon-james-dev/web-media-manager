/**
 * Minimal Open Subsonic API client.
 *
 * Handles the Open Subsonic authentication scheme on every request —
 * either `u`/`p` (plaintext password, legacy) or `u`/`t`/`s` (MD5 token,
 * recommended) — plus the mandatory `v` (api version), `c` (client id) and
 * `f=json` (JSON response) params.
 *
 * Credentials are passed per-call (read from the secret store by the
 * caller); this client never persists them.
 */
import { md5 } from "./md5";

export interface SubsonicCredentials {
  username: string;
  /** Plaintext password (converted to the `p` or `t`+`s` param). */
  password: string;
}

export interface SubsonicConfig {
  baseUrl: string;
  /** Optional Open Subsonic "music folder" scope. */
  musicFolderId?: string;
}

/** What a server reports about itself from `ping`. */
export interface SubsonicServerInfo {
  /** API version the server speaks. */
  version: string;
  /** True when the server implements the Open Subsonic extensions. */
  openSubsonic: boolean;
  /** Server software name, e.g. "Navidrome" (Open Subsonic only). */
  type?: string;
  /** Server software version (Open Subsonic only). */
  serverVersion?: string;
}

/**
 * What a server reports about itself, read from the response wrapper. Unlike
 * `SubsonicServerInfo` this is available even when the credentials were
 * rejected, so the add form can identify a server from its URL alone.
 */
export interface SubsonicIdentity extends SubsonicServerInfo {
  /** True when the request itself succeeded, i.e. the credentials are valid. */
  authOk: boolean;
}

/** One extension a server advertises from `getOpenSubsonicExtensions`. */export interface SubsonicExtension {
  name: string;
  versions: number[];
}

/** One line of structured lyrics, from the `songLyrics` extension. */
export interface SubsonicLyricLine {
  /** Start of the line in milliseconds (absent for unsynced lyrics). */
  start?: number;
  value: string;
}

/** One lyrics record from `getLyricsBySongId`. */
export interface SubsonicStructuredLyrics {
  lang?: string;
  /** True when the lines carry timestamps. */
  synced: boolean;
  /** Offset applied to every line, in milliseconds. */
  offset?: number;
  /** The lines. Named `line` by the API, not `lines`. */
  line: SubsonicLyricLine[];
}

const API_VERSION = "1.16.1";
const CLIENT_NAME = "wmm";

/** Response envelope for the JSON endpoints. */
interface SubsonicResponse<T> {
  "subsonic-response": {
    status: "ok" | "failed";
    version: string;
    error?: { code: number; message: string };
    [key: string]: unknown;
  } & T;
}

export class SubsonicClient {
  private readonly config: SubsonicConfig;

  constructor(config: SubsonicConfig) {
    this.config = config;
  }

  get baseUrl(): string {
    return this.config.baseUrl.replace(/\/+$/, "");
  }

  /**
   * Build the auth+format query params for a request.
   * Uses the MD5 token scheme (`t`/`s`) when possible, falling back to
   * the legacy plaintext password (`p`) — both are accepted by Open
   * Subsonic servers.
   */
  private authParams(creds: SubsonicCredentials): string {
    const salt = Math.random().toString(36).slice(2, 12);
    const token = md5(creds.password + salt);
    const params = new URLSearchParams({
      u: creds.username,
      t: token,
      s: salt,
      v: API_VERSION,
      c: CLIENT_NAME,
      f: "json",
    });
    return params.toString();
  }

  /**
   * Build a fully-resolved (authenticated) URL for an Open Subsonic
   * endpoint. The extra path+params are appended to the configured base.
   */
  private buildUrl(
    endpoint: string,
    creds: SubsonicCredentials,
    extra?: Record<string, string>
  ): URL {
    const url = new URL(`${this.baseUrl}/rest/${endpoint}`);
    url.search = this.authParams(creds);
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        if (v != null) url.searchParams.set(k, v);
      }
    }
    return url;
  }

  /**
   * Issue an authenticated GET to an Open Subsonic endpoint and return
   * the parsed `subsonic-response` payload. Throws with the server's error
   * message on an `ok: "failed"` response.
   */
  private async request<T>(
    endpoint: string,
    creds: SubsonicCredentials,
    extra?: Record<string, string>
  ): Promise<SubsonicResponse<T>> {
    const url = this.buildUrl(endpoint, creds, extra);
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`Subsonic ${endpoint} failed: HTTP ${res.status}`);
    }

    const body = (await res.json()) as SubsonicResponse<T>;
    const response = body["subsonic-response"];

    if (response.status === "failed") {
      const code = response.error?.code;
      const message = response.error?.message ?? "Unknown Open Subsonic error";
      const clipped = message.slice(0, 300);
      throw new Error(
        `Subsonic ${endpoint} failed (${code ?? "?"}): ${clipped}`
      );
    }

    return body;
  }

  /**
   * Read what the server reports about itself without requiring valid
   * credentials.
   *
   * `type`, `serverVersion` and `openSubsonic` live on the response wrapper,
   * so they arrive even when the request itself fails authentication. That is
   * what lets the add form identify a server from its URL alone, before the
   * user has typed a password. Returns null when the URL does not answer with
   * a Subsonic envelope at all (wrong host, a proxy's bare 401, HTML page).
   */
  async identify(creds: SubsonicCredentials): Promise<SubsonicIdentity | null> {
    const url = this.buildUrl("ping", creds);

    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      return null;
    }

    if (!res.ok) return null;

    let body: SubsonicResponse<unknown>;
    try {
      body = (await res.json()) as SubsonicResponse<unknown>;
    } catch {
      return null;
    }

    const response = body?.["subsonic-response"];
    if (!response) return null;

    return {
      authOk: response.status === "ok",
      version: response.version,
      openSubsonic: response.openSubsonic === true,
      type: typeof response.type === "string" ? response.type : undefined,
      serverVersion:
        typeof response.serverVersion === "string"
          ? response.serverVersion
          : undefined,
    };
  }

  /**
   * Verify the configuration + credentials against the server.
   * Returns what the server reports about itself; throws on failure.
   */
  async ping(creds: SubsonicCredentials): Promise<SubsonicServerInfo> {
    const body = await this.request<{
      version: string;
      openSubsonic?: boolean;
      type?: string;
      serverVersion?: string;
    }>("ping", creds);
    const response = body["subsonic-response"];

    return {
      version: response.version,
      openSubsonic: response.openSubsonic === true,
      type: typeof response.type === "string" ? response.type : undefined,
      serverVersion:
        typeof response.serverVersion === "string"
          ? response.serverVersion
          : undefined,
    };
  }

  /**
   * Extensions the server advertises.
   *
   * Servers that predate the endpoint answer with an error, so a failed call
   * returns null ("unknown") rather than an empty list ("none") — the two
   * mean different things to a caller deciding what to try.
   */
  async getOpenSubsonicExtensions(
    creds: SubsonicCredentials
  ): Promise<SubsonicExtension[] | null> {
    try {
      const body = await this.request<{
        openSubsonicExtensions?: SubsonicExtension[];
      }>("getOpenSubsonicExtensions", creds);
      const list = body["subsonic-response"].openSubsonicExtensions;

      if (!Array.isArray(list)) return null;

      return list
        .filter((entry) => typeof entry?.name === "string")
        .map((entry) => ({
          name: entry.name,
          versions: Array.isArray(entry.versions)
            ? entry.versions.filter((v) => typeof v === "number")
            : [],
        }));
    } catch {
      return null;
    }
  }

  /** Music folders exposed by this server. */
  async getMusicFolders(
    creds: SubsonicCredentials
  ): Promise<Array<{ id: string; name: string }>> {
    const body = await this.request<{ musicFolders: { musicFolder: unknown } }>(
      "getMusicFolders",
      creds
    );
    const folder = body["subsonic-response"].musicFolders?.musicFolder;
    return (Array.isArray(folder) ? folder : []) as Array<{
      id: string;
      name: string;
    }>;
  }

  /** Root-level artist index plus any unindexed root songs. Exhaustive walk
   *  of a library starts here: each index entry feeds getArtist(); each root
   *  child is a song without an artist bucket. */
  async getIndexes(
    creds: SubsonicCredentials,
    ifModifiedSince?: number
  ): Promise<{
    index: Array<{ id?: string; name?: string; artist?: unknown[] }>;
    child: unknown[];
    unchanged: boolean;
    lastModified?: number;
  }> {
    const body = await this.request<{
      indexes: { index?: unknown; child?: unknown; lastModified?: unknown };
    }>("getIndexes", creds, {
      ...(this.config.musicFolderId
        ? { musicFolderId: this.config.musicFolderId }
        : {}),
      ...(ifModifiedSince !== undefined
        ? { ifModifiedSince: String(ifModifiedSince) }
        : {}),
    });
    const indexes = body["subsonic-response"].indexes;
    const index = Array.isArray(indexes?.index) ? indexes.index : [];
    const child = Array.isArray(indexes?.child) ? indexes.child : [];
    return {
      index: index.slice() as Array<{
        id?: string;
        name?: string;
        artist?: unknown[];
      }>,
      child,
      lastModified:
        typeof indexes?.lastModified === "number"
          ? indexes.lastModified
          : undefined,
      unchanged:
        ifModifiedSince !== undefined &&
        ((index.length === 0 && child.length === 0) ||
          (typeof indexes?.lastModified === "number" &&
            indexes.lastModified <= ifModifiedSince)),
    };
  }

  /**
   * The server's scan state: whether a scan is running, how many items it has
   * seen, and when the last one finished.
   *
   * `lastScan` is the fallback change signal for servers that omit
   * `lastModified` from `getIndexes`. It is returned as epoch ms, or undefined
   * when the server does not report it (never scanned, or not supported).
   */
  async getScanStatus(creds: SubsonicCredentials): Promise<{
    scanning: boolean;
    count?: number;
    lastScan?: number;
  }> {
    const body = await this.request<{
      scanStatus?: { scanning?: unknown; count?: unknown; lastScan?: unknown };
    }>("getScanStatus", creds);
    const status = body["subsonic-response"].scanStatus;
    const lastScan =
      typeof status?.lastScan === "string" ? Date.parse(status.lastScan) : NaN;
    return {
      scanning: status?.scanning === true,
      ...(typeof status?.count === "number" ? { count: status.count } : {}),
      ...(Number.isNaN(lastScan) ? {} : { lastScan }),
    };
  }

  /** An artist and its albums (feed each album id into getAlbum()). */
  async getArtist(
    creds: SubsonicCredentials,
    id: string
  ): Promise<{ name?: string; album: unknown[] }> {
    const body = await this.request<{
      artist: { name?: string; album?: unknown };
    }>("getArtist", creds, { id });
    const artist = body["subsonic-response"].artist;
    return {
      name: artist?.name,
      album: Array.isArray(artist?.album) ? artist.album : [],
    };
  }

  /** An album and its songs. */
  async getAlbum(
    creds: SubsonicCredentials,
    id: string
  ): Promise<{ name?: string; song: unknown[] }> {
    const body = await this.request<{
      album: { name?: string; song?: unknown };
    }>("getAlbum", creds, { id });
    const album = body["subsonic-response"].album;
    return {
      name: album?.name,
      song: Array.isArray(album?.song) ? album.song : [],
    };
  }

  /** Albums by a browse type (`newest`, `alphabeticalByArtist`, ...). */
  async getAlbumList(
    creds: SubsonicCredentials,
    type: string,
    size = 20
  ): Promise<unknown[]> {
    const body = await this.request<{ albumList: { album: unknown } }>(
      "getAlbumList",
      creds,
      {
        type,
        size: String(size),
        ...(this.config.musicFolderId
          ? { musicFolderId: this.config.musicFolderId }
          : {}),
      }
    );
    const album = body["subsonic-response"].albumList?.album;
    return Array.isArray(album) ? album : [];
  }

  /** Playlists visible to the authenticated user (no entries). */
  async getPlaylists(
    creds: SubsonicCredentials
  ): Promise<
    Array<{ id: string; name?: string; created?: string; changed?: string }>
  > {
    const body = await this.request<{ playlists: { playlist?: unknown } }>(
      "getPlaylists",
      creds
    );
    const list = body["subsonic-response"].playlists?.playlist;
    return (Array.isArray(list) ? list : []) as Array<{
      id: string;
      name?: string;
      created?: string;
      changed?: string;
    }>;
  }

  /** Songs the authenticated user has starred (favorited) on the server. */
  async getStarredSongs(creds: SubsonicCredentials): Promise<unknown[]> {
    const body = await this.request<{ starred2: { song?: unknown } }>(
      "getStarred2",
      creds,
      this.config.musicFolderId
        ? { musicFolderId: this.config.musicFolderId }
        : {}
    );
    const song = body["subsonic-response"].starred2?.song;
    return Array.isArray(song) ? song : [];
  }

  /** One playlist with its ordered entries (songs). */
  async getPlaylist(
    creds: SubsonicCredentials,
    id: string
  ): Promise<{ entry: unknown[] }> {
    const body = await this.request<{ playlist: { entry?: unknown } }>(
      "getPlaylist",
      creds,
      { id }
    );
    const entry = body["subsonic-response"].playlist?.entry;
    return { entry: Array.isArray(entry) ? entry : [] };
  }

  /** A single song by its Open Subsonic id. */
  async getSong(creds: SubsonicCredentials, id: string): Promise<unknown> {
    const body = await this.request<{ song: unknown }>("getSong", creds, {
      id,
    });
    return body["subsonic-response"].song;
  }

  /**
   * Structured lyrics for a song, from the `songLyrics` extension.
   *
   * Line-level timings are in milliseconds, which is the unit the app's LRC
   * model uses. A server without the extension answers with an error, so the
   * caller should check the advertised extensions before relying on this.
   */
  async getLyricsBySongId(
    creds: SubsonicCredentials,
    id: string
  ): Promise<SubsonicStructuredLyrics[]> {
    const body = await this.request<{
      lyricsList?: { structuredLyrics?: SubsonicStructuredLyrics[] };
    }>("getLyricsBySongId", creds, { id });
    const list = body["subsonic-response"].lyricsList?.structuredLyrics;

    return Array.isArray(list) ? list : [];
  }

  /**
   * Cover art bytes for a `coverArt` id. When `size` is omitted the server
   * returns the largest available image (full original) — the caller then
   * resizes locally into thumbnails.
   */
  async getCoverArtBytes(
    creds: SubsonicCredentials,
    coverArtId: string,
    size?: number
  ): Promise<ArrayBuffer> {
    const extra: Record<string, string> = { id: coverArtId };
    if (size != null) extra.size = String(size);
    const url = this.buildUrl("getCoverArt", creds, extra);
    const res = await fetch(url);
    if (!res.ok)
      throw new Error(`Subsonic getCoverArt failed: HTTP ${res.status}`);
    return await res.arrayBuffer();
  }

  /**
   * Streaming URL for a song/stream endpoint (authenticated). Used for
   * playback: the caller can hand this URL to an <audio> element.
   */
  async streamUrl(creds: SubsonicCredentials, id: string): Promise<string> {
    return this.buildUrl("stream", creds, { id }).toString();
  }
}
