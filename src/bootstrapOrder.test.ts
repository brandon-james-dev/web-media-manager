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
