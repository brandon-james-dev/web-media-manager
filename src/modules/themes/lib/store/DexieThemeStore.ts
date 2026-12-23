import type { ThemeRow } from "@/core/contracts";
import type {
  PackageFileRecord,
  PackageFileStore,
} from "@/core/ports/packageFiles";
import { getRecordStoreProvider } from "@/core/ports";
import type { InstalledTheme, PackageFileRecordInput, ThemeStore } from "@/modules/themes/core";
import { mimeTypeOf } from "@/lib/packages";
import { DexiePackageFileStore } from "@/modules/plugins";

const ACTIVE_THEME_KEY = "activeThemeId";

/** One `themeSettings` row. */
type SettingRow = { key: string; value: string };

/**
 * Theme store over the record-store port: one `themes` row per theme, its
 * bytes in `themeFiles`, and the active theme id in `themeSettings`.
 *
 * @example
 * ```xml
 * <Theme xmlns="urn:wmm:theme:1" spec="1.0" />
 * ```
 * @example
 * ```ts
 * const store = new DexieThemeStore();
 * await store.putTheme(theme, [{ path: "theme.xml", bytes }]);
 * ```
 */
/**
 * Narrows a stored row back to an installed theme. The schema keeps `manifest`
 * and `ir` opaque so persistence need not depend on the theme types; the store
 * is where they are known to be the validated manifest and compiled IR.
 */
function asInstalledTheme(row: ThemeRow): InstalledTheme {
  return row as unknown as InstalledTheme;
}

export class DexieThemeStore implements ThemeStore {
  private readonly themes = () =>
    getRecordStoreProvider().store<ThemeRow>("themes");
  private readonly settings = () =>
    getRecordStoreProvider().store<SettingRow>("themeSettings");

  readonly files: PackageFileStore = new DexiePackageFileStore(
    getRecordStoreProvider().store<PackageFileRecord, number>("themeFiles")
  );

  async listThemes(): Promise<InstalledTheme[]> {
    return (await this.themes().getAll()).map(asInstalledTheme);
  }

  async getTheme(id: string): Promise<InstalledTheme | undefined> {
    const row = await this.themes().get(id);
    return row ? asInstalledTheme(row) : undefined;
  }

  async putTheme(
    theme: InstalledTheme,
    files: PackageFileRecordInput[]
  ): Promise<void> {
    const provider = getRecordStoreProvider();
    await provider.transaction(["themes", "themeFiles"], async () => {
      await this.files.deleteFiles(theme.id);
      await this.files.putFiles(
        files.map((file) => ({
          ownerId: theme.id,
          path: file.path,
          bytes: file.bytes,
          size: file.bytes.byteLength,
          mimeType: mimeTypeOf(file.path),
        }))
      );
      await this.themes().put(theme as unknown as ThemeRow);
    });
  }

  async deleteTheme(id: string): Promise<void> {
    const provider = getRecordStoreProvider();
    await provider.transaction(
      ["themes", "themeFiles", "themeSettings"],
      async () => {
        await this.files.deleteFiles(id);
        await this.themes().delete(id);
        const active = await this.settings().get(ACTIVE_THEME_KEY);
        if (active?.value === id) {
          await this.settings().delete(ACTIVE_THEME_KEY);
        }
      }
    );
  }

  async getActiveThemeId(): Promise<string | undefined> {
    return (await this.settings().get(ACTIVE_THEME_KEY))?.value;
  }

  async setActiveThemeId(id: string | undefined): Promise<void> {
    if (id === undefined) {
      await this.settings().delete(ACTIVE_THEME_KEY);
      return;
    }
    await this.settings().put({ key: ACTIVE_THEME_KEY, value: id });
  }
}
