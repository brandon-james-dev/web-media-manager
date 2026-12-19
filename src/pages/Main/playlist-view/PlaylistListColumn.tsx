import { Check, Pen, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { isPlaylistReadOnly } from "@/core/playlists";
import type { MusicSource, Playlist } from "@/models";
import { cn } from "cn";
import { useTranslation } from "@/i18n";

/**
 * The full view's left column: every playlist, the selected one highlighted,
 * with the new-playlist button and the compact edit toggle in the header.
 */
export function PlaylistListColumn({
  playlists,
  sources,
  selectedId,
  editMode,
  isCompact,
  compactEditing,
  onSelect,
  onDeleteRequest,
  onNew,
  onToggleEdit,
}: {
  playlists: readonly Playlist[];
  sources: MusicSource[];
  selectedId: string | undefined;
  editMode: boolean;
  isCompact: boolean;
  compactEditing: boolean;
  onSelect: (playlist: Playlist) => void;
  onDeleteRequest: (playlistId: string) => void;
  onNew: () => void;
  onToggleEdit: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <div className="px-3 py-2 border-b">
        <div className="flex flex-row items-center gap-2">
          <div className="flex-1">
            <div className="font-bold">{t("navigation.playlists")}</div>
            <div className="text-xs text-muted-foreground">
              {t("playlist.count", [playlists.length])}
            </div>
          </div>
          {isCompact && (
            <Button
              size="icon"
              variant={compactEditing ? "default" : "ghost"}
              className="shrink-0"
              title={compactEditing ? t("common.done") : t("common.edit")}
              aria-label={compactEditing ? t("common.done") : t("common.edit")}
              aria-pressed={compactEditing}
              onClick={onToggleEdit}
            >
              {compactEditing ? <Check /> : <Pen />}
            </Button>
          )}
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
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="py-1">
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              className={cn(
                "flex w-full items-center gap-1 rounded-md py-1.5 pr-1 pl-2.5 transition-colors",
                playlist.id === selectedId
                  ? "bg-accent/50 text-accent-foreground"
                  : ""
              )}
            >
              <button
                onClick={() => onSelect(playlist)}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate">{playlist.name}</span>
                <span
                  className={cn(
                    "block truncate text-xs text-muted-foreground",
                    playlist.id === selectedId ? "text-accent-foreground" : ""
                  )}
                >
                  {t("library.songCount", [playlist.songs.length])}
                </span>
              </button>
              <Button
                size="icon"
                variant="ghost"
                className="shrink-0 dark:hover:bg-destructive hover:bg-destructive"
                title={t("playlist.deleteNamed", [playlist.name])}
                hidden={
                  !editMode ||
                  playlist.isFavorites ||
                  isPlaylistReadOnly(playlist, sources)
                }
                onClick={() => onDeleteRequest(playlist.id)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}

          {playlists.length === 0 && (
            <div className="px-3 py-6 text-center text-sm text-muted-foreground">
              {t("playlist.none")}
            </div>
          )}
        </div>
      </ScrollArea>
    </>
  );
}
