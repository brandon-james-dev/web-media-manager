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
export { compileTheme } from "@/core/themes/ir/compileTheme";
export type { CompileThemeInput, CompileThemeResult } from "@/core/themes/ir/compileTheme";
export { derivePalette } from "@/core/themes/ir/derivePalette";
export { THEME_IR_VERSION, normalizeHexColor } from "@/core/themes/ir/themeIr";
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
} from "@/core/themes/ir/themeIr";
