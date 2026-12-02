import { defineModule } from "@/modules/defineModule";
import { registerAppThemeWidgets } from "./components/theme-widgets";

/**
 * Themes: the theme package pipeline, the compiled IR, the renderer, the
 * widget set a layout can draw, and the settings surface that installs and
 * applies a theme.
 *
 * Registering the module publishes every widget the renderer can draw and the
 * element definitions the component model validates against, which is what
 * makes a themed layout render real widgets instead of placeholders.
 *
 * @example
 * ```ts
 * registerAppModules(); // registers the themes module
 * ```
 */
export const themesModule = defineModule({
  id: "themes",
  folders: ["components", "core", "hooks", "i18n", "lib"],
  register: registerAppThemeWidgets,
});
