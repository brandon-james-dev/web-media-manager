import { plural, template, text, type ResourceDescriptor } from "../../../i18n/resources/descriptors";

/** Resource descriptors for the `sync` namespace. */
export const syncResources = {
  "sync.title": text("The device sync area."),
  "sync.queue": text("Songs waiting to be copied to a device."),
  "sync.devices": text("Devices available for sync."),
  "sync.noDevices": text("Shown when no sync device is configured."),
  "sync.addDevice": text("Starts adding a sync device."),
  "sync.start": text("Starts copying queued songs to a device."),
  "sync.cancel": text("Cancels a running sync."),
  "sync.addToQueue": text("Queues the selected songs for the next device sync."),
  "sync.removeFromQueue": text("Takes the selected songs out of the sync queue."),
  "sync.removeFromDevice": text(
    "Deletes the selected tracks from the connected device."
  ),
  "sync.syncing": text("Shown in the sync queue header while a sync is running."),
  "sync.readingDevices": text(
    "Shown while a connected device's library is being read."
  ),
  "sync.readingDevice": template(
    "Shown while a named device's library is being read.",
    ["device"]
  ),
  "sync.readingDeviceProgress": template(
    "Shown while a named device's library is being read, with the tracks read so far.",
    ["device", "completed", "total"]
  ),
  "sync.readingDeviceTracks": template(
    "Track counter under the device reading message.",
    ["completed", "total"]
  ),
  "sync.readingDeviceHint": text(
    "Shown under the device reading message before the track count is known."
  ),
  "sync.completed": text("Shown in the sync queue header once a sync has finished."),
  "sync.progressCancel": text(
    "Accessible name of the sync progress bar, which cancels the run."
  ),
  "sync.clearQueueAction": text("Confirms clearing the queue of synced tracks."),
  "sync.clearQueueTitle": text(
    "Title of the dialog that confirms clearing the synced queue."
  ),
  "sync.clearQueueHint": text(
    "Tooltip for the button that clears the synced queue."
  ),
  "sync.clearQueueLabel": text(
    "Accessible name of the button that clears a finished sync queue."
  ),
  "sync.clearQueueDescription": plural(
    "Explains that clearing the queue keeps the synced tracks on the device.",
    ["count"]
  ),
  "sync.emptyQueueHint": text("Tooltip for the sync button while the queue is empty."),
  "sync.syncQueued": plural(
    "Tooltip for the sync button, naming how many tracks are queued.",
    ["count"]
  ),
  "sync.syncQueueToDevice": text(
    "Accessible name of the button that writes the queue to the device."
  ),
  "sync.selectAllQueued": text(
    "Accessible name of the button that selects every queued track."
  ),
  "sync.selectAllSynced": text(
    "Accessible name of the button that selects every track on the device."
  ),
  "sync.removeSelectedCount": template(
    "Removes the selected queued tracks, naming how many there are.",
    ["count"]
  ),
  "sync.removeSelectedTracks": template(
    "Accessible name of the button that removes the selected queued tracks.",
    ["count"]
  ),
  "sync.removeSelectedFromDevice": template(
    "Removes the selected tracks from the device, naming how many there are.",
    ["count"]
  ),
  "sync.removeSelectedTracksFromDevice": template(
    "Accessible name of the button that removes the selected tracks from the device.",
    ["count"]
  ),
  "sync.trackCount": plural(
    "Track count and size, shown beside the queue count.",
    ["count", "size"]
  ),
  "sync.syncedToDevice": text(
    "Shown on a queued track that has been written to the device."
  ),
  "sync.dropToQueue": text(
    "Shown in an empty sync queue, inviting a track drop."
  ),
  "sync.refreshDevice": text("Re-reads the tracks stored on the device."),
  "sync.rereadDevice": text(
    "Tooltip for the button that re-reads the device's contents."
  ),
  "sync.nothingSynced": text("Shown when the device holds no tracks."),

  // visualizer
  "sync.removingTracks": text(
    "Progress heading for a device track removal."
  ),
  "sync.jobTypeDeviceSync": text("Job name for a device sync."),
  "sync.jobTypeDeviceRemove": text("Job name for a device removal."),
  "sync.alreadyOnDevice": text(
    "Toast title when queued songs are already on the device."
  ),
  "sync.skippedOnDevice": plural(
    "Toast detail for songs skipped because they are already on the device.",
    ["count"]
  ),
  "sync.noSongsToSync": text(
    "Toast title when a sync starts with an empty queue."
  ),
  "sync.noSongsToSyncDetail": text(
    "Toast detail explaining that the sync queue was empty."
  ),
  "sync.permissionDenied": text(
    "Toast title when the browser refuses write access to the device."
  ),
  "sync.permissionDeniedDetail": text(
    "Toast detail explaining that the device must be re-selected to grant write access."
  ),
  "sync.theDevice": text(
    "Stand-in for a device name when the device is unknown."
  ),
  "sync.syncCanceled": text("Toast title when a device sync stops."),
  "sync.syncCanceledDetail": template(
    "Toast detail naming the device whose sync stopped.",
    ["device"]
  ),
  "sync.syncError": text("Toast title when a device sync fails."),
  "sync.syncErrorDetail": template(
    "Toast detail naming the device whose sync did not finish.",
    ["device"]
  ),
  "sync.deviceRefreshError": text(
    "Toast title when the device listing cannot be re-read."
  ),
  "sync.deviceRefreshErrorDetail": template(
    "Toast detail carrying the error from the device re-read.",
    ["error"]
  ),
  "sync.nothingWritten": template(
    "Toast title when a sync wrote nothing to the named device.",
    ["device"]
  ),
  "sync.tracksNotSynced": plural(
    "Toast title for tracks that were not synced.",
    ["count"]
  ),
  "sync.tracksSkippedDetail": plural(
    "Toast detail for tracks that could not be read.",
    ["count"]
  ),
  "sync.tracksNotFound": plural(
    "Toast title for tracks missing from the re-read device.",
    ["count", "device"]
  ),
  "sync.tracksUnverifiedDetail": plural(
    "Toast detail for tracks written but not found on the device.",
    ["count"]
  ),
  "sync.syncedTo": template(
    "Toast title naming the device a sync wrote to.",
    ["device"]
  ),
  "sync.tracksWritten": plural(
    "Toast detail for tracks written to the device.",
    ["count"]
  ),
  "sync.removeTracksError": text(
    "Toast title when removing tracks from a device fails."
  ),
  "sync.tracksRemoved": text(
    "Toast title after tracks are removed from a device."
  ),
  "sync.tracksRemovedDetail": plural(
    "Toast detail for tracks removed from the named device.",
    ["count", "device"]
  ),
  "sync.addDeviceError": text(
    "Toast title when adding a device fails."
  ),
  "sync.deviceNotAvailable": text(
    "Toast title when the device to sync is not connected."
  ),
  "sync.deviceNotAvailableDetail": template(
    "Toast detail naming the device that is no longer connected.",
    ["device"]
  ),
  "sync.syncStartError": text(
    "Toast title when a device sync cannot start."
  ),
  "sync.deviceAdded": text("Toast title after a device is added."),
  "sync.deviceAddedDetail": template(
    "Toast detail naming the device that connected.",
    ["device"]
  ),
  "sync.deviceAddError": text(
    "Toast title when adding a device raises an error."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
