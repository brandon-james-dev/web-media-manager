import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = new URL(".", import.meta.url).pathname;

const ALLOWED_COMPONENT_LIB = new Set([
  "@/modules/themes/lib/render/browser",
  "@/modules/themes/lib/runtime",
  "@/modules/themes/lib/runtime/browser",
  "@/modules/themes/lib/getThemeManager",
  "@/lib/shadcn-utils/utils",
]);

/**
 * The number of `@/lib` imports still left in `src/components`. This is a
 * ratchet: it may go down, never up. It is zero — components reach the
 * implementation layer only through `@/core`.
 */
const COMPONENT_LIB_BUDGET = 0;

/** Namespaces that must stay transport-neutral so a server can import them. */
const SUBSONIC_NAMESPACES = [
  "system",
  "browsing",
  "searching",
  "scanning",
  "media",
  "metadata",
  "playlists",
  "lyrics",
  "playback",
  "format",
];

const BROWSER_GLOBAL = /\b(window|document|localStorage|sessionStorage|navigator|AudioContext)\b/;
const RXJS = /from\s+["']rxjs["']/;

function walk(dir: string, out: string[] = []): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path)) out.push(path);
  }
  return out;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

/**
 * Drops `import type` statements before the folder graph is built.
 *
 * A type-only import is erased at compile time, so it cannot create the
 * runtime cycle this guard exists to prevent. The bus and the dispatcher are
 * typed against the composed taxonomy in `@/modules/taxonomy` while modules
 * import the bus, which is only acyclic because that edge is type-only.
 *
 * A value import of the same specifier still counts, so the guard keeps
 * catching real cycles.
 */
function stripTypeOnlyImports(source: string): string {
  return source.replace(
    /import\s+type\s+[^;]*?from\s+["'][^"']+["'];?/g,
    ""
  );
}

function libSpecifiers(source: string): string[] {
  return [...source.matchAll(/from\s+["'](@\/lib[^"']*)["']/g)].map(
    (match) => match[1]
  );
}

/** The top-level folder a source file belongs to, e.g. `lib/metadata`. */
function folderOf(path: string): string {
  const parts = relative(SRC, path).split("/");
  return parts.length === 1 ? parts[0] : parts.slice(0, 2).join("/");
}

/** The top-level folder a specifier points at, or null when it leaves `src`. */
function folderOfSpecifier(specifier: string, from: string): string | null {
  let resolved: string;
  if (specifier.startsWith("@/")) resolved = specifier.slice(2);
  else if (specifier.startsWith(".")) {
    resolved = relative(SRC, join(from, "..", specifier));
    if (resolved.startsWith("..")) return null;
  } else return null;
  const parts = resolved.split("/");
  return parts.length === 1 ? parts[0] : parts.slice(0, 2).join("/");
}

describe("architecture", () => {
  it("keeps component imports of @/lib within budget", () => {
    const violations: string[] = [];
    for (const path of walk(join(SRC, "components"))) {
      for (const specifier of libSpecifiers(readFileSync(path, "utf8"))) {
        if (ALLOWED_COMPONENT_LIB.has(specifier)) continue;
        violations.push(`${relative(SRC, path)} -> ${specifier}`);
      }
    }
    expect(
      violations.length,
      `Lower COMPONENT_LIB_BUDGET when this shrinks.\n${violations.join("\n")}`
    ).toBeLessThanOrEqual(COMPONENT_LIB_BUDGET);
  });

  it("keeps the app shell free of @/lib imports", () => {
    const app = readFileSync(join(SRC, "App.tsx"), "utf8");
    const violations = [
      ...app.matchAll(/from\s+["'](?:@\/lib|\.\/lib)[^"']*["']/g),
    ].map((match) => match[0]);
    expect(
      violations,
      `App.tsx bootstraps through @/core and @/platform.\n${violations.join("\n")}`
    ).toEqual([]);
  });

  it("keeps platform bindings behind the platform seam", () => {
    const modules = join(SRC, "modules");
    const allowed = new Set([
      join(SRC, "platform", "browser.ts"),
      join(SRC, "workers", "metadata.worker.ts"),
    ]);
    const violations: string[] = [];
    for (const path of walk(SRC)) {
      if (allowed.has(path)) continue;
      // A module manifest registers its own module-owned bindings.
      if (path.startsWith(`${modules}/`)) continue;
      const source = readFileSync(path, "utf8");
      for (const match of source.matchAll(
        /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/g
      )) {
        const names = match[1].split(",").map((part) => part.trim());
        if (!names.some((name) => /^registerBrowser[A-Z]/.test(name))) continue;
        violations.push(`${relative(SRC, path)} -> ${match[2]}`);
      }
    }
    expect(
      violations,
      `Only the platform binding set names registerBrowser* bindings.\n${violations.join("\n")}`
    ).toEqual([]);
  });

  it("gives every core folder its own implementation files", () => {
    const violations: string[] = [];
    const core = join(SRC, "core");

    for (const folder of readdirSync(core)) {
      const dir = join(core, folder);
      if (!statSync(dir).isDirectory()) continue;
      const barrel = join(dir, "index.ts");
      if (!existsSync(barrel)) continue;
      const own = readdirSync(dir).filter(
        (entry) =>
          entry !== "index.ts" &&
          /\.tsx?$/.test(entry) &&
          !/\.test\.tsx?$/.test(entry)
      );
      if (own.length === 0) {
        violations.push(
          `${relative(SRC, barrel)} exports only from lib (add core/${folder}/<method>.ts files)`
        );
      }
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps src/lib free of app component imports", () => {
    const violations: string[] = [];
    for (const path of walk(join(SRC, "lib"))) {
      for (const match of readFileSync(path, "utf8").matchAll(
        /from\s+["'](@\/components[^"']*)["']/g
      )) {
        // The shadcn primitives are a shared kit, not an app feature.
        if (match[1].startsWith("@/components/ui/")) continue;
        violations.push(`${relative(SRC, path)} -> ${match[1]}`);
      }
    }
    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("keeps the Subsonic surface free of browser globals and RxJS", () => {
    const violations: string[] = [];
    for (const namespace of SUBSONIC_NAMESPACES) {
      for (const path of walk(join(SRC, "core", namespace))) {
        const source = stripComments(readFileSync(path, "utf8"));
        if (BROWSER_GLOBAL.test(source)) {
          violations.push(`${relative(SRC, path)} uses a browser global`);
        }
        if (RXJS.test(source)) {
          violations.push(`${relative(SRC, path)} imports rxjs`);
        }
      }
    }
    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("registers app modules at bootstrap", () => {
    const app = readFileSync(join(SRC, "App.tsx"), "utf8");
    expect(app).toContain("registerAppModules(");
    const registry = readFileSync(join(SRC, "modules", "registry.ts"), "utf8");
    expect(registry).toContain("themesModule");
  });

  it("keeps the core barrel free of .tsx modules", () => {    const seen = new Set<string>();
    const tsx: string[] = [];

    const resolveSpecifier = (specifier: string, from: string): string | null => {
      let base: string;
      if (specifier.startsWith("@/")) base = join(SRC, specifier.slice(2));
      else if (specifier.startsWith(".")) base = join(from, "..", specifier);
      else return null;
      for (const candidate of [
        `${base}.ts`,
        `${base}.tsx`,
        join(base, "index.ts"),
        join(base, "index.tsx"),
      ]) {
        try {
          if (statSync(candidate).isFile()) return candidate;
        } catch {
          // Not this candidate.
        }
      }
      return null;
    };

    const visit = (path: string): void => {
      if (seen.has(path)) return;
      seen.add(path);
      if (path.endsWith(".tsx")) {
        tsx.push(relative(SRC, path));
        return;
      }
      const source = stripComments(readFileSync(path, "utf8"));
      for (const match of source.matchAll(/from\s+["']([^"']+)["']/g)) {
        const next = resolveSpecifier(match[1], path);
        if (next) visit(next);
      }
    };

    visit(join(SRC, "core", "index.ts"));
    expect(seen.size).toBeGreaterThan(0);
    expect(tsx, tsx.join("\n")).toEqual([]);
  });

  it("keeps the folder graph acyclic", () => {
    const edges = new Map<string, Set<string>>();
    for (const path of walk(SRC)) {
      const from = folderOf(path);
      const source = stripTypeOnlyImports(
        stripComments(readFileSync(path, "utf8"))
      );
      for (const match of source.matchAll(/from\s+["']([^"']+)["']/g)) {
        const to = folderOfSpecifier(match[1], path);
        if (!to || to === from) continue;
        if (!edges.has(from)) edges.set(from, new Set());
        edges.get(from)!.add(to);
      }
    }

    const cycles: string[] = [];
    const state = new Map<string, "open" | "done">();
    const stack: string[] = [];

    const visit = (node: string): void => {
      if (state.get(node) === "done") return;
      if (state.get(node) === "open") {
        const at = stack.indexOf(node);
        cycles.push([...stack.slice(at), node].join(" -> "));
        return;
      }
      state.set(node, "open");
      stack.push(node);
      for (const next of edges.get(node) ?? []) visit(next);
      stack.pop();
      state.set(node, "done");
    };

    for (const node of edges.keys()) visit(node);
    expect(cycles, cycles.join("\n")).toEqual([]);
  });

  it("counts a value import but not a type-only import", () => {
    const source = [
      'import type { WmmCommandName } from "@/modules/taxonomy";',
      'import { wmmBus } from "@/events";',
    ].join("\n");

    const kept = stripTypeOnlyImports(source);

    expect(kept).not.toContain("@/modules/taxonomy");
    expect(kept).toContain("@/events");
  });
});
