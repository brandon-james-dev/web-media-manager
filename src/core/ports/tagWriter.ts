import type { ITagData } from "@/kernel/contracts";
import type { MetadataRating } from "@/kernel/metadata";

/**
 * Writes tags into a file's bytes.
 *
 * The persistence layer needs this to save a song edit back to disk, but the
 * concrete implementation is a metadata concern (it loads a tag library), so
 * the store reads it through this port instead of importing it. The browser
 * binding registers the tag-library writer during bootstrap; a server or native
 * binding can register its own.
 *
 * @example
 * ```ts
 * const bytes = await getTagWriter().writeTags(file, { title: "Song" });
 * ```
 */
export interface TagWriter {
  /** Returns the file's bytes with the given tags applied. */
  writeTags(file: File, tags: Partial<ITagData>): Promise<Uint8Array>;
  /** Returns the file's bytes with the given ratings applied. */
  writeRatings(
    file: File,
    ratings: readonly MetadataRating[]
  ): Promise<Uint8Array>;
}

let provider: (() => TagWriter) | null = null;

/** Register the platform's tag writer before it is first used. */
export function setTagWriterProvider(next: () => TagWriter): void {
  provider = next;
}

/** The registered tag writer. */
export function getTagWriter(): TagWriter {
  if (!provider) {
    throw new Error(
      "[core/ports/tagWriter] No tag writer registered — call setTagWriterProvider() during bootstrap."
    );
  }
  return provider();
}
