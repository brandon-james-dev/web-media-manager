import { describe, expect, it, vi } from "vite-plus/test";
import { DexieMetadataStore } from "./DexieMetadataStore";
import type { WmmMusicDb } from "./WmmMusicDb";
import type { Song } from "@/models";

/**
 * A minimal stand-in for the Dexie database: just the write calls the store
 * makes, so a test can read back the row it stored.
 */
function fakeDb() {
  const get = vi.fn(async (_id: string) => undefined as Song | undefined);
  const put = vi.fn(async (_row: Song, _key: string) => undefined);
  const bulkUpdate = vi.fn(
    async (_updates: { key: string; changes: Partial<Song> }[]) => undefined
  );

  return {
    db: { songs: { get, put, bulkUpdate } } as unknown as WmmMusicDb,
    put,
    bulkUpdate,
  };
}

/**
 * The folded columns are derived, so the store owns them: a caller that edits
 * a title must not have to remember to refold it, and a stale key left on the
 * incoming object must not survive the write.
 */
describe("DexieMetadataStore writes the folded columns", () => {
  it("fills them on save", async () => {
    const { db, put } = fakeDb();
    const store = new DexieMetadataStore(db);

    await store.save("s1", {
      id: "s1",
      title: "Été",
      artist: "Björk",
      titleNorm: "stale",
    } as Song);

    const row = put.mock.calls[0][0];

    expect(row.titleNorm).toBe("ete");
    expect(row.artistNorm).toBe("bjork");
    expect(row.searchNorm).toContain("ete");
  });

  it("fills them on batchUpdate", async () => {
    const { db, bulkUpdate } = fakeDb();
    const store = new DexieMetadataStore(db);

    await store.batchUpdate([
      { id: "s1", updated: { id: "s1", title: "Été" } as Song },
    ]);

    const changes = bulkUpdate.mock.calls[0][0][0].changes;

    expect(changes.titleNorm).toBe("ete");
  });
});
