import type {
  PackageFileRecord,
  PackageFileStore,
  RecordStore,
} from "@/core/ports";

/**
 * {@link PackageFileStore} over any record table indexed by `ownerId` and
 * `[ownerId+path]`. Each package kind passes its own table.
 *
 * @example
 * ```xml
 * <Face src="assets/fonts/body.woff2" weight="400" />
 * ```
 * @example
 * ```ts
 * const files = new DexiePackageFileStore(
 *   getRecordStoreProvider().store<PackageFileRecord, number>("themeFiles")
 * );
 * await files.getFile("classic-blue", "assets/fonts/body.woff2");
 * ```
 */
export class DexiePackageFileStore implements PackageFileStore {
  private readonly table: RecordStore<PackageFileRecord, number>;

  constructor(table: RecordStore<PackageFileRecord, number>) {
    this.table = table;
  }

  async listFiles(ownerId: string): Promise<PackageFileRecord[]> {
    return this.table.findByIndex("ownerId", ownerId);
  }

  async getFile(
    ownerId: string,
    path: string
  ): Promise<PackageFileRecord | undefined> {
    return this.table.findOneByIndex("[ownerId+path]", [ownerId, path]);
  }

  async putFiles(files: PackageFileRecord[]): Promise<void> {
    await this.table.putAll(files);
  }

  async deleteFiles(ownerId: string): Promise<void> {
    await this.table.deleteByIndex("ownerId", ownerId);
  }
}
