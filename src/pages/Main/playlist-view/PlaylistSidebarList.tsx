import type { ReactNode } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  SidebarDropRow,
  sidebarPlaylistDropId,
} from "@/components/library-sidebar";
import { isPlaylistReadOnly } from "@/core/playlists";
import { FAVORITES_PLAYLIST_ID } from "@/models";
import type { MusicSource, Playlist } from "@/models";
import { useTranslation } from "@/i18n";

/**
 * The sidebar's playlist list: a filter field, a new-playlist button, and one
 * drop target per playlist. The detail pane and the page header belong to the
 * full view.
 */
export function PlaylistSidebarList({
  playlists,
  sources,
  editMode,
  filter,
  onFilterChange,
  onNew,
  onOpen,
  onDeleteRequest,
  children,
}: {
  playlists: readonly Playlist[];
  sources: MusicSource[];
  editMode: boolean;
  filter: string;
  onFilterChange: (value: string) => void;
  onNew: () => void;
  onOpen: (playlistId: string) => void;
  onDeleteRequest: (playlistId: string) => void;
  /** Dialogs the list owns, rendered after it so they sit outside the scroll. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const needle = filter.trim().toLowerCase();
  const visiblePlaylists =
    needle === ""
      ? playlists
      : playlists.filter((playlist) =>
          playlist.name.toLowerCase().includes(needle)
        );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        <Input
          value={filter}
          onChange={(event) => onFilterChange(event.target.value)}
          placeholder={t("playlist.filter")}
          aria-label={t("playlist.filter")}
          className="h-7 min-w-0 flex-1 text-xs"
        />
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          title={t("playlist.new")}
          aria-label={t("playlist.new")}
          onClick={onNew}
        >
          <Plus />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="py-1">
          {visiblePlaylists.map((playlist) => {
            const readOnly = isPlaylistReadOnly(playlist, sources);
            const sourceName = sources.find(
              (source) => source.id === playlist.sourceId
            )?.name;

            return (
              <SidebarDropRow
                key={playlist.id}
                id={sidebarPlaylistDropId(playlist.id)}
                disabled={readOnly}
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left"
                  onClick={() => onOpen(playlist.id)}
                >
                  {playlist.name}
                </button>
                {readOnly && (
                  <span
                    className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"
                    title={t("playlist.readOnlyFrom", [
                      sourceName ?? t("playlist.unknownSource"),
                    ])}
                  >
                    <Lock className="size-3 shrink-0" aria-hidden="true" />
                    <span className="max-w-20 truncate">
                      {sourceName ?? t("playlist.readOnly")}
                    </span>
                  </span>
                )}
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {playlist.songs.length}
                </span>
                {!readOnly &&
                  editMode &&
                  playlist.id !== FAVORITES_PLAYLIST_ID && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-5 shrink-0"
                    title={t("playlist.delete")}
                    aria-label={t("playlist.deleteNamed", [playlist.name])}
                    onClick={() => onDeleteRequest(playlist.id)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </SidebarDropRow>
            );
          })}

          {visiblePlaylists.length === 0 && (
            <div className="px-2 py-2 text-xs text-muted-foreground">
              {filter.trim() === ""
                ? t("playlist.none")
                : t("playlist.noMatches")}
            </div>
          )}
        </div>
      </ScrollArea>

      {children}
    </div>
  );
}
