import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemGroup } from "@/components/ui/item";
import { TrackItem } from "@/components/track-item";
import {
  closestCenter,
  DndContext,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Song } from "@/models";
import { useTranslation } from "@/i18n";
import { lockToVerticalAxis, SortableRow } from "./SortableRow";

/**
 * The open playlist's tracks: a sortable list in edit mode, a plain list
 * otherwise, with the empty state underneath.
 */
export function PlaylistTrackList({
  tracks,
  canEdit,
  nowPlayingSongId,
  activeMode,
  sensors,
  addQueryActive,
  onDragEnd,
  onPlay,
  onQuickEdit,
  onEdit,
  onRemove,
}: {
  tracks: readonly Song[];
  canEdit: boolean;
  nowPlayingSongId: string | undefined;
  activeMode: string | undefined;
  sensors: ReturnType<typeof useSensors>;
  addQueryActive: boolean;
  onDragEnd: (event: DragEndEvent) => void;
  onPlay: (song: Song) => void;
  onQuickEdit: (song: Song) => void;
  onEdit: (song: Song) => void;
  onRemove: (songId: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      {addQueryActive && (
        <div className="pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("playlist.inThisPlaylist", [tracks.length])}
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[lockToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={tracks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <ItemGroup className="gap-0! has-data-[size=sm]:gap-0! has-data-[size=xs]:gap-0! divide-y divide-border">
            {tracks.map((song, i) => (
              // Edit mode: the grab handle and remove control ride on the row
              // itself instead of hiding in the ⋯ menu.
              <SortableRow key={song.id} id={song.id} editing={canEdit}>
                <TrackItem
                  song={song}
                  position={i + 1}
                  size="sm"
                  isPlaying={nowPlayingSongId === song.id}
                  onPlay={onPlay}
                  onClick={activeMode === "edit" ? onQuickEdit : undefined}
                  onDoubleClick={activeMode === "edit" ? onEdit : onPlay}
                  className="min-w-0 flex-1"
                />
                {canEdit && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="shrink-0 mr-1"
                    title={t("playlist.removeTrack")}
                    onClick={() => onRemove(song.id)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </SortableRow>
            ))}
          </ItemGroup>
        </SortableContext>
      </DndContext>

      {tracks.length === 0 && (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {t("playlist.empty")}
        </div>
      )}
    </>
  );
}
