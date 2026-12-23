import type { SongAnalysis, SongAnalysisRepository } from "@/modules/visualizers/core";
import { getRecordStoreProvider } from "@/core/ports";

/**
 * Store for precomputed song analysis, over the record-store port.
 *
 * Analysis is derived data: it can always be recomputed from the audio, so it
 * lives in its own table and is dropped with the song rather than migrated.
 */
export function getSongAnalysisRepository(): SongAnalysisRepository {
  const store = () =>
    getRecordStoreProvider().store<SongAnalysis>("songAnalysis");

  return {
    async get(songId: string): Promise<SongAnalysis | undefined> {
      return await store().get(songId);
    },

    async put(analysis: SongAnalysis): Promise<void> {
      await store().put(analysis);
    },

    async delete(songId: string): Promise<void> {
      await store().delete(songId);
    },
  };
}
