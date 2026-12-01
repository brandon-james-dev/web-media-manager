/**
 * Theme component model: the elements, attributes, value types and child
 * rules a theme layout may use. The parser, validator and compiler read it
 * instead of hard-coding element knowledge.
 *
 * @example
 * ```xml
 * <Layout xmlns="urn:wmm:theme:1" spec="1.0" formFactor="desktop">
 *   <Shell>...</Shell>
 * </Layout>
 * ```
 * @example
 * ```ts
 * import { getElementDef, ValueType } from "@/modules/themes/core/componentModel";
 *
 * const def = getElementDef("SeekBar");
 * const isBoolean = def?.attributes.buffering?.type === ValueType.Boolean;
 * ```
 *
 * @module
 */
export { THEME_NAMESPACE, THEME_SPEC_VERSION } from "@/modules/themes/core/componentModel/constants";
export { ValueType } from "@/modules/themes/core/componentModel/valueType";
export { ReferenceKind } from "@/modules/themes/core/componentModel/referenceKind";
export { ElementCategory } from "@/modules/themes/core/componentModel/elementCategory";
export { FormFactor } from "@/modules/themes/core/componentModel/formFactor";
export { LibraryMode } from "@/modules/themes/core/componentModel/libraryMode";
export { ICON_NAMES } from "@/modules/themes/core/componentModel/iconNames";
export {
  LAYOUT_ELEMENTS,
  STRUCTURAL_ELEMENTS,
  registerLayoutElements,
} from "@/modules/themes/core/componentModel/layoutElements";
export { THEME_ELEMENTS } from "@/modules/themes/core/componentModel/themeElements";
export { PALETTE_SLOTS, REQUIRED_PALETTE_SLOTS } from "@/modules/themes/core/componentModel/paletteSlots";
export { getElementDef } from "@/modules/themes/core/componentModel/getElementDef";
export type { IconName } from "@/modules/themes/core/componentModel/iconNames";
export type { PaletteSlot } from "@/modules/themes/core/componentModel/paletteSlots";
export type { Size, AttributeDef, ChildRule, ElementDef } from "@/modules/themes/core/componentModel/types";
