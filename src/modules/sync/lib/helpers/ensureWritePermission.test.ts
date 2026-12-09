import { describe, expect, it, vi } from "vite-plus/test";
import { ensureWritePermission } from "./ensureWritePermission";

/**
 * Reproduction: a read-only handle fails at the first write.
 *
 * Reads succeed with `read` permission, so the device opens and lists its
 * tracks, then `getDirectoryHandle(name, { create: true })` throws
 * `NotAllowedError` — the reported failure. The sync must check for write
 * access before dispatching the job.
 */

function handleWith(permission: PermissionState, requested?: PermissionState) {
  const requestPermission = vi.fn(async () => requested ?? permission);
  const queryPermission = vi.fn(async () => permission);

  return {
    handle: {
      kind: "directory",
      name: "Brandon's iPod",
      queryPermission,
      requestPermission,
      async getDirectoryHandle(_name: string, opts?: { create?: boolean }) {
        if (opts?.create && permission !== "granted") {
          throw new DOMException(
            "The request is not allowed by the user agent or the platform in the current context.",
            "NotAllowedError",
          );
        }
        return { kind: "directory", name: _name };
      },
    } as unknown as FileSystemDirectoryHandle,
    requestPermission,
  };
}

describe("ensureWritePermission", () => {
  it("reports a read-only handle as not writable", async () => {
    const { handle } = handleWith("prompt", "denied");

    await expect(ensureWritePermission(handle)).resolves.toBe(false);

    // And the write it would have attempted does fail this way.
    await expect(handle.getDirectoryHandle("Music", { create: true })).rejects.toThrow(
      /not allowed/,
    );
  });

  it("asks for readwrite, not read", async () => {
    const { handle, requestPermission } = handleWith("prompt", "granted");

    await expect(ensureWritePermission(handle)).resolves.toBe(true);
    expect(requestPermission).toHaveBeenCalledWith({ mode: "readwrite" });
  });

  it("does not prompt when write access is already granted", async () => {
    const { handle, requestPermission } = handleWith("granted");

    await expect(ensureWritePermission(handle)).resolves.toBe(true);
    expect(requestPermission).not.toHaveBeenCalled();
  });
});
