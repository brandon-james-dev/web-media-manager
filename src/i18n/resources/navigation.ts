import { text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `navigation` namespace. */
export const navigationResources = {
  "navigation.library": text("Navigates to the library."),
  "navigation.songs": text("Navigates to the song list."),
  "navigation.albums": text("Navigates to albums."),
  "navigation.artists": text("Navigates to artists."),
  "navigation.playlists": text("Navigates to playlists."),
  "navigation.nowPlaying": text("Navigates to the now playing view."),
  "navigation.sync": text("Navigates to device sync."),
  "navigation.sidebar": text("Toggles the playlists and sync sidebar."),
  "navigation.closeSidebar": text("Closes the playlists and sync sidebar."),
  "navigation.sidebarBlocked": text(
    "Tooltip shown when the sidebar view is already open full screen."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
