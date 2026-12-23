import type { OfflineAudioRecord } from "@/core/contracts";
import { getRecordStoreProvider } from "@/core/ports";

export type { OfflineAudioRecord };

/** The offline-audio table, read through the record-store port. */
function store() {
  return getRecordStoreProvider().store<OfflineAudioRecord>("offlineAudio");
}

/**
 * One cached song's audio, keyed by the app's song id.
 *
 * Stored in Dexie rather than the file system so it survives a reload and is
 * readable from a web worker: a sync job runs off the main thread, where the
 * source's credentials (localStorage-backed) are out of reach, but IndexedDB
 * is not.
 */

type OfflineChangeListener = () => void;

const listeners = new Set<OfflineChangeListener>();

/** Notify subscribers that the cache changed (add, remove, clear). */
function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Subscribe to cache changes. Returns the unsubscribe function, so a
 * component can hand it straight to `useEffect`.
 */
export function onOfflineAudioChanged(
  listener: OfflineChangeListener
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Cache one song's audio, replacing any earlier copy. */
export async function putOfflineAudio(input: {
  songId: string;
  sourceId: string;
  bytes: ArrayBuffer;
  mimeType?: string;
}): Promise<OfflineAudioRecord> {
  const record: OfflineAudioRecord = {
    songId: input.songId,
    sourceId: input.sourceId,
    bytes: input.bytes,
    size: input.bytes.byteLength,
    mimeType: input.mimeType,
    cachedAt: Date.now(),
  };

  await store().put(record);
  emitChange();

  return record;
}

/**
 * Run a cache read, treating an unavailable IndexedDB as an empty cache.
 * The cache is an optimisation: a browser without IndexedDB (or a worker
 * that cannot open it) must still play and sync from the source.
 */
async function readOr<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch (error) {
    console.warn("[offline] cache read failed:", error);
    return fallback;
  }
}

/** The cached record for a song, or undefined when it is not cached. */
export async function getOfflineAudio(
  songId: string
): Promise<OfflineAudioRecord | undefined> {
  return await readOr(async () => await store().get(songId), undefined);
}

/** A song's cached bytes, or null when it is not cached. */
export async function getOfflineAudioBytes(
  songId: string
): Promise<ArrayBuffer | null> {
  const record = await getOfflineAudio(songId);
  return record?.bytes ?? null;
}

/** Drop one song's cached audio. No-op when it was not cached. */
export async function deleteOfflineAudio(songId: string): Promise<void> {
  await store().delete(songId);
  emitChange();
}

/** Every cached song id. */
export async function listOfflineSongIds(): Promise<string[]> {
  return await readOr(async () => await store().keys(), []);
}
