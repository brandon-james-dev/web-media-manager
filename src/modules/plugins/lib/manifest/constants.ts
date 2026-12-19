import type { PluginKind } from "@/core/plugins/contracts/PluginManifest";
import type {
  PluginAlbumFieldMap,
  PluginAlbumTrackFieldMap,
  PluginLyricsFieldMap,
  PluginLyricsQueryField,
  PluginMetadataFieldMap,
  PluginMetadataQueryField,
  PluginSourceFieldMap,
} from "@/core/plugins/contracts/PluginProvider";

export const PLUGIN_ID_PATTERN = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/;
export const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;
export const SETTING_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
export const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const PLUGIN_KINDS: readonly PluginKind[] = [
  "visualizer",
  "theme",
  "layout",
  "lyrics",
  "source",
  "metadata",
];

export const LYRICS_QUERY_FIELDS: readonly PluginLyricsQueryField[] = [
  "title",
  "artist",
  "album",
  "duration",
];

export const LYRICS_FIELD_KEYS: readonly (keyof PluginLyricsFieldMap)[] = [
  "id",
  "title",
  "artist",
  "album",
  "duration",
  "plainLyrics",
  "syncedLyrics",
  "hasWordSync",
  "instrumental",
];

export const SOURCE_FIELD_KEYS: readonly (keyof PluginSourceFieldMap)[] = [
  "id",
  "title",
  "artist",
  "album",
  "albumArtist",
  "duration",
  "track",
  "discNumber",
  "genre",
  "year",
  "bitrate",
  "fileSize",
  "path",
  "streamUrl",
  "coverArtUrl",
];

export const METADATA_QUERY_FIELDS: readonly PluginMetadataQueryField[] = [
  "title",
  "artist",
  "album",
];

export const METADATA_FIELD_KEYS: readonly (keyof PluginMetadataFieldMap)[] = [
  "title",
  "artist",
  "album",
  "albumArtist",
  "genre",
  "year",
  "date",
  "track",
  "discNumber",
  "totalTracks",
  "totalDiscs",
  "duration",
  "isrc",
  "label",
  "composer",
  "coverArtUrl",
];

export const SOURCE_REQUIRED_FIELDS: readonly (keyof PluginSourceFieldMap)[] = [
  "id",
  "title",
  "artist",
];

export const ALBUM_FIELD_KEYS: readonly (keyof PluginAlbumFieldMap)[] = [
  "id",
  "title",
  "artist",
  "albumArtist",
  "year",
  "genre",
  "trackCount",
  "coverArtUrl",
];

export const ALBUM_TRACK_FIELD_KEYS: readonly (keyof PluginAlbumTrackFieldMap)[] = [
  "title",
  "track",
  "discNumber",
];
