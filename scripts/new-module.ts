/**
 * Scaffolds a module: the folder, its manifest, its public barrel, and the two
 * registry lines.
 *
 *     npm run new:module podcasts
 *     npm run new:module podcasts --folders core,components,hooks
 *     npm run new:module podcasts --plan
 *
 * The script writes only what the boundary tests require, so the result passes
 * `npx tsc -b && npm test && npm run lint` immediately. It refuses to touch an
 * id that already exists, and it never overwrites a file.
 *
 * The folder list is read from `src/modules/types.ts` rather than imported:
 * that file reaches `@/core` and `@/lib`, which this plain runner cannot
 * resolve. Reading the array keeps one source of truth.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULES = path.join(ROOT, "src", "modules");
const TYPES = path.join(MODULES, "types.ts");
const MANIFESTS = path.join(MODULES, "manifests.ts");
const REGISTRY = path.join(MODULES, "registry.ts");

const ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

interface Options {
  id: string | undefined;
  folders: string[];
  plan: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): Options {
  const positionals: string[] = [];
  let folders: string[] = [];
  let plan = false;
  let help = false;

  const split = (value: string) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--plan") {
      plan = true;
    } else if (arg === "--folders") {
      const value = argv[index + 1];
      if (!value) throw new Error("--folders needs a comma-separated list");
      folders = split(value);
      index += 1;
    } else if (arg.startsWith("--folders=")) {
      folders = split(arg.slice("--folders=".length));
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  const [id, folderList, ...rest] = positionals;
  if (rest.length > 0) {
    throw new Error(`Unexpected argument ${rest[0]}`);
  }
  // npm consumes `--folders` as its own config flag, so the folder list is
  // also accepted as a second positional: `new:module podcasts core,components`.
  if (folderList !== undefined) {
    if (folders.length > 0) {
      throw new Error("Pass the folder list once, not both ways");
    }
    folders = split(folderList);
  }

  return { id, folders, plan, help };
}

/** The folders a module may own, read from the `MODULE_FOLDERS` array. */
function moduleFolders(): string[] {
  const source = readFileSync(TYPES, "utf8");
  const block = source.match(/MODULE_FOLDERS\s*=\s*\[([\s\S]*?)\]\s*as const/);
  if (!block) {
    throw new Error("Could not find MODULE_FOLDERS in src/modules/types.ts");
  }
  const names = [...block[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  if (names.length === 0) {
    throw new Error("MODULE_FOLDERS in src/modules/types.ts is empty");
  }
  return names;
}

function camelCase(id: string): string {
  return id.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}

function screamingCase(id: string): string {
  return id.replaceAll("-", "_").toUpperCase();
}

function moduleManifest(id: string, folders: string[]): string {
  const camel = camelCase(id);
  const list = folders.map((folder) => `"${folder}"`).join(", ");
  return `import { defineModule } from "@/modules/defineModule";

/**
 * ${id}: describe what this module owns.
 *
 * @example
 * \`\`\`ts
 * registerAppModules(); // registers the ${id} module
 * \`\`\`
 */
export const ${camel}Module = defineModule({
  id: "${id}",
  folders: [${list}],
});
`;
}

function moduleBarrel(id: string, hasCore: boolean): string {
  const screaming = screamingCase(id);
  const example = hasCore
    ? `import { ${screaming}_MODULE_ID } from "@/modules/${id}";`
    : `import "@/modules/${id}";`;
  const body = hasCore
    ? 'export * from "./core";\n'
    : "// Export the module's public API here. `lib` must never appear in this\n// barrel: it sits beneath core.\nexport {};\n";
  return `/**
 * ${id} module.
 *
 * This is the module's only public API. Code outside imports
 * \`@/modules/${id}\` and nothing deeper.
 *
 * @example
 * \`\`\`ts
 * ${example}
 * \`\`\`
 *
 * @module
 */
${body}`;
}

function coreFacade(id: string): string {
  const screaming = screamingCase(id);
  return `/**
 * ${id} core: the module's public methods, one file per method.
 *
 * @example
 * \`\`\`ts
 * ${screaming}_MODULE_ID; // "${id}"
 * \`\`\`
 *
 * @module
 */
export { ${screaming}_MODULE_ID } from "./${id}";
`;
}

function coreSeed(id: string): string {
  const screaming = screamingCase(id);
  return `/**
 * ${id} module core.
 *
 * One file per public method: replace this seed with the module's first
 * command, and keep \`core/index.ts\` listing only what the UI may call.
 */
export const ${screaming}_MODULE_ID = "${id}";
`;
}

function folderBarrel(id: string, folder: string): string {
  return `/**
 * ${id} ${folder}.
 *
 * @module
 */
export {};
`;
}

/** Inserts `line` before the first line whose key sorts after it. */
function insertSorted(
  lines: string[],
  line: string,
  keyOf: (line: string) => string | undefined
): string[] {
  const key = keyOf(line);
  if (key === undefined) throw new Error(`Cannot sort ${line}`);
  const index = lines.findIndex((existing) => {
    const existingKey = keyOf(existing);
    return existingKey !== undefined && existingKey > key;
  });
  if (index < 0) return [...lines, line];
  return [...lines.slice(0, index), line, ...lines.slice(index)];
}

function patchManifests(id: string): string {
  const source = readFileSync(MANIFESTS, "utf8");
  const line = `export { ${camelCase(id)}Module } from "./${id}/module";`;
  if (source.includes(line)) {
    throw new Error(`manifests.ts already exports ${id}`);
  }
  const lines = source.split("\n");
  const patched = insertSorted(
    lines,
    line,
    (existing) =>
      existing.match(/^export \{ \w+ \} from "\.\/([^"/]+)\/module";$/)?.[1]
  );
  return patched.join("\n");
}

function patchRegistry(id: string): string {
  const source = readFileSync(REGISTRY, "utf8");
  const line = `  manifests.${camelCase(id)}Module,`;
  if (source.includes(line)) {
    throw new Error(`registry.ts already lists ${id}`);
  }
  const lines = source.split("\n");
  const patched = insertSorted(
    lines,
    line,
    (existing) => existing.match(/^ {2}manifests\.(\w+),$/)?.[1]
  );
  return patched.join("\n");
}

function printHelp(): void {
  console.log(`Scaffold a module.

  npm run new:module <id> [folders] [--plan]

  <id>            kebab-case, e.g. podcasts
  [folders]       comma-separated folders to create and declare, e.g.
                  core,components (default: none)
  --plan       print the plan without writing

Folders must be ones a module may own: ${moduleFolders().join(", ")}.
`);
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const { id } = options;
  if (!id) {
    printHelp();
    throw new Error("A module id is required");
  }
  if (!ID_PATTERN.test(id)) {
    throw new Error(`"${id}" is not kebab-case (try "${id.toLowerCase()}")`);
  }

  const allowed = new Set(moduleFolders());
  const unknown = options.folders.filter((folder) => !allowed.has(folder));
  if (unknown.length > 0) {
    throw new Error(
      `Not a module folder: ${unknown.join(", ")}. Allowed: ${[...allowed].join(", ")}`
    );
  }
  const folders = [...new Set(options.folders)];

  const dir = path.join(MODULES, id);
  if (existsSync(dir)) {
    throw new Error(`src/modules/${id} already exists`);
  }

  const files = new Map<string, string>();
  files.set(path.join(dir, "module.ts"), moduleManifest(id, folders));
  files.set(
    path.join(dir, "index.ts"),
    moduleBarrel(id, folders.includes("core"))
  );
  for (const folder of folders) {
    if (folder === "core") {
      files.set(path.join(dir, "core", "index.ts"), coreFacade(id));
      files.set(path.join(dir, "core", `${id}.ts`), coreSeed(id));
    } else {
      files.set(path.join(dir, folder, "index.ts"), folderBarrel(id, folder));
    }
  }

  const manifests = patchManifests(id);
  const registry = patchRegistry(id);

  if (options.plan) {
    console.log(`Would create src/modules/${id}/`);
    for (const file of files.keys()) {
      console.log(`  ${path.relative(ROOT, file)}`);
    }
    console.log("Would patch src/modules/manifests.ts and src/modules/registry.ts");
    return;
  }

  for (const [file, contents] of files) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }
  writeFileSync(MANIFESTS, manifests);
  writeFileSync(REGISTRY, registry);

  console.log(`Created src/modules/${id}/`);
  for (const file of files.keys()) {
    console.log(`  ${path.relative(ROOT, file)}`);
  }
  console.log("Patched src/modules/manifests.ts and src/modules/registry.ts");
  console.log(`
Next:
  1. Describe the module in src/modules/${id}/module.ts.
  2. Add its public API to src/modules/${id}/index.ts.
  3. Wrap its UI in <ModuleGate module="${id}"> so commenting it out of
     APP_MODULES hides the feature instead of leaving it on screen.
  4. Verify: npx tsc -b && npm test && npm run lint && npm run build`);
}

main();
