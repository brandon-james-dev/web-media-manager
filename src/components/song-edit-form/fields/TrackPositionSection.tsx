import { Label } from "@/components/ui/label";
import { useTranslation } from "@/i18n";
import type { Song } from "@/models";
import { DirtyField } from "./DirtyField";
import { sameNumber } from "./sameNumber";

/** Track N of M and disc N of M, each pair sharing one "of" label. */
export function TrackPositionSection({
  song,
  dirty,
  markDirty,
}: {
  song: Song;
  dirty: Record<string, boolean>;
  markDirty: (name: string, isDirty: boolean) => void;
}) {
  const { t } = useTranslation();

  const ofLabel = (
    <div className="text-muted-foreground flex justify-center align-middle">
      <Label className="pt-4 inline-flex">{t("common.of")}</Label>
    </div>
  );

  return (
    <section>
      <h2 className="text-lg font-semibold mb-2">
        {t("metadata.trackPosition")}
      </h2>
      <div className="grid xl:grid-cols-4 md:grid-cols-3 grid-cols-2 gap-4">
        <div>
          <div className="grid grid-cols-3">
            <DirtyField
              name="track"
              label={t("metadata.track")}
              defaultValue={song.track}
              dirty={Boolean(dirty.track)}
              onDirtyChange={(value) =>
                markDirty("track", !sameNumber(value, song.track))
              }
            />
            {ofLabel}
            <DirtyField
              name="totalTracks"
              label={t("metadata.tracks")}
              defaultValue={song.totalTracks}
              dirty={Boolean(dirty.totalTracks)}
              onDirtyChange={(value) =>
                markDirty("totalTracks", !sameNumber(value, song.totalTracks))
              }
            />
          </div>
        </div>

        <div>
          <div className="grid grid-cols-3">
            <DirtyField
              name="disc"
              label={t("metadata.disc")}
              defaultValue={song.discNumber}
              dirty={Boolean(dirty.disc)}
              onDirtyChange={(value) =>
                markDirty("disc", !sameNumber(value, song.discNumber))
              }
            />
            {ofLabel}
            <DirtyField
              name="totalDiscs"
              label={t("metadata.discs")}
              defaultValue={song.totalDiscs}
              dirty={Boolean(dirty.totalDiscs)}
              onDirtyChange={(value) =>
                markDirty("totalDiscs", !sameNumber(value, song.totalDiscs))
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
