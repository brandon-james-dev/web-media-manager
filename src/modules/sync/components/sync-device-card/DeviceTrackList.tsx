import { Minus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import type { SyncDevice } from "@/modules/sync/models";

/** The songs tab: one row per track on the device. */
export function DeviceTrackList({
  device,
  selected,
  disabled,
  onToggle,
  onRemoveRequest,
}: {
  device: SyncDevice;
  selected: ReadonlySet<number>;
  disabled: boolean;
  onToggle: (trackIds: number[]) => void;
  onRemoveRequest: (label: string, trackIds: number[]) => void;
}) {
  const tracks = device.media?.tracks ?? [];

  return (
    <ScrollArea className="min-h-0 flex-1 rounded-md border py-0.5 px-1.5 overflow-y-auto">
      <div className="w-max min-w-full divide-y">
        {tracks.map((track) => (
          <div key={track.id}>
            <Item className="p-0.5">
              <Checkbox
                checked={selected.has(track.id)}
                disabled={disabled}
                aria-label={`Select ${track.title ?? "Unknown Track"}`}
                onCheckedChange={() => onToggle([track.id])}
              />

              <ItemContent className="flex flex-row gap-2">
                <ItemTitle>{track.title}</ItemTitle>
                <ItemDescription>{track.artist}</ItemDescription>
              </ItemContent>

              <button
                type="button"
                className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent/15 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                title={`Remove ${track.title} from this device`}
                aria-label={`Remove ${track.title} from this device`}
                disabled={disabled}
                onClick={() =>
                  onRemoveRequest(track.title ?? "Unknown Track", [track.id])
                }
              >
                <Minus className="size-3" />
              </button>
            </Item>
          </div>
        ))}
        {tracks.length === 0 && <>No tracks</>}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
