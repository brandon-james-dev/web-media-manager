import { LibrarySidebar, type SidebarView } from "@/components/library-sidebar";
import { Playlists, Sync } from "@/pages";

/**
 * The right sidebar's content: the playlists or sync page in its compact form.
 *
 * Lives in `layout/` so `components/library-sidebar` stays free of page
 * imports while the sidebar and the full page still share one compact view.
 * Each view owns its own sub-navigation, so this only picks which one shows.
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
  return (
    <LibrarySidebar view={view} onClose={onClose}>
      {view === "playlists" ? <Playlists compact /> : <Sync compact />}
    </LibrarySidebar>
  );
}
