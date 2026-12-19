import { ModuleGate } from "@/components/module-gate";
import { LyricsDialog } from "@/modules/lyrics/components/lyrics-dialog/LyricsDialog";
import type { LyricsDialogTab } from "@/modules/lyrics/components/lyrics-dialog/LyricsDialog";
import type { ILyricsResult } from "@/modules/lyrics/core";
import type { Song } from "@/models";
import { plainLyricsFor } from "./plainLyricsFor";

/**
 * The lyrics dialog behind the form's fetch and timed-edit buttons. A timed
 * result defines both fields, so the timed editor's lyric panel matches the
 * placements it is editing.
 */
export function SongEditLyricsDialog({
  song,
  tab,
  lyrics,
  syncedLyrics,
  onTabChange,
  onSelect,
  onSaveSynced,
  setField,
  setSyncedLyricsValue,
}: {
  song: Song;
  /** The open tab, or null when the dialog is closed. */
  tab: LyricsDialogTab | null;
  lyrics: string;
  syncedLyrics: string;
  onTabChange: (tab: LyricsDialogTab | null) => void;
  onSelect: (result: ILyricsResult) => void;
  onSaveSynced: (result: { lyrics: string; syncedLyrics: string }) => void;
  setField: (name: string, value: unknown) => void;
  setSyncedLyricsValue: (value: string) => void;
}) {
  return (
    <ModuleGate module="lyrics">
      <LyricsDialog
        song={song}
        lyrics={lyrics}
        syncedLyrics={syncedLyrics}
        open={tab !== null}
        tab={tab ?? "fetch"}
        onOpenChange={(next) => {
          if (!next) onTabChange(null);
        }}
        onTabChange={onTabChange}
        onSelect={onSelect}
        onLoadTimed={(result) => {
          const synced = result.syncedLyrics ?? "";
          if (!synced) return;

          // Same rule as applying: the LRC defines both fields, so the timed
          // editor's lyric panel matches the placements it is editing.
          setField("lyrics", plainLyricsFor(result));
          setSyncedLyricsValue(synced);
          setField("syncedLyrics", synced);
          onTabChange("timed");
        }}
        onSaveSynced={onSaveSynced}
      />
    </ModuleGate>
  );
}
