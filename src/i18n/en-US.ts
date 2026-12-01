import { about } from "./en-US/about";
import { app } from "./en-US/app";
import { common } from "./en-US/common";
import { layout } from "./en-US/layout";
import { library } from "./en-US/library";
import { metadata } from "./en-US/metadata";
import { navigation } from "./en-US/navigation";
import { notification } from "./en-US/notification";
import { oauth } from "./en-US/oauth";
import { MODULE_EN_US_TEXT } from "./moduleResources";
import { playback } from "./en-US/playback";
import { playlist } from "./en-US/playlist";
import { search } from "./en-US/search";
import { settings } from "./en-US/settings";
import { source } from "./en-US/source";
import { sync } from "./en-US/sync";
import type { DefaultLanguagePack } from "./types";

/**
 * English (US) language pack.
 *
 * Text lives one file per namespace under `en-US/`, so adding a string to a
 * feature touches that feature's file instead of one long pack. Keys appear in
 * registry order so a diff against `resources/` reads straight down.
 * `satisfies DefaultLanguagePack` makes a missing or unknown key a compile
 * error; the values are the strings the UI showed before resources existed, so
 * migrating a component changes no visible text.
 *
 * @example
 * ```ts
 * enUS.resources["playback.playPause"]; // "Play"
 * ```
 */
export const enUS = {
  language: "en-US",
  nativeName: "English (US)",
  resources: {
    ...about,
    ...app,
    ...common,
    ...playback,
    ...library,
    ...playlist,
    ...sync,
    ...MODULE_EN_US_TEXT,
    ...metadata,
    ...settings,
    ...navigation,
    ...layout,
    ...search,
    ...source,
    ...notification,
    ...oauth,
  },
} as const satisfies DefaultLanguagePack;
