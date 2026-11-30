import { MoreHorizontal } from "lucide-react";
import { cn } from "cn";
import { useTranslation } from "@/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Overflow menu for a header row: a "more actions" icon button that opens the
 * given items. Used by the artist and album headers, which show their primary
 * actions inline and the rest here.
 */
export function MoreActionsButton({
  items,
  className,
}: {
  items: Array<{ label: string; onClick: () => void }>;
  className?: string;
}) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex items-center justify-center rounded-md w-7 h-7",
          "hover:text-foreground hover:bg-accent/15 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
        title={t("common.moreActions")}
      >
        <MoreHorizontal size={16} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {items.map((item) => (
          <DropdownMenuItem
            key={item.label}
            onSelect={() => {
              item.onClick();
            }}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
