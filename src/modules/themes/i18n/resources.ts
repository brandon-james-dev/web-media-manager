import { text, type ResourceDescriptor } from "../../../i18n/resources/descriptors";

/** Resource descriptors for the `layout` namespace. */
export const layoutResources = {
  "layout.resizePanel": text(
    "Names the drag handle that resizes a docked theme panel."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
