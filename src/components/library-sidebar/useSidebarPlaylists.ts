import { favoritesThenName, usePlaylistList } from "@/hooks/usePlaylistList";
import type { Playlist } from "@/models";

/**
 * The playlist list for the sidebar.
 *
 * Stays in step with edits made anywhere else through the store's own pushes,
 * and with a bulk import, which writes from a worker and so publishes
 * `wmm.playlists.imported` instead of reaching this thread's listeners.
 */
export function useSidebarPlaylists(): Playlist[] {
  return usePlaylistList({
    sort: favoritesThenName,
    reloadOn: ["wmm.playlists.imported"],
  });
}
