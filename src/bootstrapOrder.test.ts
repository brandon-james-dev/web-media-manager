import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const APP = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

/** Index of the first call to `name(` in App.tsx. */
function callIndex(name: string): number {
  const index = APP.indexOf(`${name}(`);
  if (index < 0) throw new Error(`${name}() is not called in App.tsx`);
  return index;
}

/**
 * Module tables must be in the Dexie schema before anything opens the database:
 * `getWmmMusicDb()` fixes the schema on open and `registerDbTables()` throws
 * afterwards. These assertions pin the bootstrap order that guarantees it.
 */
describe("app bootstrap order", () => {
  it("registers module tables before the store provider is wired", () => {
    expect(callIndex("registerAppModules")).toBeLessThan(
      callIndex("registerBrowserStoreProvider")
    );
  });

  it("registers module tables before the first store access", () => {
    const register = callIndex("registerAppModules");
    for (const access of [
      "ensureFavorites",
      "resumeInterruptedJobs",
      "initializePlugins",
    ]) {
      expect(register, access).toBeLessThan(callIndex(access));
    }
  });
});

/**
 * A module provider stays mounted so the app shell keeps rendering when its
 * module is commented out; the provider itself returns its children untouched.
 * Gating the provider from App.tsx would wrap the shell and every route, so a
 * disabled module would blank the whole app instead of dropping one feature.
 */
describe("app shell gating", () => {
  it("does not wrap the app shell in a module gate", () => {
    expect(APP).not.toMatch(/<ModuleGate module="(sync|visualizers)"/);
    expect(APP).toContain('<div className="flex flex-col app-viewport">');
  });

  it("keeps the module providers mounted around the shell", () => {
    for (const provider of [
      "<VisualizerProvider>",
      "<SyncProvider>",
      "<AddDeviceProvider>",
    ]) {
      expect(APP, provider).toContain(provider);
    }
  });
});
