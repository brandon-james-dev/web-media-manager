import { describe, expect, it, vi } from "vite-plus/test";
import { createModuleSpace } from "./space";
import { getModule, listModules, registerModules } from "./registry";
import type { AppModule } from "./types";

function moduleOf(id: string, register: () => void | (() => void) = () => undefined): AppModule {
  return { id, namespace: `test.${id}`, register };
}

describe("module space", () => {
  it("registers and reads a contribution by id", () => {
    const space = createModuleSpace<number>("test.numbers");
    space.register("one", 1);
    expect(space.get("one")).toBe(1);
    expect(space.namespace).toBe("test.numbers");
  });

  it("removes a contribution through its disposer", () => {
    const space = createModuleSpace<number>("test.numbers");
    const dispose = space.register("one", 1);
    dispose();
    expect(space.get("one")).toBeUndefined();
  });

  it("keeps a replaced contribution when an older disposer runs", () => {
    const space = createModuleSpace<number>("test.numbers");
    const disposeFirst = space.register("one", 1);
    space.register("one", 2);
    disposeFirst();
    expect(space.get("one")).toBe(2);
  });

  it("lists contributions in insertion order and clears them", () => {
    const space = createModuleSpace<string>("test.labels");
    space.register("b", "second");
    space.register("a", "first");
    expect([...space.list()]).toEqual([
      ["b", "second"],
      ["a", "first"],
    ]);
    space.clear();
    expect(space.list().size).toBe(0);
  });

  it("keeps two spaces independent", () => {
    const left = createModuleSpace<string>("test.left");
    const right = createModuleSpace<string>("test.right");
    left.register("same", "left");
    right.register("same", "right");
    expect(left.get("same")).toBe("left");
    expect(right.get("same")).toBe("right");
  });
});

describe("module registry", () => {
  it("registers each module once and lists them in order", () => {
    const first = vi.fn();
    const second = vi.fn();
    const dispose = registerModules([
      moduleOf("registry-a", first),
      moduleOf("registry-b", second),
    ]);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(listModules().map((m) => m.id)).toEqual(["registry-a", "registry-b"]);
    expect(getModule("registry-a")?.id).toBe("registry-a");

    dispose();
    expect(listModules()).toEqual([]);
  });

  it("skips a module that is already registered", () => {
    const register = vi.fn();
    const dispose = registerModules([moduleOf("registry-dup", register)]);
    registerModules([moduleOf("registry-dup", register)]);
    expect(register).toHaveBeenCalledTimes(1);
    dispose();
  });

  it("runs each module's disposer in reverse order", () => {
    const order: string[] = [];
    const dispose = registerModules([
      moduleOf("registry-x", () => () => order.push("x")),
      moduleOf("registry-y", () => () => order.push("y")),
    ]);
    dispose();
    expect(order).toEqual(["y", "x"]);
  });
});
