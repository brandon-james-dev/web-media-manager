/**
 * The theme token runtime: palette slots to CSS custom properties, the root
 * font family, and the localStorage mirror that themes the first paint.
 *
 * @example
 * ```xml
 * <Palette scheme="dark">
 *   <Set slot="background" value="#0b1a3a" />
 * </Palette>
 * ```
 * @example
 * ```ts
 * const tokens = buildThemeTokens(ir, { scheme: "dark" });
 * const mirror = createThemeMirror(ir);
 * ```
 *
 * @module
 */
export {
  PALETTE_VARIABLES,
  THEME_FONT_FALLBACKS,
  buildThemeTokens,
  resolveColorScheme,
  themeFontFaces,
  themeFontFamilyName,
} from "@/modules/themes/lib/runtime/buildThemeTokens";
export type {
  BuildThemeTokensOptions,
  ThemeFontFaceEntry,
  ThemeTokens,
} from "@/modules/themes/lib/runtime/buildThemeTokens";
export {
  THEME_MIRROR_KEY,
  createThemeMirror,
  mirrorTokens,
  readThemeMirror,
  themeMirrorStorage,
  writeThemeMirror,
} from "@/modules/themes/lib/runtime/themeMirror";
export type { MirrorStorage, ThemeMirror } from "@/modules/themes/lib/runtime/themeMirror";
