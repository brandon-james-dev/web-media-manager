/**
 * Restores the jobs a previous session left unfinished and returns the ids of
 * the sources whose import was restored, so the startup resync does not queue
 * a second run for them.
 *
 * Lives in `system` rather than `jobs` because `lib/background-jobs` already
 * imports `@/core/jobs` for the job contracts; a `core/jobs` wrapper would
 * close that folder cycle.
 *
 * @example
 * ```ts
 * const restored = await resumeInterruptedJobs();
 * await resyncAllSources(restored);
 * ```
 */
export { resumeInterruptedJobs } from "@/lib/background-jobs";
