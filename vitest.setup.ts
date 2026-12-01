import { registerLayoutElements } from "@/modules/themes/core/componentModel/layoutElements";
import { COLLECTION_SUMMARY_ELEMENT } from "@/modules/themes/components/theme-widgets/library/CollectionSummary/definition";
import { DEVICE_PANEL_ELEMENT } from "@/modules/themes/components/theme-widgets/library/DevicePanel/definition";
import { LIBRARY_BROWSER_ELEMENT } from "@/modules/themes/components/theme-widgets/library/LibraryBrowser/definition";
import { METADATA_EDITOR_ELEMENT } from "@/modules/themes/components/theme-widgets/library/MetadataEditor/definition";
import { PLAYLIST_ELEMENT } from "@/modules/themes/components/theme-widgets/library/Playlist/definition";
import { SEARCH_BOX_ELEMENT } from "@/modules/themes/components/theme-widgets/library/SearchBox/definition";
import { SYNC_QUEUE_ELEMENT } from "@/modules/themes/components/theme-widgets/library/SyncQueue/definition";
import { TRACK_LIST_ELEMENT } from "@/modules/themes/components/theme-widgets/library/TrackList/definition";
import { ARTWORK_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/Artwork/definition";
import { BACKDROP_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/Backdrop/definition";
import { LYRICS_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/Lyrics/definition";
import { NOW_PLAYING_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/NowPlaying/definition";
import { PLAYBACK_TIME_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/PlaybackTime/definition";
import { PLAY_QUEUE_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/PlayQueue/definition";
import { SEEK_BAR_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/SeekBar/definition";
import { TRACK_INFO_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/TrackInfo/definition";
import { VISUALIZER_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/Visualizer/definition";
import { VOLUME_CONTROL_ELEMENT } from "@/modules/themes/components/theme-widgets/playback/VolumeControl/definition";

/**
 * Test bootstrap: registers the widget element definitions the app registers at
 * boot, so validator and render tests see the full element table. Only the
 * definitions are imported — they carry no React — never the widget components.
 */
registerLayoutElements({
  SearchBox: SEARCH_BOX_ELEMENT,
  TrackList: TRACK_LIST_ELEMENT,
  LibraryBrowser: LIBRARY_BROWSER_ELEMENT,
  CollectionSummary: COLLECTION_SUMMARY_ELEMENT,
  Playlist: PLAYLIST_ELEMENT,
  MetadataEditor: METADATA_EDITOR_ELEMENT,
  SyncQueue: SYNC_QUEUE_ELEMENT,
  DevicePanel: DEVICE_PANEL_ELEMENT,
  SeekBar: SEEK_BAR_ELEMENT,
  VolumeControl: VOLUME_CONTROL_ELEMENT,
  PlaybackTime: PLAYBACK_TIME_ELEMENT,
  TrackInfo: TRACK_INFO_ELEMENT,
  Artwork: ARTWORK_ELEMENT,
  PlayQueue: PLAY_QUEUE_ELEMENT,
  Lyrics: LYRICS_ELEMENT,
  Visualizer: VISUALIZER_ELEMENT,
  Backdrop: BACKDROP_ELEMENT,
  NowPlaying: NOW_PLAYING_ELEMENT,
});
