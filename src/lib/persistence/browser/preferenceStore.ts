import type { PreferenceStore } from "@/core/ports";
import {
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
} from "./safeStorage";

/**
 * The preference port over `localStorage`, behind the Safari-safe guard.
 *
 * Safari in private mode throws on any `localStorage` access, so every call
 * goes through the guard: a refused read behaves as "nothing stored" and a
 * refused write leaves the value unpersisted rather than crashing the render.
 */
export const browserPreferenceStore: PreferenceStore = {
  get: (key) => safeStorageGet(key),
  set: (key, value) => safeStorageSet(key, value),
  remove: (key) => safeStorageRemove(key),
};
