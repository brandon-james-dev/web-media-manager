import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  DiscAlbum,
  ListMusic,
  MicVocal,
  MonitorSmartphone,
  Music,
  PanelRight,
  Pen,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { SourceFilter } from "@/components/source-filter";
import { isModuleEnabled } from "@/modules";
import type { SidebarView } from "@/components/library-sidebar";
import { useTranslation } from "@/i18n";
import { cn } from "cn";
import type { LayoutMode } from "./useLayoutMode";

/** The header search field and the source filter beside it. */
export interface HeaderSearchProps {
  queryText: string;
  onFilterTextChange: (
    evt: ChangeEvent<HTMLInputElement, HTMLInputElement>
  ) => void;
  filteredTotal: number | undefined;
  /** Whether a filter is narrowing the list, so the count only shows then. */
  hasActiveFilter: boolean;
  selectedSourceIds: string[];
  setSelectedSourceIds: Dispatch<SetStateAction<string[]>>;
  showHidden: boolean;
  setShowHidden: Dispatch<SetStateAction<boolean>>;
  hiddenCount: number;
  anchor: HTMLDivElement | null;
  setAnchor: (el: HTMLDivElement | null) => void;
}

/** The sidebar toggle and the two nav pills that can open it instead. */
export interface HeaderSidebarProps {
  open: boolean;
  visible: boolean;
  blocked: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  setView: Dispatch<SetStateAction<SidebarView>>;
}

export interface DesktopHeaderProps {
  layout: LayoutMode;
  activeTab: string;
  routeMode: string;
  activeMode: "edit" | "playback" | undefined;
  isSyncPage: boolean;
  isPlaylistsPage: boolean;
  searchDisabled: boolean;
  hasSources: boolean;
  total: number | undefined;
  queuedSongs: number;
  search: HeaderSearchProps;
  sidebar: HeaderSidebarProps;
}

/** The pill shared by the Playlists and Sync nav links. */
function navPillClass({ isActive }: { isActive: boolean }): string {
  return cn(
    "inline-flex items-center gap-2 p-0.75 rounded-md text-sm font-medium",
    "transition-all cursor-default",
    isActive
      ? "text-foreground shadow-sm"
      : "text-muted-foreground hover:text-foreground"
  );
}

/**
 * The desktop header: library tabs, the search field, the edit toggle, the
 * Playlists and Sync pills, and the sidebar button.
 *
 * Renders nothing on a TV, and hides itself on compact chrome and while the
 * library is empty — the bottom bars take over there.
 */
export function DesktopHeader({
  layout,
  activeTab,
  routeMode,
  activeMode,
  isSyncPage,
  isPlaylistsPage,
  searchDisabled,
  hasSources,
  total,
  queuedSongs,
  search,
  sidebar,
}: DesktopHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isCompact, isTv } = layout;

  if (isTv) return null;

  return (
    <div
      className="border-b px-4 py-2 flex gap-2 items-center justify-between"
      hidden={isCompact || !hasSources || (total ?? 0) == 0}
    >
      <div className="flex shrink-0 items-center gap-2" hidden={isCompact || isTv}>
        <Tabs value={activeTab}>
          <TabsList>
            <TabsTrigger
              value="songs"
              nativeButton={false}
              render={
                <NavLink
                  to={`songs/${routeMode}`}
                  draggable={false}
                  className="flex items-center gap-2 cursor-default"
                >
                  <Music className="h-4 w-4" />
                  {t("navigation.songs")}
                </NavLink>
              }
            />

            <TabsTrigger
              value="albums"
              nativeButton={false}
              render={
                <NavLink
                  to={`albums/${routeMode}`}
                  draggable={false}
                  className="flex items-center gap-2 cursor-default"
                >
                  <DiscAlbum className="h-4 w-4" />
                  {t("navigation.albums")}
                </NavLink>
              }
            />

            <TabsTrigger
              value="artists"
              nativeButton={false}
              render={
                <NavLink
                  to={`artists/${routeMode}`}
                  draggable={false}
                  className="flex items-center gap-2 cursor-default"
                >
                  <MicVocal className="h-4 w-4" />
                  {t("navigation.artists")}
                </NavLink>
              }
            />
          </TabsList>
        </Tabs>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-center" hidden={isCompact}>
        <InputGroup ref={search.setAnchor} className="w-full max-w-xs">
          <InputGroupInput
            placeholder={t("search.placeholder")}
            value={search.queryText}
            onChange={search.onFilterTextChange}
            disabled={searchDisabled}
          />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          {search.hasActiveFilter && (
            <InputGroupAddon align="inline-end">
              {t("search.resultCount", [search.filteredTotal ?? 0])}
            </InputGroupAddon>
          )}
          <InputGroupAddon align="inline-end">
            <SourceFilter
              selected={search.selectedSourceIds}
              onSelectedChange={search.setSelectedSourceIds}
              anchor={search.anchor}
              showHidden={search.showHidden}
              onShowHiddenChange={search.setShowHidden}
              hiddenCount={search.hiddenCount}
            />
          </InputGroupAddon>
        </InputGroup>
      </div>

      <div className="flex shrink-0 items-center gap-2" hidden={isCompact}>
        <Toggle
          variant="outline"
          className="bg-muted aria-pressed:bg-accent"
          disabled={isSyncPage}
          pressed={!isSyncPage && activeMode === "edit"}
          onPressedChange={(pressed) => {
            // Absolute, so the path resolves from the root rather than
            // relative to this layout route.
            navigate(`/${activeTab}/${pressed ? "edit" : "playback"}`);
          }}
        >
          <Pen className="h-4 w-4" />
          {t("common.edit")}
        </Toggle>

        <div className="relative rounded-lg bg-muted py-px px-2">
          <NavLink
            to={`playlists/${routeMode}`}
            draggable={false}
            onClick={(event) => {
              // Already open full screen: let the navigation happen rather
              // than putting the same list in the sidebar.
              if (!sidebar.open || isPlaylistsPage) return;
              event.preventDefault();
              sidebar.setView("playlists");
            }}
            className={navPillClass}
          >
            <ListMusic className="h-4 w-4" />
            {t("navigation.playlists")}
          </NavLink>
        </div>

        {isModuleEnabled("sync") ? (
          <div className="relative rounded-lg bg-muted py-px px-2">
            <NavLink
              to="sync"
              draggable={false}
              onClick={(event) => {
                if (!sidebar.open || isSyncPage) return;
                event.preventDefault();
                sidebar.setView("sync");
              }}
              className={navPillClass}
            >
              <MonitorSmartphone className="h-4 w-4" />
              {t("navigation.sync")}
            </NavLink>

            {queuedSongs > 0 && (
              <Badge className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 h-4.5 min-w-4.5 rounded-full px-1 text-[0.65rem] font-semibold tabular-nums">
                {queuedSongs > 99 ? "99+" : queuedSongs}
              </Badge>
            )}
          </div>
        ) : null}

        <Button
          size="icon"
          variant={sidebar.visible ? "secondary" : "ghost"}
          className="shrink-0"
          title={
            sidebar.blocked
              ? t("navigation.sidebarBlocked")
              : t("navigation.sidebar")
          }
          aria-label={t("navigation.sidebar")}
          aria-pressed={sidebar.visible}
          disabled={sidebar.blocked}
          onClick={() => sidebar.setOpen((open) => !open)}
        >
          <PanelRight />
        </Button>
      </div>
    </div>
  );
}
