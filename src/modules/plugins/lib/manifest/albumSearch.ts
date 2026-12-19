import type {
  PluginAlbumFieldMap,
  PluginAlbumSearchDescriptor,
  PluginAlbumTrackFieldMap,
  PluginMetadataQueryField,
} from "@/core/plugins/contracts/PluginProvider";
import { ALBUM_FIELD_KEYS, ALBUM_TRACK_FIELD_KEYS, METADATA_QUERY_FIELDS } from "./constants";
import { isRecord, readString, readStringRecord } from "./readers";
import type { ManifestIssue } from "./types";

/** Validate the optional album-lookup block on a metadata provider. */
export function validateAlbumSearch(
  raw: unknown,
  issues: ManifestIssue[],
): PluginAlbumSearchDescriptor | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch",
      message: "`provider.albumSearch` must be an object.",
    });
    return undefined;
  }

  const url = readString(raw, "url");
  if (!url || !url.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.url",
      message: "`provider.albumSearch.url` must be an absolute https:// URL.",
    });
  }

  const params: Partial<Record<PluginMetadataQueryField, string>> = {};
  if (raw.params !== undefined) {
    if (!isRecord(raw.params)) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.albumSearch.params",
        message: "`provider.albumSearch.params` must be an object.",
      });
    } else {
      for (const [field, value] of Object.entries(raw.params)) {
        if (!METADATA_QUERY_FIELDS.includes(field as PluginMetadataQueryField)) {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.albumSearch.params.${field}`,
            message: `Unknown query field "${field}"; expected ${METADATA_QUERY_FIELDS.join(", ")}.`,
          });
        } else if (typeof value !== "string" || !value.trim()) {
          issues.push({
            code: "provider-invalid",
            severity: "error",
            field: `provider.albumSearch.params.${field}`,
            message: "Each parameter name must be a non-empty string.",
          });
        } else {
          params[field as PluginMetadataQueryField] = value.trim();
        }
      }
    }
  }

  const query = readStringRecord(raw.query, "provider.albumSearch.query", issues);
  const headers = readStringRecord(raw.headers, "provider.albumSearch.headers", issues);

  let method: "GET" | "POST" | undefined;
  if (raw.method !== undefined) {
    if (raw.method !== "GET" && raw.method !== "POST") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.albumSearch.method",
        message: "`provider.albumSearch.method` must be GET or POST.",
      });
    } else {
      method = raw.method;
    }
  }

  const body = readString(raw, "body");
  const resultsPath = readString(raw, "resultsPath");

  const fieldsRaw = raw.fields;
  if (!isRecord(fieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.fields",
      message: "`provider.albumSearch.fields` must be an object.",
    });
    return undefined;
  }

  const fields: Partial<PluginAlbumFieldMap> = {};
  for (const key of ALBUM_FIELD_KEYS) {
    const value = fieldsRaw[key];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "string" || !value.trim()) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.albumSearch.fields.${key}`,
        message: "Each mapped field must be a non-empty JSON field name.",
      });
    } else {
      fields[key] = value.trim();
    }
  }

  if (!fields.title) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.fields.title",
      message: "`provider.albumSearch.fields.title` is required.",
    });
  }
  if (!fields.id) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.fields.id",
      message: "`provider.albumSearch.fields.id` is required.",
    });
  }

  const detail = readAlbumDetail(raw.detail, issues);
  const tracks = readAlbumTracks(raw.tracks, issues);

  if (!url || !fields.title || !fields.id) {
    return undefined;
  }

  return {
    url,
    ...(Object.keys(params).length ? { params } : {}),
    ...(Object.keys(query).length ? { query } : {}),
    ...(method ? { method } : {}),
    ...(body ? { body } : {}),
    ...(Object.keys(headers).length ? { headers } : {}),
    ...(resultsPath ? { resultsPath } : {}),
    fields: fields as PluginAlbumFieldMap,
    ...(detail ? { detail } : {}),
    ...(tracks ? { tracks } : {}),
  };
}

/** The per-album detail request, when the manifest declares one. */
function readAlbumDetail(
  raw: unknown,
  issues: ManifestIssue[],
): PluginAlbumSearchDescriptor["detail"] {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.detail",
      message: "`provider.albumSearch.detail` must be an object.",
    });
    return undefined;
  }

  const detailUrl = readString(raw, "url");
  if (!detailUrl || !detailUrl.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.detail.url",
      message: "`provider.albumSearch.detail.url` must be an absolute https:// URL.",
    });
  }

  const detailFieldsRaw = raw.fields;
  if (!isRecord(detailFieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.detail.fields",
      message: "`provider.albumSearch.detail.fields` must be an object.",
    });
    return undefined;
  }

  const detailFields: Record<string, string> = {};
  for (const [key, value] of Object.entries(detailFieldsRaw)) {
    if (typeof value !== "string" || !value.trim()) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `provider.albumSearch.detail.fields.${key}`,
        message: `\`provider.albumSearch.detail.fields.${key}\` must be a non-empty string.`,
      });
      continue;
    }
    detailFields[key] = value.trim();
  }

  return {
    url: detailUrl ?? "",
    fields: detailFields as NonNullable<PluginAlbumSearchDescriptor["detail"]>["fields"],
  };
}

/** The per-album track-list request, when the manifest declares one. */
function readAlbumTracks(
  raw: unknown,
  issues: ManifestIssue[],
): PluginAlbumSearchDescriptor["tracks"] {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.tracks",
      message: "`provider.albumSearch.tracks` must be an object.",
    });
    return undefined;
  }

  const trackUrl = readString(raw, "url");
  if (!trackUrl || !trackUrl.startsWith("https://")) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.tracks.url",
      message: "`provider.albumSearch.tracks.url` must be an absolute https:// URL.",
    });
  }

  const trackFieldsRaw = raw.fields;
  const trackFields: Partial<PluginAlbumTrackFieldMap> = {};
  if (!isRecord(trackFieldsRaw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field: "provider.albumSearch.tracks.fields",
      message: "`provider.albumSearch.tracks.fields` must be an object.",
    });
  } else {
    for (const key of ALBUM_TRACK_FIELD_KEYS) {
      const value = trackFieldsRaw[key];
      if (value === undefined) {
        continue;
      }
      if (typeof value !== "string" || !value.trim()) {
        issues.push({
          code: "provider-invalid",
          severity: "error",
          field: `provider.albumSearch.tracks.fields.${key}`,
          message: "Each mapped field must be a non-empty JSON field name.",
        });
      } else {
        trackFields[key] = value.trim();
      }
    }
    if (!trackFields.title) {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: "provider.albumSearch.tracks.fields.title",
        message: "`provider.albumSearch.tracks.fields.title` is required.",
      });
    }
  }

  if (!trackUrl || !trackFields.title) {
    return undefined;
  }

  return {
    url: trackUrl,
    ...(Object.keys(readStringRecord(raw.query, "provider.albumSearch.tracks.query", issues)).length
      ? {
          query: readStringRecord(raw.query, "provider.albumSearch.tracks.query", issues),
        }
      : {}),
    ...(Object.keys(readStringRecord(raw.headers, "provider.albumSearch.tracks.headers", issues))
      .length
      ? {
          headers: readStringRecord(raw.headers, "provider.albumSearch.tracks.headers", issues),
        }
      : {}),
    ...(readString(raw, "resultsPath")
      ? { resultsPath: readString(raw, "resultsPath") as string }
      : {}),
    fields: trackFields as PluginAlbumTrackFieldMap,
  };
}
