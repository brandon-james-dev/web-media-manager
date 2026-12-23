import type { SyncDeviceRecord } from "@/modules/sync/models";
import type { SyncMusicSource } from "@/core/contracts/sources";
import { getSourcesStore } from "@/core/ports";

/**
 * Device records, stored as `sources` rows with kind "sync".
 *
 * Devices used to have their own table; they are sources now (see the Dexie
 * v3 migration), so this reads and writes the sources table through the
 * source port and keeps the `SyncDeviceRecord` shape the sync service already
 * speaks.
 */
export class DexieSyncDeviceStore {
  /** The sync source with this id, or undefined when it is not a device. */
  private async findSource(id: string): Promise<SyncMusicSource | undefined> {
    const sources = await getSourcesStore().getSources();
    const source = sources.find((entry) => entry.id === id);
    return source?.kind === "sync" ? source : undefined;
  }

  /** Map a sync source row back to the device record shape. */
  private toRecord(source: SyncMusicSource): SyncDeviceRecord {
    return {
      id: source.id,
      name: source.name,
      createdAt: source.createdAt.getTime(),
      productId: source.productId,
      usb: source.usb,
      firewireGuid: source.firewireGuid,
      serialNumber: source.serialNumber,
      type: source.type,
      rootHandle: source.rootHandle,
    };
  }

  async get(id: string): Promise<SyncDeviceRecord | null> {
    const source = await this.findSource(id);
    return source ? this.toRecord(source) : null;
  }

  async getAll(): Promise<SyncDeviceRecord[]> {
    const sources = await getSourcesStore().getSources();
    return sources
      .filter((source): source is SyncMusicSource => source.kind === "sync")
      .map((source) => this.toRecord(source));
  }

  async save(id: string, record: SyncDeviceRecord): Promise<SyncDeviceRecord> {
    const existing = await this.findSource(id);

    // Preserve the source fields a device record does not carry (priority,
    // capabilities, uriDomain) when the row already exists.
    const base: SyncMusicSource = existing ?? {
      id,
      kind: "sync",
      uriDomain: "sync",
      name: record.name,
      enabled: true,
      createdAt: new Date(record.createdAt),
      priority: 50,
      capabilities: {
        streaming: false,
        browsing: false,
        searching: false,
        metadataWrite: false,
        libraryScanning: false,
        playlistWrite: false,
        syncWrite: true,
        offline: false,
      },
      type: record.type,
    };

    await getSourcesStore().saveSource({
      ...base,
      id,
      name: record.name,
      type: record.type,
      productId: record.productId,
      serialNumber: record.serialNumber,
      firewireGuid: record.firewireGuid,
      usb: record.usb,
      rootHandle: record.rootHandle,
    });

    return record;
  }

  async delete(id: string): Promise<void> {
    await getSourcesStore().deleteSource(id);
  }
}
