import { useState } from "react";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTranslation } from "@/i18n";
import { SourceFilterPopover } from "./SourceFilterPopover";
import { useFilterableSources } from "./useFilterableSources";
import type { SourceFilterProps } from "./SourceFilterProps";

/**
 * Filter button that opens a popover of source chips. Sits beside the search
 * field so the chips cost no vertical space until they are asked for.
 * Renders nothing until a source exists.
 *
 * @example
 * ```tsx
 * <SourceFilter selected={selected} onSelectedChange={setSelected} />
 * ```
 */
export function SourceFilter({
  selected,
  onSelectedChange,
  anchor,
  showHidden = false,
  onShowHiddenChange,
  hiddenCount = 0,
}: SourceFilterProps) {
  const [open, setOpen] = useState(false);
  const { visibleSources } = useFilterableSources();
  const { t } = useTranslation();

  if (visibleSources.length === 0) return null;

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        // Clicking into (or typing in) the anchored search field is not a
        // dismissal — the popup stays open so the two can be used together.
        if (
          !next &&
          (details.reason === "outside-press" || details.reason === "focus-out")
        ) {
          const target = details.event?.target;
          if (target instanceof Node && anchor?.contains(target)) {
            details.cancel();
            return;
          }
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant={selected.length > 0 || showHidden ? "default" : "ghost"}
            size="icon-sm"
            className="shrink-0"
            title={t("source.filter")}
            aria-label={t("source.filter")}
            aria-pressed={selected.length > 0 || showHidden}
          >
            <Filter />
          </Button>
        }
      />

      {/* Centred on the search field, and the same width (max-w-xs = 20rem). */}
      <PopoverContent anchor={anchor} align="center" className="w-80 select-none">
        <SourceFilterPopover
          visibleSources={visibleSources}
          selected={selected}
          onSelectedChange={onSelectedChange}
          showHidden={showHidden}
          onShowHiddenChange={onShowHiddenChange}
          hiddenCount={hiddenCount}
        />
      </PopoverContent>
    </Popover>
  );
}
