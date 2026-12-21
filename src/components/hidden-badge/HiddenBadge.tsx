import { EyeOff } from "lucide-react";
import { useTranslation } from "@/i18n";
import { cn } from "cn";

/**
 * Marks a song that is hidden from the library.
 *
 * Hidden rows only appear when "Show hidden" is on, so without a mark they are
 * indistinguishable from visible ones. The icon carries the meaning and the
 * label is exposed to assistive technology and as a tooltip.
 *
 * @example
 * ```tsx
 * <HiddenBadge hidden={hiddenSongIds.has(song.id)} />
 * ```
 */
export function HiddenBadge({
  hidden,
  className,
}: {
  hidden: boolean;
  className?: string;
}) {
  const { t } = useTranslation();

  if (!hidden) return null;

  return (
    <span
      role="img"
      aria-label={t("library.hiddenTrack")}
      title={t("library.hiddenTrack")}
      className={cn(
        "inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] bg-muted-foreground/30 text-muted-foreground",
        className
      )}
    >
      <EyeOff className="size-2.5" />
    </span>
  );
}
