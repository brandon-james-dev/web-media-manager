import { Minus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import type { DeviceGroup } from "./types";

/**
 * One grouped tab — albums, artists, genres or playlists. Every group is a
 * checkbox over the ids it covers plus a per-row remove control, so the four
 * groupings share one list instead of four near-identical copies.
 */
export function DeviceGroupList({
  groups,
  emptyLabel,
  selected,
  disabled,
  onToggle,
  onRemoveRequest,
}: {
  groups: readonly DeviceGroup[];
  emptyLabel: string;
  selected: ReadonlySet<number>;
  disabled: boolean;
  onToggle: (trackIds: number[]) => void;
  onRemoveRequest: (label: string, trackIds: number[]) => void;
}) {
  return (
    <ScrollArea className="min-h-0 flex-1 rounded-md border py-0.5 px-1.5 overflow-y-auto">
      <div className="w-max min-w-full divide-y">
        {groups.map((group) => (
          <div key={group.key}>
            <Item className="p-0.5">
              <Checkbox
                checked={group.trackIds.every((id) => selected.has(id))}
                disabled={disabled}
                aria-label={`Select ${group.title}`}
                onCheckedChange={() => onToggle(group.trackIds)}
              />

              <ItemContent className="flex flex-row gap-2">
                <ItemTitle>{group.title}</ItemTitle>
                <ItemDescription>{group.description}</ItemDescription>
              </ItemContent>

              <button
                type="button"
                className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent/15 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                title={`Remove ${group.title} from this device`}
                aria-label={`Remove ${group.title} from this device`}
                disabled={disabled}
                onClick={() => onRemoveRequest(group.title, group.trackIds)}
              >
                <Minus className="size-3" />
              </button>
            </Item>
          </div>
        ))}
        {groups.length === 0 && <>{emptyLabel}</>}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
