import { useTranslation } from "@/i18n";
import type { Song } from "@/models";
import { DirtyField } from "./DirtyField";
import { sameNumber } from "./sameNumber";

/** Title, artist, album, album artist, year and genre. */
export function BasicFieldsSection({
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
    <div className="grid md:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-4">
      <DirtyField
        name="title"
        label={t("metadata.title")}
        defaultValue={song.title}
        dirty={Boolean(dirty.title)}
        dirtyClassName="dark:active:border-accent/50 dark:border-accent/50"
        onDirtyChange={(value) =>
          markDirty("title", value !== (song.title ?? ""))
        }
      />

      <DirtyField
        name="artist"
        label={t("metadata.artist")}
        defaultValue={song.artist}
        dirty={Boolean(dirty.artist)}
        dirtyClassName="dark:active:border-accent/50 dark:border-accent/50"
        onDirtyChange={(value) =>
          markDirty("artist", value !== (song.artist ?? ""))
        }
      />

      <DirtyField
        name="album"
        label={t("metadata.album")}
        defaultValue={song.album}
        dirty={Boolean(dirty.album)}
        onDirtyChange={(value) =>
          markDirty("album", value !== (song.album ?? ""))
        }
      />

      <DirtyField
        name="albumArtist"
        label={t("metadata.albumArtist")}
        defaultValue={song.albumArtist ?? ""}
        dirty={Boolean(dirty.albumArtist)}
        onDirtyChange={(value) =>
          markDirty("albumArtist", value !== (song.albumArtist ?? ""))
        }
      />

      <DirtyField
        name="year"
        label={t("metadata.year")}
        defaultValue={song.year}
        dirty={Boolean(dirty.year)}
        onDirtyChange={(value) =>
          markDirty("year", !sameNumber(value, song.year))
        }
      />

      <DirtyField
        name="genre"
        label={t("metadata.genre")}
        defaultValue={song.genre ?? ""}
        dirty={Boolean(dirty.genre)}
        onDirtyChange={(value) =>
          markDirty("genre", value !== (song.genre ?? ""))
        }
      />
    </div>
  );
}
