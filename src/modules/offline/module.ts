import { defineModule } from "@/modules/defineModule";
import { fromCheckpoint } from "@/core/jobs";
import { setSongBytesResolverProvider } from "@/core/ports";
import { resolveCachedSongBytes } from "./core";
import { listOfflineSongIds, onOfflineAudioChanged } from "./lib/offlineAudioStore";
import { runOfflineDownload } from "./workers/runOfflineDownload";
import { setOfflineSongIdSource } from "@/core/offline";

/**
 * Offline audio: the IndexedDB audio cache, the download job, the offline
 * predicates and the offline UI.
 *
 * Registering the module binds the cached-id source behind
 * `core/offline`'s snapshot, so a sort selector in core reads offline
 * availability without core importing this module, and contributes the
 * download worker strategy.
 *
 * @example
 * ```ts
 * registerAppModules(); // registers the offline module
 * ```
 */
export const offlineModule = defineModule({
  id: "offline",
  folders: ["components", "core", "hooks", "lib", "workers"],
  workers: {
    "Offline Download": { run: runOfflineDownload, resume: fromCheckpoint },
  },
  register: () => {
    setOfflineSongIdSource(listOfflineSongIds, onOfflineAudioChanged);
    setSongBytesResolverProvider(() => resolveCachedSongBytes);
  },
});
