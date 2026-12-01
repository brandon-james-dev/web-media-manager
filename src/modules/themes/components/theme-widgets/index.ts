import {
  registerThemeWidgets,
  type ElementComponent,
} from "@/modules/themes/lib/render/browser";
import {
  registerLayoutElements,
  type ElementDef,
} from "@/modules/themes/core";
import { ThemeArtwork } from "./playback/Artwork/Artwork";
import { ThemeBackdrop } from "./playback/Backdrop/Backdrop";
import { ThemeLyrics } from "./playback/Lyrics/Lyrics";
import { ThemeNowPlaying } from "./playback/NowPlaying/NowPlaying";
import { ThemePlaybackTime } from "./playback/PlaybackTime/PlaybackTime";
import { ThemePlayQueue } from "./playback/PlayQueue/PlayQueue";
import { ThemeSeekBar } from "./playback/SeekBar/SeekBar";
import { ThemeTrackInfo } from "./playback/TrackInfo/TrackInfo";
import { ThemeVisualizer } from "./playback/Visualizer/Visualizer";
import { ThemeVolumeControl } from "./playback/VolumeControl/VolumeControl";
import { ThemeCollectionSummary } from "./library/CollectionSummary/CollectionSummary";
import { ThemeDevicePanel } from "./library/DevicePanel/DevicePanel";
import { ThemeLibraryBrowser } from "./library/LibraryBrowser/LibraryBrowser";
import { ThemeMetadataEditor } from "./library/MetadataEditor/MetadataEditor";
import { ThemePlaylist } from "./library/Playlist/Playlist";
import { ThemeSearchBox } from "./library/SearchBox/SearchBox";
import { ThemeSyncQueue } from "./library/SyncQueue/SyncQueue";
import { ThemeTrackList } from "./library/TrackList/TrackList";
import { ARTWORK_ELEMENT } from "./playback/Artwork/definition";
import { BACKDROP_ELEMENT } from "./playback/Backdrop/definition";
import { LYRICS_ELEMENT } from "./playback/Lyrics/definition";
import { NOW_PLAYING_ELEMENT } from "./playback/NowPlaying/definition";
import { PLAYBACK_TIME_ELEMENT } from "./playback/PlaybackTime/definition";
import { PLAY_QUEUE_ELEMENT } from "./playback/PlayQueue/definition";
import { SEEK_BAR_ELEMENT } from "./playback/SeekBar/definition";
import { TRACK_INFO_ELEMENT } from "./playback/TrackInfo/definition";
import { VISUALIZER_ELEMENT } from "./playback/Visualizer/definition";
import { VOLUME_CONTROL_ELEMENT } from "./playback/VolumeControl/definition";
import { COLLECTION_SUMMARY_ELEMENT } from "./library/CollectionSummary/definition";
import { DEVICE_PANEL_ELEMENT } from "./library/DevicePanel/definition";
import { LIBRARY_BROWSER_ELEMENT } from "./library/LibraryBrowser/definition";
import { METADATA_EDITOR_ELEMENT } from "./library/MetadataEditor/definition";
import { PLAYLIST_ELEMENT } from "./library/Playlist/definition";
import { SEARCH_BOX_ELEMENT } from "./library/SearchBox/definition";
import { SYNC_QUEUE_ELEMENT } from "./library/SyncQueue/definition";
import { TRACK_LIST_ELEMENT } from "./library/TrackList/definition";

/**
 * The playback widgets the app renders for a theme layout, keyed by the
 * element name the component model declares.
 *
 * @example
 * ```xml
 * <SeekBar grow="1" slider="@slider/seek" />
 * <TrackInfo fields="title artist" />
 * ```
 * @example
 * ```ts
 * const seekBar = THEME_PLAYBACK_WIDGETS.SeekBar;
 * ```
 */
export const THEME_PLAYBACK_WIDGETS: Record<string, ElementComponent> = {
  SeekBar: ThemeSeekBar,
  VolumeControl: ThemeVolumeControl,
  PlaybackTime: ThemePlaybackTime,
  TrackInfo: ThemeTrackInfo,
  Artwork: ThemeArtwork,
  PlayQueue: ThemePlayQueue,
  Lyrics: ThemeLyrics,
  Visualizer: ThemeVisualizer,
  Backdrop: ThemeBackdrop,
  NowPlaying: ThemeNowPlaying,
};

/**
 * The library and sync widgets the app renders for a theme layout, keyed by
 * the element name the component model declares.
 *
 * @example
 * ```xml
 * <LibraryBrowser views="artists albums songs" initialView="artists" />
 * <TrackList variant="table" columns="title artist album duration" />
 * ```
 * @example
 * ```ts
 * const trackList = THEME_LIBRARY_WIDGETS.TrackList;
 * ```
 */
export const THEME_LIBRARY_WIDGETS: Record<string, ElementComponent> = {
  SearchBox: ThemeSearchBox,
  TrackList: ThemeTrackList,
  LibraryBrowser: ThemeLibraryBrowser,
  CollectionSummary: ThemeCollectionSummary,
  Playlist: ThemePlaylist,
  MetadataEditor: ThemeMetadataEditor,
  SyncQueue: ThemeSyncQueue,
  DevicePanel: ThemeDevicePanel,
};

/**
 * The element definitions that go with {@link THEME_PLAYBACK_WIDGETS} and
 * {@link THEME_LIBRARY_WIDGETS}. The component model owns the structural
 * elements; these are the widget half, registered at boot so the validator
 * knows each widget's attributes before a layout is parsed.
 *
 * @example
 * ```xml
 * <Visualizer runtime="shader" />
 * ```
 * @example
 * ```ts
 * const def: ElementDef = THEME_WIDGET_ELEMENTS.Visualizer;
 * ```
 */
export const THEME_WIDGET_ELEMENTS: Record<string, ElementDef> = {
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
};

/**
 * Registers the app's widgets and their element definitions with the theme
 * renderer and component model, returning the disposer that removes them
 * again. Extra records spread in on top of the playback and library sets.
 *
 * @example
 * ```xml
 * <Layout xmlns="urn:wmm:theme:1" spec="1.0" formFactor="desktop" />
 * ```
 * @example
 * ```ts
 * const dispose = registerAppThemeWidgets();
 * import.meta.hot?.dispose(dispose);
 * ```
 */
export function registerAppThemeWidgets(
  extra: Readonly<Record<string, ElementComponent>> = {}
): () => void {
  const disposeElements = registerLayoutElements(THEME_WIDGET_ELEMENTS);
  const disposeWidgets = registerThemeWidgets({
    ...THEME_PLAYBACK_WIDGETS,
    ...THEME_LIBRARY_WIDGETS,
    ...extra,
  });
  return () => {
    disposeWidgets();
    disposeElements();
  };
}
