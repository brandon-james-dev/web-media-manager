import { useRef, useState } from "react";
import type { IOnlineMetadata } from "@/core/searching";
import { fetchCoverBlob } from "@/core/searching";
import type { SongEditDto } from "@/dto";
import { notification$ } from "@/events/notification-events";
import { useSourceEditable } from "@/hooks/useSourceEditable";
import { useTranslation } from "@/i18n";
import type { ILyricsResult } from "@/modules/lyrics/core";
import { parseLrc, validateSync } from "@/modules/lyrics/core";
import type { Song } from "@/models";
import { plainLyricsFor } from "./plainLyricsFor";

/**
 * The edit form's state and handlers: the dirty map, the pending cover, the
 * timed lyrics, the reset, the online-result apply, the lyrics apply and the
 * submit that validates before handing the DTO up.
 */
export function useSongEditForm({
  song,
  onFormSubmit,
}: {
  song: Song;
  onFormSubmit: (updates: SongEditDto) => void;
}) {
  const { t } = useTranslation();
  const [updatedFrontCover, setUpdatedFrontCover] = useState<Blob>();
  const [removeCover, setRemoveCover] = useState(false);
  const [syncedLyricsValue, setSyncedLyricsValue] = useState(
    song.syncedLyrics ?? ""
  );
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const formRef = useRef<HTMLFormElement>(null);

  // Disable the form when the song's source doesn't allow metadata write-back.
  const editable = useSourceEditable([song]);

  const set = (name: string, value: any) => {
    if (!formRef.current) return;
    const form = formRef.current;
    const el = form.elements.namedItem(name) as
      | HTMLInputElement
      | HTMLTextAreaElement
      | null;
    if (el) el.value = value ?? "";
    const originalValue = (song as any)[name];
    markDirty(name, el?.value != originalValue);
  };

  /** Current value of a form field, or "" when the field is absent. */
  const getFieldValue = (name: string): string => {
    if (!formRef.current) return "";
    const el = formRef.current.elements.namedItem(name) as
      | HTMLInputElement
      | HTMLTextAreaElement
      | null;
    return el?.value ?? "";
  };

  function markDirty(name: string, isDirty: boolean) {
    setDirty((prev) => ({ ...prev, [name]: isDirty }));
  }

  function handleResetForm() {
    set("title", song.title);
    set("artist", song.artist);
    set("album", song.album);
    set("albumArtist", song.albumArtist);
    set("genre", song.genre);

    // Year
    set("year", song.year ? Number(song.year) : undefined);

    // Track / Disc
    set("track", song.track ? Number(song.track) : undefined);
    set("totalTracks", song.totalTracks ? Number(song.totalTracks) : undefined);
    set("disc", song.discNumber ? Number(song.discNumber) : undefined);
    set("totalDiscs", song.totalDiscs ? Number(song.totalDiscs) : undefined);

    // Credits
    set("composer", song.composer);
    set("bpm", song.bpm ? Number(song.bpm) : undefined);
    set("copyright", song.copyright);
    set("encodedBy", song.encodedBy);

    // Text fields
    set("comment", song.comment);
    set("lyrics", song.lyrics);
    set("syncedLyrics", song.syncedLyrics);
    setDirty({});
    setUpdatedFrontCover(undefined);
    setRemoveCover(false);
  }

  async function handleSearchResultConfirm(online: IOnlineMetadata) {
    if (!formRef.current) return;

    // Basic metadata
    set("title", online.title);
    set("artist", online.artist);
    set("album", online.album);
    set("albumArtist", online.albumArtist);
    set("genre", online.genre);

    // Year
    set("year", online.year ? Number(online.year) : undefined);

    // Track / Disc
    set("track", online.track ? Number(online.track) : undefined);
    set(
      "totalTracks",
      online.totalTracks ? Number(online.totalTracks) : undefined
    );
    set("disc", online.discNumber ? Number(online.discNumber) : undefined);
    set(
      "totalDiscs",
      online.totalDiscs ? Number(online.totalDiscs) : undefined
    );

    // Credits
    set("composer", online.composer);
    set("bpm", online.bpm ? Number(online.bpm) : undefined);
    set("copyright", online.copyright);
    set("encodedBy", online.encodedBy);

    // Text fields
    set("comment", online.comment);

    // Lyrics are deliberately excluded: they are hand-written or fetched
    // through the lyrics dialog, so applying an online metadata result must
    // not overwrite either the plain or the timed field.

    // Album art: search results carry only the thumbnail `url` — download
    // the full-size (1000x1000) image here, at Apply time, not during search.
    const frontCover = online.pictures?.find((p) => p.type === "FrontCover");
    const coverBlob = await fetchCoverBlob(frontCover);

    if (coverBlob) {
      set(
        "frontCover",
        new File([coverBlob], frontCover?.description || "Front Cover.jpeg")
      );
      setUpdatedFrontCover(coverBlob);
      setRemoveCover(false);
    }
  }

  function handleLyricsSelect(result: ILyricsResult) {
    // A timed result carries both: the plain text becomes the static lyrics
    // and the LRC is kept for the timed editor, so the two never disagree.
    const synced = result.syncedLyrics ?? "";
    const plain = plainLyricsFor(result);
    const existing = getFieldValue("lyrics");

    // A timed result is authoritative for both fields: the static lyrics are
    // rewritten from the LRC so the timed editor's lyric panel shows exactly
    // the text the placements carry, without the timings.
    if (synced) {
      set("lyrics", plain);
      setSyncedLyricsValue(synced);
      set("syncedLyrics", synced);
      return;
    }

    if (existing.trim() === "") {
      set("lyrics", plain);
    }
  }

  async function handleEditSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editable) return;

    const currentTarget = event.currentTarget;
    const formData = new FormData(currentTarget);

    const get = (key: string) => formData.get(key)?.toString().trim() ?? "";
    const num = (key: string, fallback: number | undefined) =>
      formData.get(key) ? Number(formData.get(key)) : fallback;

    const updates: SongEditDto = {
      // Metadata
      title: get("title"),
      artist: get("artist"),
      album: get("album"),
      albumArtist: get("albumArtist"),
      year: num("year", undefined),
      genre: get("genre"),

      // Track Position
      track: num("track", undefined),
      totalTracks: num("totalTracks", undefined),
      discNumber: num("disc", undefined),
      totalDiscs: num("totalDiscs", undefined),

      // Credits
      composer: get("composer"),
      bpm: num("bpm", undefined),
      copyright: get("copyright"),
      encodedBy: get("encodedBy"),

      // Text Fields
      comment: get("comment"),
      lyrics: get("lyrics"),
      syncedLyrics: get("syncedLyrics"),
    };

    if (updatedFrontCover) {
      updates.coverFront = updatedFrontCover;
    } else if (removeCover) {
      updates.removeCoverFront = true;
    }

    // Timed lyrics must account for the saved lyrics. A mismatch blocks the
    // submit rather than writing two fields that disagree.
    const issues = validateSync(updates.lyrics ?? "", parseLrc(updates.syncedLyrics));
    if (issues.length > 0) {
      notification$.next({
        id: `lyrics-mismatch-${Date.now()}`,
        title: t("metadata.syncedLyricsMismatch"),
        state: "error",
        kind: "lyrics",
      });
      return;
    }

    onFormSubmit?.(updates);
    currentTarget.reset();
  }

  return {
    formRef,
    editable,
    dirty,
    hasDirty: Object.values(dirty).some((value) => value),
    updatedFrontCover,
    removeCover,
    syncedLyricsValue,
    setSyncedLyricsValue,
    set,
    getFieldValue,
    markDirty,
    handleResetForm,
    handleSearchResultConfirm,
    handleLyricsSelect,
    handleEditSubmit,
    selectCover: (file: File | undefined) => {
      if (file) {
        setUpdatedFrontCover(file);
        markDirty("coverFront", true);
      } else {
        // No file selected → revert dirty state
        markDirty("coverFront", false);
      }
    },
    requestRemoveCover: () => {
      setUpdatedFrontCover(undefined);
      setRemoveCover(true);
      markDirty("coverFront", true);
    },
  };
}
