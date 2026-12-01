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
} as const satisfies Record<string, ResourceDescriptor>;
