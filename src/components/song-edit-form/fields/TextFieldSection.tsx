import { Clock, FileMusic } from "lucide-react";
import { ModuleGate } from "@/components/module-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/i18n";
import type { LyricsDialogTab } from "@/modules/lyrics/components/lyrics-dialog/LyricsDialog";
import type { Song } from "@/models";
import { DirtyField } from "./DirtyField";

/** The lyrics box with its fetch and timed-edit buttons, and the comment box. */
export function TextFieldSection({
  song,
  dirty,
  markDirty,
  syncedLyricsValue,
  onOpenLyricsDialog,
}: {
  song: Song;
  dirty: Record<string, boolean>;
  markDirty: (name: string, isDirty: boolean) => void;
  syncedLyricsValue: string;
  onOpenLyricsDialog: (tab: LyricsDialogTab) => void;
}) {
  const { t } = useTranslation();

  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">{t("metadata.textFields")}</h2>
      <div className="grid xl:grid-cols-2 gap-4">
        <div>
          <div className="flex min-h-7 items-center justify-between pb-1">
            <Label>{t("metadata.lyrics")}</Label>
            <div className="flex items-center gap-1">
              <ModuleGate module="lyrics">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onOpenLyricsDialog("fetch")}
                >
                  <FileMusic /> {t("metadata.fetchLyrics")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onOpenLyricsDialog("timed")}
                >
                  <Clock /> {t("metadata.syncedLyricsEdit")}
                </Button>
              </ModuleGate>
            </div>
          </div>
          <input
            type="hidden"
            name="syncedLyrics"
            value={syncedLyricsValue}
            readOnly
          />
          <DirtyField
            name="lyrics"
            multiline
            defaultValue={song.lyrics ?? ""}
            dirty={Boolean(dirty.lyrics)}
            className="max-h-80"
            onDirtyChange={(value) =>
              markDirty("lyrics", value !== (song.lyrics ?? ""))
            }
          />
        </div>

        <div>
          <div className="flex min-h-7 items-center justify-between pb-1">
            <Label>{t("metadata.comment")}</Label>
          </div>
          <DirtyField
            name="comment"
            multiline
            defaultValue={song.comment ?? ""}
            dirty={Boolean(dirty.comment)}
            onDirtyChange={(value) =>
              markDirty("comment", value !== (song.comment ?? ""))
            }
          />
        </div>
      </div>
    </section>
  );
}
