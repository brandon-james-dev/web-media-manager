import { describe, expect, it } from "vite-plus/test";
import {
  normalizeSongFields,
  normalizeText,
  songSearchText,
  withNormalizedFields,
} from "./normalize";

describe("normalizeText", () => {
  it("folds case, diacritics and surrounding space", () => {
    expect(normalizeText("  Édith Piaf ")).toBe("edith piaf");
  });

  it("folds a missing field to the empty string", () => {
    expect(normalizeText(undefined)).toBe("");
    expect(normalizeText(null)).toBe("");
    expect(normalizeText("")).toBe("");
  });
});

describe("normalizeSongFields", () => {
  it("derives one key per text field", () => {
    expect(
      normalizeSongFields({
        title: "Ámbar",
        artist: "Björk",
        album: "Homogénic",
        albumArtist: "Björk",
        genre: "Pop",
      })
    ).toEqual({
      titleNorm: "ambar",
      artistNorm: "bjork",
      albumNorm: "homogenic",
      albumArtistNorm: "bjork",
      genreNorm: "pop",
      searchNorm: "ambar\nbjork\nhomogenic\nbjork\npop",
    });
  });

  it("keeps a match from spanning two fields", () => {
    const { searchNorm } = normalizeSongFields({
      title: "Alpha",
      artist: "Beta",
    });

    expect(searchNorm).not.toContain("alphabeta");
  });
});

describe("withNormalizedFields", () => {
  it("keeps the source fields and adds the keys", () => {
    const song = withNormalizedFields({ id: "s1", title: "Été" });

    expect(song.title).toBe("Été");
    expect(song.titleNorm).toBe("ete");
  });

  it("recomputes a stale key from the source field", () => {
    const song = withNormalizedFields({ title: "New", titleNorm: "old" });

    expect(song.titleNorm).toBe("new");
  });
});

describe("songSearchText", () => {
  it("uses the stored key when the row has one", () => {
    expect(songSearchText({ title: "Alpha", searchNorm: "stored" })).toBe(
      "stored"
    );
  });

  it("folds the fields of a row that was never stored", () => {
    expect(songSearchText({ title: "Été" })).toContain("ete");
  });
});
