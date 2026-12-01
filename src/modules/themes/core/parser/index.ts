/**
 * Stage 3 XML parsing for theme packages: turns `theme.xml` and layout
 * documents into {@link ThemeNode} trees and collects `3xxx` issues.
 *
 * @example
 * ```ts
 * import { parseThemeXml } from "@/modules/themes/core/parser";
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
export { parseThemeXml } from "@/modules/themes/core/parser/parseThemeXml";
export { XML_LIMITS } from "@/modules/themes/core/parser/xmlLimits";
export type {
  ParseOptions,
  ParseResult,
  ThemeAttribute,
  ThemeNode,
} from "@/modules/themes/core/parser/types";
