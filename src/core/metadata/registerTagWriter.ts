import { registerTagLibTagWriter } from "@/lib/metadata/registerTagWriter";

/**
 * Binds the tag-writing port to the tag library implementation.
 *
 * Kept separate from the store provider so persistence does not import
 * `lib/metadata`: metadata already depends on persistence for its stores, and
 * the reverse edge would close a cycle. Bootstrap calls this alongside the
 * store provider.
 *
 * @example
 * ```ts
 * registerTagWriter();
 * ```
 */
export function registerTagWriter(): void {
  registerTagLibTagWriter();
}
