import { plural, template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `playlist` namespace. */
export const playlistResources = {
  "playlist.current": text("The playlist currently open."),
  "playlist.add": text("Adds the selection to a playlist."),
  "playlist.save": text("Saves the playlist."),
  "playlist.delete": text("Deletes the playlist."),
  "playlist.noTracks": text("Shown when a playlist has no tracks."),
  "playlist.dropToAdd": text("Shown while dragging tracks over a playlist."),
  "playlist.backToPlaylists": text("Returns from a playlist to the playlist list."),
  "playlist.dragToReorder": text("Handle that reorders a playlist by dragging."),
  "playlist.deleteTitle": text(
    "Title of the dialog that confirms deleting a playlist."
  ),
  "playlist.deleteDescription": template(
    "Explains that deleting a playlist keeps its songs in the library.",
    ["name"]
  ),
  "playlist.deleteNamed": template(
    "Accessible name of the button that deletes the named playlist.",
    ["name"]
  ),
  "playlist.filter": text("Field that narrows the playlist list."),
  "playlist.new": text("Creates a new playlist."),
  "playlist.create": text("Menu entry that creates a new playlist."),
  "playlist.rename": text("Title of the dialog that renames a playlist."),
  "playlist.name": text("Name field of the playlist form."),
  "playlist.readOnly": text("Label for a playlist that cannot be edited here."),
  "playlist.readOnlyFrom": template(
    "Label for a read-only playlist, naming the source that owns it.",
    ["source"]
  ),
  "playlist.readOnlyManaged": text(
    "Explains that the playlist is written by its music source."
  ),
  "playlist.unknownSource": text(
    "Stand-in name for a source that is no longer known."
  ),
  "playlist.none": text("Shown when the user has no playlists."),
  "playlist.noMatches": text("Shown when the playlist filter matches nothing."),
  "playlist.count": plural("Playlist count in the list.", ["count"]),
  "playlist.inThisPlaylist": template(
    "Heading of the open playlist's tracks, naming how many there are.",
    ["count"]
  ),
  "playlist.removeTrack": text("Takes a track out of the playlist."),
  "playlist.empty": text("Shown when the open playlist has no tracks."),
  "playlist.select": text("Shown when no playlist is open."),
  "playlist.title": text("Stand-in heading while a playlist is loading."),
  "playlist.reorder": text("Sorts the playlist's tracks by title."),
  "playlist.reorderLabel": text(
    "Accessible name of the button that sorts the playlist's tracks."
  ),
  "playlist.selectAllTracks": text("Selects every track in the playlist."),
  "playlist.removeSelected": template(
    "Removes the selected tracks, naming how many there are.",
    ["count"]
  ),
  "playlist.removeSelectedTracks": template(
    "Accessible name of the button that removes the selected tracks.",
    ["count"]
  ),
  "playlist.addSelection": text("Adds the selected songs to a playlist."),
  "playlist.addedTo": template(
    "Toast shown after songs are added to the named playlist.",
    ["name"]
  ),
  "playlist.addFailed": template(
    "Toast shown when songs could not be added to the named playlist.",
    ["name"]
  ),
  "playlist.created": template(
    "Toast shown after the named playlist is created.",
    ["name"]
  ),
  "playlist.addCount": plural(
    "Says how many songs the new playlist will receive.",
    ["count"]
  ),
  "playlist.section": text("Heading of the playlist actions in the song menu."),
} as const satisfies Record<string, ResourceDescriptor>;
