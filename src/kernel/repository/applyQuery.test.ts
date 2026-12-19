import { describe, expect, it } from "vite-plus/test";
import { applyQuery } from "./applyQuery";
import { compareValues } from "./ordering";

interface Row {
  id: string;
  title: string;
  track?: number;
}

const rows: Row[] = [
  { id: "a", title: "beta", track: 10 },
  { id: "b", title: "Alpha", track: 2 },
  { id: "c", title: "gamma" },
];

describe("applyQuery", () => {
  it("sorts through the shared collator, case-insensitively", () => {
    const result = applyQuery(rows, {
      sort: { selector: (row) => row.title, desc: false },
    });

    expect(result.data.map((row) => row.id)).toEqual(["b", "a", "c"]);
  });

  it("reverses the order when descending", () => {
    const result = applyQuery(rows, {
      sort: { selector: (row) => row.title, desc: true },
    });

    expect(result.data.map((row) => row.id)).toEqual(["c", "a", "b"]);
  });

  it("applies the predicate and reports both counts", () => {
    const result = applyQuery(rows, {
      filter: (row) => row.title !== "gamma",
    });

    expect(result.data.map((row) => row.id)).toEqual(["a", "b"]);
    expect(result.total).toBe(3);
    expect(result.filteredCount).toBe(2);
  });

  it("drops excluded rows after the predicate", () => {
    const result = applyQuery(rows, {}, (row) => row.id === "b");

    expect(result.data.map((row) => row.id)).toEqual(["a", "c"]);
    expect(result.filteredCount).toBe(2);
  });

  it("windows the result and derives the page from take", () => {
    const result = applyQuery(rows, { skip: 2, take: 1 });

    expect(result.data.map((row) => row.id)).toEqual(["c"]);
    expect(result.page).toBe(2);
    expect(result.skip).toBe(2);
  });

  it("keeps the caller's page when there is no take", () => {
    const result = applyQuery(rows, { page: 4 });

    expect(result.page).toBe(4);
    expect(result.data).toHaveLength(3);
  });

  it("leaves the input array untouched", () => {
    const input = [...rows];

    applyQuery(input, { sort: { selector: (row) => row.title, desc: true } });

    expect(input.map((row) => row.id)).toEqual(["a", "b", "c"]);
  });
});

describe("compareValues", () => {
  it("compares numbers numerically, not as text", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
  });

  it("puts a missing number last", () => {
    expect(compareValues(undefined, 1)).toBeGreaterThan(0);
    expect(compareValues(1, undefined)).toBeLessThan(0);
  });

  it("compares text through the collator", () => {
    expect(compareValues("alpha", "Beta")).toBeLessThan(0);
  });
});
