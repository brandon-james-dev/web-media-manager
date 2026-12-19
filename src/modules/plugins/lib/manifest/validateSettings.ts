import type { PluginSettingDescriptor } from "@/core/plugins/contracts/PluginManifest";
import { COLOR_PATTERN, SETTING_KEY_PATTERN } from "./constants";
import { isRecord, readString } from "./readers";
import type { ManifestIssue } from "./types";

export function validateSettings(
  raw: unknown,
  issues: ManifestIssue[],
): PluginSettingDescriptor[] | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!Array.isArray(raw)) {
    issues.push({
      code: "settings-invalid",
      severity: "error",
      field: "settings",
      message: "`settings` must be an array of setting descriptors.",
    });
    return undefined;
  }

  const descriptors: PluginSettingDescriptor[] = [];
  const keys = new Set<string>();

  for (const [index, entry] of raw.entries()) {
    const field = `settings[${index}]`;
    if (!isRecord(entry)) {
      issues.push({
        code: "settings-invalid",
        severity: "error",
        field,
        message: `${field} must be an object.`,
      });
      continue;
    }

    const key = readString(entry, "key");
    const label = readString(entry, "label");
    const type = readString(entry, "type");

    if (!key || !SETTING_KEY_PATTERN.test(key)) {
      issues.push({
        code: "settings-invalid",
        severity: "error",
        field,
        message: `${field}.key must start with a letter and contain only letters, digits, "_" or "-".`,
      });
      continue;
    }
    if (keys.has(key)) {
      issues.push({
        code: "settings-invalid",
        severity: "error",
        field,
        message: `Setting key "${key}" is declared more than once.`,
      });
      continue;
    }
    keys.add(key);

    if (!label) {
      issues.push({
        code: "settings-invalid",
        severity: "error",
        field,
        message: `${field}.label is required.`,
      });
      continue;
    }

    const description = readString(entry, "description");
    const base = { key, label, ...(description ? { description } : {}) };

    switch (type) {
      case "number": {
        const fallback = entry.default;
        if (typeof fallback !== "number" || !Number.isFinite(fallback)) {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.default must be a number.`,
          });
          continue;
        }
        const min = typeof entry.min === "number" ? entry.min : undefined;
        const max = typeof entry.max === "number" ? entry.max : undefined;
        if (min !== undefined && max !== undefined && min > max) {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.min must not exceed ${field}.max.`,
          });
          continue;
        }
        descriptors.push({
          ...base,
          type: "number",
          default: fallback,
          ...(min !== undefined ? { min } : {}),
          ...(max !== undefined ? { max } : {}),
          ...(typeof entry.step === "number" ? { step: entry.step } : {}),
        });
        break;
      }
      case "boolean": {
        if (typeof entry.default !== "boolean") {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.default must be a boolean.`,
          });
          continue;
        }
        descriptors.push({ ...base, type: "boolean", default: entry.default });
        break;
      }
      case "select": {
        const options = Array.isArray(entry.options)
          ? entry.options.filter(
              (option): option is { value: string; label: string } =>
                isRecord(option) &&
                typeof option.value === "string" &&
                typeof option.label === "string",
            )
          : [];
        if (options.length === 0) {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.options must list at least one { value, label }.`,
          });
          continue;
        }
        if (
          typeof entry.default !== "string" ||
          !options.some((option) => option.value === entry.default)
        ) {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.default must match one of its options.`,
          });
          continue;
        }
        descriptors.push({
          ...base,
          type: "select",
          default: entry.default,
          options,
        });
        break;
      }
      case "color": {
        if (typeof entry.default !== "string" || !COLOR_PATTERN.test(entry.default)) {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.default must be a #rrggbb color.`,
          });
          continue;
        }
        descriptors.push({ ...base, type: "color", default: entry.default });
        break;
      }
      case "string": {
        if (typeof entry.default !== "string") {
          issues.push({
            code: "settings-invalid",
            severity: "error",
            field,
            message: `${field}.default must be a string.`,
          });
          continue;
        }
        descriptors.push({
          ...base,
          type: "string",
          default: entry.default,
          ...(typeof entry.maxLength === "number" ? { maxLength: entry.maxLength } : {}),
        });
        break;
      }
      default:
        issues.push({
          code: "settings-invalid",
          severity: "error",
          field,
          message: `${field}.type must be one of number, boolean, select, color, string.`,
        });
    }
  }

  return descriptors;
}
