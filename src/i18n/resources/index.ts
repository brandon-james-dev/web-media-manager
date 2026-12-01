import { aboutResources } from "./about";
import { appResources } from "./app";
import { commonResources } from "./common";
import { layoutResources } from "./layout";
import { libraryResources } from "./library";
import { metadataResources } from "./metadata";
import { navigationResources } from "./navigation";
import { notificationResources } from "./notification";
import { oauthResources } from "./oauth";
import { MODULE_RESOURCE_DESCRIPTORS } from "../moduleResources";
import { playbackResources } from "./playback";
import { playlistResources } from "./playlist";
import { searchResources } from "./search";
import { settingsResources } from "./settings";
import { sourceResources } from "./source";
import { syncResources } from "./sync";

/**
 * Every user-facing resource the application owns, assembled from one file per
 * namespace. Single source of truth: the key is the resource name, the value
 * describes it.
 *
 * A namespace lives in its own file, so adding text to a feature touches that
 * feature's file instead of one long registry. `oauth` and `tv` are reserved
 * namespaces with no keys yet.
 *
 * @example
 * ```ts
 * WMM_RESOURCES["playback.playPause"].kind; // "text"
 * ```
 */
export const WMM_RESOURCES = {
  ...aboutResources,
  ...appResources,
  ...commonResources,
  ...playbackResources,
  ...libraryResources,
  ...playlistResources,
  ...syncResources,
  ...MODULE_RESOURCE_DESCRIPTORS,
  ...metadataResources,
  ...settingsResources,
  ...navigationResources,
  ...layoutResources,
  ...searchResources,
  ...sourceResources,
  ...notificationResources,
  ...oauthResources,
};

export * from "./descriptors";
