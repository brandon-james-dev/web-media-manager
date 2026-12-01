import { plural, template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `search` namespace. */
export const searchResources = {
  "search.label": text("Opens or labels the search field."),
  "search.placeholder": text("Placeholder of the library search field."),
  "search.clear": text("Empties the search field."),
  "search.searching": text("Shown while an online lookup is running."),
  "search.selectResult": text("Shown before a lookup result is picked."),
  "search.noAlbumPhoto": text("Shown when a lookup result has no cover image."),
  "search.noMatches": text("Shown when an autocomplete has no suggestions."),
  "search.noSongs": text("Shown when the add-search matches no songs."),
  "search.songsToAdd": text(
    "Placeholder of the field that searches songs to add."
  ),
  "search.resultCount": plural("Search result count.", ["count"]),
  "search.matchCount": plural("Songs matching the add-search.", ["count"]),
  "search.matchCountCapped": template(
    "Match count when the add-search stops at its result limit.",
    ["limit"]
  ),
  "search.addAllGenreTracks": template(
    "Adds every track of the named genre.",
    ["genre"]
  ),
  "search.addAllArtistTracks": template(
    "Adds every track by the named artist.",
    ["artist"]
  ),
  "search.addAllAlbumTracks": template(
    "Adds every track of the named album.",
    ["album"]
  ),
  "search.addSong": template("Adds the named song.", ["title"]),
  "search.titlePlaceholder": text(
    "Placeholder of the title field in the online lookup."
  ),
  "search.artistPlaceholder": text(
    "Placeholder of the artist field in the online lookup."
  ),
  "search.albumPlaceholder": text(
    "Placeholder of the album field in the online lookup."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
