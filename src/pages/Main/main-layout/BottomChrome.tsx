import type { RefObject } from "react";
import { NavLink } from "react-router";
import {
  DiscAlbum,
  ListMusic,
  MicVocal,
  Music,
  Search,
} from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { SourceFilter } from "@/components/source-filter";
import { Editor } from "@/components/editor";
import { PlayerControls } from "@/components/player-controls";
import { useTranslation } from "@/i18n";
import { cn } from "cn";
import type { LayoutMode } from "./useLayoutMode";
import type { HeaderSearchProps } from "./DesktopHeader";

/** The tabs the compact bottom bar offers, in order. */
const BOTTOM_NAV_ITEMS = [
  { tab: "songs", labelKey: "navigation.songs", icon: Music },
  { tab: "albums", labelKey: "navigation.albums", icon: DiscAlbum },
  { tab: "artists", labelKey: "navigation.artists", icon: MicVocal },
  { tab: "playlists", labelKey: "navigation.playlists", icon: ListMusic },
] as const;

export interface BottomChromeProps {
  layout: LayoutMode;
  /** The compact bottom nav replaces the header tabs on phones and tablets. */
  showBottomNav: boolean;
  activeTab: string;
  routeMode: string;
  activeMode: "edit" | "playback" | undefined;
  isSyncPage: boolean;
  hasSources: boolean;
  total: number | undefined;
  searchDisabled: boolean;
  search: HeaderSearchProps;
  mobileSearchOpen: boolean;
  onToggleMobileSearch: () => void;
  mobileSearchRef: RefObject<HTMLInputElement | null>;
  chromeRef: RefObject<HTMLDivElement | null>;
}

/**
 * The bottom chrome: the mobile search popup, the player or editor, and the
 * compact bottom nav.
 *
 * Renders nothing on a TV. On a tablet with the bottom nav showing, the player
 * and the nav sit side by side; on a phone they stack.
 */
export function BottomChrome({
  layout,
  showBottomNav,
  activeTab,
  routeMode,
  activeMode,
  isSyncPage,
  hasSources,
  total,
  searchDisabled,
  search,
  mobileSearchOpen,
  onToggleMobileSearch,
  mobileSearchRef,
  chromeRef,
}: BottomChromeProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet, isTv, isCompact } = layout;

  if (isTv) return null;

  // The player and editor are rendered only while they are visible. Keeping
  // them mounted under `hidden` (display:none) meant the sliders inside were
  // measured at zero width on first paint, and Base UI's edge-aligned thumb
  // stayed at `visibility: hidden` for the rest of the session. Dev hid the
  // bug because StrictMode remounts the tree once the sources have loaded.
  const chromeHidden = isSyncPage || !hasSources || (total ?? 0) === 0;

  return (
    <div
      ref={chromeRef}
      className={cn(
        "relative w-full shrink-0 px-2 pb-2",
        isCompact && "mx-auto max-w-3xl",
        isTablet && showBottomNav && "flex items-stretch gap-2"
      )}
    >
      {mobileSearchOpen && (
        <div className="absolute bottom-full left-0 right-0 z-chrome-row mb-2 overflow-hidden rounded-xl border shadow-lg bg-secondary supports-backdrop-filter:bg-secondary/60 supports-backdrop-filter:backdrop-blur-lg">
          <InputGroup className="h-14 border-0">
            <InputGroupInput
              ref={mobileSearchRef}
              placeholder={t("search.placeholder")}
              value={search.queryText}
              onChange={search.onFilterTextChange}
              enterKeyHint="search"
              inputMode="search"
              disabled={searchDisabled}
            />
            <InputGroupAddon className="p-4">
              <Search />
            </InputGroupAddon>
            {search.filteredTotal != total && (
              <InputGroupAddon className="p-4" align="inline-end">
                {t("search.resultCount", [search.filteredTotal ?? 0])}
              </InputGroupAddon>
            )}
            <InputGroupAddon className="p-4" align="inline-end">
              <SourceFilter
                selected={search.selectedSourceIds}
                onSelectedChange={search.setSelectedSourceIds}
                showHidden={search.showHidden}
                onShowHiddenChange={search.setShowHidden}
                hiddenCount={search.hiddenCount}
              />
            </InputGroupAddon>
          </InputGroup>
        </div>
      )}

      {!chromeHidden && (
        <div
          className={cn(
            "w-full min-w-0 shrink-0 overflow-hidden rounded-xl shadow-lg",
            isTablet && showBottomNav && "order-2 min-w-0 flex-1",
            isCompact &&
              activeMode === "playback" &&
              "relative z-chrome-row overflow-visible"
          )}
        >
          {activeMode === "edit" && (
            <Editor
              mode={activeTab as "songs" | "albums" | "artists" | "playlists"}
            />
          )}

          {activeMode === "playback" && <PlayerControls />}
        </div>
      )}

      {showBottomNav && (
        <nav
          className={cn(
            "relative z-chrome-row w-full min-w-0 shrink-0 rounded-xl border shadow-lg bg-secondary supports-backdrop-filter:bg-secondary/60 supports-backdrop-filter:backdrop-blur-lg",
            isTablet && showBottomNav && "order-1 min-w-0 flex-1"
          )}
        >
          <div className="flex h-full items-stretch justify-center">
            {BOTTOM_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.tab;
              return (
                <NavLink
                  key={item.tab}
                  to={`${item.tab}/${routeMode}`}
                  draggable={false}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-full flex-col items-center justify-center gap-1 py-2 text-xs transition-colors",
                    isMobile ? "flex-1" : "px-3",
                    isActive
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{t(item.labelKey)}</span>
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={onToggleMobileSearch}
              disabled={searchDisabled}
              aria-expanded={mobileSearchOpen}
              aria-current={mobileSearchOpen ? "page" : undefined}
              className={cn(
                "flex h-full cursor-default flex-col items-center justify-center gap-1 py-2 text-xs transition-colors disabled:pointer-events-none disabled:opacity-50",
                isMobile ? "flex-1" : "px-3",
                mobileSearchOpen
                  ? "text-foreground font-medium"
                  : "text-muted-foreground"
              )}
            >
              <Search className="h-5 w-5" />
              <span>{t("search.label")}</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
