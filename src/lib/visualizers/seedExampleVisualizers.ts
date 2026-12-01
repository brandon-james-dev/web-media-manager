import { safeStorageGet, safeStorageSet } from "@/lib/persistence/browser/safeStorage";
import { wmmBus } from "@/events";
import { getPluginManager } from "@/lib/plugins";

const SEEDED_KEY = "wmm.visualizer.exampleSeeded.aurora";
const LEGACY_SEEDED_KEY = "wmm.visualizer.exampleSeeded";
const BUILTIN_PLUGIN_ID = "aurora";
const LEGACY_PLUGIN_ID = "particles";

/**
 * Drops plugin rows for visualizers that are now built in.
 *
 * Aurora used to be seeded as a ZIP install. It ships with the app now, so a
 * stored row would only shadow the built-in with a stale copy. The row is
 * removed once; the built-in is listed by the manager regardless.
 *
 * The earlier particle example was seeded by us, never chosen by the user, so
 * it is removed here when the legacy seed flag proves we installed it.
 */
export async function ensureExampleVisualizers(): Promise<void> {
  const manager = getPluginManager();
  const installed = await manager.list();
  let changed = false;

  if (safeStorageGet(LEGACY_SEEDED_KEY)) {
    if (installed.some((plugin) => plugin.id === LEGACY_PLUGIN_ID)) {
      await manager.remove(LEGACY_PLUGIN_ID);
      changed = true;
    }
    safeStorageSet(LEGACY_SEEDED_KEY, "");
  }

  // `list()` merges the built-in over a stored row, so the stored copy is
  // invisible; deleting it keeps the table honest.
  const stored = await manager.getStored(BUILTIN_PLUGIN_ID);
  if (stored) {
    await manager.removeStored(BUILTIN_PLUGIN_ID);
    changed = true;
  }

  safeStorageSet(SEEDED_KEY, "");

  if (changed) {
    wmmBus.publish("wmm.visualizer.pluginsChanged", undefined);
  }
}
