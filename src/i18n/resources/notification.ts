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
  "notification.jobTypeSourceRemove": text(
    "Job name for a music source removal."
  ),
  "notification.jobTypeOfflineDownload": text(
    "Job name for an offline download."
  ),
  "notification.notAvailableOffline": text(
    "Toast title when queued songs are not downloaded."
  ),
  "notification.skippedNotOffline": plural(
    "Toast detail for songs skipped because they are not downloaded.",
    ["count"]
  ),
} as const satisfies Record<string, ResourceDescriptor>;
