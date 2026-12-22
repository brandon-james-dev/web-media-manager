import { useState, type ReactNode } from "react";
import {
  LibrarySidebar,
  SidebarPlaylistTracks,
  type SidebarView,
} from "@/components/library-sidebar";
import { Playlists, Sync } from "@/pages";

/** What a view needs from the sidebar shell to render itself. */
type ViewProps = {
  /** The playlist opened inside the sidebar, if any. */
  openPlaylistId?: string;
  onOpenPlaylist: (playlistId: string) => void;
  onBack: () => void;
};

/**
 * One entry per {@link SidebarView}. Adding a view means adding a key here and
 * to `SidebarView`; the shell below never changes.
 */
const VIEWS: Record<SidebarView, (props: ViewProps) => ReactNode> = {
  playlists: ({ openPlaylistId, onOpenPlaylist, onBack }) =>
    openPlaylistId ? (
      <SidebarPlaylistTracks playlistId={openPlaylistId} onBack={onBack} />
    ) : (
      <Playlists compact onOpenPlaylist={onOpenPlaylist} />
    ),
  sync: () => <Sync compact />,
};

/**
 * The right sidebar's content: the playlists or sync page in its compact form.
 *
 * Lives in `layout/` so `components/library-sidebar` stays free of page
 * imports while the sidebar and the full page still share one compact view.
 * Which view renders comes from {@link VIEWS}, not from a branch here.
 *
 * @example
 * ```tsx
 * <SidebarContent view="sync" onClose={() => setSidebarOpen(false)} />
 * ```
 */
export function SidebarContent({
  view,
  onClose,
}: {
  view: SidebarView;
  onClose: () => void;
}) {
  const [openPlaylistId, setOpenPlaylistId] = useState<string>();

  return (
    <LibrarySidebar view={view} onClose={onClose}>
      {VIEWS[view]({
        openPlaylistId,
        onOpenPlaylist: setOpenPlaylistId,
        onBack: () => setOpenPlaylistId(undefined),
      })}
    </LibrarySidebar>
  );
}
