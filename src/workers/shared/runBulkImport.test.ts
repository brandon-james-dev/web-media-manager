import { describe, expect, it, vi } from "vite-plus/test";

import type { MusicSource, Playlist, Song } from "@/models";
import { setPlaylistStoreProvider } from "@/core/ports/playlists";

const song = { id: "s1", title: "One", sourceId: "src1" } as Song;
const fresh = {
  id: "pl-new",
  name: "New",
  sourceId: "src1",
  songs: [],
} as unknown as Playlist;

let collectPlaylists: (() => Promise<Playlist[] | null>) | undefined;
let collectSongChanges: ((o: { since: number }) => Promise<unknown>) | undefined;
let collectFavorites: (() => Promise<string[] | null>) | undefined;
let storedSongs: Song[] = [];
let artworkIds = new Set<string>();
let collectSongsResult: Song[] = [song];
let saved: string[] = [];
let batchDeleted: string[] = [];

vi.mock("@/core/ports", async () => {
  const playlists = await import("@/core/ports/playlists");
  return {
    getPlaylistStore: playlists.getPlaylistStore,
    getStore: () => ({
      getAll: async () => storedSongs,
      batchDelete: async (ids: string[]) => void batchDeleted.push(...ids),
      save: (id: string) => void saved.push(id),
    }),
  };
});
vi.mock("@/lib/persistence/songArtworkStore", () => ({
  getSongArtworkStore: () => ({
    listSongIdsWithArtwork: async () => artworkIds,
  }),
}));
vi.mock("@/lib/sources", () => ({
  getStrategy: () => ({
    collectSongs: async () => collectSongsResult,
    get collectSongChanges() {
      return collectSongChanges;
    },
    get collectPlaylists() {
      return collectPlaylists;
    },
    get collectFavorites() {
      return collectFavorites;
    },
  }),
}));

const { runBulkImport } = await import("./runBulkImport");

function memoryPlaylists(seed: Playlist[]) {
  const rows = new Map(seed.map((p) => [p.id, p]));
  setPlaylistStoreProvider(
    () =>
      ({
        save: async (id: string, p: Playlist) => void rows.set(id, p),
        delete: async (id: string) => void rows.delete(id),
        getAll: async () => [...rows.values()],
        get: async (id: string) => rows.get(id),
        ensureFavorites: async () => {
          if (!rows.has("favorites"))
            rows.set("favorites", {
              id: "favorites",
              name: "Favorites",
              songs: [],
            } as unknown as Playlist);
        },
      }) as never,
  );
  return rows;
}

const source = { id: "src1", name: "Home", kind: "subsonic" } as MusicSource;

describe("runBulkImport playlist phase", () => {
  it("stores the source's playlists, prunes its stale ones, keeps others", async () => {
    const rows = memoryPlaylists([
      {
        id: "stale",
        name: "Stale",
        sourceId: "src1",
        songs: [],
      } as unknown as Playlist,
      { id: "mine", name: "Mine", songs: [] } as unknown as Playlist,
      {
        id: "other",
        name: "Other",
        sourceId: "src2",
        songs: [],
      } as unknown as Playlist,
    ]);
    collectPlaylists = async () => [fresh];
    const reports: Array<{
      data?: { phase?: string; done?: boolean; removedIds?: string[] };
    }> = [];

    const result = await runBulkImport(
      { musicSource: source },
      () => false,
      (p) => reports.push(p),
      "job1",
    );

    expect(result).toMatchObject({ ok: true });
    expect([...rows.keys()].sort()).toEqual(["mine", "other", "pl-new"]);
    const done = reports.find((r) => r.data?.phase === "playlists" && r.data.done);
    expect(done?.data?.removedIds).toEqual(["stale"]);
  });

  it("leaves existing playlists alone when the source returns none to read", async () => {
    const rows = memoryPlaylists([
      {
        id: "keep",
        name: "Keep",
        sourceId: "src1",
        songs: [],
      } as unknown as Playlist,
    ]);
    collectPlaylists = async () => null;

    await runBulkImport(
      { musicSource: source },
      () => false,
      () => {},
      "job1",
    );

    expect([...rows.keys()]).toEqual(["keep"]);
  });

  it("skips the phase for strategies without playlists", async () => {
    const rows = memoryPlaylists([]);
    collectPlaylists = undefined;
    const reports: Array<{ data?: { phase?: string } }> = [];

    const result = await runBulkImport(
      { musicSource: source },
      () => false,
      (p) => reports.push(p),
      "job1",
    );

    expect(result).toMatchObject({ ok: true, playlists: [] });
    expect(reports.some((r) => r.data?.phase === "playlists")).toBe(false);
    expect(rows.size).toBe(0);
  });

  it("merges source favorites into Favorites without dropping app favorites", async () => {
    const rows = memoryPlaylists([
      {
        id: "favorites",
        name: "Favorites",
        songs: [{ songId: "local-fav", addedAt: 1 }],
      } as unknown as Playlist,
    ]);
    collectPlaylists = undefined;
    collectFavorites = async () => ["s1", "not-imported"];

    await runBulkImport(
      { musicSource: source },
      () => false,
      () => {},
      "job1",
    );
    collectFavorites = undefined;

    const songs = (rows.get("favorites") as Playlist).songs.map((e) => e.songId);
    expect(songs).toEqual(["local-fav", "s1"]);
  });
});

describe("runBulkImport changes-only", () => {
  it("uses collectSongChanges, not the full walk, when since is set", async () => {
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: true,
      note: "unchanged",
    }));
    collectPlaylists = undefined;
    collectFavorites = undefined;

    const result = await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(collectSongChanges).toHaveBeenCalledWith(expect.objectContaining({ since: 123 }));
    expect(result).toMatchObject({ ok: true, songs: [] });
    collectSongChanges = undefined;
  });

  it("falls back to the full walk without since", async () => {
    memoryPlaylists([]);
    collectSongChanges = vi.fn();
    const result = await runBulkImport(
      { musicSource: source },
      () => false,
      () => {},
      "job",
    );

    expect(collectSongChanges).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: true, songs: [song] });
    collectSongChanges = undefined;
  });

  it("keeps stored songs when the collection is partial", async () => {
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: false,
      partial: true,
      note: "changed albums only",
    }));
    collectPlaylists = undefined;
    collectFavorites = undefined;

    // A song the partial walk did not read must survive: it was not removed.
    storedSongs = [
      { id: "kept", title: "kept", sourceId: "src1" } as unknown as Song,
    ];
    artworkIds = new Set(["kept"]);
    batchDeleted = [];

    await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(batchDeleted).toEqual([]);
    collectSongChanges = undefined;
    storedSongs = [];
  });

  it("prunes stored songs when the collection is complete", async () => {
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: false,
      note: "full walk",
    }));
    collectPlaylists = undefined;
    collectFavorites = undefined;

    storedSongs = [
      { id: "gone", title: "gone", sourceId: "src1" } as unknown as Song,
    ];
    artworkIds = new Set(["gone"]);
    batchDeleted = [];

    await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(batchDeleted).toEqual(["gone"]);
    collectSongChanges = undefined;
    storedSongs = [];
  });
});

describe("runBulkImport artwork recovery", () => {
  const posted: Array<{ type: string; job: { payload: { song: Song } } }> = [];

  function stubSelf() {
    posted.length = 0;
    vi.stubGlobal("self", {
      postMessage: (message: { type: string; job: { payload: { song: Song } } }) =>
        posted.push(message),
    });
  }

  function reset() {
    collectSongChanges = undefined;
    collectPlaylists = undefined;
    collectFavorites = undefined;
    storedSongs = [];
    artworkIds = new Set<string>();
    vi.unstubAllGlobals();
  }

  const withArt = (id: string) =>
    ({
      id,
      title: id,
      sourceId: "src1",
      pictures: [{ data: [1, 2, 3] }],
    }) as unknown as Song;

  it("walks the whole library when a stored song has no artwork row", async () => {
    stubSelf();
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: true,
      note: "unchanged",
    }));

    // Saved by an interrupted run, so it never got an artwork row. The store
    // strips `pictures`, so the incremental path cannot recover its cover art.
    storedSongs = [withArt("orphan")];
    artworkIds = new Set<string>();
    collectSongsResult = [withArt("s1")];

    await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(collectSongChanges).not.toHaveBeenCalled();
    expect(posted.map((m) => m.job.payload.song.id)).toEqual(["s1"]);

    collectSongsResult = [song];
    reset();
  });

  it("stays incremental when every stored song has an artwork row", async () => {
    stubSelf();
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: true,
      note: "unchanged",
    }));

    storedSongs = [withArt("done")];
    artworkIds = new Set(["done"]);

    await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(collectSongChanges).toHaveBeenCalledTimes(1);
    expect(posted).toHaveLength(0);

    reset();
  });

  it("stays incremental when a stored song has no picture to generate", async () => {
    stubSelf();
    memoryPlaylists([]);
    collectSongChanges = vi.fn(async () => ({
      songs: [],
      unchanged: true,
      note: "unchanged",
    }));

    // No artwork row, but the import already recorded that there is nothing
    // to generate: an art-less track must not read as an interrupted job.
    storedSongs = [
      {
        id: "plain",
        title: "plain",
        sourceId: "src1",
        artworkSettled: true,
      } as unknown as Song,
    ];
    artworkIds = new Set<string>();

    await runBulkImport(
      { musicSource: source, since: 123 },
      () => false,
      () => {},
      "job",
    );

    expect(collectSongChanges).toHaveBeenCalledTimes(1);
    expect(posted).toHaveLength(0);

    reset();
  });

  it("records that a song with no picture has nothing to generate", async () => {
    stubSelf();
    memoryPlaylists([]);
    saved = [];
    artworkIds = new Set<string>();

    const plain = {
      id: "plain",
      title: "plain",
      sourceId: "src1",
    } as unknown as Song;
    // Already stored and identical, so only the new flag can trigger a save.
    storedSongs = [{ ...plain }];
    collectSongsResult = [{ ...plain }];

    await runBulkImport(
      { musicSource: source },
      () => false,
      () => {},
      "job",
    );

    expect(saved).toEqual(["plain"]);
    expect(posted).toHaveLength(0);

    collectSongsResult = [song];
    reset();
  });
});

describe("runBulkImport resume", () => {
  it("continues the song loop at the checkpointed index", async () => {
    memoryPlaylists([]);
    saved = [];
    storedSongs = [];
    artworkIds = new Set();

    const five = ["a", "b", "c", "d", "e"].map(
      (id) => ({ id, title: id, sourceId: "src1" }) as Song,
    );
    collectSongsResult = five;

    const checkpoints: unknown[] = [];

    await runBulkImport(
      {
        musicSource: source,
        resume: { phase: "songs", index: 3, total: 5 },
      },
      () => false,
      (progress) => {
        if (progress.checkpoint) checkpoints.push(progress.checkpoint);
      },
      "job",
    );

    // Only the songs the checkpoint had not covered are saved; the three
    // before it were already imported.
    expect(saved).toEqual(["d", "e"]);
    expect(checkpoints).toEqual([
      { phase: "songs", index: 4, total: 5, artworkQueued: 0 },
      { phase: "songs", index: 5, total: 5, artworkQueued: 0 },
    ]);

    collectSongsResult = [song];
    saved = [];
  });

  it("re-enqueues artwork lost when the run stopped during artwork", async () => {
    memoryPlaylists([]);
    saved = [];
    storedSongs = [];
    const posted: Array<{ job: { payload: { song: Song } } }> = [];
    vi.stubGlobal("self", {
      postMessage: (m: { job: { payload: { song: Song } } }) => posted.push(m),
    });

    collectSongsResult = ["a", "b", "c"].map(
      (id) =>
        ({
          id,
          title: id,
          sourceId: "src1",
          pictures: [{ data: [1] }],
        }) as unknown as Song,
    );
    artworkIds = new Set(["a"]);
    const reports: Array<{ index?: number; childrenDone?: number }> = [];

    await runBulkImport(
      {
        musicSource: source,
        resume: { phase: "songs", index: 3, total: 3, artworkQueued: 3 },
      },
      () => false,
      (p) => reports.push(p),
      "job",
    );

    expect(saved).toEqual([]);
    expect(posted.map((m) => m.job.payload.song.id)).toEqual(["b", "c"]);
    // The progress continues from the checkpoint: three songs imported and
    // one of the three artwork jobs already finished before the restart.
    const resumed = reports.find((r) => r.childrenDone !== undefined);
    expect(resumed).toMatchObject({ index: 3, childrenDone: 1 });

    vi.unstubAllGlobals();
    collectSongsResult = [song];
    artworkIds = new Set();
  });

  it("starts from zero without a checkpoint", async () => {
    memoryPlaylists([]);
    saved = [];
    storedSongs = [];
    artworkIds = new Set();

    collectSongsResult = ["a", "b"].map((id) => ({ id, title: id, sourceId: "src1" }) as Song);

    await runBulkImport(
      { musicSource: source },
      () => false,
      () => {},
      "job",
    );

    expect(saved).toEqual(["a", "b"]);

    collectSongsResult = [song];
    saved = [];
  });
});
