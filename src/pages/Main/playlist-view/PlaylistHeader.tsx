import { Check, ChevronLeft, Pen, Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Playlist } from "@/models";
import { cn } from "cn";
import { useTranslation } from "@/i18n";

/**
 * The open playlist's header: the inline rename field in edit mode (or the
 * name and track count otherwise), plus play, shuffle and the edit toggle.
 */
export function PlaylistHeader({
  selected,
  trackCount,
  canEdit,
  editMode,
  isCompact,
  isMobile,
  selectedReadOnly,
  renameValue,
  onRenameChange,
  onCommitRename,
  onBack,
  onPlayAll,
  onShuffle,
  onToggleEdit,
}: {
  selected: Playlist;
  trackCount: number;
  canEdit: boolean;
  editMode: boolean;
  isCompact: boolean;
  isMobile: boolean;
  selectedReadOnly: boolean;
  renameValue: string;
  onRenameChange: (value: string) => void;
  onCommitRename: () => void;
  onBack: () => void;
  onPlayAll: () => void;
  onShuffle: () => void;
  onToggleEdit: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "shrink-0 flex items-center justify-between gap-3",
        isCompact ? "px-3 pt-3 pb-2" : "px-5 pt-4 pb-2"
      )}
    >
      {isMobile && (
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          aria-label={t("playlist.backToPlaylists")}
          onClick={onBack}
        >
          <ChevronLeft />
        </Button>
      )}
      {canEdit && !selected.isFavorites ? (
        // Edit mode: the title is an inline field that commits on Enter or
        // blur, so "Done" is the only button in the header.
        <form
          className="flex min-w-0 flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onCommitRename();
          }}
        >
          <Input
            value={renameValue}
            onChange={(event) => onRenameChange(event.target.value)}
            onBlur={onCommitRename}
            placeholder={t("playlist.name")}
            className={cn(
              "h-auto font-bold py-0",
              isCompact ? "text-xl md:text-xl" : "text-3xl md:text-3xl"
            )}
            aria-label={t("playlist.name")}
          />
        </form>
      ) : (
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              "truncate font-bold",
              isCompact ? "text-xl" : "text-3xl"
            )}
          >
            {selected.name}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {t("library.songCount", [trackCount])}
            {selectedReadOnly && (
              <span title={t("playlist.readOnlyManaged")}>
                {" · "}
                {t("playlist.readOnly")}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1 shrink-0">
        {trackCount > 0 && !editMode && (
          <>
            <Button
              size="icon"
              variant="ghost"
              title={t("playback.playAll")}
              onClick={onPlayAll}
            >
              <Play className="fill-current" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title={t("playback.shuffle")}
              onClick={onShuffle}
            >
              <Shuffle />
            </Button>
          </>
        )}

        {!selectedReadOnly && (
          <Button
            size="sm"
            variant={editMode ? "default" : "outline"}
            className="shrink-0"
            aria-pressed={editMode}
            onClick={onToggleEdit}
          >
            {editMode ? <Check /> : <Pen />}
            {editMode ? t("common.done") : t("common.edit")}
          </Button>
        )}
      </div>
    </div>
  );
}
