import { describe, expect, it } from "vitest";
import { getDirectorySize } from "./getDirectorySize";

/**
 * Reproduction: one locked entry blanks the whole measurement.
 *
 * A mounted player carries entries the browser cannot stat — macOS keeps
 * `.Trashes`, `.Spotlight-V100` and `.fseventsd` locked, and `getFile()`
 * rejects those with `NoModificationAllowedError`. That used to abort the
 * walk, so the device reported no used space at all.
 */

function dir(entries: unknown[]): FileSystemDirectoryHandle {
  return {
    values: async function* () {
      for (const entry of entries) yield entry;
    },
  } as unknown as FileSystemDirectoryHandle;
}

function file(size: number): unknown {
  return { kind: "file", getFile: async () => ({ size }) };
}

function locked(): unknown {
  return {
    kind: "file",
    getFile: async () => {
      throw new DOMException(
        "locked",
        "NoModificationAllowedError"
      );
    },
  };
}

describe("getDirectorySize", () => {
  it("keeps measuring past an entry it cannot stat", async () => {
    const root = dir([
      file(100),
      locked(),
      dir([file(50)]),
    ]);

    await expect(getDirectorySize(root)).resolves.toBe(150);
  });
});
