import { plural, template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `notification` namespace. */
export const notificationResources = {
  "notification.songUpdated": text(
    "Toast title shown after a song's tags are saved."
  ),
  "notification.songUpdatedDetail": template(
    "Toast detail naming the song whose tags were saved.",
    ["title", "artist"]
  ),
  "notification.empty": text(
    "Shown in the notification list when it holds nothing."
  ),
  "notification.title": text(
    "Accessible name of the button that opens the notification list."
  ),
  "notification.importingSongs": text(
    "Progress heading for the song phase of an import."
  ),
  "notification.importingPlaylists": text(
    "Progress heading for the playlist phase of an import."
  ),
  "notification.playlistsPhase": text(
    "Toast title while an import is in its playlist phase."
  ),
  "notification.generatingThumbnails": text(
    "Progress heading for thumbnail generation."
  ),
  "notification.downloadingSongs": text(
    "Progress heading for a bulk offline download."
  ),
  "notification.removingTracks": text(
    "Progress heading for a device track removal."
  ),
  "notification.removingMusicSource": text(
    "Progress heading for a music source removal."
  ),
  "notification.completed": text(
    "State word shown when a progress step has finished."
  ),
  "notification.progressCount": template(
    "Progress count of finished items out of the total.",
    ["completed", "total"]
  ),
  "notification.playlistCount": plural("Playlist count.", ["count"]),
  "notification.songCount": plural("Song count.", ["count"]),
  "notification.trackCount": plural("Track count.", ["count"]),
  "notification.failedCount": template(
    "Count of items that failed.",
    ["count"]
  ),
  "notification.started": text("Detail shown when a job starts."),
  "notification.finishedSuccessfully": text(
    "Detail shown when a job finishes."
  ),
  "notification.unknownError": text(
    "Fallback detail when a job fails without a message."
  ),
  "notification.job": text("Fallback job name when an event carries none."),
  "notification.jobStarted": template("Toast title when a job starts.", [
    "jobType",
  ]),
  "notification.jobCompleted": template("Toast title when a job finishes.", [
    "jobType",
  ]),
  "notification.jobFailed": template("Toast title when a job fails.", [
    "jobType",
  ]),
  "notification.jobCanceled": template("Toast title when a job is canceled.", [
    "jobType",
  ]),
  "notification.jobTypeThumbnailGeneration": text(
    "Job name for thumbnail generation."
  ),
  "notification.jobTypeBulkImport": text("Job name for a bulk import."),
  "notification.jobTypeBulkEdit": text("Job name for a bulk edit."),
  "notification.jobTypeDeviceSync": text("Job name for a device sync."),
  "notification.jobTypeDeviceRemove": text("Job name for a device removal."),
  "notification.jobTypeSourceRemove": text(
    "Job name for a music source removal."
  ),
  "notification.jobTypeOfflineDownload": text(
    "Job name for an offline download."
  ),
  "notification.alreadyOnDevice": text(
    "Toast title when queued songs are already on the device."
  ),
  "notification.skippedOnDevice": plural(
    "Toast detail for songs skipped because they are already on the device.",
    ["count"]
  ),
  "notification.notAvailableOffline": text(
    "Toast title when queued songs are not downloaded."
  ),
  "notification.skippedNotOffline": plural(
    "Toast detail for songs skipped because they are not downloaded.",
    ["count"]
  ),
  "notification.noSongsToSync": text(
    "Toast title when a sync starts with an empty queue."
  ),
  "notification.noSongsToSyncDetail": text(
    "Toast detail explaining that the sync queue was empty."
  ),
  "notification.theDevice": text(
    "Stand-in for a device name when the device is unknown."
  ),
  "notification.syncCanceled": text("Toast title when a device sync stops."),
  "notification.syncCanceledDetail": template(
    "Toast detail naming the device whose sync stopped.",
    ["device"]
  ),
  "notification.syncError": text("Toast title when a device sync fails."),
  "notification.syncErrorDetail": template(
    "Toast detail naming the device whose sync did not finish.",
    ["device"]
  ),
  "notification.deviceRefreshError": text(
    "Toast title when the device listing cannot be re-read."
  ),
  "notification.deviceRefreshErrorDetail": template(
    "Toast detail carrying the error from the device re-read.",
    ["error"]
  ),
  "notification.nothingWritten": template(
    "Toast title when a sync wrote nothing to the named device.",
    ["device"]
  ),
  "notification.tracksNotSynced": plural(
    "Toast title for tracks that were not synced.",
    ["count"]
  ),
  "notification.tracksSkippedDetail": plural(
    "Toast detail for tracks that could not be read.",
    ["count"]
  ),
  "notification.tracksNotFound": plural(
    "Toast title for tracks missing from the re-read device.",
    ["count", "device"]
  ),
  "notification.tracksUnverifiedDetail": plural(
    "Toast detail for tracks written but not found on the device.",
    ["count"]
  ),
  "notification.syncedTo": template(
    "Toast title naming the device a sync wrote to.",
    ["device"]
  ),
  "notification.tracksWritten": plural(
    "Toast detail for tracks written to the device.",
    ["count"]
  ),
  "notification.removeTracksError": text(
    "Toast title when removing tracks from a device fails."
  ),
  "notification.tracksRemoved": text(
    "Toast title after tracks are removed from a device."
  ),
  "notification.tracksRemovedDetail": plural(
    "Toast detail for tracks removed from the named device.",
    ["count", "device"]
  ),
  "notification.addDeviceError": text(
    "Toast title when adding a device fails."
  ),
  "notification.deviceNotAvailable": text(
    "Toast title when the device to sync is not connected."
  ),
  "notification.deviceNotAvailableDetail": template(
    "Toast detail naming the device that is no longer connected.",
    ["device"]
  ),
  "notification.syncStartError": text(
    "Toast title when a device sync cannot start."
  ),
  "notification.deviceAdded": text("Toast title after a device is added."),
  "notification.deviceAddedDetail": template(
    "Toast detail naming the device that connected.",
    ["device"]
  ),
  "notification.deviceAddError": text(
    "Toast title when adding a device raises an error."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
