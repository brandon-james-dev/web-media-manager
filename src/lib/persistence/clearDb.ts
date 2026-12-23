import { getStore } from "@/core/ports";

/**
 * Clear the whole catalog through the store port.
 *
 * Goes through `getStore()` rather than the concrete browser store, so a
 * desktop or server binding clears its own storage without this file changing.
 */
export async function clearDb(): Promise<void> {
  await getStore().clearStore();
}
