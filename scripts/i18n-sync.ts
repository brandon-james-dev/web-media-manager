/**
 * Rewrites every language CSV from the registry.
 *
 * Run after adding, renaming or retiring a resource key:
 *
 *     npm run i18n:sync
 *
 * Two kinds of file are written:
 *
 *  - `src/i18n/locales/<tag>.csv` holds every namespace the app owns.
 *  - `src/modules/<id>/i18n/<tag>.csv` holds only that module's namespace, so a
 *    module's translations live beside its code.
 *
 * For each file the script keeps the translations it already has, adds a row
 * for every new registry key (empty translation, so the default language
 * answers until someone fills it in), drops rows whose key no longer exists,
 * and drops any column other than `key` and the language. It never changes the
 * translation of an existing row. A module's rows are moved out of the
 * app-wide file the first time it is written.
 *
 * The CSV text is read from disk rather than imported, because the app's
 * `?raw` import is a Vite feature this plain TS runner does not understand.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseCsv, serializeCsv } from "../src/i18n/csv";
import { CSV_HEADER } from "../src/i18n/csvPack";
import { MODULE_I18N_NAMESPACES } from "../src/i18n/moduleResources";
import { getLanguagePackKeys, getResourceNamespace } from "../src/i18n/resources";
import type { WmmLanguage } from "../src/i18n/types";

const LOCALES_DIR = path.resolve("src/i18n/locales");
const MODULES_DIR = path.resolve("src/modules");
const EXTENSION = ".csv";

/** Every module that owns a namespace, as `{ id, namespace }`. */
const MODULE_NAMESPACES = Object.entries(MODULE_I18N_NAMESPACES).map(
  ([id, namespace]) => ({ id, namespace })
);

/** The translations already in a CSV, keyed by resource key. */
function readExisting(file: string, language: string): Map<string, string> {
  const rows = parseCsv(readFileSync(file, "utf8"));
  const header = rows[0] ?? [];
  const valueIndex = header.indexOf(language);
  const existing = new Map<string, string>();

  for (const row of rows.slice(1)) {
    const key = (row[0] ?? "").trim();
    if (key === "") continue;
    existing.set(key, valueIndex === -1 ? "" : (row[valueIndex] ?? "").trim());
  }

  return existing;
}

/** Writes one CSV and reports what changed. */
function writePack(
  file: string,
  language: WmmLanguage,
  existing: ReadonlyMap<string, string>,
  options: { namespace?: string; exclude?: readonly string[] } = {}
): void {
  const all = getLanguagePackKeys(language, options.namespace);
  const packKeys = options.exclude?.length
    ? all.filter(
        (key) =>
          !options.exclude?.includes(getResourceNamespace(key as never))
      )
    : all;
  const added = packKeys.filter((key) => !existing.has(key));
  const dropped = [...existing.keys()].filter(
    (key) => !packKeys.includes(key)
  );

  writeFileSync(
    file,
    serializeCsv([
      [...CSV_HEADER, language],
      ...packKeys.map((key) => [key, existing.get(key) ?? ""]),
    ]),
    "utf8"
  );

  const label = path.relative(process.cwd(), file);
  console.log(
    `[i18n:sync] ${label}: ${packKeys.length} keys, ${added.length} added, ${dropped.length} dropped`
  );
  for (const key of added) console.log(`  + ${key} (needs a translation)`);
  for (const key of dropped) console.log(`  - ${key} (no longer registered)`);
}

const files = readdirSync(LOCALES_DIR)
  .filter((name) => name.endsWith(EXTENSION))
  .sort();

if (files.length === 0) {
  console.log(`[i18n:sync] no CSV files in ${LOCALES_DIR}`);
}

for (const name of files) {
  const file = path.join(LOCALES_DIR, name);
  const language = name.slice(0, -EXTENSION.length) as WmmLanguage;
  const existing = readExisting(file, language);

  // A module's rows move into the module's own file, so the app-wide file
  // keeps only the namespaces the app itself owns.
  const appOwned = new Map(
    [...existing].filter(
      ([key]) =>
        !MODULE_NAMESPACES.some(
          ({ namespace }) => getResourceNamespace(key as never) === namespace
        )
    )
  );

  writePack(file, language, appOwned, {
    exclude: MODULE_NAMESPACES.map(({ namespace }) => namespace),
  });

  for (const { id, namespace } of MODULE_NAMESPACES) {
    const moduleFile = path.join(MODULES_DIR, id, "i18n", name);
    // Read the module's own file first: its rows were just removed from the
    // app-wide file, so falling back to `existing` would wipe translations.
    const moduleExisting = existsSync(moduleFile)
      ? readExisting(moduleFile, language)
      : new Map(
          [...existing].filter(
            ([key]) => getResourceNamespace(key as never) === namespace
          )
        );
    writePack(moduleFile, language, moduleExisting, { namespace });
  }
}
