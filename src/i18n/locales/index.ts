/**
 * Bundled language CSVs.
 *
 * Every `*.csv` in this directory and in each module's `i18n/` folder is
 * imported with Vite's `?raw` suffix, so its text is part of the build and a
 * translation never needs a network request. The file name is the language
 * tag, so adding a language means dropping in a CSV and nothing else. The
 * `file` path is what issue messages name, so a translator is sent to the row
 * to fix.
 *
 * A module's own CSV carries only that module's namespace; the app-wide file
 * carries every namespace. `MODULE_I18N_NAMESPACES` maps a module folder to its
 * namespace, because a folder is named for the feature (`visualizers`) while
 * the namespace is singular (`visualizer`).
 */

import { MODULE_I18N_NAMESPACES } from "../moduleResources";
import { createCsvLanguageSources } from "../csvPack";
import type { CsvLanguageSource } from "../csvPack";

const files = import.meta.glob(["./*.csv", "../../modules/*/i18n/*.csv"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export const CSV_LANGUAGE_SOURCES: readonly CsvLanguageSource[] =
  createCsvLanguageSources(files, MODULE_I18N_NAMESPACES);
