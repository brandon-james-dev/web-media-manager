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
 * import { parseThemeXml } from "@/modules/themes/core/parser";
 * import { walkElements } from "@/modules/themes/core/validator";
 *
 * const file = "layouts/desktop.xml";
 * const { root } = parseThemeXml(xml, { file, root: "Layout", spec: "1.0" });
 * const issues = root ? walkElements(root, file) : [];
 * ```
 *
 * @module
 */
export { checkLayout } from "@/modules/themes/core/validator/checkLayout";
export { checkTheme } from "@/modules/themes/core/validator/checkTheme";
export type { ThemeLayout } from "@/modules/themes/core/validator/checkTheme";
export { checkValue } from "@/modules/themes/core/validator/checkValue";
export type { ValueProblem } from "@/modules/themes/core/validator/checkValue";
export {
  RESERVED_ANIMATION_ELEMENTS,
  RESERVED_BINDING_ELEMENTS,
  walkElements,
} from "@/modules/themes/core/validator/walkElements";
