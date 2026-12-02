import { Eye, Lock, Pen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import type { MusicSource } from "@/models";
import { useTranslation } from "@/i18n";

/**
 * A source is editable when its library can be changed from this app: local
 * folders can, while a Subsonic server and a sync device are read-only here
 * (a device is written by syncing, not by editing its tracks).
 */
function isEditable(source: MusicSource): boolean {
  // A source record can arrive without capabilities — a plugin source whose
  // descriptor is not loaded yet, or a row written by an older build. Treat
  // that as read-only rather than crashing the whole tree on the lookup.
  return source.capabilities?.playlistWrite === true;
}

/**
 * The popover body: one toggle per source, then the library-wide visibility
 * switch when the host provides a handler.
 *
 * @example
 * ```tsx
 * <SourceFilterPopover visibleSources={sources} selected={selected} ... />
 * ```
 */
export function SourceFilterPopover({
  visibleSources,
  selected,
  onSelectedChange,
  showHidden = false,
  onShowHiddenChange,
  hiddenCount = 0,
}: {
  visibleSources: MusicSource[];
  selected: string[];
  onSelectedChange: (ids: string[]) => void;
  showHidden?: boolean;
  onShowHiddenChange?: (next: boolean) => void;
  hiddenCount?: number;
}) {
  const { t } = useTranslation();

  // Filtering by source is meaningless with a single source, so it renders as
  // a static chip.
  const singleSource = visibleSources.length <= 1;

  function toggle(id: string) {
    onSelectedChange(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id]
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium">{t("library.sources")}</div>
        {selected.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => onSelectedChange([])}>
            <X />
            {t("common.clear")}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {visibleSources.map((source) => {
          const editable = isEditable(source);
          return (
            <Toggle
              key={source.id}
              variant="outline"
              size="sm"
              className="w-full justify-start"
              pressed={selected.includes(source.id)}
              // Only the single-source case is unfilterable: with one source
              // there is nothing to filter between. Editability is shown, not
              // enforced.
              disabled={singleSource}
              onPressedChange={() => toggle(source.id)}
              title={
                editable
                  ? t("source.editableNamed", [source.name])
                  : t("source.readOnlyNamed", [source.name])
              }
            >
              <span className="min-w-0 truncate text-left">{source.name}</span>
              {editable ? (
                <Pen className="shrink-0 opacity-60" aria-hidden="true" />
              ) : (
                <Lock className="shrink-0 opacity-60" aria-hidden="true" />
              )}
              <span className="flex-1" />
            </Toggle>
          );
        })}
      </div>

      {/* Hiding is a library-wide rule, so its switch belongs with the other
          library filters rather than on one page. A host without a song
          provider passes no handler and gets no section. */}
      {onShowHiddenChange && (
        <div className="flex flex-col gap-1 border-t pt-2">
          <div className="text-sm font-medium">{t("library.visibility")}</div>
          <Toggle
            variant="outline"
            size="sm"
            className="w-full justify-start"
            pressed={showHidden}
            onPressedChange={onShowHiddenChange}
            title={t("library.showHiddenTracks")}
          >
            <Eye className="shrink-0 opacity-60" aria-hidden="true" />
            <span className="min-w-0 truncate text-left">
              {t("library.showHiddenTracks")}
            </span>
            <span className="flex-1" />
            {hiddenCount > 0 && (
              <span className="shrink-0 tabular-nums opacity-60">
                {hiddenCount}
              </span>
            )}
          </Toggle>
        </div>
      )}
    </div>
  );
}
