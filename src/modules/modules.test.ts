import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { MODULE_FOLDERS } from "./types";
import { APP_MODULES, isModuleEnabled } from "./registry";
import * as manifests from "./manifests";
import { WMM_THEME_COMMANDS } from "@/events/taxonomy";

/**
 * The module that owns a command domain, when one does. A theme binding to a
 * domain in this map must have its module registered, or commenting the module
 * out of `APP_MODULES` would leave a dangling binding.
 */
const MODULE_BY_DOMAIN: Readonly<Record<string, string>> = {
  sync: "sync",
  visualizer: "visualizers",
};

const SRC = new URL("..", import.meta.url).pathname;
const MODULES = join(SRC, "modules");

function foldersOf(dir: string): string[] {
  return readdirSync(dir)
    .filter((entry) => statSync(join(dir, entry)).isDirectory())
    .sort();
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path)) out.push(path);
  }
  return out;
}

function specifiersOf(source: string): string[] {
  return [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

/** Drops block and line comments so a doc block is not read as code. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

describe("module boundaries", () => {
  it("lets a module contain only folders found at the root of src", () => {
    const rootFolders = new Set(foldersOf(SRC));
    const violations: string[] = [];

    for (const id of foldersOf(MODULES)) {
      for (const folder of foldersOf(join(MODULES, id))) {
        if (!rootFolders.has(folder)) {
          violations.push(`src/modules/${id}/${folder}`);
        }
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("declares every module folder in MODULE_FOLDERS", () => {
    const declared = new Set<string>(MODULE_FOLDERS);
    const violations: string[] = [];

    for (const id of foldersOf(MODULES)) {
      for (const folder of foldersOf(join(MODULES, id))) {
        if (!declared.has(folder)) violations.push(`${id}/${folder}`);
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("gives every module a public index.ts", () => {
    const missing = foldersOf(MODULES).filter((id) => {
      try {
        return !statSync(join(MODULES, id, "index.ts")).isFile();
      } catch {
        return true;
      }
    });
    expect(missing, missing.join("\n")).toEqual([]);
  });

  it("keeps cross-module imports on the public API", () => {
    const violations: string[] = [];

    for (const id of foldersOf(MODULES)) {
      for (const path of walk(join(MODULES, id))) {
        for (const specifier of specifiersOf(readFileSync(path, "utf8"))) {
          const match = specifier.match(/^@\/modules\/([^/]+)(\/.*)?$/);
          if (!match) continue;
          const [, target, rest] = match;
          if (target === id) continue;
          if (rest) {
            violations.push(
              `${relative(SRC, path)} -> ${specifier} (import ${target}'s index.ts)`
            );
          }
        }
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps lib out of every module barrel", () => {
    const violations: string[] = [];

    for (const id of foldersOf(MODULES)) {
      const barrel = join(MODULES, id, "index.ts");
      const source = readFileSync(barrel, "utf8");
      for (const specifier of specifiersOf(source)) {
        if (specifier === "./lib" || specifier.startsWith("./lib/")) {
          violations.push(
            `${relative(SRC, barrel)} -> ${specifier} (lib sits beneath core)`
          );
        }
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps every core facade a curated surface, not a lib re-export", () => {
    const violations: string[] = [];
    const wholesale = /export\s+\*\s+from\s+"\.\.?\/lib"/;

    for (const id of foldersOf(MODULES)) {
      const facade = join(MODULES, id, "core", "index.ts");
      if (!existsSync(facade)) continue;
      const source = readFileSync(facade, "utf8");
      if (wholesale.test(source)) {
        violations.push(
          `${relative(SRC, facade)} re-exports all of lib (list the parts the UI may call)`
        );
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("gives every module core its own files, not a lib pass-through", () => {
    const violations: string[] = [];

    for (const id of foldersOf(MODULES)) {
      const facade = join(MODULES, id, "core", "index.ts");
      if (!existsSync(facade)) continue;
      const source = readFileSync(facade, "utf8");
      const ownFiles = specifiersOf(source).filter((specifier) =>
        specifier.startsWith("./")
      );
      if (ownFiles.length === 0) {
        violations.push(
          `${relative(SRC, facade)} exports only from lib (add core/<method>.ts files)`
        );
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps core method files holding code, not a lib re-export", () => {
    const violations: string[] = [];
    const pureReExport =
      /^\s*export\s+(?:type\s+)?\{[^}]*\}\s+from\s+"\.\.\/lib[^"]*";?\s*$/;

    for (const id of foldersOf(MODULES)) {
      const core = join(MODULES, id, "core");
      if (!existsSync(core)) continue;
      for (const path of walk(core)) {
        if (path.endsWith(".test.ts")) continue;
        if (path.endsWith(join("core", "index.ts"))) continue;
        const body = stripComments(readFileSync(path, "utf8")).trim();
        if (!body) continue;
        const statements = body
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean);
        const onlyLifts = statements.every((statement) =>
          pureReExport.test(`${statement};`)
        );
        if (onlyLifts) {
          violations.push(
            `${relative(SRC, path)} only re-exports lib (move the implementation here)`
          );
        }
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

    it("declares every folder a module owns on disk", () => {
    const violations: string[] = [];

    for (const module of APP_MODULES) {
      const onDisk = foldersOf(join(MODULES, module.id)).sort();
      const declared = [...module.folders].sort();
      const missing = onDisk.filter((folder) => !declared.includes(folder as never));
      const extra = declared.filter((folder) => !onDisk.includes(folder));
      if (missing.length > 0) {
        violations.push(`${module.id} owns undeclared: ${missing.join(", ")}`);
      }
      if (extra.length > 0) {
        violations.push(`${module.id} declares absent: ${extra.join(", ")}`);
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("binds every theme command domain to a module that exists", () => {
    const violations: string[] = [];
    const known = new Set(
      Object.values(manifests).map((module) => module.id as string)
    );
    for (const name of Object.keys(WMM_THEME_COMMANDS)) {
      const domain = name.split(".")[1];
      const owner = MODULE_BY_DOMAIN[domain];
      if (!owner) continue;
      if (!known.has(owner)) {
        violations.push(
          `WMM_THEME_COMMANDS binds ${name}, but no ${owner}Module is exported from manifests.ts`
        );
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps a module-private port out of core/ports", () => {
    const violations: string[] = [];
    const portDir = join(SRC, "core", "ports");
    const barrel = readFileSync(join(portDir, "index.ts"), "utf8");
    const portNames = readdirSync(portDir)
      .filter((entry) => entry.endsWith(".ts"))
      .filter((entry) => entry !== "index.ts" && !entry.endsWith(".test.ts"))
      .map((entry) => entry.slice(0, -3));

    const importers = new Map<string, string[]>();
    for (const path of walk(SRC)) {
      for (const specifier of specifiersOf(readFileSync(path, "utf8"))) {
        const match = specifier.match(/^@\/core\/ports\/([^/]+)$/);
        if (!match) continue;
        const list = importers.get(match[1]) ?? [];
        list.push(relative(SRC, path));
        importers.set(match[1], list);
      }
    }

    for (const port of portNames) {
      // A port the barrel re-exports is public API: app lib and several
      // modules reach it through `@/core/ports`, so it belongs in core.
      if (barrel.includes(`"./${port}"`)) continue;
      const users = importers.get(port) ?? [];
      if (users.length === 0) continue;
      const owners = new Set(
        users.map((user) => user.match(/^modules\/([^/]+)\//)?.[1] ?? "app")
      );
      if (owners.size === 1 && !owners.has("app")) {
        violations.push(
          `core/ports/${port}.ts is used only by ${[...owners][0]} — move it to modules/${[...owners][0]}/core/ports/`
        );
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });
});

describe("module registry", () => {
  it("lists each enabled module once", () => {
    const ids = APP_MODULES.map((module) => module.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("resolves every enabled id to its manifest", () => {
    for (const module of APP_MODULES) {
      expect(isModuleEnabled(module.id)).toBe(true);
    }
  });

  it("reports a module that is not in the array as disabled", () => {
    expect(isModuleEnabled("not-a-module" as never)).toBe(false);
  });

  it("exports every module folder from manifests.ts", () => {
    const exported = new Set(
      Object.values(manifests).map((module) => module.id as string)
    );
    const missing = foldersOf(MODULES).filter((id) => !exported.has(id));
    expect(missing, missing.join("\n")).toEqual([]);
  });
});
