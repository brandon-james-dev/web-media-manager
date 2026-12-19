import { useState } from "react";
import type { LyricsDialogTab } from "@/modules/lyrics/components/lyrics-dialog/LyricsDialog";
import OnlineSearchPanel from "../online-search-panel/OnlineSearchPanel";
import {
  BasicFieldsSection,
  CoverArtField,
  CreditsSection,
  TextFieldSection,
  TrackPositionSection,
} from "./fields";
import { SongEditLyricsDialog } from "./SongEditLyricsDialog";
import { SongEditToolbar } from "./SongEditToolbar";
import type { SongEditFormProps } from "./SongEditFormProps";
import { useSongEditForm } from "./useSongEditForm";

/**
 * The song metadata form: album art, the metadata sections, the lyrics dialog
 * and the action row. State and handlers live in {@link useSongEditForm}; each
 * section renders through the shared field primitives in `fields/`.
 */
export function SongEditForm(props: SongEditFormProps) {
  const {
    song,
    formId,
    onFormSubmit,
    onNavigatePrev,
    onNavigateNext,
    isPrevDisabled,
    isNextDisabled,
    onClose,
  } = props;

  const [showSearch, setShowSearch] = useState(false);
  const [lyricsDialogTab, setLyricsDialogTab] =
    useState<LyricsDialogTab | null>(null);

  const form = useSongEditForm({ song, onFormSubmit });
  const resolvedFormId = formId || "song-edit-form";

  return (
    <>
      <SongEditToolbar
        formId={resolvedFormId}
        showSearch={showSearch}
        hasDirty={form.hasDirty}
        editable={form.editable}
        isPrevDisabled={isPrevDisabled}
        isNextDisabled={isNextDisabled}
        onToggleSearch={() => setShowSearch(!showSearch)}
        onReset={form.handleResetForm}
        onNavigatePrev={onNavigatePrev}
        onNavigateNext={onNavigateNext}
        onClose={onClose}
      />

      <div className="max-h-80 overflow-y-auto my-4 border rounded-md">
        {showSearch && (
          <OnlineSearchPanel
            song={song}
            onSelect={(result) => {
              form.handleSearchResultConfirm(result);
              setShowSearch(false);
            }}
          />
        )}
      </div>

      <form
        id={resolvedFormId}
        ref={form.formRef}
        className="lg:w-4xl mx-auto pt-4 flex-1 flex flex-col gap-4"
        onSubmit={form.handleEditSubmit}
      >
        <fieldset disabled={!form.editable} className="contents">
          <section>
            <div className="grid md:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-4">
              <CoverArtField
                song={song}
                editable={form.editable}
                updatedFrontCover={form.updatedFrontCover}
                removeCover={form.removeCover}
                isDirty={Boolean(form.dirty.coverFront)}
                onSelectCover={form.selectCover}
                onRemoveCover={form.requestRemoveCover}
              />

              <BasicFieldsSection
                song={song}
                dirty={form.dirty}
                markDirty={form.markDirty}
              />
            </div>
          </section>

          <TrackPositionSection
            song={song}
            dirty={form.dirty}
            markDirty={form.markDirty}
          />

          <CreditsSection
            song={song}
            dirty={form.dirty}
            markDirty={form.markDirty}
          />

          <TextFieldSection
            song={song}
            dirty={form.dirty}
            markDirty={form.markDirty}
            syncedLyricsValue={form.syncedLyricsValue}
            onOpenLyricsDialog={setLyricsDialogTab}
          />
        </fieldset>
      </form>

      <SongEditLyricsDialog
        song={song}
        tab={lyricsDialogTab}
        lyrics={form.getFieldValue("lyrics")}
        syncedLyrics={form.syncedLyricsValue}
        onTabChange={setLyricsDialogTab}
        onSelect={form.handleLyricsSelect}
        onSaveSynced={(result) => {
          form.set("lyrics", result.lyrics);
          form.setSyncedLyricsValue(result.syncedLyrics);
          form.set("syncedLyrics", result.syncedLyrics);
        }}
        setField={form.set}
        setSyncedLyricsValue={form.setSyncedLyricsValue}
      />
    </>
  );
}
