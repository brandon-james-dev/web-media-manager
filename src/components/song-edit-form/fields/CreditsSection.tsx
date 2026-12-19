import { useTranslation } from "@/i18n";
import type { Song } from "@/models";
import { DirtyField } from "./DirtyField";
import { sameNumber } from "./sameNumber";

/** Composer, BPM, copyright and encoder. */
export function CreditsSection({
  song,
  dirty,
  markDirty,
}: {
  song: Song;
  dirty: Record<string, boolean>;
  markDirty: (name: string, isDirty: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <section>
      <h2 className="text-lg font-semibold mb-2">{t("metadata.credits")}</h2>
      <div className="grid xl:grid-cols-4 md:grid-cols-3 grid-cols-2 gap-4">
        <DirtyField
          name="composer"
          label={t("metadata.composer")}
          defaultValue={song.composer ?? ""}
          dirty={Boolean(dirty.composer)}
          onDirtyChange={(value) =>
            markDirty("composer", value !== (song.composer ?? ""))
          }
        />

        <DirtyField
          name="bpm"
          label={t("metadata.bpm")}
          defaultValue={song.bpm ?? ""}
          dirty={Boolean(dirty.bpm)}
          onDirtyChange={(value) =>
            markDirty("bpm", !sameNumber(value, song.bpm))
          }
        />

        <DirtyField
          name="copyright"
          label={t("metadata.copyright")}
          defaultValue={song.copyright ?? ""}
          dirty={Boolean(dirty.copyright)}
          onDirtyChange={(value) =>
            markDirty("copyright", value !== (song.copyright ?? ""))
          }
        />

        <DirtyField
          name="encodedBy"
          label={t("metadata.encoder")}
          defaultValue={song.encodedBy ?? ""}
          dirty={Boolean(dirty.encodedBy)}
          onDirtyChange={(value) =>
            markDirty("encodedBy", value !== (song.encodedBy ?? ""))
          }
        />
      </div>
    </section>
  );
}
