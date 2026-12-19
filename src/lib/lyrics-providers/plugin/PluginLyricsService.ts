import type { LyricsResult } from "@/core/contracts";
import type {
  PluginLyricsFieldMap,
  PluginLyricsProviderDescriptor,
  PluginLyricsQueryField,
} from "@/core/plugins";
import type {
  ILyricsLookupOptions,
  ILyricsQuery,
  ILyricsService,
} from "../ILyricsService";
import {
  readBooleanField,
  readNumberField,
  readPath,
  readStringField,
} from "@/core/plugins/readFields";

/** Maps one response record through the manifest's field map. */
function mapRecord(
  record: unknown,
  fields: PluginLyricsFieldMap,
  source: string
): LyricsResult | null {
  if (typeof record !== "object" || record === null) {
    return null;
  }

  const title = readStringField(record, fields.title);
  const artist = readStringField(record, fields.artist);
  if (!title || !artist) {
    return null;
  }

  const rawId = fields.id ? readPath(record, fields.id) : undefined;
  const id =
    typeof rawId === "string" || typeof rawId === "number" ? rawId : undefined;
  const album = readStringField(record, fields.album);
  const duration = readNumberField(record, fields.duration);
  const plainLyrics = readStringField(record, fields.plainLyrics);
  const syncedLyrics = readStringField(record, fields.syncedLyrics);
  const hasWordSync = readBooleanField(record, fields.hasWordSync);
  const instrumental = readBooleanField(record, fields.instrumental);

  return {
    source,
    ...(id !== undefined ? { id } : {}),
    title,
    artist,
    ...(album ? { album } : {}),
    ...(duration !== undefined ? { duration } : {}),
    ...(plainLyrics ? { plainLyrics } : {}),
    ...(syncedLyrics ? { syncedLyrics } : {}),
    ...(hasWordSync !== undefined ? { hasWordSync } : {}),
    ...(instrumental !== undefined ? { instrumental } : {}),
  };
}

/**
 * A lyrics provider driven by a plugin's declarative descriptor.
 *
 * The plugin supplies an endpoint and a field map; the host performs the
 * request and maps the response. No third-party code runs to answer a lookup,
 * which is what lets a lyrics plugin be installed from a ZIP without a runtime.
 *
 * @example
 * ```ts
 * const service = new PluginLyricsService(manifest.provider);
 * const results = await service.search({ title, artist });
 * ```
 */
export class PluginLyricsService implements ILyricsService {
  readonly provider: string;
  private readonly descriptor: PluginLyricsProviderDescriptor;

  constructor(descriptor: PluginLyricsProviderDescriptor) {
    this.descriptor = descriptor;
    this.provider = descriptor.id;
  }

  async search(
    query: ILyricsQuery,
    options: ILyricsLookupOptions = {}
  ): Promise<LyricsResult[] | null> {
    const { search } = this.descriptor;
    const params = new URLSearchParams();

    for (const [field, param] of Object.entries(search.params ?? {})) {
      const value = query[field as PluginLyricsQueryField];
      if (value === undefined || value === "") {
        continue;
      }
      params.set(param, String(value));
    }

    const queryString = params.toString();
    const url = queryString ? `${search.url}?${queryString}` : search.url;
    const response = await fetch(url, { headers: search.headers });

    if (options.isCancelled?.()) return null;
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(
        `${this.descriptor.name} search failed (${response.status})`
      );
    }

    const data: unknown = await response.json();
    const records = search.resultsPath
      ? readPath(data, search.resultsPath)
      : data;

    if (!Array.isArray(records)) {
      return null;
    }

    const results = records
      .map((record) => mapRecord(record, search.fields, this.provider))
      .filter((result): result is LyricsResult => result !== null);

    return results.length ? results : null;
  }
}
