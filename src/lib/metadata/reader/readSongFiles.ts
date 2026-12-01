import type { Song } from "@/models/Song";
import type { IMetadataReader } from "@/kernel/contracts";
import { readSongFile } from "./readSongFile";
import { isPlaylistFile } from "@/lib/playlists";
import { uuidv7 } from "uuidv7";

/**
 * Reads metadata from a list of FileSystemFileHandles.
 * This function:
 *  - converts each handle into a File
 *  - passes the File to TagLib via readSongFile
 *  - yields a fully constructed Song object
 */
export async function* readSongFiles(
  handles: FileSystemFileHandle[],
  reader: IMetadataReader
): AsyncGenerator<Song> {
  for (const handle of handles) {
    // Never feed playlist files (`.m3u*`) to TagLib — they are routed to
    // the playlist import (see core/scanning/importPlaylists).
    if (isPlaylistFile(handle.name)) continue;

    const metadata = await readSongFile(handle, reader);
    const size = (await handle.getFile()).size;

    const song: Song = {
      id: uuidv7(),
      filename: handle.name,
      relativePath: handle.name,
      sourceId: uuidv7(), // Default, would be changed in the caller
      filesize: size,
      title: metadata?.title ?? "",
      artist: metadata?.artist ?? "",
      album: metadata?.album ?? "",
      genre: metadata?.genre ?? "",
      comment: metadata?.comment ?? "",
      year: metadata?.year ?? 0,
      track: metadata?.track ?? 0,
      pictures: metadata?.pictures,
      ...metadata,
    };

    yield song;
  }
}
