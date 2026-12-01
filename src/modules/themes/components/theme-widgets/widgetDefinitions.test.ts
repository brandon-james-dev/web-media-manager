import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import registrySource from "./index.ts?raw";

const WIDGET_KIT_SOURCES = [
  "../../core/widgetKit/index.ts",
  "../../core/widgetKit/defineWidget.ts",
].map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

const DEFINITION_SOURCES = import.meta.glob("./*/*/definition.ts", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const DEFINITION_MODULES = import.meta.glob("./*/*/definition.ts", {
  eager: true,
}) as Record<string, Record<string, unknown>>;

const WIDGET_COMPONENTS = import.meta.glob("./*/*/*.tsx", { eager: false });

const COMPONENT_SOURCES = import.meta.glob("../**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const ALLOWED_LIB_THEMES = [
  "@/modules/themes/lib/render/browser",
  "@/modules/themes/lib/runtime",
  "@/modules/themes/lib/runtime/browser",
  "@/modules/themes/lib/getThemeManager",
];

const FORBIDDEN_LEAVES = ["layoutElements", "themeElements", "getElementDef"];

const SPECIFIER = /(?:from|import)\s+"([^"]+)"/g;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;

function specifiersOf(source: string): string[] {
  return [...source.replace(BLOCK_COMMENT, "").matchAll(SPECIFIER)].map(
    (match) => match[1]
  );
}

/** The element name each definition module declares, read from its export. */
function declaredNames(): string[] {
  const names: string[] = [];
  for (const [path, module] of Object.entries(DEFINITION_MODULES)) {
    const def = Object.values(module).find(
      (value) =>
        typeof value === "object" &&
        value !== null &&
        typeof (value as { name?: unknown }).name === "string" &&
        "category" in value
    ) as { name: string } | undefined;
    expect(def, path).toBeDefined();
    names.push(def!.name);
  }
  return names.sort();
}

/** The keys of the `THEME_WIDGET_ELEMENTS` record in the registry source. */
function registeredElementNames(): string[] {
  const start = registrySource.indexOf("export const THEME_WIDGET_ELEMENTS");
  expect(start).toBeGreaterThan(-1);
  const block = registrySource.slice(start);
  const end = block.indexOf("\n};");
  expect(end).toBeGreaterThan(-1);
  return [...block.slice(0, end).matchAll(/^\s{2}(\w+):/gm)]
    .map((match) => match[1])
    .sort();
}

describe("theme widget definitions", () => {
  it("imports only the widget kit barrel", () => {
    const paths = Object.keys(DEFINITION_SOURCES);
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      for (const specifier of specifiersOf(DEFINITION_SOURCES[path])) {
        expect(specifier, path).toBe("@/modules/themes/core/widgetKit");
      }
    }
  });

  it("keeps the widget kit clear of the element tables", () => {
    for (const source of WIDGET_KIT_SOURCES) {
      const specifiers = specifiersOf(source);
      expect(specifiers.length).toBeGreaterThan(0);
      for (const specifier of specifiers) {
        if (specifier === "./defineWidget") continue;
        expect(specifier).toMatch(/^@\/modules\/themes\/core\/componentModel\/\w+$/);
        expect(specifier).not.toBe("@/modules/themes/core/componentModel");
        expect(specifier).not.toBe("@/modules/themes/core");
        for (const leaf of FORBIDDEN_LEAVES) {
          expect(specifier).not.toContain(leaf);
        }
        expect(specifier).not.toBe("@/modules/themes/core/componentModel/index");
      }
    }
  });

  it("keeps components off the lower-level theme modules", () => {
    const paths = Object.keys(COMPONENT_SOURCES).filter(
      (path) => !path.endsWith(".test.ts") && !path.endsWith(".test.tsx")
    );
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      for (const specifier of specifiersOf(COMPONENT_SOURCES[path])) {
        if (!specifier.startsWith("@/modules/themes/lib")) continue;
        expect(ALLOWED_LIB_THEMES, path).toContain(specifier);
      }
    }
  });

  it("keeps each widget's component beside its definition", () => {
    const components = Object.keys(WIDGET_COMPONENTS);
    for (const path of Object.keys(DEFINITION_SOURCES)) {
      const folder = path.slice(0, path.lastIndexOf("/"));
      const name = folder.slice(folder.lastIndexOf("/") + 1);
      expect(components, path).toContain(`${folder}/${name}.tsx`);
    }
  });

  it("has one folder and one registration per widget element", () => {
    const folders = Object.keys(DEFINITION_SOURCES)
      .map((path) => path.split("/").at(-2) ?? "")
      .sort();
    expect(folders).toEqual(declaredNames());
    for (const name of declaredNames()) {
      expect(registrySource, name).toContain(`${name}: Theme${name},`);
    }
  });

  it("registers every widget element definition", () => {
    expect(registeredElementNames()).toEqual(declaredNames());
  });
});
