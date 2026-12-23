import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { SubsonicMusicSource } from "@/models";
import { collectSubsonicSongChanges, collectSubsonicSongs } from "./subsonicImport";

const source = {
  id: "src1",
  uriDomain: "navidrome",
  kind: "subsonic",
  name: "Home",
  config: { baseUrl: "https://music.test", username: "u" },
} as unknown as SubsonicMusicSource;

vi.mock("@/core/system", () => ({ getStore: () => ({}) }));
vi.mock("./subsonicSecrets", () => ({
  getSubsonicSecret: async () => "pw",
}));

const SINCE = 2_000_000;

function fakeServer(lastModified: number) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      const endpoint = url.pathname.split("/").pop() ?? "";
      calls.push(endpoint);
      const respond = (body: object) => ({
        ok: true,
        json: async () => ({
          "subsonic-response": { status: "ok", ...body },
        }),
      });
      if (endpoint === "getIndexes.view" || endpoint === "getIndexes") {
        return respond({
          indexes: {
            lastModified,
            index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
          },
        });
      }
      if (endpoint.startsWith("getArtist")) {
        return respond({ artist: { name: "Artist", album: [{ id: "al1" }] } });
      }
      return respond({
        album: { name: "Album", song: [{ id: "s1", title: "Song" }] },
      });
    }),
  );
  return calls;
}

/**
 * A server that omits `lastModified` from `getIndexes` and reports its last
 * scan through `getScanStatus` instead.
 */
function fakeServerWithoutLastModified(lastScan: number, scanning = false) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      const endpoint = url.pathname.split("/").pop() ?? "";
      calls.push(endpoint);
      const respond = (body: object) => ({
        ok: true,
        json: async () => ({
          "subsonic-response": { status: "ok", ...body },
        }),
      });
      if (endpoint.startsWith("getIndexes")) {
        return respond({
          indexes: {
            index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
          },
        });
      }
      if (endpoint.startsWith("getScanStatus")) {
        return respond({
          scanStatus: {
            scanning,
            count: 1,
            lastScan: new Date(lastScan).toISOString(),
          },
        });
      }
      if (endpoint.startsWith("getArtist")) {
        return respond({ artist: { name: "Artist", album: [{ id: "al1" }] } });
      }
      return respond({
        album: { name: "Album", song: [{ id: "s1", title: "Song" }] },
      });
    }),
  );
  return calls;
}

/**
 * A server whose artist listing carries per-album timestamps, so the walk can
 * skip the albums that did not change.
 */
function fakeServerWithAlbums(
  albums: Array<{ id: string; changed?: string }>
) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      const endpoint = url.pathname.split("/").pop() ?? "";
      calls.push(`${endpoint}?${url.searchParams.toString()}`);
      const respond = (body: object) => ({
        ok: true,
        json: async () => ({
          "subsonic-response": { status: "ok", ...body },
        }),
      });
      if (endpoint.startsWith("getIndexes")) {
        return respond({
          indexes: {
            lastModified: SINCE + 1,
            index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
          },
        });
      }
      if (endpoint.startsWith("getArtist")) {
        return respond({ artist: { name: "Artist", album: albums } });
      }
      if (endpoint.startsWith("getAlbum")) {
        const id = url.searchParams.get("id") ?? "";
        return respond({
          album: { name: "Album", song: [{ id: `${id}-song`, title: id }] },
        });
      }
      return respond({});
    }),
  );
  return calls;
}

const lyricsSource = {
  ...source,
  config: {
    baseUrl: "https://music.test",
    username: "u",
    extensions: [{ name: "songLyrics" }],
  },
} as unknown as SubsonicMusicSource;

function fakeServerWithLyrics(songs: Array<{ id: string; changed?: string }>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      const endpoint = url.pathname.split("/").pop() ?? "";
      calls.push(endpoint);
      const respond = (body: object) => ({
        ok: true,
        json: async () => ({
          "subsonic-response": { status: "ok", ...body },
        }),
      });
      if (endpoint.startsWith("getIndexes")) {
        return respond({
          indexes: {
            lastModified: SINCE + 1,
            index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
          },
        });
      }
      if (endpoint.startsWith("getArtist")) {
        return respond({ artist: { name: "Artist", album: [{ id: "al1" }] } });
      }
      if (endpoint.startsWith("getAlbum")) {
        return respond({ album: { name: "Album", song: songs } });
      }
      if (endpoint.startsWith("getLyricsBySongId")) {
        return respond({
          lyricsList: {
            structuredLyrics: [{ synced: false, line: [{ value: "la" }] }],
          },
        });
      }
      return respond({});
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("collectSubsonicSongChanges", () => {
  it("skips the walk when the server reports no change but still lists the library", async () => {
    const calls = fakeServer(SINCE - 1);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(true);
    expect(calls).toHaveLength(1);
  });

  it("walks the library when the server reports a newer change", async () => {
    const calls = fakeServer(SINCE + 1);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(false);
    expect(result?.songs).toHaveLength(1);
    expect(calls.length).toBeGreaterThan(1);
  });

  it("skips getAlbum for albums the server reports as unchanged", async () => {
    const calls = fakeServerWithAlbums([
      { id: "old", changed: new Date(SINCE - 1_000).toISOString() },
      { id: "new", changed: new Date(SINCE + 1_000).toISOString() },
    ]);

    const result = await collectSubsonicSongChanges(source, SINCE);

    const albumCalls = calls.filter((c) => c.startsWith("getAlbum"));
    expect(albumCalls).toHaveLength(1);
    expect(albumCalls[0]).toContain("id=new");
    expect(result?.songs.map((s) => s.id)).toEqual([
      expect.stringContaining("/new-song"),
    ]);
    expect(result?.partial).toBe(true);
  });

  it("fetches an album that carries no timestamp", async () => {
    const calls = fakeServerWithAlbums([{ id: "undated" }]);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(calls.filter((c) => c.startsWith("getAlbum"))).toHaveLength(1);
    expect(result?.songs).toHaveLength(1);
    expect(result?.partial).toBe(false);
  });

  it("reads every album on a full import", async () => {
    const calls = fakeServerWithAlbums([
      { id: "old", changed: new Date(SINCE - 1_000).toISOString() },
      { id: "new", changed: new Date(SINCE + 1_000).toISOString() },
    ]);

    const songs = await collectSubsonicSongs(source);

    expect(calls.filter((c) => c.startsWith("getAlbum"))).toHaveLength(2);
    expect(songs).toHaveLength(2);
  });

  it("asks for lyrics only on songs the server reports as changed", async () => {
    const calls = fakeServerWithLyrics([
      { id: "old", changed: new Date(SINCE - 1_000).toISOString() },
      { id: "new", changed: new Date(SINCE + 1_000).toISOString() },
    ]);

    const result = await collectSubsonicSongChanges(lyricsSource, SINCE);

    const lyricCalls = calls.filter((c) => c.startsWith("getLyricsBySongId"));
    expect(lyricCalls).toHaveLength(1);
    expect(result?.songs.find((s) => s.id.endsWith("/new"))?.lyrics).toBe("la");
    const old = result?.songs.find((s) => s.id.endsWith("/old"));
    expect(old?.lyrics).toBeUndefined();
  });

  it("falls back to the last scan when getIndexes omits lastModified", async () => {
    const calls = fakeServerWithoutLastModified(SINCE - 1_000);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(true);
    expect(result?.songs).toHaveLength(0);
    expect(calls).toContain("getScanStatus");
    expect(calls.some((c) => c.startsWith("getArtist"))).toBe(false);
  });

  it("walks the library when the last scan is newer than the import", async () => {
    const calls = fakeServerWithoutLastModified(SINCE + 1_000);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(false);
    expect(result?.songs).toHaveLength(1);
    expect(calls.some((c) => c.startsWith("getArtist"))).toBe(true);
  });

  it("walks the library when a scan is in progress", async () => {
    // The last completed scan predates the import, but the library is being
    // rewritten right now, so that timestamp says nothing about it.
    fakeServerWithoutLastModified(SINCE - 1_000, true);

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(false);
    expect(result?.songs).toHaveLength(1);
  });

  it("walks the library when the server reports no scan time at all", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const endpoint = new URL(String(input)).pathname.split("/").pop() ?? "";
        const respond = (body: object) => ({
          ok: true,
          json: async () => ({
            "subsonic-response": { status: "ok", ...body },
          }),
        });
        if (endpoint.startsWith("getIndexes")) {
          return respond({
            indexes: {
              index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
            },
          });
        }
        if (endpoint.startsWith("getScanStatus")) {
          return respond({ scanStatus: { scanning: false, count: 0 } });
        }
        if (endpoint.startsWith("getArtist")) {
          return respond({
            artist: { name: "Artist", album: [{ id: "al1" }] },
          });
        }
        return respond({
          album: { name: "Album", song: [{ id: "s1", title: "Song" }] },
        });
      }),
    );

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(false);
    expect(result?.songs).toHaveLength(1);
  });

  it("still walks the library when getScanStatus fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const endpoint = new URL(String(input)).pathname.split("/").pop() ?? "";
        const respond = (body: object) => ({
          ok: true,
          json: async () => ({
            "subsonic-response": { status: "ok", ...body },
          }),
        });
        if (endpoint.startsWith("getIndexes")) {
          return respond({
            indexes: {
              index: [{ name: "A", artist: [{ id: "ar1", name: "Artist" }] }],
            },
          });
        }
        if (endpoint.startsWith("getScanStatus")) {
          return {
            ok: true,
            json: async () => ({
              "subsonic-response": {
                status: "failed",
                error: { code: 0, message: "not supported" },
              },
            }),
          };
        }
        if (endpoint.startsWith("getArtist")) {
          return respond({
            artist: { name: "Artist", album: [{ id: "al1" }] },
          });
        }
        return respond({
          album: { name: "Album", song: [{ id: "s1", title: "Song" }] },
        });
      }),
    );

    const result = await collectSubsonicSongChanges(source, SINCE);

    expect(result?.unchanged).toBe(false);
    expect(result?.songs).toHaveLength(1);
  });
});
