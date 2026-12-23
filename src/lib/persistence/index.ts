import type { DataChangedCallback, IRepository } from "@/kernel";
import { MemoryStore } from "./MemoryStore";
import { addPersistedStoreDirectory } from "./addPersistedStoreDirectory";
import { initMetadataStore } from "./initMetadataStore";
import { clearDb } from "./clearDb";
import { CombinedMetadataStore } from "./browser/CombinedMetadataStore";
import { getWmmMusicDb } from "./dexie/WmmMusicDb";

export {
  type IRepository,
  type DataChangedCallback,
  MemoryStore,
  addPersistedStoreDirectory,
  initMetadataStore,
  clearDb,
  CombinedMetadataStore,
  getWmmMusicDb,
};
export { createListenerSet, type ListenerSet } from "./listenerSet";
