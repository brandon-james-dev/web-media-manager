import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = new URL(".", import.meta.url).pathname;

const ALLOWED_COMPONENT_LIB = new Set([
  "@/lib/themes/render/browser",
  "@/lib/themes/runtime",
  "@/lib/themes/runtime/browser",
  "@/lib/themes/getThemeManager",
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
  for (const entry of readdirSync(dir)) {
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

function libSpecifiers(source: string): string[] {
  return [...source.matchAll(/from\s+["'](@\/lib[^"']*)["']/g)].map(
    (match) => match[1]
  );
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
    expect(app).toContain("registerModules(");
    expect(app).toContain("themeWidgetsModule");
  });

  it("keeps the core barrel free of .tsx modules", () => {
    const seen = new Set<string>();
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
});
