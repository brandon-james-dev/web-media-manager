import type { AppModule } from "@/core/modules";
import { registerAppThemeWidgets } from ".";

/**
 * The theme-widgets module: publishes every widget the theme renderer can draw
 * and the element definitions the component model validates against.
 *
 * Registering it at bootstrap is what makes a themed layout render real
 * widgets instead of placeholders. A host that wants a different widget set
 * registers its own module under a different namespace instead of editing this
 * one.
 *
 * @example
 * ```ts
 * registerModules([themeWidgetsModule]);
 * ```
 */
export const themeWidgetsModule: AppModule = {
  id: "theme-widgets",
  namespace: "themes.widgets",
  register: registerAppThemeWidgets,
};
