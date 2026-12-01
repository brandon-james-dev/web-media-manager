import { getMetadataStore } from "@/modules/persistence/lib/initMetadataStore";
import type { CombinedMetadataStore } from "@/modules/persistence/lib/browser/CombinedMetadataStore";

export async function clearDb(): Promise<void> {
  const store = getMetadataStore() as CombinedMetadataStore;
  await store.clearStore();
}
