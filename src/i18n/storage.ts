/**
 * Persistence for the language choice.
 *
 * A thin adapter over the preference port, so a browser that refuses storage
 * still renders: the choice simply does not survive the session.
 */

import { getPreferenceStore } from "@/core/ports";
import type { LanguagePreference, LanguagePreferenceStore } from "./types";

export const LANGUAGE_STORAGE_KEY = "wmm.language";

export const localStorageLanguageStore: LanguagePreferenceStore = {
  load: () => getPreferenceStore().get(LANGUAGE_STORAGE_KEY),
  save: (preference: LanguagePreference) => {
    getPreferenceStore().set(LANGUAGE_STORAGE_KEY, preference);
  },
};
