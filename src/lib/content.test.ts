import { describe, expect, it } from "vitest";
import {
  aboutProfile,
  allYears,
  averageRating,
  buildShelves,
  featuredReviews,
  filterReviews,
  formatRating,
  formatRuntime,
  normalizeContent,
  randomRatedEntry,
  searchReviews,
  siteStats,
  sortUpcomingFilms,
  topLanguages,
  upcomingStatus,
} from "./content";
import type { ReviewEntry, UpcomingFilm } from "./types";

function entry(overrides: Partial<ReviewEntry>): ReviewEntry {
  return {
    id: Math.random().toString(36).slice(2),
    title: "Film",
    genres: ["Drama"],
    rating: 8,
    review: "A good film.",
    spoiler: false,
    watchedDate: "2026-01-01",
    rewatch: false,
    favorite: false,
    tags: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("normalizeContent", () => {
  it("fills safe defaults for missing or malformed data", () => {
    const content = normalizeContent({ entries: [{ title: "  Aavesham ", rating: 15 }, { title: "" }] });
    expect(content.entries).toHaveLength(1);
    expect(content.entries[0].title).toBe("Aavesham");
    expect(content.entries[0].rating).toBe(10);
    expect(content.site.title).toBe("Popcorn Verdict");
  });

  it("drops unsafe external links", () => {
    const content = normalizeContent({
      site: { links: [{ label: "ok", url: "https://example.com" }, { label: "bad", url: "javascript:alert(1)" }] },
    });
    expect(content.site.links).toEqual([{ label: "ok", url: "https://example.com" }]);
  });

  it("keeps only non-empty string featured ids", () => {
    const content = normalizeContent({ entries: [{ id: "a", title: "A" }], featuredIds: ["a", " ", 4, null, "b"] });
    expect(content.featuredIds).toEqual(["a", "b"]);
  });
});

describe("search and filters", () => {
  const entries = [
    entry({ title: "Manjummel Boys", director: "Chidambaram", genres: ["Thriller", "Drama"], language: "Malayalam", rating: 9, watchedDate: "2026-03-01", favorite: true }),
    entry({ title: "Aavesham", director: "Jithu Madhavan", genres: ["Comedy", "Action"], language: "Malayalam", rating: 8, watchedDate: "2026-02-01" }),
    entry({ title: "Interstellar", director: "Christopher Nolan", genres: ["Sci-Fi", "Drama"], language: "English", rating: 9.5, watchedDate: "2025-12-01", favorite: true }),
  ];

  it("matches multiple tokens across fields", () => {
    expect(searchReviews(entries, "chidambaram thriller").map((item) => item.title)).toEqual(["Manjummel Boys"]);
    expect(searchReviews(entries, "")).toHaveLength(3);
  });

  it("filters by genre and language and sorts", () => {
    expect(filterReviews(entries, { genre: "Drama", sort: "rating" }).map((item) => item.title)).toEqual(["Interstellar", "Manjummel Boys"]);
    expect(filterReviews(entries, { language: "Malayalam", sort: "oldest" }).map((item) => item.title)).toEqual(["Aavesham", "Manjummel Boys"]);
    expect(filterReviews(entries, { sort: "title" }).map((item) => item.title)).toEqual(["Aavesham", "Interstellar", "Manjummel Boys"]);
    expect(filterReviews(entries, { sort: "rating-asc" }).map((item) => item.title)).toEqual(["Aavesham", "Manjummel Boys", "Interstellar"]);
    expect(filterReviews(entries, { sort: "title-desc" }).map((item) => item.title)).toEqual(["Manjummel Boys", "Interstellar", "Aavesham"]);
  });

  it("sorts by release year in both directions", () => {
    const withYears = [
      entry({ title: "Older", year: 2022, rating: 7 }),
      entry({ title: "Newer", year: 2026, rating: 8 }),
      entry({ title: "Middle", year: 2024, rating: 9 }),
      entry({ title: "Undated", year: null, rating: 10 }),
    ];
    expect(filterReviews(withYears, { sort: "year-desc" }).map((item) => item.title)).toEqual(["Newer", "Middle", "Older", "Undated"]);
    expect(filterReviews(withYears, { sort: "year-asc" }).map((item) => item.title)).toEqual(["Undated", "Older", "Middle", "Newer"]);
  });

  it("prioritises favourites for the hero", () => {
    expect(featuredReviews(entries)[0].favorite).toBe(true);
  });

  it("filters by year and builds ranked top-10 shelves per language and year", () => {
    const many = [
      ...[1, 2, 3, 4].map((n) => entry({ title: `Mal A${n}`, language: "Malayalam", year: 2026, rating: 6 + n * 0.5, watchedDate: `2026-02-0${n}` })),
      ...[1, 2, 3, 4].map((n) => entry({ title: `Mal B${n}`, language: "Malayalam", year: 2025, rating: 5 + n * 0.5, watchedDate: `2025-02-0${n}` })),
      ...[1, 2, 3, 4].map((n) => entry({ title: `Hin A${n}`, language: "Hindi", year: 2026, rating: 7 + n * 0.25, watchedDate: `2026-03-0${n}` })),
    ];
    expect(allYears(many)).toEqual([2026, 2025]);
    expect(topLanguages(many, 2)).toEqual(["Malayalam", "Hindi"]);
    expect(filterReviews(many, { year: 2025 })).toHaveLength(4);
    expect(filterReviews(many, { language: "Hindi", year: 2026 })).toHaveLength(4);

    const shelves = buildShelves(many);
    const mal2026 = shelves.find((shelf) => shelf.id === "top-malayalam-2026");
    expect(mal2026?.title).toBe("Top Malayalam 2026");
    expect(mal2026?.ranked).toBe(true);
    expect(mal2026?.entries.map((item) => item.title)).toEqual(["Mal A4", "Mal A3", "Mal A2", "Mal A1"]);
    expect(mal2026?.entries.length).toBeLessThanOrEqual(10);
    expect(shelves.find((shelf) => shelf.id === "top-hindi-2026")?.title).toBe("Top Hindi 2026");
    expect(shelves.some((shelf) => shelf.id === "top-malayalam-2025")).toBe(true);
  });

  it("picks a random rated entry without repeating the current one", () => {
    const entriesWithNoRating = [...entries, entry({ title: "Unrated", rating: 0 })];
    expect(randomRatedEntry(entriesWithNoRating, null, () => 0)?.title).toBe("Manjummel Boys");
    expect(randomRatedEntry(entriesWithNoRating, "Manjummel Boys", () => 0)?.title).not.toBe("Unrated");
    expect(randomRatedEntry([entry({ title: "Unrated", rating: 0 })])).toBeNull();
  });

  it("computes shelves and stats", () => {
    const shelves = buildShelves(entries);
    expect(shelves.map((shelf) => shelf.id)).toContain("recent");
    expect(shelves.map((shelf) => shelf.id)).toContain("favorites");
    expect(averageRating(entries)).toBeCloseTo(8.83, 2);
    expect(siteStats(entries).topGenre).toBe("Drama");
    expect(siteStats(entries).reviewCount).toBe(3);
  });
});

describe("about profile", () => {
  it("summarises taste from the catalogue", () => {
    const sample = [
      entry({ title: "Manjummel Boys", genres: ["Thriller", "Drama"], language: "Malayalam", rating: 9, watchedDate: "2026-03-01", favorite: true }),
      entry({ title: "Aavesham", genres: ["Comedy", "Action"], language: "Malayalam", rating: 8, watchedDate: "2026-02-01" }),
      entry({ title: "Interstellar", genres: ["Sci-Fi", "Drama"], language: "English", rating: 9.5, watchedDate: "2025-12-01", favorite: true }),
      entry({ title: "Drishyam", language: "Malayalam", genres: ["Crime", "Thriller"], rating: 8.5, rewatch: true, watchedDate: "2026-04-01" }),
    ];
    const profile = aboutProfile(sample);
    expect(profile.reviewCount).toBe(4);
    expect(profile.languageCount).toBe(2);
    expect(profile.favoriteFilms.map((item) => item.title)).toEqual(["Interstellar", "Manjummel Boys"]);
    expect(profile.rewatches.map((item) => item.title)).toEqual(["Drishyam"]);
    expect(profile.topLanguages[0]).toMatchObject({ language: "Malayalam", count: 3 });
    expect(profile.topLanguages[0].share).toBeCloseTo(0.75, 2);
    expect(profile.topGenres[0]).toEqual({ genre: "Drama", count: 2 });
    expect(profile.highestRatedCount).toBe(2);
    expect(profile.latestWatched).toBe("2026-04-01");
    expect(profile.averageRating).toBeCloseTo(8.75, 2);
  });

  it("handles an empty catalogue safely", () => {
    const profile = aboutProfile([]);
    expect(profile.reviewCount).toBe(0);
    expect(profile.averageRating).toBe(0);
    expect(profile.topLanguages).toEqual([]);
    expect(profile.favoriteFilms).toEqual([]);
    expect(profile.latestWatched).toBe("");
  });
});

describe("upcoming radar", () => {
  const films: UpcomingFilm[] = [
    { id: "late", title: "Late", releaseDate: "2027-06-10", addedAt: "2026-01-03T00:00:00.000Z" },
    { id: "tba", title: "TBA", releaseDate: "", addedAt: "2026-01-04T00:00:00.000Z" },
    { id: "soon", title: "Soon", releaseDate: "2026-12-24", addedAt: "2026-01-01T00:00:00.000Z" },
    { id: "mid", title: "Mid", releaseDate: "2027-01-21", addedAt: "2026-01-02T00:00:00.000Z" },
  ];

  it("orders upcoming films by nearest release date with TBA last", () => {
    expect(sortUpcomingFilms(films).map((film) => film.id)).toEqual(["soon", "mid", "late", "tba"]);
    expect(sortUpcomingFilms(films).map((film) => film.title)).not.toEqual(films.map((film) => film.title));
  });

  it("keeps the saved upcoming order when normalising content", () => {
    const content = normalizeContent({ upcoming: [films[2], films[0], films[1]] });
    expect(content.upcoming.map((film) => film.id)).toEqual(["soon", "late", "tba"]);
  });

  it("labels countdowns relative to a fixed day", () => {
    expect(upcomingStatus("2026-12-18", "2026-12-18")).toMatchObject({ key: "released", label: "In cinemas" });
    expect(upcomingStatus("2026-12-19", "2026-12-18")).toMatchObject({ key: "soon", label: "Tomorrow" });
    expect(upcomingStatus("2026-12-24", "2026-12-18")).toMatchObject({ key: "soon", label: "In 6 days" });
    expect(upcomingStatus("2027-06-10", "2026-12-18")).toMatchObject({ key: "upcoming", label: "Coming soon" });
    expect(upcomingStatus("", "2026-12-18")).toMatchObject({ key: "unknown", label: "Date TBA" });
  });
});

describe("formatters", () => {
  it("formats ratings and runtimes", () => {
    expect(formatRating(8)).toBe("8");
    expect(formatRating(8.5)).toBe("8.5");
    expect(formatRuntime(138)).toBe("2h 18m");
    expect(formatRuntime(95)).toBe("1h 35m");
    expect(formatRuntime(45)).toBe("45m");
    expect(formatRuntime(null)).toBe("");
  });
});
