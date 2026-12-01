/**
 * Resource descriptor shapes and the helpers that build them.
 *
 * Kept apart from the registry so a per-namespace resource file can import the
 * helpers without importing the registry that assembles it.
 *
 * @example
 * ```ts
 * export const aboutResources = {
 *   "about.title": text("Title of the about dialog."),
 * };
 * ```
 *
 * @module
 */

/** A fixed string. */
export interface TextResourceDescriptor {
  readonly kind: "text";
  /** What the text is for, written for translators and theme authors. */
  readonly description: string;
}

/** A string with positional placeholders `{0}`, `{1}`, ... */
export interface TemplateResourceDescriptor {
  readonly kind: "template";
  readonly description: string;
  /** Placeholder names, in positional order: `params[0]` fills `{0}`. */
  readonly params: readonly string[];
}

/** A count-driven string, one entry per CLDR plural category. */
export interface PluralResourceDescriptor {
  readonly kind: "plural";
  readonly description: string;
  /** Placeholder names, in positional order: `params[0]` is the count. */
  readonly params: readonly string[];
}

export type ResourceDescriptor =
  | TextResourceDescriptor
  | TemplateResourceDescriptor
  | PluralResourceDescriptor;

/**
 * The CLDR plural categories, in canonical order. A language uses a subset of
 * them; `getPluralCategories` reports which.
 */
export const PLURAL_CATEGORIES = [
  "zero",
  "one",
  "two",
  "few",
  "many",
  "other",
] as const;

export type PluralCategory = (typeof PLURAL_CATEGORIES)[number];

/** Declares a fixed-string resource. */
export function text(description: string): TextResourceDescriptor {
  return { kind: "text", description };
}

/** Declares a positional-template resource. */
export function template<const P extends readonly string[]>(
  description: string,
  params: P
): { readonly kind: "template"; readonly description: string; readonly params: P } {
  return { kind: "template", description, params };
}

/** Declares a count-driven plural resource. */
export function plural<const P extends readonly string[]>(
  description: string,
  params: P
): { readonly kind: "plural"; readonly description: string; readonly params: P } {
  return { kind: "plural", description, params };
}
