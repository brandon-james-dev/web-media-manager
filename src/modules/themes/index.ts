/**
 * Themes: the theme package pipeline, the compiled IR, the renderer, the widget
 * set a layout can draw, and the settings surface that installs and applies a
 * theme.
 *
 * This is the module's only public API. Code outside imports
 * `@/modules/themes` and nothing deeper.
 *
 * @example
 * ```tsx
 * import { ThemeProvider, ThemesSection } from "@/modules/themes";
 * ```
 *
 * @module
 */
export * from "./core";

export {
  AccentColorSelector,
  ThemeProvider,
  ThemeProviderContext,
  type ThemeProviderProps,
} from "./components/theme-provider";
export { ThemeTrialBar } from "./components/theme-provider/ThemeTrialBar";
export { ThemesSection } from "./components/themes/ThemesSection";
export { ThemeInstallDialog } from "./components/themes/ThemeInstallDialog";
export { registerAppThemeWidgets } from "./components/theme-widgets";

export { useTheme } from "./hooks/useTheme";
export {
  useActiveThemeId,
  useApplyTheme,
  useCommitTheme,
  useInstalledThemes,
  useRemoveTheme,
  useResetTheme,
  useReviewTheme,
  useThemeThumbnail,
} from "./hooks/useThemes";
