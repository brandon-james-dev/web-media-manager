import { THEME_SPEC_VERSION } from "@/modules/themes/core/componentModel/constants";
import { ElementCategory } from "@/modules/themes/core/componentModel/elementCategory";
import { ReferenceKind } from "@/modules/themes/core/componentModel/referenceKind";
import type { ElementDef } from "@/modules/themes/core/componentModel/types";
import { ValueType } from "@/modules/themes/core/componentModel/valueType";
import { SLIDER_STYLE_PROPERTIES } from "@/modules/themes/core/componentModel/themeElements/styleAttributes";

/**
 * One named slider style, shared by `SeekBar` and `VolumeControl` and
 * referenced as `@slider/id`. `thumbImage` is required when
 * `thumb="image"` (`E6016`). Its states are `hover`, `pressed`, `focused`
 * and `disabled`.
 *
 * @example
 * ```xml
 * <SliderStyle id="seek" thickness="4" cornerRadius="2"
 *   track="@slot/progressTrack" fill="@slot/progressFill"
 *   buffer="#ffffff33" thumb="round" thumbSize="12">
 *   <State name="hover" thumbSize="14" />
 * </SliderStyle>
 * ```
 * @example
 * ```ts
 * const def = THEME_ELEMENTS.SliderStyle;
 * def.attributes.thumb.values; // ["none", "round", "image"]
 * ```
 */
export const SLIDER_STYLE_ELEMENT: ElementDef = {
  name: "SliderStyle",
  category: ElementCategory.Structure,
  attributes: {
    id: { type: ValueType.Id, required: true },
    basedOn: { type: ValueType.Reference, refKinds: [ReferenceKind.Slider] },
    ...SLIDER_STYLE_PROPERTIES,
  },
  children: { min: 0, max: 4, allowed: ["State"] },
  parents: ["SliderStyles"],
  since: THEME_SPEC_VERSION,
};
