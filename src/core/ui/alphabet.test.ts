import { describe, expect, it } from "vitest";
import { buildLetterIndex, firstLetter, scrollListToIndex } from "./alphabet";

describe("alphabet index", () => {
  it("folds case and diacritics and buckets non-letters under #", () => {
    expect(firstLetter("abba")).toBe("A");
    expect(firstLetter("Édith")).toBe("E");
    expect(firstLetter("21 Guns")).toBe("#");
    expect(firstLetter("")).toBeNull();
  });

  it("records the first position of each letter", () => {
    const index = buildLetterIndex(["Abba", "Adele", "Beck", null, "9"]);
    expect(index.get("A")).toBe(0);
    expect(index.get("B")).toBe(2);
    expect(index.get("#")).toBe(4);
    expect(index.has("C")).toBe(false);
  });
});

describe("scrollListToIndex", () => {
  function viewportOf(scrollHeight: number, clientHeight: number) {
    const viewport = { scrollHeight, clientHeight, scrollTop: 0 };
    const root = {
      querySelector: () => viewport,
    } as unknown as HTMLElement;
    return { root, viewport };
  }

  it("scrolls proportionally to the item index", () => {
    const { root, viewport } = viewportOf(1000, 200);
    scrollListToIndex(root, 25, 100);
    expect(viewport.scrollTop).toBe(250);
  });

  it("clamps to the maximum scroll offset", () => {
    const { root, viewport } = viewportOf(1000, 200);
    scrollListToIndex(root, 100, 100);
    expect(viewport.scrollTop).toBe(800);
  });

  it("does nothing without a viewport or a count", () => {
    const { viewport } = viewportOf(1000, 200);
    scrollListToIndex(null, 5, 10);
    expect(viewport.scrollTop).toBe(0);

    const { root, viewport: other } = viewportOf(1000, 200);
    scrollListToIndex(root, 5, 0);
    expect(other.scrollTop).toBe(0);
  });
});
