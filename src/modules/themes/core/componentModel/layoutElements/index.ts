import { LAYOUT_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Layout";
import { SHELL_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Shell";
import { PAGE_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Page";
import { PAGE_HOST_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/PageHost";
import { PANEL_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Panel";
import { STACK_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Stack";
import { DOCK_PANEL_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/DockPanel";
import { GRID_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Grid";
import { TABS_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Tabs";
import { TAB_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Tab";
import { TAB_STRIP_END_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/TabStripEnd";
import { BUTTON_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Button";
import { TEXT_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Text";
import { IMAGE_ELEMENT } from "@/modules/themes/core/componentModel/layoutElements/Image";
import type { ElementDef } from "@/modules/themes/core/componentModel/types";

/**
 * The elements the component model owns outright: layout, shell and the
 * primitive controls. Widgets are not listed here — the app registers them at
 * boot through {@link registerLayoutElements}, so this module never imports a
 * component.
 *
 * @example
 * ```xml
 * <Layout xmlns="urn:wmm:theme:1" spec="1.0" formFactor="desktop" />
 * ```
 * @example
 * ```ts
 * const shell = STRUCTURAL_ELEMENTS.Shell;
 * ```
 */
export const STRUCTURAL_ELEMENTS: Readonly<Record<string, ElementDef>> = {
  Layout: LAYOUT_ELEMENT,
  Shell: SHELL_ELEMENT,
  Page: PAGE_ELEMENT,
  PageHost: PAGE_HOST_ELEMENT,
  Panel: PANEL_ELEMENT,
  Stack: STACK_ELEMENT,
  DockPanel: DOCK_PANEL_ELEMENT,
  Grid: GRID_ELEMENT,
  Tabs: TABS_ELEMENT,
  Tab: TAB_ELEMENT,
  TabStripEnd: TAB_STRIP_END_ELEMENT,
  Button: BUTTON_ELEMENT,
  Text: TEXT_ELEMENT,
  Image: IMAGE_ELEMENT,
};

/**
 * Every element a v1 layout file may contain, keyed by its exact XML element
 * name. The validator reads each definition to check category, attributes,
 * children, parents, minimum size and per-page cardinality. A name missing
 * from this table is an unknown element.
 *
 * The table starts with the structural elements and grows as widgets register,
 * which is why it is mutable while each {@link ElementDef} stays readonly.
 *
 * @example
 * ```xml
 * <Layout xmlns="urn:wmm:theme:1" spec="1.0" formFactor="desktop">
 *   <Shell>
 *     <DockPanel>
 *       <LibraryBrowser dock="start" width="220" />
 *       <TrackList dock="fill" />
 *     </DockPanel>
 *   </Shell>
 * </Layout>
 * ```
 * @example
 * ```ts
 * const def = getElementDef(node.name);
 * if (!def) {
 *   reportUnknownElement(node);
 * }
 * ```
 */
export const LAYOUT_ELEMENTS: Record<string, ElementDef> = {
  ...STRUCTURAL_ELEMENTS,
};

/**
 * Adds widget element definitions to {@link LAYOUT_ELEMENTS}. The app calls
 * this once at boot beside its widget components, so the validator knows a
 * widget's attributes before any layout is parsed. Returns a disposer that
 * removes the entries it added, if they are still the same.
 *
 * @example
 * ```xml
 * <SeekBar grow="1" slider="@slider/seek" />
 * ```
 * @example
 * ```ts
 * const dispose = registerLayoutElements({ SeekBar: SEEK_BAR_ELEMENT });
 * ```
 */
export function registerLayoutElements(
  elements: Readonly<Record<string, ElementDef>>
): () => void {
  Object.assign(LAYOUT_ELEMENTS, elements);
  return () => {
    for (const [name, def] of Object.entries(elements)) {
      if (LAYOUT_ELEMENTS[name] === def) delete LAYOUT_ELEMENTS[name];
    }
  };
}
