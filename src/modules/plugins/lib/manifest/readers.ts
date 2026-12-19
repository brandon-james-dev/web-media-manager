import type { ManifestIssue } from "./types";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/** Read a header map, reporting a non-string value per entry. */
export function readHeaders(
  raw: unknown,
  field: string,
  issues: ManifestIssue[],
): Record<string, string> | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field,
      message: `\`${field}\` must be an object.`,
    });
    return undefined;
  }

  const headers: Record<string, string> = {};
  for (const [header, value] of Object.entries(raw)) {
    if (typeof value !== "string") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `${field}.${header}`,
        message: "Each header value must be a string.",
      });
    } else {
      headers[header] = value;
    }
  }
  return Object.keys(headers).length ? headers : undefined;
}

/** Read an optional `Record<string, string>` block, reporting bad values. */
export function readStringRecord(
  raw: unknown,
  field: string,
  issues: ManifestIssue[],
): Record<string, string> {
  const result: Record<string, string> = {};
  if (raw === undefined) {
    return result;
  }
  if (!isRecord(raw)) {
    issues.push({
      code: "provider-invalid",
      severity: "error",
      field,
      message: `\`${field}\` must be an object.`,
    });
    return result;
  }
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "string") {
      issues.push({
        code: "provider-invalid",
        severity: "error",
        field: `${field}.${key}`,
        message: "Each value must be a string.",
      });
    } else {
      result[key] = value;
    }
  }
  return result;
}
