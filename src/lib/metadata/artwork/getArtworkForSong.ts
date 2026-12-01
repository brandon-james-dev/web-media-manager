import { getSongArtworkStore } from "@/modules/persistence/lib/songArtworkStore";
import type { SongArtwork } from "@/models";

export async function getArtworkForSong(
  songId: string
): Promise<SongArtwork[]> {
  return await getSongArtworkStore().getBySong(songId);
}
