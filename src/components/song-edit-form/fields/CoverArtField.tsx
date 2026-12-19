import { Pen, Trash2 } from "lucide-react";
import { AlbumArtImage } from "@/components/album-art-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThumbnailSize } from "@/core/media";
import { useTranslation } from "@/i18n";
import type { Song } from "@/models";

/**
 * The album art picker: the current cover, a hover remove control, a hover pen
 * hint, and the hidden file input that replaces it.
 */
export function CoverArtField({
  song,
  editable,
  updatedFrontCover,
  removeCover,
  isDirty,
  onSelectCover,
  onRemoveCover,
}: {
  song: Song;
  editable: boolean;
  /** The freshly picked cover, previewed instead of the stored one. */
  updatedFrontCover: Blob | undefined;
  /** True once the reader asked for the cover to be cleared. */
  removeCover: boolean;
  isDirty: boolean;
  onSelectCover: (file: File | undefined) => void;
  onRemoveCover: () => void;
}) {
  const { t } = useTranslation();

  const noCoverArt = (
    <div
      className="
        w-full h-full rounded-md border
        flex flex-col
        items-center justify-center
        text-xs text-foreground text-center
        bg-background
      "
    >
      <div>{t("library.noCoverArt")}</div>
      <div className="text-muted-foreground">{t("common.clickToSelect")}</div>
    </div>
  );

  return (
    <div className="row-span-2">
      <Label htmlFor="coverFront" className="pb-1 flex items-center gap-2">
        {t("metadata.albumArt")}
        {isDirty && <span className="w-2 h-2 bg-accent/50 rounded-full" />}
      </Label>

      <Label htmlFor="coverFront">
        <div
          className="flex flex-col 
                   items-center justify-center 
                   text-sm 
                   text-muted-foreground bg-background
                  "
        >
          <div
            className={`w-32 aspect-square relative border rounded-md group ${
              editable
                ? "hover:border-accent cursor-pointer"
                : "cursor-not-allowed opacity-60"
            }`}
          >
            <Pen
              size={24}
              className="
              absolute top-1 right-1 p-1 rounded-md
              dark:bg-accent text-white
              opacity-0
              transition-opacity
              group-hover:opacity-100
              data-[disabled=true]:opacity-0 data-[disabled=true]:group-hover:opacity-0
            "
              data-disabled={!editable}
            />
            <Button
              size="icon-xs"
              variant="ghost"
              type="button"
              disabled={!editable}
              onClick={(e) => {
                e.preventDefault();
                onRemoveCover();
              }}
              aria-label={t("metadata.removeAlbumArt")}
              title={t("metadata.removeAlbumArt")}
              className="absolute top-1 left-1 rounded-md dark:bg-accent text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 className="size-4" />
            </Button>
            {updatedFrontCover ? (
              <img
                src={URL.createObjectURL(updatedFrontCover)}
                alt={song.album}
                className="object-cover rounded border border-accent/50"
              />
            ) : removeCover ? (
              noCoverArt
            ) : (
              <AlbumArtImage
                songId={song.id}
                thumbSize={ThumbnailSize.thumb128}
                className="object-cover rounded"
                fallback={noCoverArt}
              />
            )}
            {!editable && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-md bg-gray-400/40"
              />
            )}
          </div>
        </div>
      </Label>

      <Input
        hidden
        id="coverFront"
        type="file"
        name="coverFront"
        accept="image/*"
        disabled={!editable}
        onChange={(evt) => onSelectCover(evt.currentTarget.files?.[0])}
        className="mt-2"
      />
    </div>
  );
}
