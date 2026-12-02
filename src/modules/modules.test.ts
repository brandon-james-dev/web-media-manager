import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { MODULE_FOLDERS } from "./types";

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
});
