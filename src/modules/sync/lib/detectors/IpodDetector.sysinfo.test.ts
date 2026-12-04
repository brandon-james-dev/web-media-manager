import { describe, expect, it, vi } from "vitest";

/**
 * A stale `ModelNumStr` in SysInfo used to disable the checksum repair.
 *
 * `Itdb.open` lets SysInfo's model number win over the USB-detected device, so
 * a classic whose SysInfo says `MA002` resolves to a generation that needs no
 * checksum. The detector then skipped the SysInfo rewrite and every sync wrote
 * an unsigned database the firmware rejected. The repair must key off the USB
 * product ID and overwrite the wrong model number.
 */

const { writeSysInfo, openCalls } = vi.hoisted(() => ({
  writeSysInfo: vi.fn(async () => ""),
  openCalls: { count: 0 },
}));

vi.mock("itunesdb-ts", () => ({
  Itdb: {
    open: async () => {
      openCalls.count += 1;
      // First open reads the stale SysInfo (MA002 -> PHOTO); the reopen after
      // the repair sees the corrected model number.
      const repaired = openCalls.count > 1;
      return {
        resolvedDevice: repaired
          ? {
              generation: "CLASSIC_1",
              modelNumber: "MB029",
              firewireGuid: "000A27001621FEB5",
            }
          : {
              generation: "PHOTO",
              modelNumber: "MA002",
              firewireGuid: "000A27001621FEB5",
            },
        tracks: [],
        playlists: [],
        artwork: { getImages: () => [] },
        [Symbol.dispose]() {},
      };
    },
  },
  createBrowserFs: () => ({}),
  detectDevice: () => ({
    name: "iPod classic (1st generation)",
    generation: "CLASSIC_1",
    modelNumber: "MB029",
  }),
  checksumTypeForGeneration: (generation: string) =>
    generation === "CLASSIC_1" ? "hash58" : "none",
  writeSysInfo,
}));

const { IpodDetector } = await import("./IpodDetector");

function fakeRoot() {
  return {
    name: "IPOD",
    requestPermission: async () => "granted",
  } as unknown as FileSystemDirectoryHandle;
}

describe("IpodDetector SysInfo repair", () => {
  it("rewrites a SysInfo model number that disagrees with the USB device", async () => {
    await new IpodDetector().detect(fakeRoot(), {
      productId: 0x1261,
      serialNumber: "000A27001621FEB5",
    } as never);

    expect(writeSysInfo).toHaveBeenCalledWith(
      expect.anything(),
      "000A27001621FEB5",
      "MB029"
    );
  });
});
