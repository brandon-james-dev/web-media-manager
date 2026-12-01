import type { IJobStateStore } from "@/modules/persistence/lib/IJobStateStore";
import { DexieJobStateStore } from "@/modules/persistence/lib/dexie/DexieJobStateStore";

export type { IJobStateStore };

let store: IJobStateStore | null = null;

export function getJobStateStore(): IJobStateStore {
  return (store ??= new DexieJobStateStore());
}

export function setJobStateStore(next: IJobStateStore): void {
  store = next;
}
