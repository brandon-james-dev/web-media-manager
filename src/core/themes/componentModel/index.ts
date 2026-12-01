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
 * import { getElementDef, ValueType } from "@/core/themes/componentModel";
 *
 * const def = getElementDef("SeekBar");
 * const isBoolean = def?.attributes.buffering?.type === ValueType.Boolean;
 * ```
 *
 * @module
 */
export { THEME_NAMESPACE, THEME_SPEC_VERSION } from "@/core/themes/componentModel/constants";
export { ValueType } from "@/core/themes/componentModel/valueType";
export { ReferenceKind } from "@/core/themes/componentModel/referenceKind";
export { ElementCategory } from "@/core/themes/componentModel/elementCategory";
export { FormFactor } from "@/core/themes/componentModel/formFactor";
export { LibraryMode } from "@/core/themes/componentModel/libraryMode";
export { ICON_NAMES } from "@/core/themes/componentModel/iconNames";
export {
  LAYOUT_ELEMENTS,
  STRUCTURAL_ELEMENTS,
  registerLayoutElements,
} from "@/core/themes/componentModel/layoutElements";
export { THEME_ELEMENTS } from "@/core/themes/componentModel/themeElements";
export { PALETTE_SLOTS, REQUIRED_PALETTE_SLOTS } from "@/core/themes/componentModel/paletteSlots";
export { getElementDef } from "@/core/themes/componentModel/getElementDef";
export type { IconName } from "@/core/themes/componentModel/iconNames";
export type { PaletteSlot } from "@/core/themes/componentModel/paletteSlots";
export type { Size, AttributeDef, ChildRule, ElementDef } from "@/core/themes/componentModel/types";
