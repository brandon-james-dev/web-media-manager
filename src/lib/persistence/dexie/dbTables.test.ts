import { beforeEach, describe, expect, it } from "vitest";
import {
  getRegisteredDbTables,
  markDbOpened,
  registerDbTables,
  resetDbTablesForTest,
} from "./dbTables";

describe("dexie table registration", () => {
  beforeEach(() => resetDbTablesForTest());

  it("registers a module table", () => {
    registerDbTables([{ name: "visualizerFrames", schema: "songId, createdAt" }]);
    expect(getRegisteredDbTables().get("visualizerFrames")).toBe(
      "songId, createdAt"
    );
  });

  it("removes a table through its disposer", () => {
    const dispose = registerDbTables([{ name: "a", schema: "id" }]);
    dispose();
    expect(getRegisteredDbTables().has("a")).toBe(false);
  });

  it("keeps the first spec when two modules claim the same name", () => {
    registerDbTables([{ name: "shared", schema: "id" }]);
    registerDbTables([{ name: "shared", schema: "other" }]);
    expect(getRegisteredDbTables().get("shared")).toBe("id");
  });

  it("refuses to register after the database opened", () => {
    markDbOpened();
    expect(() => registerDbTables([{ name: "late", schema: "id" }])).toThrow(
      /after the database opened/
    );
  });
});
