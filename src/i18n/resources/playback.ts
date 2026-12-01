import { plural, template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `playback` namespace. */
export const playbackResources = {
  "playback.playPause": text("Toggles between playing and paused."),
  "playback.play": text("Starts or resumes playback."),
  "playback.pause": text("Pauses playback."),
  "playback.next": text("Skips to the next track."),
  "playback.previous": text("Returns to the previous track."),
  "playback.nextTrack": text("Skips to the next track (long form)."),
  "playback.previousTrack": text("Returns to the previous track (long form)."),
  "playback.stop": text("Stops playback."),
  "playback.volume": text("Volume control."),
  "playback.mute": text("Mutes audio output."),
  "playback.unmute": text("Restores audio output after muting."),
  "playback.shuffle": text("Toggles shuffled playback order."),
  "playback.repeat": text("Cycles the repeat mode."),
  "playback.seek": text("Playback position slider."),
  "playback.buffering": text("Shown while the current track is loading."),
  "playback.nothingPlaying": text("Shown in place of a title when no track is loaded."),
  "playback.nowPlaying": text("Label for the currently playing track."),
  "playback.nowPlayingFormat": template(
    "Current track summary built from its artist and title.",
    ["artist", "title"]
  ),
  "playback.openNowPlaying": text("Opens the full now playing view."),
  "playback.closeNowPlaying": text("Closes the full now playing view."),
  "playback.upNext": text("Heading for the tracks queued after the current one."),
  "playback.queue": text("The playback queue."),
  "playback.playAll": text("Plays every track in the current list."),
  "playback.playSelection": text("Plays every selected track."),
  "playback.playSong": text("Plays the selected song."),
  "playback.playAlbum": text("Plays every track on the album."),
  "playback.shuffleAlbum": text("Plays the album in a random order."),
  "playback.addToQueue": text("Adds the selection to the playback queue."),
  "playback.playPreview": text("Starts the short preview of the edited song."),
  "playback.pausePreview": text("Pauses the short preview of the edited song."),
  "playback.section": text("Heading of the playback actions in the song menu."),
  "playback.lyrics": text("Lyrics panel of the now playing view."),
  "playback.hidePanel": template("Hides the named now playing panel.", ["panel"]),
  "playback.darkRoom": text("Dark room mode of the now playing view."),
  "playback.lightsOn": text("Leaves dark room mode."),
  "playback.hideArt": text("Hides the album art so the open panel fills the view."),
  "playback.showArt": text("Brings the album art back."),
  "playback.noLyrics": text("Shown when the current song has no lyrics."),
  "playback.lyricsTextSmaller": text("Shrinks the lyrics text."),
  "playback.lyricsTextLarger": text("Enlarges the lyrics text."),
  "playback.queueHeading": plural(
    "Heading of the now playing queue, naming how many songs it holds.",
    ["count"]
  ),
  "playback.playlist": text("The playback queue popover."),
  "playback.playlistHeading": plural(
    "Heading of the queue popover, naming how many songs it holds.",
    ["count"]
  ),
} as const satisfies Record<string, ResourceDescriptor>;
