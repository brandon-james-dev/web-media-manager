/**
 * Theme package validation: stage 4 grammar checks over parsed
 * {@link ThemeNode} trees, collecting `4xxx` issues.
 *
 * @example
 * ```xml
 * <Layout xmlns="urn:wmm:theme:1" spec="1.0" formFactor="desktop">
 *   <Shell>
 *     <Button command="wmm.playback.next" labelKey="playback.next" />
 *   </Shell>
 * </Layout>
 * ```
 * @example
 * ```ts
 * import { parseThemeXml } from "@/core/themes/parser";
 * import { walkElements } from "@/core/themes/validator";
 *
 * const file = "layouts/desktop.xml";
 * const { root } = parseThemeXml(xml, { file, root: "Layout", spec: "1.0" });
 * const issues = root ? walkElements(root, file) : [];
 * ```
 *
 * @module
 */
export { checkLayout } from "@/core/themes/validator/checkLayout";
export { checkTheme } from "@/core/themes/validator/checkTheme";
export type { ThemeLayout } from "@/core/themes/validator/checkTheme";
export { checkValue } from "@/core/themes/validator/checkValue";
export type { ValueProblem } from "@/core/themes/validator/checkValue";
export {
  RESERVED_ANIMATION_ELEMENTS,
  RESERVED_BINDING_ELEMENTS,
  walkElements,
} from "@/core/themes/validator/walkElements";
