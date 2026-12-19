/** The tabs that have a path of their own; songs is the fallback. */
export const PATH_TABS = ["playlists", "albums", "artists"] as const;

export function tabFromPathname(pathname: string) {
  return PATH_TABS.find((tab) => pathname.includes(tab)) ?? "songs";
}

export function modeFromParam(mode: string | undefined) {
  return mode === "edit" ? "edit" : "playback";
}

/** The `:mode` segment of a tab path, e.g. `/songs/edit` -> "edit". */
export function modeFromPath(pathname: string) {
  return pathname.split("/").filter(Boolean)[1];
}
