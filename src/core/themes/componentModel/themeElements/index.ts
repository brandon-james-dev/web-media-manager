import { THEME_ELEMENT } from "@/core/themes/componentModel/themeElements/Theme";
import { COLORS_ELEMENT } from "@/core/themes/componentModel/themeElements/Colors";
import { COLOR_ELEMENT } from "@/core/themes/componentModel/themeElements/Color";
import { PALETTES_ELEMENT } from "@/core/themes/componentModel/themeElements/Palettes";
import { PALETTE_ELEMENT } from "@/core/themes/componentModel/themeElements/Palette";
import { SET_ELEMENT } from "@/core/themes/componentModel/themeElements/Set";
import { METRICS_ELEMENT } from "@/core/themes/componentModel/themeElements/Metrics";
import { LENGTH_ELEMENT } from "@/core/themes/componentModel/themeElements/Length";
import { FONTS_ELEMENT } from "@/core/themes/componentModel/themeElements/Fonts";
import { FONT_FAMILY_ELEMENT } from "@/core/themes/componentModel/themeElements/FontFamily";
import { FACE_ELEMENT } from "@/core/themes/componentModel/themeElements/Face";
import { TEXT_STYLES_ELEMENT } from "@/core/themes/componentModel/themeElements/TextStyles";
import { TEXT_STYLE_ELEMENT } from "@/core/themes/componentModel/themeElements/TextStyle";
import { IMAGES_ELEMENT } from "@/core/themes/componentModel/themeElements/Images";
import { IMAGE_ELEMENT } from "@/core/themes/componentModel/themeElements/Image";
import { VARIANT_ELEMENT } from "@/core/themes/componentModel/themeElements/Variant";
import { BRUSHES_ELEMENT } from "@/core/themes/componentModel/themeElements/Brushes";
import { SOLID_BRUSH_ELEMENT } from "@/core/themes/componentModel/themeElements/SolidBrush";
import { LINEAR_GRADIENT_ELEMENT } from "@/core/themes/componentModel/themeElements/LinearGradient";
import { STOP_ELEMENT } from "@/core/themes/componentModel/themeElements/Stop";
import { IMAGE_BRUSH_ELEMENT } from "@/core/themes/componentModel/themeElements/ImageBrush";
import { SHADOWS_ELEMENT } from "@/core/themes/componentModel/themeElements/Shadows";
import { SHADOW_ELEMENT } from "@/core/themes/componentModel/themeElements/Shadow";
import { LAYER_ELEMENT } from "@/core/themes/componentModel/themeElements/Layer";
import { BUTTON_STYLES_ELEMENT } from "@/core/themes/componentModel/themeElements/ButtonStyles";
import { BUTTON_STYLE_ELEMENT } from "@/core/themes/componentModel/themeElements/ButtonStyle";
import { SLIDER_STYLES_ELEMENT } from "@/core/themes/componentModel/themeElements/SliderStyles";
import { SLIDER_STYLE_ELEMENT } from "@/core/themes/componentModel/themeElements/SliderStyle";
import { PANEL_STYLES_ELEMENT } from "@/core/themes/componentModel/themeElements/PanelStyles";
import { PANEL_STYLE_ELEMENT } from "@/core/themes/componentModel/themeElements/PanelStyle";
import { STATE_ELEMENT } from "@/core/themes/componentModel/themeElements/State";
import { DEFAULTS_ELEMENT } from "@/core/themes/componentModel/themeElements/Defaults";
import type { ElementDef } from "@/core/themes/componentModel/types";

/**
 * Every element a v1 `theme.xml` may contain, keyed by its exact XML element
 * name. The `Theme` root comes first, then each section followed by the
 * declarations it holds.
 *
 * @example
 * ```xml
 * <Colors>
 *   <Color id="navy-900" value="#0b1a3a" />
 * </Colors>
 * <Metrics>
 *   <Length id="gap-sm" value="4" />
 * </Metrics>
 * ```
 * @example
 * ```ts
 * const def = THEME_ELEMENTS.Color;
 * if (def.attributes.value.type !== ValueType.Color) {
 *   reportBadValueType(def);
 * }
 * ```
 */
export const THEME_ELEMENTS: Readonly<Record<string, ElementDef>> = {
  Theme: THEME_ELEMENT,
  Colors: COLORS_ELEMENT,
  Color: COLOR_ELEMENT,
  Palettes: PALETTES_ELEMENT,
  Palette: PALETTE_ELEMENT,
  Set: SET_ELEMENT,
  Metrics: METRICS_ELEMENT,
  Length: LENGTH_ELEMENT,
  Fonts: FONTS_ELEMENT,
  FontFamily: FONT_FAMILY_ELEMENT,
  Face: FACE_ELEMENT,
  TextStyles: TEXT_STYLES_ELEMENT,
  TextStyle: TEXT_STYLE_ELEMENT,
  Images: IMAGES_ELEMENT,
  Image: IMAGE_ELEMENT,
  Variant: VARIANT_ELEMENT,
  Brushes: BRUSHES_ELEMENT,
  SolidBrush: SOLID_BRUSH_ELEMENT,
  LinearGradient: LINEAR_GRADIENT_ELEMENT,
  Stop: STOP_ELEMENT,
  ImageBrush: IMAGE_BRUSH_ELEMENT,
  Shadows: SHADOWS_ELEMENT,
  Shadow: SHADOW_ELEMENT,
  Layer: LAYER_ELEMENT,
  ButtonStyles: BUTTON_STYLES_ELEMENT,
  ButtonStyle: BUTTON_STYLE_ELEMENT,
  SliderStyles: SLIDER_STYLES_ELEMENT,
  SliderStyle: SLIDER_STYLE_ELEMENT,
  PanelStyles: PANEL_STYLES_ELEMENT,
  PanelStyle: PANEL_STYLE_ELEMENT,
  State: STATE_ELEMENT,
  Defaults: DEFAULTS_ELEMENT,
};
