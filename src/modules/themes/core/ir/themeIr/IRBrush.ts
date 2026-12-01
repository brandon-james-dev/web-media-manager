import type { IRImageBrush } from "@/modules/themes/core/ir/themeIr/IRImageBrush";
import type { IRLinearBrush } from "@/modules/themes/core/ir/themeIr/IRLinearBrush";
import type { IRSolidBrush } from "@/modules/themes/core/ir/themeIr/IRSolidBrush";

/**
 * A compiled brush from `<Brushes>`.
 *
 * @example
 * ```xml
 * <Brushes>
 *   <SolidBrush id="panel" color="@slot/card" />
 * </Brushes>
 * ```
 * @example
 * ```ts
 * const brush: IRBrush = {
 *   type: "solid",
 *   color: { kind: "slot", slot: "card" },
 * };
 * ```
 */
export type IRBrush = IRSolidBrush | IRLinearBrush | IRImageBrush;
