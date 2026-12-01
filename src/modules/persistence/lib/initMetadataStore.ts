import { CombinedMetadataStore } from "./browser/CombinedMetadataStore";
import { DexieMetadataStore, getWmmMusicDb } from "./dexie";
import {
  FileSystemSourceStore,
  FileSystemMetadataStore,
} from "@/modules/persistence/lib/file";
import type { IMetadataStore } from "@/core/ports";
import { DexieSourceStore } from "./dexie/DexieSourceStore";

let metadataStore: CombinedMetadataStore | null = null;

export function initMetadataStore(): IMetadataStore {
  if (metadataStore) return metadataStore;

  const db = getWmmMusicDb();
  const dexieStore = new DexieMetadataStore(db);
  const directoryBackingStore = new DexieSourceStore(db);
  const directoryStore = new FileSystemSourceStore(directoryBackingStore);

  const fsStore = new FileSystemMetadataStore(directoryStore);
  fsStore.setBackingStore(dexieStore);

  metadataStore = new CombinedMetadataStore(fsStore, dexieStore);

  return metadataStore;
}

export function getMetadataStore(): IMetadataStore {
  return metadataStore ?? initMetadataStore();
}
