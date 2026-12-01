import { text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `app` namespace. */
export const appResources = {
  "app.title": text("Application name shown in the top bar."),
} as const satisfies Record<string, ResourceDescriptor>;
