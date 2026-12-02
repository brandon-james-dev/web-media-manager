import { defineModule } from "@/modules/defineModule";
import { registerBrowserLyricsSettingsStoreProvider } from "./lib/lyricsSettingsProvider";

/**
 * Lyrics: parsing, LRC timing, waveform peaks, the lyrics dialogs and the
 * provider hook.
 *
 * @example
 * ```ts
 * registerAppModules(); // registers the lyrics module
 * ```
 */
export const lyricsModule = defineModule({
  id: "lyrics",
  folders: ["components", "core", "hooks", "lib"],
  register: () => registerBrowserLyricsSettingsStoreProvider(),
});
