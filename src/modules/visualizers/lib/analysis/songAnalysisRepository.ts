import type { SongAnalysis, SongAnalysisRepository } from "@/modules/visualizers/core";
import { getWmmMusicDb } from "@/lib/persistence/dexie/WmmMusicDb";

/**
 * Dexie-backed store for precomputed song analysis.
 *
 * Analysis is derived data: it can always be recomputed from the audio, so it
 * lives in its own table and is dropped with the song rather than migrated.
 */
export function getSongAnalysisRepository(): SongAnalysisRepository {
  return {
    async get(songId: string): Promise<SongAnalysis | undefined> {
      return await getWmmMusicDb().songAnalysis.get(songId);
    },

    async put(analysis: SongAnalysis): Promise<void> {
      await getWmmMusicDb().songAnalysis.put(analysis);
    },

    async delete(songId: string): Promise<void> {
      await getWmmMusicDb().songAnalysis.delete(songId);
    },
  };
}
