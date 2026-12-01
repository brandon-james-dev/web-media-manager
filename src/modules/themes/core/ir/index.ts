/**
 * The compiled theme IR, palette derivation and the compiler that turns a
 * validated package into it.
 *
 * @example
 * ```xml
 * <Palette scheme="dark">
 *   <Set slot="background" value="@color/navy-900" />
 * </Palette>
 * ```
 * @example
 * ```ts
 * const { ir } = compileTheme({ manifest, theme, layouts });
 * const slots = derivePalette(ir!.palettes.dark!);
 * ```
 */
export { compileTheme } from "@/modules/themes/core/ir/compileTheme";
export type { CompileThemeInput, CompileThemeResult } from "@/modules/themes/core/ir/compileTheme";
export { derivePalette } from "@/modules/themes/core/ir/derivePalette";
export { THEME_IR_VERSION, normalizeHexColor } from "@/modules/themes/core/ir/themeIr";
export type {
  IRBrush,
  IRBrushValue,
  IRColor,
  IRColorLiteral,
  IRColorSlot,
  IRDefaults,
  IRFont,
  IRFontFace,
  IRGradientStop,
  IRGridTrack,
  IRImage,
  IRImageBrush,
  IRImageVariant,
  IRLinearBrush,
  IRNode,
  IRRef,
  IRShadowLayer,
  IRSolidBrush,
  IRStyle,
  IRStyleState,
  IRValue,
  ThemeIR,
} from "@/modules/themes/core/ir/themeIr";
