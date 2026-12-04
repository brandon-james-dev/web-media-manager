export async function getDirectorySize(
  directory: FileSystemDirectoryHandle
): Promise<number> {
  let size = 0;

  for await (const entry of directory.values()) {
    // A mounted player carries entries the browser cannot stat: macOS keeps
    // `.Trashes`, `.Spotlight-V100` and `.fseventsd` locked, and `getFile()`
    // rejects those with `NoModificationAllowedError`. One unreadable entry
    // used to abort the whole walk, so the device reported no used space at
    // all. Skip it and keep measuring the rest.
    try {
      if (entry.kind === "file") {
        const file = await entry.getFile();

        size += file.size;
      } else {
        size += await getDirectorySize(entry);
      }
    } catch {
      continue;
    }
  }

  return size;
}
