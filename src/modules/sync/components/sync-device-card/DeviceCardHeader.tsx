import {
  ArrowDownToLine,
  Check,
  Database,
  Disc3,
  HardDrive,
  Headphones,
  Image,
  ListMusic,
  Pencil,
  RotateCw,
  Speaker,
  Usb,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardHeader } from "@/components/ui/card";
import { cn } from "cn";
import type { SyncDevice } from "@/modules/sync/models";

/**
 * The card header: the device's name, model and capability badges, its
 * connection state and storage line, and the manage and rescan buttons.
 */
export function DeviceCardHeader({
  device,
  storageLabel,
  isEditing,
  isSyncing,
  isReadingDevices,
  manageTitle,
  onToggleManage,
  onRescan,
}: {
  device: SyncDevice;
  storageLabel: string | null;
  isEditing: boolean;
  isSyncing: boolean;
  isReadingDevices: boolean;
  manageTitle: string;
  onToggleManage: () => void;
  onRescan: () => void;
}) {
  return (
    <CardHeader className="relative overflow-hidden rounded-t-xl border-b bg-accent/10 py-2.5">
      {/* Decorative watermark: device and sync glyphs behind the header
          content, echoing the accent icon treatment of the add-source list. */}
      <div
        className="pointer-events-none absolute inset-0 select-none text-accent/10"
        aria-hidden="true"
      >
        <Usb className="absolute -left-2 -top-3 size-16 rotate-12" />

        <Headphones className="absolute left-1/4 -bottom-3 size-12 -rotate-12" />

        <Disc3 className="absolute left-1/2 -top-4 size-14 rotate-6" />

        <Speaker className="absolute right-1/3 -bottom-4 size-12 -rotate-6" />

        <ArrowDownToLine className="absolute -top-2 right-12 size-10 rotate-12" />

        <HardDrive className="absolute -right-3 bottom-0 size-16 -rotate-12" />
      </div>

      <div className="relative flex flex-col gap-3 @xl/card-header:flex-row @xl/card-header:items-start @xl/card-header:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent ring-1 ring-accent/20"
            aria-hidden="true"
          >
            <Usb className="size-4" />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="truncate font-semibold text-foreground">
                {device.name}
              </span>

              {device.model && (
                <span className="truncate text-sm text-muted-foreground">
                  {device.model}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="gap-1 text-foreground">
                <ArrowDownToLine className="size-3" />
                Sync
              </Badge>

              {device.capabilities.database && (
                <Badge variant="secondary" className="gap-1 text-foreground">
                  <Database className="size-3" />
                  Database
                </Badge>
              )}

              {device.capabilities.artwork && (
                <Badge variant="secondary" className="gap-1 text-foreground">
                  <Image className="size-3" />
                  Artwork
                </Badge>
              )}

              {device.capabilities.playlists && (
                <Badge variant="secondary" className="gap-1 text-foreground">
                  <ListMusic className="size-3" />
                  Playlists
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex flex-col gap-1.5 @xl/card-header:items-end">
            <Badge variant="outline" className="gap-1.5 bg-background">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  device.connected ? "bg-primary" : "bg-muted-foreground/40"
                )}
                aria-hidden="true"
              />
              {device.connected ? "Connected" : "Disconnected"}
            </Badge>

            {storageLabel && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {storageLabel}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant={isEditing ? "secondary" : "outline"}
              className="size-10 shrink-0 rounded-lg p-0 @xl/card-header:hidden"
              aria-pressed={isEditing}
              aria-label={manageTitle}
              disabled={isSyncing || isReadingDevices}
              title={manageTitle}
              onClick={onToggleManage}
            >
              {isEditing ? (
                <Check className="size-4" />
              ) : (
                <Pencil className="size-4" />
              )}
            </Button>
            <Button
              variant="outline"
              className={cn(
                "size-10 shrink-0 rounded-lg p-0",
                isReadingDevices && "border-foreground/40 text-foreground"
              )}
              disabled={isSyncing || isReadingDevices}
              title={
                isReadingDevices
                  ? "Reading the device library"
                  : isSyncing
                    ? "Rescanning is unavailable while a sync is running"
                    : "Rescan for connected devices"
              }
              aria-label="Rescan for connected devices"
              aria-busy={isReadingDevices}
              onClick={onRescan}
            >
              <RotateCw
                className={cn("size-4", isReadingDevices && "animate-spin")}
              />
            </Button>
          </div>
        </div>
      </div>
    </CardHeader>
  );
}
