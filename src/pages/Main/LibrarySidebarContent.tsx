import { useState } from "react";
import {
  LibrarySidebar,
  SidebarPlaylistTracks,
  type SidebarView,
} from "@/components/library-sidebar";
import { Playlists } from "./Playlists";
import { Sync } from "./Sync";

/**
 * The right sidebar's content: the playlists or sync page in its compact form.
 *
 * Lives in `pages/Main` so `components/library-sidebar` stays free of
 * `pages/Main` imports while the sidebar and the full page still share one
 * compact view.
 *
 * @example
 * ```tsx
 * <LibrarySidebarContent view="sync" onClose={() => setSidebarOpen(false)} />
 * ```
 */
export function LibrarySidebarContent({
  view,
  onClose,
}: {
  view: SidebarView;
  onClose: () => void;
}) {
  const [openPlaylistId, setOpenPlaylistId] = useState<string>();

  return (
    <LibrarySidebar view={view} onClose={onClose}>
      {view === "playlists" ? (
        openPlaylistId ? (
          <SidebarPlaylistTracks
            playlistId={openPlaylistId}
            onBack={() => setOpenPlaylistId(undefined)}
          />
        ) : (
          <Playlists compact onOpenPlaylist={setOpenPlaylistId} />
        )
      ) : (
        <Sync compact />
      )}
    </LibrarySidebar>
  );
}
