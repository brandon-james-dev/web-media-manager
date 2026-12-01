import { setTagWriterProvider } from "@/core/ports";
import { TagLibMetadataWriter } from "./writer";

/**
 * Binds the tag-writing port to the tag library implementation.
 *
 * Kept out of `registerBrowserStoreProvider` so persistence does not import
 * `lib/metadata`: metadata already depends on persistence for its stores, and
 * the reverse edge closed a cycle. Bootstrap calls this alongside the store
 * provider.
 *
 * @example
 * ```ts
 * registerTagLibTagWriter();
 * ```
 */
export function registerTagLibTagWriter(): void {
  setTagWriterProvider(() => new TagLibMetadataWriter());
}
