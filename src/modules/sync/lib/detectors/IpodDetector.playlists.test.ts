import { describe, expect, it, vi } from "vite-plus/test";

/**
 * Reproduction: the playlist list renders two rows with one React key.
 *
 * The database stores the master playlist twice — special section (idx3) and
 * standard section (idx2) — under the same playlist id. Mapping both straight
 * through gives `device.media.playlists` two entries sharing `id`, which React
 * reports as "Encountered two children with the same key".
 */

const { fakeItdb } = vi.hoisted(() => {
  const MASTER_ID = 14904907841386019633n;

  const db = {
    tracks: [],
    playlists: [
      { playlistId: MASTER_ID, name: "userのiPod", isMaster: true, mhsdIndex: 3, items: [] },
      { playlistId: MASTER_ID, name: "userのiPod", isMaster: false, mhsdIndex: 2, items: [] },
      {
        playlistId: 9538908032300741763n,
        name: "Audiobooks",
        isMaster: false,
        mhsdIndex: 5,
        items: [],
      },
      // A master playlist with no name at all: the label must not read
      // "undefined (Master)".
      { playlistId: 42n, name: undefined, isMaster: true, mhsdIndex: 3, items: [] },
    ],
    albums: [],
  };

  return {
    fakeItdb: {
      resolvedDevice: { generation: "CLASSIC_1", modelNumber: "MB029" },
      artwork: { getImages: () => [] },
      get tracks() {
        return db.tracks;
      },
      get playlists() {
        return db.playlists;
      },
      [Symbol.dispose]() {},
    },
  };
});

vi.mock("itunesdb-ts", () => ({
  Itdb: { open: async () => fakeItdb },
  createBrowserFs: () => ({}),
  detectDevice: () => ({
    name: "iPod classic (1st generation)",
    generation: "CLASSIC_1",
    modelNumber: "MB029",
  }),
  checksumTypeForGeneration: () => "hash58",
  writeSysInfo: async () => {},
}));

const { IpodDetector } = await import("./IpodDetector");

function fakeRoot() {
  return {
    name: "IPOD",
    requestPermission: async () => "granted",
  } as unknown as FileSystemDirectoryHandle;
}

describe("IpodDetector playlist ids", () => {
  it("emits one row per playlist id", async () => {
    const device = await new IpodDetector().detect(fakeRoot(), {
      productId: 0x1261,
      serialNumber: "000A27001621FEB5",
    } as never);

    const ids = device!.media.playlists.map((p) => p.id);
    console.log("playlist ids:", ids);

    expect(new Set(ids).size).toBe(ids.length);

    const names = device!.media.playlists.map((p) => p.name);
    console.log("playlist names:", names);
    expect(names.some((name) => name?.includes("undefined"))).toBe(false);
  });
});
