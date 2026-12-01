import type { BackgroundJob } from "@/events/background-job-events";
import type { WorkerJobState } from "@/workers";
import type { ProgressPayload } from "@/core/jobs/types";

export type { ProgressPayload };

export type JobCompletedCallback = (job: BackgroundJob) => void;

export type JobProgressCallback = (event: {
  jobId: string;
  jobType: string;
  payload: any;
}) => void;

export type ChildAggregatePayload = {
  parent: ProgressPayload;
  child: {
    state?: WorkerJobState;
    completed?: number;
    remaining?: number;
    total?: number;
    overall?: number;
  };
};
