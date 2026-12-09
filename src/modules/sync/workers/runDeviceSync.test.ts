import { describe, expect, it, vi } from "vite-plus/test";

/**
 * The device sync runs inside the worker pool. This pins the two things the
 * UI depends on: progress is reported per song, and a cancelled run stops
 * early and reports itself as cancelled rather than as a failure (so the
 * queue is left in place).
 */

const { syncMock } = vi.hoisted(() => ({
  syncMock: vi.fn(),
}));

vi.mock("@/modules/sync/core/SyncService", () => ({
  SyncService: class {
    sync = syncMock;
  },
}));

const { runDeviceSync } = await import("./runDeviceSync");

const device = { id: "dev-1", name: "iPod", type: "iPod" } as never;
const songs = [{ id: "a" }, { id: "b" }, { id: "c" }] as never;

describe("runDeviceSync", () => {
  it("reports each song as worker progress", async () => {
    syncMock.mockImplementation(async (_d, _s, _p, onProgress) => {
      onProgress?.(1, 3, { songId: "a", status: "verified" });
      onProgress?.(2, 3, { songId: "b", status: "verified" });
      onProgress?.(3, 3, { songId: "c", status: "present" });
      return { added: ["a", "b"], unverified: [], alreadyPresent: ["c"], skipped: [] };
    });

    const seen: unknown[] = [];
    const result = await runDeviceSync(
      { device, songs, playlists: [] },
      () => false,
      (progress) => seen.push(progress),
    );

    expect(seen).toEqual([
      {
        index: 1,
        total: 3,
        percent: 1 / 3,
        label: "Writing 1 of 3",
        data: { songId: "a", status: "verified" },
        checkpoint: { done: 1 },
      },
      {
        index: 2,
        total: 3,
        percent: 2 / 3,
        label: "Writing 2 of 3",
        data: { songId: "b", status: "verified" },
        checkpoint: { done: 2 },
      },
      {
        index: 3,
        total: 3,
        percent: 1,
        label: "Writing 3 of 3",
        data: { songId: "c", status: "present" },
        checkpoint: { done: 3 },
      },
    ]);
    expect(result).toEqual({
      cancelled: false,
      summary: {
        added: ["a", "b"],
        unverified: [],
        alreadyPresent: ["c"],
        skipped: [],
      },
    });
  });

  it("stops and reports cancellation instead of throwing", async () => {
    let cancelled = false;

    syncMock.mockImplementation(async (_d, _s, _p, onProgress) => {
      onProgress?.(1, 3, { songId: "a", status: "verified" });
      cancelled = true;
      // The next report is where the strategy notices the cancel.
      onProgress?.(2, 3, { songId: "b", status: "verified" });
      onProgress?.(3, 3, { songId: "c", status: "verified" });
    });

    const result = await runDeviceSync(
      { device, songs, playlists: [] },
      () => cancelled,
      () => undefined,
    );

    expect(result).toEqual({ cancelled: true });
  });

  it("propagates a real failure", async () => {
    syncMock.mockRejectedValue(new Error("device unplugged"));

    await expect(
      runDeviceSync(
        { device, songs, playlists: [] },
        () => false,
        () => {},
      ),
    ).rejects.toThrow("device unplugged");
  });

  it("continues from the checkpoint instead of restarting", async () => {
    syncMock.mockImplementation(async (_d, remaining, _p, onProgress) => {
      // Only the songs after the checkpoint are handed to the strategy.
      expect(remaining).toEqual([{ id: "b" }, { id: "c" }]);
      onProgress?.(1, 2, { songId: "b", status: "verified" });
      onProgress?.(2, 2, { songId: "c", status: "verified" });
      return { added: ["b", "c"], unverified: [], alreadyPresent: [], skipped: [] };
    });

    const seen: any[] = [];
    await runDeviceSync(
      { device, songs, playlists: [], resume: { done: 1 } },
      () => false,
      (progress) => seen.push(progress),
    );

    // The bar keeps counting from the checkpoint, not from zero.
    expect(seen.map((p) => p.index)).toEqual([2, 3]);
    expect(seen.map((p) => p.checkpoint)).toEqual([{ done: 2 }, { done: 3 }]);
  });
});
