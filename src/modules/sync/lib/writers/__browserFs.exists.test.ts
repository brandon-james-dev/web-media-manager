import { describe, expect, it } from "vitest";
import { createBrowserFs, Itdb } from "itunesdb-ts";

/**
 * Reproduction: a permission failure reads as "no database".
 *
 * `createBrowserFs().exists()` catches every error and reports `false`. A
 * stale or permission-denied directory handle therefore looks exactly like a
 * device with no `iTunesDB`, and `Itdb.open` responds by creating a fresh
 * empty database — 0 tracks, 1 playlist — which the sync then writes back over
 * the real library. That is the reported "not reading device content".
 */

function deniedRoot(): FileSystemDirectoryHandle {
  return {
    kind: "directory",
    name: "Brandon's iPod",
    async getDirectoryHandle() {
      throw new DOMException("denied", "NotAllowedError");
    },
    async getFileHandle() {
      throw new DOMException("denied", "NotAllowedError");
    },
  } as unknown as FileSystemDirectoryHandle;
}

describe("createBrowserFs.exists", () => {
  it("does not report a permission failure as a missing file", async () => {
    const fs = createBrowserFs(deniedRoot());

    await expect(fs.exists("iPod_Control/iTunes/iTunesDB")).rejects.toThrow(
      /denied/
    );
  });

  it("still reports a genuinely missing file as absent", async () => {
    const root = {
      kind: "directory",
      name: "root",
      async getDirectoryHandle() {
        throw new DOMException("missing", "NotFoundError");
      },
      async getFileHandle() {
        throw new DOMException("missing", "NotFoundError");
      },
    } as unknown as FileSystemDirectoryHandle;

    const fs = createBrowserFs(root);

    await expect(fs.exists("iPod_Control/iTunes/iTunesDB")).resolves.toBe(false);
  });

  it("refuses to open an empty library when the device is unreadable", async () => {
    const fs = createBrowserFs(deniedRoot());

    // Silently creating a fresh database here is what wrote an empty library
    // back over the real one. The open must fail instead.
    await expect(Itdb.open(fs, {})).rejects.toThrow(/denied/);
  });
});
