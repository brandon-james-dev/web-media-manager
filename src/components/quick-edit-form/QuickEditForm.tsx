import type { QuickEditDto } from "@/dto";
import { Pen, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { QuickEditField } from "./QuickEditField";
import { quickEditFields } from "./quickEditFields";
import type { QuickEditFormProps, EditableField } from "./QuickEditFormProps";
import { ThumbnailSize } from "@/core/media";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { AlbumArtImage } from "../album-art-image";
import { useSourceEditable } from "@/hooks/useSourceEditable";
import { useTranslation } from "@/i18n";

export function QuickEditForm({ formId, songs, onApply, onDirtyChange }: QuickEditFormProps) {
  //#region State
  const { t } = useTranslation();
  const [values, setValues] = useState<
    Partial<Record<EditableField, string | number>>
  >({});
  const [updatedFrontCover, setUpdatedFrontCover] = useState<Blob | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  //#endregion

  // Disable the form when a song's source doesn't allow metadata write-back.
  const editable = useSourceEditable(songs);

  // Report dirty state so external Save/Reset buttons (in the hosting editor)
  // can disable themselves accordingly.
  useEffect(() => {
    const dirty =
      Object.keys(values).length > 0 ||
      updatedFrontCover !== null ||
      removeCover;
    onDirtyChange?.(dirty);
  }, [values, updatedFrontCover, removeCover, onDirtyChange]);

  // Nothing to edit. The editor can hold a selection whose songs did not
  // resolve — a track on a sync device is not a library song, so it is absent
  // from `filteredSongs` — and rendering the fields then read `songs[0].id`
  // off `undefined` and crashed the page.
  if (songs.length === 0) return null;

  //#region Helpers
  function stripEmptyFields<T extends Record<string, any>>(obj: T): Partial<T> {
    const result: Partial<T> = {};

    for (const key in obj) {
      const value = obj[key];

      if (
        value === undefined ||
        value === null ||
        value === "" ||
        (typeof value === "number" && Number.isNaN(value))
      ) {
        continue;
      }

      result[key] = value;
    }

    return result;
  }
  //#endregion

  //#region Interactivity handlers
  function handleQuickEditFormSubmit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (!editable) return;

    const rawUpdates: QuickEditDto = {
      title: values.title as QuickEditDto["title"],
      artist: values.artist as QuickEditDto["artist"],
      album: values.album as QuickEditDto["album"],
      genre: values.genre as QuickEditDto["genre"],
      year: values.year as QuickEditDto["year"],
      track: values.track as QuickEditDto["track"],
      coverFront: updatedFrontCover ?? undefined,
      removeCoverFront: removeCover || undefined,
    };

    const updates = stripEmptyFields(rawUpdates) as QuickEditDto;

    onApply(updates);

    setValues({});
    setUpdatedFrontCover(null);
    setRemoveCover(false);
  }
  //#endregion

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
    <>
      <form
        id={formId || "quick-edit-form"}
        className="grid grid-cols-1 sm:grid-cols-[auto_1fr_1fr_1fr] gap-2 w-full"
        onSubmit={handleQuickEditFormSubmit}
        onReset={() => {
          setUpdatedFrontCover(null);
          setRemoveCover(false);
        }}
      >
        <div className="row-span-2 flex flex-col items-center gap-2">
          <Label className="text-xs font-medium text-muted-foreground mt-1">
            {t("metadata.albumArt")}
          </Label>

          <input
            id="quick-edit-art-input"
            name="quick-edit-cover-front"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={!editable}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;

              const blob = file.slice(0, file.size, file.type);
              setUpdatedFrontCover(blob);
              setRemoveCover(false);
            }}
          />

          <Label
            htmlFor="quick-edit-art-input"
            className={`relative w-24 aspect-square ${
              editable
                ? "cursor-pointer"
                : "cursor-not-allowed opacity-60"
            }`}
          >
            {songs.length > 1 && (
              <>
                <div className="absolute inset-0 rounded-md bg-secondary-foreground opacity-20 translate-x-1 translate-y-1" />
                <div className="absolute inset-0 rounded-md bg-secondary-foreground opacity-40 translate-x-2 translate-y-2" />
              </>
            )}
            <div className={`relative w-full h-full border rounded-md group${editable ? ' hover:border-accent' : ''}`}>
              <Pen
                size={24}
                className="
                  absolute top-1 right-1 p-1 rounded-md
                  dark:bg-accent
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
                  setUpdatedFrontCover(null);
                  setRemoveCover(true);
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
                  alt={songs[0].album}
                  className="object-cover rounded-md border"
                />
              ) : removeCover ? (
                noCoverArt
              ) : (
                <AlbumArtImage
                  songId={songs[0].id}
                  thumbSize={ThumbnailSize.thumb256}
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
          </Label>
        </div>

        {quickEditFields.map((field) => (
          <QuickEditField
            key={field}
            field={field}
            songs={songs}
            value={values[field]}
            name={`quick-edit-${field}`}
            disabled={!editable}
            onChange={(v) =>
              setValues((prev) => ({
                ...prev,
                [field]: v,
              }))
            }
          />
        ))}
      </form>

      <div
        className={`flex justify-end mt-4 ${formId != undefined ? "hidden" : ""}`}
      >
        <Button
          type="submit"
          form={formId || "quick-edit-form"}
          className="bg-accent hover:bg-accent/70 text-white"
          variant="default"
          disabled={!editable}
        >
          <Save />
          {t("library.applyToCount", [songs.length])}
        </Button>
      </div>
    </>
  );
}
