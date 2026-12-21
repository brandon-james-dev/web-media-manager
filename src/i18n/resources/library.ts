import { plural, template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `library` namespace. */
export const libraryResources = {
  "library.artists": text("Artists in the library."),
  "library.albums": text("Albums in the library."),
  "library.genres": text("Genres in the library."),
  "library.songs": text("Songs in the library."),
  "library.sources": text("Music sources feeding the library."),
  "library.noSongsFound": text("Shown when a song list has nothing to display."),
  "library.noResults": text("Shown when a song table has no rows to display."),
  "library.albumTitle": text("Sort field that orders albums by their title."),
  "library.viewGrid": text("View mode that shows albums as a grid of covers."),
  "library.viewCoverFlow": text(
    "View mode that shows albums as a scrolling cover carousel."
  ),
  "library.unknownAlbum": text("Stand-in album name for a track with no album tag."),
  "library.allArtists": text(
    "Entry that shows every artist in the library at once."
  ),
  "library.artistCount": plural("Artist count in a list.", ["count"]),
  "library.albumCount": plural("Album count in a list.", ["count"]),
  "library.songCount": plural("Song count in a list.", ["count"]),
  "library.totalMinutes": plural(
    "Total length of a collection, in whole minutes.",
    ["minutes"]
  ),
  "library.toggleSortOrder": text("Switches the list between A-Z and Z-A."),
  "library.backToArtists": text("Returns from an artist to the artist list."),
  "library.deselectAll": text("Clears the current multi-selection."),
  "library.resizeColumn": template(
    "Accessible name of a column's resize handle.",
    ["column"]
  ),
  "library.showAllFrom": template(
    "Accessible name of an album cell value that filters the page by it.",
    ["value"]
  ),
  "library.deselectAllSongs": text(
    "Clears the current multi-selection of songs."
  ),
  "library.deselectCount": template(
    "Clears the selection, naming how many songs it holds.",
    ["count"]
  ),
  "library.editAlbum": text("Opens the album editor."),
  "library.flipBack": text("Turns the album cover back to its front."),
  "library.scrollAlbums": text("Slider that moves through the album carousel."),
  "library.noArtwork": text("Shown when a song has no embedded artwork."),
  "library.noCoverArt": text("Shown when an album has no cover image."),
  "library.quickEdit": text("Compact form for editing a song's basic tags."),
  "library.noSelection": text(
    "Shown in the metadata editor when no song is picked."
  ),
  "library.quickEditSelected": template(
    "Heading of the compact form while several songs are selected.",
    ["count"]
  ),
  "library.advancedEdit": text("Full form for editing every tag of a song."),
  "library.applyToCount": template(
    "Applies the edited tags to every selected song.",
    ["count"]
  ),
  "library.editing": text("Heading of the editing actions in the song menu."),
  "library.offline": text("Heading of the offline download actions in the song menu."),
  "library.removeDownload": text("Deletes the cached copy of a song."),
  "library.removeDownloadHint": text(
    "Tooltip for the button that deletes the cached copy."
  ),
  "library.removeDownloadFailed": text(
    "Toast shown when a cached copy could not be deleted."
  ),
  "library.makeAvailableOffline": text(
    "Caches a song so it plays without the network."
  ),
  "library.makeAvailableOfflineNamed": template(
    "Caches the named song so it plays without the network.",
    ["name"]
  ),
  "library.downloading": template("Shown while the named song is being cached.", [
    "name",
  ]),
  "library.cacheFailed": text("Toast shown when a song could not be cached."),
  "library.cacheFailedCount": plural(
    "Toast shown when songs could not be cached.",
    ["count"]
  ),
  "library.removedDownload": text("Toast shown after a cached copy is deleted."),
  "library.availableOffline": text("Toast shown after songs are cached."),
  "library.songsCached": plural("Songs that were cached.", ["count"]),
  "library.storedOnDevice": text(
    "Shown for a song whose audio already lives on this device."
  ),
  "library.addToFavorites": text("Marks a song as a favorite."),
  "library.removeFromFavorites": text("Removes a song from the favorites."),
  "library.favoriteSelection": text("Marks every selected song as a favorite."),
  "library.unfavoriteSelection": text(
    "Removes every selected song from the favorites."
  ),
  "library.favoriteBoth": text(
    "Shown when a song is a favorite on this device and on the server."
  ),
  "library.favoriteServer": text("Shown when a song is a favorite on the server."),
  "library.alphabetIndex": text("Accessible name of the A-Z jump bar."),
  "library.closeAlbum": text("Closes the album detail sheet."),
  "library.song": text("Stand-in label for a single song in a menu heading."),
  "library.visibility": text(
    "Heading of the hide/unhide actions in the song menu."
  ),
  "library.hideSelection": plural("Hides the selected songs from the library.", [
    "count",
  ]),
  "library.unhideSelection": plural(
    "Brings the selected songs back to the library.",
    ["count"]
  ),
  "library.tracksHidden": plural("Toast shown after songs are hidden.", [
    "count",
  ]),
  "library.tracksUnhidden": plural("Toast shown after songs are unhidden.", [
    "count",
  ]),
  "library.trackLabel": template(
    'One song as "artist - title", used as a notification body.',
    ["artist", "title"]
  ),
  "library.showHiddenTracks": text(
    "Lists the hidden songs so they can be unhidden."
  ),
  "library.hiddenTrack": text(
    "Marks a song that is hidden from the library."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
