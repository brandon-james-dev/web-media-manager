/**
 * Issue model shared by every theme pipeline stage: archive checks, XML
 * parsing, grammar validation, semantic validation and advisory checks.
 *
 * @example
 * ```ts
 * import { IssueSeverity, type ThemeIssue } from "@/modules/themes/core/issues";
 *
 * const issue: ThemeIssue = {
 *   code: "E3010",
 *   severity: IssueSeverity.Error,
 *   file: "layouts/desktop.xml",
 *   message: "Unsupported spec version.",
 * };
 * ```
 *
 * @module
 */
export { IssueSeverity } from "@/modules/themes/core/issues/issueSeverity";
export type { ThemeIssue } from "@/modules/themes/core/issues/themeIssue";
