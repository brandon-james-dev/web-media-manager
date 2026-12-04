/**
 * Ensure the device handle is writable before a sync job is dispatched.
 *
 * A sync writes audio files and rewrites `iTunesDB`, which needs `readwrite`
 * permission. Reads succeed with `read` alone, so a handle granted only read
 * access opens the device fine and then fails at the first
 * `getDirectoryHandle(name, { create: true })` with `NotAllowedError`
 * ("The request is not allowed by the user agent or the platform in the
 * current context") — after the job has already started.
 *
 * `requestPermission` needs a user gesture, so this must run on the main
 * thread while the click that started the sync is still active. A worker
 * cannot prompt, which is why the check belongs here and not in the writer.
 */
export async function ensureWritePermission(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  const current = await handle.queryPermission?.({ mode: "readwrite" });
  if (current === "granted") return true;

  const requested = await handle.requestPermission?.({ mode: "readwrite" });
  return requested === "granted";
}
