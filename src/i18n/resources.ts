/**
 * WMM resource registry.
 *
 * The stable, application-owned contract for user-facing text. React
 * components and (later) XML themes reference a RESOURCE KEY such as
 * `playback.playPause`; the active language pack supplies the text. A theme
 * never ships its own strings for app concepts, so every theme is translated
 * the moment a language pack is.
 *
 * Resource keys sit alongside the command/event taxonomy in
 * `src/events/taxonomy.ts` and follow the same rules:
 *
 *  - Each key is defined ONCE, as a key of `WMM_RESOURCES`. The key union,
 *    runtime key list, and pack shape are all DERIVED from that record.
 *  - Keys are a stable public contract. Themes will reference them by name,
 *    so renaming or removing one is a breaking change; adding one is not.
 *  - The registry is the safety boundary for theme references. A theme
 *    attribute such as `labelKey="..."` is only valid when the name exists
 *    here (`isWmmResourceKey`); unknown names are rejected, never rendered.
 *
 * Kinds:
 *  - `text`: a fixed string (`<Text resourceKey="library.artists" />`).
 *  - `template`: a string with positional placeholders `{0}`, `{1}`, ... that
 *    a caller fills with arguments today, and that a future binding layer can
 *    fill with bound values (`<Text templateKey="playback.nowPlayingFormat"
 *    bindings="player.currentTrack.artist, player.currentTrack.title" />`).
 *    `params` names each placeholder in order; its length is the arity every
 *    translation and every caller must honour.
 *  - `plural`: a count-driven string registered ONCE under its base key. The
 *    pack supplies one entry per CLDR plural category the language uses,
 *    suffixed with the capitalised category (`library.songCountOne`,
 *    `library.songCountOther`); `params[0]` is the count and fills `{0}`.
 */

// ------------------------------------------------------------- namespaces
/** Top-level resource namespaces: the first segment of every key. */
export const WMM_RESOURCE_NAMESPACES = [
  "about",
  "app",
  "common",
  "playback",
  "library",
  "playlist",
  "sync",
  "visualizer",
  "metadata",
  "settings",
  "navigation",
  "layout",
  "search",
  "source",
  "notification",
  "oauth",
  "tv",
] as const;

export type WmmResourceNamespace = (typeof WMM_RESOURCE_NAMESPACES)[number];

/**
 * A valid key: a known namespace followed by one or more lowerCamelCase
 * segments, dot separated (`playback.playPause`, `settings.accentColor`).
 */
export const WMM_RESOURCE_KEY_PATTERN = new RegExp(
  `^(?:${WMM_RESOURCE_NAMESPACES.join("|")})(?:\\.[a-z][a-zA-Z0-9]*)+$`
);


import {
  PLURAL_CATEGORIES,
  WMM_RESOURCES,
  type PluralCategory,
  type ResourceDescriptor,
} from "./resources/index";

export {
  PLURAL_CATEGORIES,
  WMM_RESOURCES,
  plural,
  template,
  text,
} from "./resources/index";
export type {
  PluralCategory,
  PluralResourceDescriptor,
  ResourceDescriptor,
  TemplateResourceDescriptor,
  TextResourceDescriptor,
} from "./resources/index";

// ---------------------------------------------------------------- derived
/** Every resource key (derived). */
export type WmmResourceKey = keyof typeof WMM_RESOURCES;

/** Keys whose resource is a positional template (derived). */
export type WmmTemplateKey = {
  [K in WmmResourceKey]: (typeof WMM_RESOURCES)[K] extends { kind: "template" }
    ? K
    : never;
}[WmmResourceKey];

/** Keys whose resource is a count-driven plural (derived). */
export type WmmPluralKey = {
  [K in WmmResourceKey]: (typeof WMM_RESOURCES)[K] extends { kind: "plural" }
    ? K
    : never;
}[WmmResourceKey];

/** Keys whose resource is fixed text (derived). */
export type WmmTextKey = Exclude<
  WmmResourceKey,
  WmmTemplateKey | WmmPluralKey
>;

/** A value that can fill a template placeholder. */
export type ResourceArg = string | number;

/** The positional arguments a template takes: one per declared param. */
export type TemplateArgs<K extends WmmTemplateKey> =
  (typeof WMM_RESOURCES)[K] extends { params: infer P extends readonly string[] }
    ? { readonly [I in keyof P]: ResourceArg }
    : never;

/**
 * The positional arguments a plural takes: the count first, then one per
 * remaining declared param.
 */
export type PluralArgs<K extends WmmPluralKey> =
  (typeof WMM_RESOURCES)[K] extends { params: infer P extends readonly string[] }
    ? { readonly [I in keyof P]: I extends "0" ? number : ResourceArg }
    : never;

/**
 * Rest-parameter shape for lookups: no arguments for text, exactly one
 * argument tuple for a template or a plural. `t("playback.next")`,
 * `t("playback.nowPlayingFormat", [artist, title])` and
 * `t("library.songCount", [count])` all type-check; mixing them up does not.
 */
export type ResourceArgs<K extends WmmResourceKey> = K extends WmmTemplateKey
  ? [args: TemplateArgs<K>]
  : K extends WmmPluralKey
    ? [args: PluralArgs<K>]
    : [];

/**
 * The shape a complete pack implements: exactly one string per key, and one
 * string per plural form. The default pack declares
 * `satisfies DefaultLanguagePack`, so a missing key, a missing English plural
 * form or an unknown key is a compile error; a CSV pack is partial and falls
 * back to the default language for a key it does not translate.
 */
export type LanguageResources = {
  readonly [K in WmmTextKey | WmmTemplateKey]: string;
} & {
  readonly [K in WmmPluralKey as `${K}${Capitalize<
    "one" | "other"
  >}`]: string;
} & {
  readonly [K in WmmPluralKey as `${K}${Capitalize<
    Exclude<PluralCategory, "one" | "other">
  >}`]?: string;
};

/** Runtime list of every key, in registry order (derived). */
export const WMM_RESOURCE_KEYS = Object.keys(WMM_RESOURCES) as WmmResourceKey[];

const KEY_SET: ReadonlySet<string> = new Set(WMM_RESOURCE_KEYS);

/** Type guard: is a name a known resource key? (theme validation boundary) */
export function isWmmResourceKey(name: string): name is WmmResourceKey {
  return KEY_SET.has(name);
}

/** Type guard: is a known key a template resource? */
export function isTemplateResource(key: WmmResourceKey): key is WmmTemplateKey {
  return WMM_RESOURCES[key].kind === "template";
}

/** Type guard: is a known key a count-driven plural? */
export function isPluralResource(key: WmmResourceKey): key is WmmPluralKey {
  return WMM_RESOURCES[key].kind === "plural";
}

/** The pack key that holds one plural category's text. */
export function pluralFormKey(
  base: WmmPluralKey,
  category: PluralCategory
): `${WmmPluralKey}${Capitalize<PluralCategory>}` {
  const suffix = category.charAt(0).toUpperCase() + category.slice(1);
  return `${base}${suffix}` as `${WmmPluralKey}${Capitalize<PluralCategory>}`;
}

/** The plural categories a language uses, in canonical order. */
export function getPluralCategories(language: string): PluralCategory[] {
  try {
    const used = new Intl.PluralRules(language).resolvedOptions()
      .pluralCategories;
    return PLURAL_CATEGORIES.filter((category) => used.includes(category));
  } catch {
    return ["one", "other"];
  }
}

/** Every pack key a language needs, in registry order, plurals expanded. */
export function getLanguagePackKeys(
  language: string,
  namespace?: string
): string[] {
  const categories = getPluralCategories(language);
  return WMM_RESOURCE_KEYS.filter(
    (key) => namespace === undefined || getResourceNamespace(key) === namespace
  ).flatMap((key) =>
    isPluralResource(key)
      ? categories.map((category) => pluralFormKey(key, category))
      : [key]
  );
}

export function getResourceDescriptor(key: WmmResourceKey): ResourceDescriptor {
  return WMM_RESOURCES[key];
}

/** The number of positional arguments a resource takes (0 for text). */
export function getResourceArity(key: WmmResourceKey): number {
  const descriptor: ResourceDescriptor = WMM_RESOURCES[key];
  return descriptor.kind === "text" ? 0 : descriptor.params.length;
}

export function getResourceNamespace(key: WmmResourceKey): WmmResourceNamespace {
  return key.slice(0, key.indexOf(".")) as WmmResourceNamespace;
}

// ----------------------------------------------------------- SDK manifest
/** One resource as published to theme tooling. */
export interface ResourceManifestEntry {
  key: WmmResourceKey;
  namespace: WmmResourceNamespace;
  kind: ResourceDescriptor["kind"];
  description: string;
  params: readonly string[];
}

/**
 * The resource half of the future Theme SDK manifest: plain JSON-safe data
 * that tooling can merge with `WMM_COMMAND_NAMES` and `WMM_EVENT_NAMES`.
 */
export function exportResourceManifest(): ResourceManifestEntry[] {
  return WMM_RESOURCE_KEYS.map((key) => {
    const descriptor: ResourceDescriptor = WMM_RESOURCES[key];
    return {
      key,
      namespace: getResourceNamespace(key),
      kind: descriptor.kind,
      description: descriptor.description,
      params: descriptor.kind === "text" ? [] : [...descriptor.params],
    };
  });
}
