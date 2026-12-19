import { useMemo } from "react";
import type { SyncDevice } from "@/modules/sync/models";
import type { DeviceGroup } from "./types";

/** "1 Track" / "N Tracks", the meta line every grouped tab shares. */
function trackCountLabel(count: number): string {
  return count === 1 ? "1 Track" : `${count} Tracks`;
}

/**
 * The device's tracks grouped by album, artist and genre, each group carrying
 * the ids it covers so one checkbox can select or remove the whole group.
 */
export function useDeviceGrouping(device: SyncDevice) {
  // Read once so every memo depends on the same value the compiler infers.
  const tracks = device.media?.tracks;

  const albums = useMemo<DeviceGroup[]>(() => {
    const map = new Map<
      string,
      {
        artist?: string;
        album?: string;
        trackCount: number;
        trackIds: number[];
      }
    >();

    for (const track of tracks ?? []) {
      const key = `${track.artist ?? ""}|${track.album ?? ""}`;

      const existing = map.get(key);

      if (existing) {
        existing.trackCount++;
        existing.trackIds.push(track.id);
      } else {
        map.set(key, {
          artist: track.artist,
          album: track.album,
          trackCount: 1,
          trackIds: [track.id],
        });
      }
    }

    return [...map.values()]
      .sort((a, b) => (a.album ?? "").localeCompare(b.album ?? ""))
      .map((album) => ({
        key: `${album.artist}-${album.album}`,
        title: album.album || "Unknown Album",
        description: `${album.artist ?? ""} · ${trackCountLabel(album.trackCount)}`,
        trackIds: album.trackIds,
      }));
  }, [tracks]);

  const artists = useMemo<DeviceGroup[]>(() => {
    const map = new Map<string, { trackCount: number; trackIds: number[] }>();

    for (const track of tracks ?? []) {
      const artist = track.artist || "Unknown Artist";

      const existing = map.get(artist);

      if (existing) {
        existing.trackCount++;
        existing.trackIds.push(track.id);
      } else {
        map.set(artist, { trackCount: 1, trackIds: [track.id] });
      }
    }

    return [...map.entries()]
      .map(([artist, value]) => ({
        artist,
        trackCount: value.trackCount,
        trackIds: value.trackIds,
      }))
      .sort((a, b) => a.artist.localeCompare(b.artist))
      .map((artist) => ({
        key: artist.artist,
        title: artist.artist,
        description: trackCountLabel(artist.trackCount),
        trackIds: artist.trackIds,
      }));
  }, [tracks]);

  const genres = useMemo<DeviceGroup[]>(() => {
    const map = new Map<string, { trackCount: number; trackIds: number[] }>();

    for (const track of tracks ?? []) {
      const genre = track.genre || "Unknown Genre";

      const existing = map.get(genre);

      if (existing) {
        existing.trackCount++;
        existing.trackIds.push(track.id);
      } else {
        map.set(genre, { trackCount: 1, trackIds: [track.id] });
      }
    }

    return [...map.entries()]
      .map(([genre, value]) => ({
        genre,
        trackCount: value.trackCount,
        trackIds: value.trackIds,
      }))
      .sort((a, b) => a.genre.localeCompare(b.genre))
      .map((genre) => ({
        key: genre.genre,
        title: genre.genre,
        description: trackCountLabel(genre.trackCount),
        trackIds: genre.trackIds,
      }));
  }, [tracks]);

  const playlists = useMemo<DeviceGroup[]>(
    () =>
      (device.media?.playlists ?? []).map((playlist) => ({
        key: playlist.id,
        title: playlist.name ?? "Unknown Playlist",
        description: trackCountLabel(playlist.trackIds.length),
        trackIds: playlist.trackIds,
      })),
    [device.media?.playlists]
  );

  return { albums, artists, genres, playlists };
}
