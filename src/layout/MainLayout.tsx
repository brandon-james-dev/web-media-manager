import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useLocation } from "react-router";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  parseSidebarDropId,
  songIdsFromDrag,
  type SidebarView,
} from "@/components/library-sidebar";
import { SidebarContent } from "./SidebarContent";
import { addSongsToPlaylist } from "@/core/playlists";
import { wmmBus } from "@/events";
import { useSongs } from "@/hooks";
import { useSync } from "@/modules/sync";
import { normalizeText, songSearchText } from "@/kernel";
import type { Song } from "@/models";
import { PlayerControls } from "@/components/player-controls";
import { cn } from "cn";
import { BottomChrome } from "./BottomChrome";
import { DesktopHeader } from "./DesktopHeader";
import { PageHost } from "./PageHost";
import { SidebarDndArea } from "./SidebarDndArea";
import { removeFromPlaylist } from "./drag";
import { modeFromParam, modeFromPath, tabFromPathname } from "./routing";
import { useChromeOffset } from "./useChromeOffset";
import { useLayoutMode } from "./useLayoutMode";
import { useSourceCount } from "./useSourceCount";
import type { MainContext, MainSort } from "./types";

/**
 * How long the search box waits after the last keystroke before the filter
 * reaches the song query. The field itself updates on every keystroke; only
 * the library-wide filter and sort wait, so typing stays responsive while a
 * burst of characters costs one pass instead of one per character.
 */
const SEARCH_DEBOUNCE_MS = 180;

/**
 * The shell every library page renders inside: header, sidebar, drag context
 * and bottom chrome.
 *
 * The device shape comes from {@link useLayoutMode}; the chrome itself lives in
 * the sibling files of `layout/`, so this file only holds the state the pieces
 * share.
 */
function MainLayout() {
  //#region State
  const { pathname } = useLocation();
  const layout = useLayoutMode();
  const { isCompact, isTv } = layout;

  const isSyncPage = pathname.startsWith("/sync");
  const isPlaylistsPage = pathname.includes("playlists");
  // Search filters the library, which is not what these pages show.
  const searchDisabled = isSyncPage || isPlaylistsPage;

  // Queue length shown as a badge on the Sync nav pill until it is synced.
  const { queuedSongs } = useSync();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // What the sidebar shows. The nav buttons switch this instead of routing,
  // so the library page in the main area stays put.
  const [sidebarView, setSidebarView] = useState<SidebarView>("playlists");

  // A view already open full screen must not also appear in the sidebar: the
  // same list twice, the narrower copy duplicating the page beside it.
  const sidebarBlocked =
    (isPlaylistsPage && sidebarView === "playlists") ||
    (isSyncPage && sidebarView === "sync");
  const sidebarVisible = sidebarOpen && !sidebarBlocked;

  /**
   * Stable across renders: the outlet context is a dependency of every page
   * below this layout, so a fresh object here re-renders the whole library —
   * including a song table of thousands of rows — on any unrelated state
   * change such as opening the sidebar.
   */
  const handleSidebarDrop = useCallback((event: DragEndEvent): void => {
    const data = event.active.data.current;
    const songIds = songIdsFromDrag(data);
    const target = parseSidebarDropId(event.over?.id);
    const fromPlaylistId =
      typeof data?.fromPlaylistId === "string" ? data.fromPlaylistId : null;

    if (songIds.length === 0) {
      return;
    }

    // Dropped outside every target while dragging out of a playlist: that is
    // the "take it out" gesture, so the tracks leave the playlist.
    if (target === null) {
      if (fromPlaylistId !== null) {
        void removeFromPlaylist(fromPlaylistId, songIds);
      }
      return;
    }

    if (target.kind === "remove") {
      void removeFromPlaylist(target.playlistId, songIds);
      return;
    }

    if (target.kind === "playlist") {
      void addSongsToPlaylist(target.playlistId, songIds).catch((error) => {
        console.warn("Could not add the tracks to the playlist", error);
      });
      return;
    }

    wmmBus.invoke("wmm.sync.queueSongs", { songIds });
  }, []);

  const activeTab = isSyncPage ? "sync" : tabFromPathname(pathname);
  // `useParams()` here only sees this layout route's params, never the child
  // route's `:mode`, so the mode is read from the pathname instead — otherwise
  // `activeMode` is permanently "playback" and the Edit toggle cannot switch.
  const activeMode = isSyncPage ? undefined : modeFromParam(modeFromPath(pathname));

  const routeMode = activeMode ?? "playback";

  /** Tracks can only be dragged while there is somewhere to drop them. */
  const dragEnabled = sidebarVisible && activeMode !== "edit";

  const {
    setQuery,
    query,
    total,
    filteredTotal,
    showHidden,
    setShowHidden,
    hiddenCount,
  } = useSongs();

  const sourceCount = useSourceCount(total);
  const hasSources = (sourceCount ?? 0) > 0;

  const [sort, setSort] = useState<MainSort>();

  const [queryText, setQueryText] = useState<string>("");
  // Source filter shared by the Songs, Albums and Artists pages. Empty means
  // "every source"; the chips live in each page's own filter bar.
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  // Mobile: the search field lives above the bottom nav and is toggled by a
  // Search tab there, instead of always occupying header width.
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState<boolean>(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  // Pending trailing timer for the debounced filter, so a keystroke can cancel
  // the one before it and unmount can drop the last.
  const filterTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (filterTimer.current !== null) clearTimeout(filterTimer.current);
    };
  }, []);

  // Opening the field should drop the keyboard straight away; closing it
  // blurs. Clearing the query happens in the toggle handler (the event that
  // caused it) so no setState runs synchronously inside this effect.
  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchRef.current?.focus();
    } else {
      mobileSearchRef.current?.blur();
    }
  }, [isMobileSearchOpen]);
  //#endregion

  //#region Interactivity Handlers
  function toggleMobileSearch(): void {
    if (isMobileSearchOpen) {
      setIsMobileSearchOpen(false);
      // A hidden search box must not keep narrowing the results, so the clear
      // is applied at once rather than waiting out the debounce.
      setQueryText("");
      applyFilterText("");
    } else {
      setIsMobileSearchOpen(true);
    }
  }

  /**
   * Puts the search text into the song query. The needle is folded once here
   * rather than once per row, and the rest of the query is kept from `prev` so
   * a page's own sort survives.
   */
  function applyFilterText(text: string): void {
    const needle = normalizeText(text);

    setQuery((prev) => ({
      ...prev,
      filter:
        needle === ""
          ? undefined
          : (song: Song) => songSearchText(song).includes(needle),
    }));
  }

  function handleFilterTextChange(
    evt: ChangeEvent<HTMLInputElement, HTMLInputElement>
  ): void {
    const text = evt.target.value;
    setQueryText(text);

    if (filterTimer.current !== null) clearTimeout(filterTimer.current);

    // Clearing is immediate: there is nothing to coalesce, and the list should
    // come back the moment the field is empty.
    if (text === "") {
      filterTimer.current = null;
      applyFilterText("");
      return;
    }

    filterTimer.current = window.setTimeout(() => {
      filterTimer.current = null;
      applyFilterText(text);
    }, SEARCH_DEBOUNCE_MS);
  }
  //#endregion

  // The compact bottom navigation replaces the header tabs on phones and
  // tablets. Sync is desktop-first and stays reachable by URL.
  const showBottomNav = isCompact && hasSources && (total ?? 0) > 0 && !isSyncPage;

  // The album drawer portals to <body>, so it cannot read this subtree's
  // layout. Publish the bottom chrome's measured height as a root variable
  // instead of hardcoding an offset per breakpoint.
  const chromeRef = useRef<HTMLDivElement>(null);
  useChromeOffset(chromeRef, showBottomNav);

  // Anchor for the source-filter popup: the search field, so the popup opens
  // centred on it. Held in state (via a callback ref) rather than read from a
  // ref during render.
  const [searchAnchor, setSearchAnchor] = useState<HTMLDivElement | null>(null);

  const outletContext: MainContext = useMemo(
    () => ({
      queryText,
      activeMode,
      selectedSourceIds,
      setSelectedSourceIds,
      sort,
      setSort,
      onTrackDrop: handleSidebarDrop,
    }),
    [
      queryText,
      activeMode,
      selectedSourceIds,
      setSelectedSourceIds,
      sort,
      setSort,
      handleSidebarDrop,
    ]
  );

  /**
   * The page element is memoized so a sidebar toggle cannot re-render it.
   * `Outlet` re-renders with this layout, and with it the whole route subtree —
   * a song table of thousands of rows costs seconds per toggle. Holding the
   * element lets React bail out on the identical reference instead.
   */
  const page = useMemo(() => <PageHost context={outletContext} />, [outletContext]);

  const search = {
    queryText,
    onFilterTextChange: handleFilterTextChange,
    filteredTotal,
    // Derived, not stored: a result count only means something while a filter
    // narrows the list. Comparing `filteredTotal` to `total` was wrong because
    // hidden-song exclusion changes that count too, so the count showed with
    // no filter active.
    hasActiveFilter: query.filter !== undefined,
    selectedSourceIds,
    setSelectedSourceIds,
    showHidden,
    setShowHidden,
    hiddenCount,
    anchor: searchAnchor,
    setAnchor: setSearchAnchor,
  };

  const sidebar = {
    open: sidebarOpen,
    visible: sidebarVisible,
    blocked: sidebarBlocked,
    setOpen: setSidebarOpen,
    setView: setSidebarView,
  };

  return (
    <div className="flex flex-col h-full select-none">
      <DesktopHeader
        layout={layout}
        activeTab={activeTab}
        routeMode={routeMode}
        activeMode={activeMode}
        isSyncPage={isSyncPage}
        isPlaylistsPage={isPlaylistsPage}
        searchDisabled={searchDisabled}
        hasSources={hasSources}
        total={total}
        queuedSongs={queuedSongs.length}
        search={search}
        sidebar={sidebar}
      />

      <SidebarDndArea onSidebarDrop={handleSidebarDrop} enabled={dragEnabled}>
        <div
          className="relative flex min-h-0 flex-1 overflow-hidden"
          data-drag-enabled={dragEnabled ? "true" : undefined}
        >
          <div className="min-w-0 flex-1 overflow-hidden">{page}</div>

          {sidebarVisible && (
            // Narrow and overlaid on small screens so the track list stays
            // visible beside it and remains draggable; a fixed column from md.
            <div
              className={cn(
                "absolute inset-y-0 right-0 z-raised w-56 border-l shadow-lg",
                "md:static md:w-96 md:shadow-none"
              )}
            >
              <SidebarContent
                view={sidebarView}
                onClose={() => setSidebarOpen(false)}
              />
            </div>
          )}
        </div>
      </SidebarDndArea>

      <BottomChrome
        layout={layout}
        showBottomNav={showBottomNav}
        activeTab={activeTab}
        routeMode={routeMode}
        activeMode={activeMode}
        isSyncPage={isSyncPage}
        hasSources={hasSources}
        total={total}
        searchDisabled={searchDisabled}
        search={search}
        mobileSearchOpen={isMobileSearchOpen}
        onToggleMobileSearch={toggleMobileSearch}
        mobileSearchRef={mobileSearchRef}
        chromeRef={chromeRef}
      />

      {isTv && <PlayerControls hideBar />}
    </div>
  );
}

export { type MainContext, MainLayout };
