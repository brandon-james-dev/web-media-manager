import type {
  LyricsSettings,
  LyricsSettingsStore,
} from "../core/ports";
import { getRecordStoreProvider } from "@/core/ports";

const APPLICATION_ID_KEY = "lyrics.applicationId";

/** One `appSettings` row. */
type SettingRow = { key: string; value: string };

/**
 * {@link LyricsSettingsStore} over the record-store port: one `appSettings`
 * row per setting.
 *
 * @example
 * ```ts
 * const store = new DexieLyricsSettingsStore();
 * await store.setApplicationId("my-app-id");
 * ```
 */
export class DexieLyricsSettingsStore implements LyricsSettingsStore {
  private store() {
    return getRecordStoreProvider().store<SettingRow>("appSettings");
  }

  async getSettings(): Promise<LyricsSettings> {
    const applicationId = (await this.store().get(APPLICATION_ID_KEY))?.value;
    return { applicationId: applicationId || undefined };
  }

  async setApplicationId(applicationId: string | undefined): Promise<void> {
    const value = applicationId?.trim();
    if (!value) {
      await this.store().delete(APPLICATION_ID_KEY);
      return;
    }
    await this.store().put({ key: APPLICATION_ID_KEY, value });
  }
}
