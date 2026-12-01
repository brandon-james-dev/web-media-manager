/**
 * Stage 3 XML parsing for theme packages: turns `theme.xml` and layout
 * documents into {@link ThemeNode} trees and collects `3xxx` issues.
 *
 * @example
 * ```ts
 * import { parseThemeXml } from "@/core/themes/parser";
 *
 * const { root, issues } = parseThemeXml(xml, {
 *   file: "layouts/desktop.xml",
 *   root: "Layout",
 *   spec: "1.0",
 * });
 * ```
 *
 * @module
 */
export { parseThemeXml } from "@/core/themes/parser/parseThemeXml";
export { XML_LIMITS } from "@/core/themes/parser/xmlLimits";
export type {
  ParseOptions,
  ParseResult,
  ThemeAttribute,
  ThemeNode,
} from "@/core/themes/parser/types";
