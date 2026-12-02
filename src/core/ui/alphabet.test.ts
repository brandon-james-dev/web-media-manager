import { describe, expect, it } from "vitest";
import {
  alphabetForLocale,
  buildAlphabet,
  buildLetterIndex,
  firstLetter,
  letterForPosition,
  scrollListToIndex,
} from "./alphabet";

describe("alphabet index", () => {
  it("folds case and diacritics and buckets non-letters under #", () => {
    expect(firstLetter("abba")).toBe("A");
    expect(firstLetter("Édith")).toBe("E");
    expect(firstLetter("21 Guns")).toBe("#");
    expect(firstLetter("")).toBeNull();
  });

  it("keeps the first letter of a non-Latin script", () => {
    expect(firstLetter("Абба")).toBe("А");
    expect(firstLetter("Ωμέγα")).toBe("Ω");
    expect(firstLetter("あいう")).toBe("あ");
  });

  it("records the first position of each letter", () => {
    const index = buildLetterIndex(["Abba", "Adele", "Beck", null, "9"]);
    expect(index.get("A")).toBe(0);
    expect(index.get("B")).toBe(2);
    expect(index.get("#")).toBe(4);
    expect(index.has("C")).toBe(false);
  });
});

describe("alphabetForLocale", () => {
  it("returns Latin for the languages i18n ships", () => {
    expect(alphabetForLocale("en-US")[1]).toBe("A");
    expect(alphabetForLocale("es-MX")[1]).toBe("A");
  });

  it("falls back to Latin for a language without a pack", () => {
    expect(alphabetForLocale("ru-RU")[1]).toBe("A");
    expect(alphabetForLocale(undefined)[1]).toBe("A");
    expect(alphabetForLocale("xx")[1]).toBe("A");
  });
});

describe("buildAlphabet", () => {
  it("lists only the letters the data uses, # first", () => {
    expect(buildAlphabet(["Beck", "9 Lives", "Abba", "Adele"])).toEqual([
      "#",
      "A",
      "B",
    ]);
  });

  it("orders by the locale collator", () => {
    expect(buildAlphabet(["Абба", "Яблоко", "Бек"])).toEqual(["А", "Б", "Я"]);
    expect(buildAlphabet(["Åke", "Abba", "Zorn"], "sv")).toEqual(["A", "Z"]);
  });

  it("accepts an iterable of keys", () => {
    const index = buildLetterIndex(["Abba", "Beck"]);
    expect(buildAlphabet(index.keys())).toEqual(["A", "B"]);
  });
});

describe("letterForPosition", () => {
  const index = buildLetterIndex(["Abba", "Adele", "Beck", "9 Lives"]);

  it("returns the last letter at or before the position", () => {
    expect(letterForPosition(index, 0)).toBe("A");
    expect(letterForPosition(index, 1)).toBe("A");
    expect(letterForPosition(index, 2)).toBe("B");
    expect(letterForPosition(index, 3)).toBe("#");
  });

  it("clamps to the earliest letter before the first item", () => {
    expect(letterForPosition(index, -5)).toBe("A");
  });

  it("returns null for an empty index", () => {
    expect(letterForPosition(new Map(), 3)).toBeNull();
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
