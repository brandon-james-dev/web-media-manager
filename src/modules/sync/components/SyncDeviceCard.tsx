import { motion } from "motion/react";
import { Check, Minus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";
import { useCallback, useState } from "react";
import { formatBytes } from "@/core/format";
import type { SyncDevice } from "@/modules/sync/models";
import { useSync } from "../hooks/useSync";
import { SyncStat } from "./SyncStat";
import {
  DeviceCardHeader,
  DeviceGroupList,
  DeviceStorageBar,
  DeviceTrackList,
  RemoveFromDeviceDialog,
  useDeviceGrouping,
  useDeviceStorage,
  type DeviceView,
} from "./sync-device-card";

/**
 * One connected device: its header, storage bar, track totals and the library
 * it holds, grouped by song, album, artist, genre or playlist. Removal
 * controls only appear while managing, so the card reads as a library by
 * default.
 */
export function SyncDeviceCard({
  device,
  splashToken = 0,
}: {
  device: SyncDevice;
  /** Bumped when a synced track lands, pulsing the card. */
  splashToken?: number;
}) {
  const [view, setView] = useState<DeviceView>("songs");
  const [isRemoving, setIsRemoving] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<{
    label: string;
    trackIds: number[];
  } | null>(null);

  // On-device ids ticked for a bulk removal. Cleared whenever the tab changes
  // so a selection made in one grouping cannot be removed from another.
  const [selected, setSelected] = useState<Set<number>>(new Set());

  // Removal controls (row checkboxes, per-row minus, the selection bar) only
  // appear while editing, so the card reads as a library by default.
  const [isEditing, setIsEditing] = useState(false);

  const {
    refreshDevices,
    removeTracksFromDevice,
    isSyncing,
    isReadingDevices,
  } = useSync();

  const toggleIds = useCallback((ids: number[]) => {
    setSelected((current) => {
      const next = new Set(current);
      const allSelected = ids.every((id) => next.has(id));

      for (const id of ids) {
        if (allSelected) next.delete(id);
        else next.add(id);
      }

      return next;
    });
  }, []);

  const clearSelection = useCallback(() => setSelected(new Set()), []);

  const manageTitle = isSyncing
    ? "Management is unavailable while a sync is running"
    : isEditing
      ? "Stop managing tracks on this device"
      : "Manage tracks on this device";

  function toggleManage() {
    setIsEditing((current) => !current);
    clearSelection();
  }

  const { usedBytes, queuedBytes, storage, storageLabel } =
    useDeviceStorage(device);
  const { albums, artists, genres, playlists } = useDeviceGrouping(device);

  // Every removal control shares the same gate: the device must be connected
  // and neither a sync nor a rescan may be running.
  const removalDisabled =
    !device.connected || isSyncing || isReadingDevices;

  function requestRemove(label: string, trackIds: number[]) {
    setPendingRemove({ label, trackIds });
  }

  function confirmRemove(trackIds: number[]) {
    // Close on the click, not on the job: the run reports through a
    // notification, and a dialog that waits for a worker job can outlive it
    // and never disappear.
    setPendingRemove(null);
    clearSelection();
    setIsRemoving(true);

    void removeTracksFromDevice(device, trackIds).finally(() => {
      setIsRemoving(false);
    });
  }

  return (
    <Card className="relative h-full min-h-0 pt-0">
      {/* Landing splash: a synced track's chip has just arrived from the
          queue, so the card pulses once in the accent colour. */}
      {splashToken > 0 && (
        <motion.div
          key={splashToken}
          className="pointer-events-none absolute inset-0 z-raised rounded-xl ring-2 ring-accent"
          initial={{ opacity: 0.85 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          aria-hidden="true"
        />
      )}

      <DeviceCardHeader
        device={device}
        storageLabel={storageLabel}
        isEditing={isEditing}
        isSyncing={isSyncing}
        isReadingDevices={isReadingDevices}
        manageTitle={manageTitle}
        onToggleManage={toggleManage}
        onRescan={() => void refreshDevices()}
      />

      {device.connected && (
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
          {storage && usedBytes != null && (
            <DeviceStorageBar
              usedBytes={usedBytes}
              queuedBytes={queuedBytes}
              storage={storage}
            />
          )}

          <div className="grid grid-cols-3 gap-2">
            <SyncStat
              label={
                (device.media?.tracks.length ?? 0) === 1 ? "Track" : "Tracks"
              }
              value={device.media?.tracks.length ?? 0}
            />

            <SyncStat
              label={
                (device.media?.playlists.length ?? 0) === 1
                  ? "Playlist"
                  : "Playlists"
              }
              value={device.media?.playlists.length ?? 0}
            />

            <SyncStat
              label="Used"
              value={usedBytes == null ? "—" : formatBytes(usedBytes)}
            />
          </div>

          <Tabs
            value={view}
            onValueChange={(next) => {
              setView(next as DeviceView);
              clearSelection();
            }}
            className={cn(
              "@container/device-tabs flex min-h-0 flex-1 flex-col",
              !isEditing &&
                "**:data-[slot=checkbox]:hidden [&_button[aria-label^='Remove']]:hidden"
            )}
          >
            <div className="flex items-center gap-2">
              <TabsList>
                <TabsTrigger value="songs">Songs</TabsTrigger>
                <TabsTrigger value="albums">Albums</TabsTrigger>
                <TabsTrigger value="artists">Artists</TabsTrigger>
                <TabsTrigger value="genres">Genres</TabsTrigger>
                <TabsTrigger value="playlists">Playlists</TabsTrigger>
              </TabsList>

              <div className="ml-auto flex items-center gap-1.5">
                {isEditing && selected.size > 0 && (
                  <>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {selected.size} selected
                    </span>

                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={removalDisabled || isRemoving}
                      onClick={() =>
                        requestRemove(
                          `${selected.size} selected track${
                            selected.size === 1 ? "" : "s"
                          }`,
                          [...selected]
                        )
                      }
                    >
                      <Minus />
                      Remove
                    </Button>

                    <Button size="sm" variant="ghost" onClick={clearSelection}>
                      Clear
                    </Button>
                  </>
                )}

                <Button
                  size="sm"
                  variant={isEditing ? "secondary" : "outline"}
                  className="hidden shrink-0 @xl/device-tabs:inline-flex"
                  aria-pressed={isEditing}
                  disabled={isSyncing || isReadingDevices}
                  title={manageTitle}
                  onClick={toggleManage}
                >
                  {isEditing ? <Check /> : <Pencil />}
                  Manage
                </Button>
              </div>
            </div>

            <TabsContent className="flex min-h-0 flex-1 flex-col" value="songs">
              <DeviceTrackList
                device={device}
                selected={selected}
                disabled={removalDisabled}
                onToggle={toggleIds}
                onRemoveRequest={requestRemove}
              />
            </TabsContent>

            <TabsContent className="flex min-h-0 flex-1 flex-col" value="albums">
              <DeviceGroupList
                groups={albums}
                emptyLabel="No albums"
                selected={selected}
                disabled={removalDisabled}
                onToggle={toggleIds}
                onRemoveRequest={requestRemove}
              />
            </TabsContent>

            <TabsContent
              className="flex min-h-0 flex-1 flex-col"
              value="artists"
            >
              <DeviceGroupList
                groups={artists}
                emptyLabel="No artists"
                selected={selected}
                disabled={removalDisabled}
                onToggle={toggleIds}
                onRemoveRequest={requestRemove}
              />
            </TabsContent>

            <TabsContent className="flex min-h-0 flex-1 flex-col" value="genres">
              <DeviceGroupList
                groups={genres}
                emptyLabel="No genres"
                selected={selected}
                disabled={removalDisabled}
                onToggle={toggleIds}
                onRemoveRequest={requestRemove}
              />
            </TabsContent>

            <TabsContent
              className="flex min-h-0 flex-1 flex-col"
              value="playlists"
            >
              <DeviceGroupList
                groups={playlists}
                emptyLabel="No playlists"
                selected={selected}
                disabled={removalDisabled}
                onToggle={toggleIds}
                onRemoveRequest={requestRemove}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      )}

      <RemoveFromDeviceDialog
        device={device}
        pending={pendingRemove}
        isRemoving={isRemoving}
        onCancel={() => setPendingRemove(null)}
        onConfirm={confirmRemove}
      />
    </Card>
  );
}
