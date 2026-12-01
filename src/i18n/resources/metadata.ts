import { template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `metadata` namespace. */
export const metadataResources = {
  "metadata.title": text("Track title field."),
  "metadata.artist": text("Track artist field."),
  "metadata.album": text("Track album field."),
  "metadata.track": text("Track number field."),
  "metadata.tracks": text("Total number of tracks on the release."),
  "metadata.disc": text("Disc number field."),
  "metadata.discs": text("Total number of discs in the release."),
  "metadata.duration": text("Length of a track."),
  "metadata.genre": text("Genre field."),
  "metadata.year": text("Release year field."),
  "metadata.albumArtist": text("Album artist field."),
  "metadata.source": text("Music source a song was imported from."),
  "metadata.albumArt": text("Cover image field."),
  "metadata.trackPosition": text(
    "Heading of the track and disc number fields."
  ),
  "metadata.credits": text("Heading of the composer and copyright fields."),
  "metadata.composer": text("Composer field."),
  "metadata.bpm": text("Beats per minute field."),
  "metadata.bitrate": text("Bitrate column of the song table."),
  "metadata.copyright": text("Copyright field."),
  "metadata.encoder": text("Encoder field."),
  "metadata.textFields": text("Heading of the free text fields."),
  "metadata.comment": text("Comment field."),
  "metadata.lyrics": text("Lyrics field."),
  "metadata.explicit": text("Marks a track with explicit lyrics."),
  "metadata.multipleValues": text(
    "Placeholder shown when the selected songs disagree on a field."
  ),
  "metadata.onlineSearch": text("Opens the online metadata lookup."),
  "metadata.apply": text("Copies the looked-up metadata into the form."),
  "metadata.applyMetadataToTracks": text(
    "Applies the looked-up track titles and numbers to every track."
  ),
  "metadata.noTracks": text(
    "Shown when a looked-up album returns no track list."
  ),
  "metadata.searchAlbumArt": text(
    "Opens the online lookup to pick album art only."
  ),
  "metadata.removeAlbumArt": text("Clears the album art."),
  "metadata.info": text("Opens the read-only track details."),
  "metadata.trackInfo": text("Title of the read-only track details."),
  "metadata.fileName": text("File name field."),
  "metadata.filePath": text("File path field."),
  "metadata.fileSize": text("File size field."),
  "metadata.sampleRate": text("Sample rate field."),
  "metadata.channels": text("Channel count field."),
  "metadata.codec": text("Codec field."),
  "metadata.container": text("Container format field."),
  "metadata.lossless": text("Lossless field."),
  "metadata.added": text("Date the app imported the file."),
  "metadata.updated": text("Date the app last changed the stored record."),
  "metadata.updateDescription": text("Summary of the song editor."),
  "metadata.previousSong": text("Moves to the previous song in the editor."),
  "metadata.nextSong": text("Moves to the next song in the editor."),
  "metadata.fetchLyrics": text("Opens the online lyrics lookup."),
  "metadata.lyricsSearchTitle": text("Title of the online lyrics lookup dialog."),
  "metadata.lyricsSearchDescription": text(
    "Explains that the dialog searches an online lyrics database."
  ),
  "metadata.lyricsSearchPrompt": text(
    "Shown before the first lyrics search is run."
  ),
  "metadata.lyricsNoResults": text(
    "Shown when a lyrics search returns nothing."
  ),
  "metadata.lyricsInstrumental": text(
    "Marks a lyrics record for an instrumental track."
  ),
  "metadata.lyricsSynced": text(
    "Marks a lyrics record that carries timestamps."
  ),
  "metadata.lyricsPlain": text("Marks a lyrics record with plain text only."),
  "metadata.lyricsApply": text(
    "Copies the chosen lyrics into the lyrics field."
  ),
  "metadata.lyricsSyncedTiming": template(
    "Marks a lyrics record that carries timestamps, naming its length.",
    ["duration"]
  ),
  "metadata.lyricsWordSync": text(
    "Marks a lyrics record with word-level timestamps."
  ),
  "metadata.lyricsRecordId": template(
    "Identifies a lyrics record in the provider's database.",
    ["id"]
  ),
  "metadata.lyricsLineCount": template(
    "Number of lyric lines a lyrics record carries.",
    ["count"]
  ),
  "metadata.lyricsResultsCount": template(
    "Number of lyrics records a search returned.",
    ["count"]
  ),
  "metadata.lyricsMatchScore": template(
    "How closely a lyrics record matches the song being edited.",
    ["percent"]
  ),
  "metadata.syncedLyricsEditor": text(
    "Title of the dialog that places timed lyrics against the audio."
  ),
  "metadata.syncedLyricsEditorDescription": text(
    "Explains that scrubbing the waveform and typing places a lyric line at that time."
  ),
  "metadata.syncedLyricsEdit": text(
    "Opens the timed lyrics editor from the song form."
  ),
  "metadata.syncedLyricsEditMode": text(
    "Switches the static lyrics note to an editable text box."
  ),
  "metadata.syncedLyricsView": text(
    "Switches the static lyrics note back to the read-only view."
  ),
  "metadata.syncedLyricsPlacements": text(
    "Heading of the list of timed lyric placements."
  ),
  "metadata.syncedLyricsPlacementCount": template(
    "Number of timed lyric placements in the editor.",
    ["count"]
  ),
  "metadata.syncedLyricsNoPlacements": text(
    "Shown when no lyric line has a time yet."
  ),
  "metadata.syncedLyricsPlaceholder": text(
    "Placeholder of the text box that adds a lyric line at the cursor."
  ),
  "metadata.syncedLyricsAddAt": template(
    "Adds the typed line at the scrubbed time.",
    ["time"]
  ),
  "metadata.syncedLyricsRemove": text(
    "Removes a timed lyric placement."
  ),
  "metadata.syncedLyricsRetime": text(
    "Editable time of a timed lyric placement."
  ),
  "metadata.syncedLyricsSetToCursor": text(
    "Moves a timed lyric placement to the scrubbed time."
  ),
  "metadata.syncedLyricsPickFromStatic": text(
    "Shown in the timed lyric box when the static lyrics supply the lines."
  ),
  "metadata.lyricsTabFetch": text("Tab that searches an online lyrics database."),  "metadata.lyricsTabTimed": text("Tab that places lyrics against the audio."),
  "metadata.lyricsDialogTitle": text("Title of the combined lyrics dialog."),
  "metadata.lyricsLoadTimed": text(
    "Loads a fetch result's timed lyrics into the timed tab."
  ),
  "metadata.syncedLyricsStatic": text(
    "Heading of the static lyrics note."
  ),
  "metadata.syncedLyricsNoStatic": text(
    "Shown when the song has no static lyrics yet."
  ),
  "metadata.syncedLyricsPreview": text(
    "Toggles a preview of the timed lyrics as they would play."
  ),
  "metadata.syncedLyricsShiftAll": text(
    "Label for the control that moves every timed lyric at once."
  ),
  "metadata.syncedLyricsShiftReset": text(
    "Button that undoes the accumulated lyrics shift."
  ),
  "metadata.syncedLyricsPreviewEmpty": text(
    "Shown in the preview when nothing has been timed yet."
  ),
  "metadata.syncedLyricsSelectHint": text(
    "Hint explaining how to give a portion of the lyrics a time."
  ),
  "metadata.syncedLyricsMismatch": text(
    "Shown when timed lines do not line up with the static lyrics."
  ),
  "metadata.syncedLyricsMissing": template(
    "Names a timed line the static lyrics do not contain.",
    ["text"]
  ),
  "metadata.syncedLyricsOutOfOrder": template(
    "Names a timed line that appears before an earlier one in the lyrics.",
    ["text"]
  ),
  "metadata.syncedLyricsLoadingAudio": text(
    "Shown while the song audio is decoded for the waveform."
  ),
  "metadata.syncedLyricsLoadFailed": text(
    "Shown when the song audio cannot be loaded or played."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
