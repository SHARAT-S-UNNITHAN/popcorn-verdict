import type { ReviewEntry, SiteContent, UpcomingFilm } from "./types";

export const EMPTY_CONTENT: SiteContent = {
  version: 1,
  updatedAt: "",
  site: { title: "Popcorn Verdict", tagline: "", author: "", bio: "", links: [] },
  entries: [],
  upcoming: [],
  featuredIds: [],
};

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function optionalStr(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function optionalNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
}

function sanitizeEntry(raw: Record<string, unknown>): ReviewEntry | null {
  const title = str(raw.title).trim();
  if (!title) return null;
  const ratingRaw = typeof raw.rating === "number" && Number.isFinite(raw.rating) ? raw.rating : 0;
  return {
    id: str(raw.id) || title.toLowerCase().replace(/\W+/g, "-"),
    title,
    originalTitle: optionalStr(raw.originalTitle),
    year: optionalNumber(raw.year),
    director: optionalStr(raw.director),
    genres: stringList(raw.genres),
    language: optionalStr(raw.language),
    runtime: optionalNumber(raw.runtime),
    posterUrl: optionalStr(raw.posterUrl) ?? null,
    backdropUrl: optionalStr(raw.backdropUrl) ?? null,
    logoUrl: optionalStr(raw.logoUrl) ?? null,
    cast: stringList(raw.cast),
    rating: Math.max(0, Math.min(10, ratingRaw)),
    review: str(raw.review),
    spoiler: Boolean(raw.spoiler),
    watchedDate: str(raw.watchedDate),
    rewatch: Boolean(raw.rewatch),
    favorite: Boolean(raw.favorite),
    tags: stringList(raw.tags),
    favoriteScene: optionalStr(raw.favoriteScene),
    tmdbId: optionalNumber(raw.tmdbId),
    releaseDate: optionalStr(raw.releaseDate),
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
  };
}

function sanitizeUpcoming(raw: Record<string, unknown>): UpcomingFilm | null {
  const title = str(raw.title).trim();
  if (!title) return null;
  return {
    id: str(raw.id) || title.toLowerCase().replace(/\W+/g, "-"),
    title,
    year: optionalNumber(raw.year),
    releaseDate: optionalStr(raw.releaseDate),
    language: optionalStr(raw.language),
    overview: optionalStr(raw.overview),
    posterUrl: optionalStr(raw.posterUrl) ?? null,
    backdropUrl: optionalStr(raw.backdropUrl) ?? null,
    tmdbRating: optionalNumber(raw.tmdbRating),
    tmdbId: optionalNumber(raw.tmdbId),
    addedAt: str(raw.addedAt),
  };
}

/** Defensive parse of the published site.json payload. */
export function normalizeContent(raw: unknown): SiteContent {
  if (!raw || typeof raw !== "object") return EMPTY_CONTENT;
  const data = raw as Record<string, unknown>;
  const siteRaw = (data.site && typeof data.site === "object" ? data.site : {}) as Record<string, unknown>;
  const links = Array.isArray(siteRaw.links)
    ? siteRaw.links
        .filter((link): link is Record<string, unknown> => Boolean(link) && typeof link === "object")
        .map((link) => ({ label: str(link.label).trim(), url: str(link.url).trim() }))
        .filter((link) => link.label && /^https?:\/\//.test(link.url))
    : [];
  const entries = Array.isArray(data.entries)
    ? data.entries
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map(sanitizeEntry)
        .filter((item): item is ReviewEntry => item !== null)
    : [];
  const upcoming = Array.isArray(data.upcoming)
    ? data.upcoming
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map(sanitizeUpcoming)
        .filter((item): item is UpcomingFilm => item !== null)
    : [];
  return {
    version: 1,
    updatedAt: str(data.updatedAt),
    site: {
      title: str(siteRaw.title, "Popcorn Verdict").trim() || "Popcorn Verdict",
      tagline: str(siteRaw.tagline).trim(),
      author: str(siteRaw.author).trim(),
      bio: str(siteRaw.bio).trim(),
      links,
    },
    entries,
    upcoming,
    featuredIds: stringList(data.featuredIds),
  };
}

export async function loadSiteContent(signal?: AbortSignal): Promise<SiteContent> {
  const response = await fetch(`./data/site.json${signal ? "" : `?t=${Date.now()}`}`, {
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Could not load reviews (HTTP ${response.status})`);
  return normalizeContent(await response.json());
}

export function formatRating(rating: number): string {
  const rounded = Math.round(rating * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function formatDate(date: string): string {
  if (!date) return "";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function searchReviews(entries: ReviewEntry[], query: string): ReviewEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter((entry) => {
    const haystack = [
      entry.title,
      entry.originalTitle ?? "",
      entry.director ?? "",
      entry.language ?? "",
      entry.genres.join(" "),
      entry.tags.join(" "),
      entry.review,
    ]
      .join(" ")
      .toLowerCase();
    return needle
      .split(/\s+/)
      .every((token) => haystack.includes(token));
  });
}

export type ReviewSort =
  | "newest"
  | "oldest"
  | "rating"
  | "rating-asc"
  | "title"
  | "title-desc"
  | "year-desc"
  | "year-asc";

export interface ReviewFilters {
  query?: string;
  year?: number | "";
  genre?: string;
  language?: string;
  sort?: ReviewSort;
}

export function filterReviews(entries: ReviewEntry[], filters: ReviewFilters = {}): ReviewEntry[] {
  let result = searchReviews(entries, filters.query ?? "");
  if (filters.year) result = result.filter((entry) => entry.year === filters.year);
  if (filters.genre) result = result.filter((entry) => entry.genres.includes(filters.genre as string));
  if (filters.language) result = result.filter((entry) => entry.language === filters.language);
  const sort = filters.sort ?? "newest";
  const yearValue = (item: ReviewEntry) => (typeof item.year === "number" ? item.year : 0);
  return [...result].sort((a, b) => {
    if (sort === "rating") return b.rating - a.rating || a.title.localeCompare(b.title);
    if (sort === "rating-asc") return a.rating - b.rating || a.title.localeCompare(b.title);
    if (sort === "title") return a.title.localeCompare(b.title);
    if (sort === "title-desc") return b.title.localeCompare(a.title);
    if (sort === "year-desc") return yearValue(b) - yearValue(a) || b.rating - a.rating || a.title.localeCompare(b.title);
    if (sort === "year-asc") return yearValue(a) - yearValue(b) || b.rating - a.rating || a.title.localeCompare(b.title);
    const aDate = a.watchedDate || a.createdAt.slice(0, 10);
    const bDate = b.watchedDate || b.createdAt.slice(0, 10);
    const diff = bDate.localeCompare(aDate);
    if (sort === "oldest") return -diff;
    // Keep personally watched reviews first, then the catalogue by release date.
    const aDated = Boolean(a.watchedDate);
    const bDated = Boolean(b.watchedDate);
    if (aDated !== bDated) return aDated ? -1 : 1;
    return diff;
  });
}

export function allGenres(entries: ReviewEntry[]): string[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const genre of entry.genres) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([genre]) => genre);
}

export function allYears(entries: ReviewEntry[]): number[] {
  const set = new Set<number>();
  for (const entry of entries) if (typeof entry.year === "number") set.add(entry.year);
  return [...set].sort((a, b) => b - a);
}

export function topLanguages(entries: ReviewEntry[], limit = 10): string[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (entry.language) counts.set(entry.language, (counts.get(entry.language) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || languageLabel(a[0]).localeCompare(languageLabel(b[0])))
    .slice(0, limit)
    .map(([language]) => language);
}

export function randomRatedEntry(entries: ReviewEntry[], excludeId?: string | null, random: () => number = Math.random): ReviewEntry | null {
  const pool = entries.filter((entry) => entry.rating > 0 && entry.id !== excludeId);
  if (pool.length === 0) return null;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index];
}

export function allLanguages(entries: ReviewEntry[]): string[] {
  const set = new Set<string>();
  for (const entry of entries) if (entry.language) set.add(entry.language);
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function averageRating(entries: ReviewEntry[]): number {
  const rated = entries.filter((entry) => entry.rating > 0);
  if (rated.length === 0) return 0;
  return rated.reduce((sum, entry) => sum + entry.rating, 0) / rated.length;
}

function hasVerdict(entry: ReviewEntry): boolean {
  return entry.rating > 0 || entry.review.trim().length > 0;
}

function recentTime(entry: ReviewEntry): number {
  const raw = entry.watchedDate || (entry.createdAt || "").slice(0, 10);
  const time = Date.parse(raw);
  return Number.isFinite(time) ? time : 0;
}

export function featuredReviews(entries: ReviewEntry[], limit = 5): ReviewEntry[] {
  const sorted = [...entries].sort((a, b) => {
    const fav = Number(b.favorite) - Number(a.favorite);
    if (fav !== 0) return fav;
    const rated = b.rating - a.rating;
    if (rated !== 0) return rated;
    return (b.watchedDate || "").localeCompare(a.watchedDate || "");
  });
  return sorted.slice(0, limit);
}

export interface Shelf {
  id: string;
  title: string;
  entries: ReviewEntry[];
  accent?: string;
  ranked?: boolean;
}

export function buildShelves(entries: ReviewEntry[], maxGenres = 3): Shelf[] {
  const shelves: Shelf[] = [];
  const reviewed = entries.filter(hasVerdict);
  const byRecent = [...reviewed].sort((a, b) => recentTime(b) - recentTime(a));
  if (byRecent.length > 0) shelves.push({ id: "recent", title: "Latest verdicts", entries: byRecent.slice(0, 14), accent: "Fresh" });

  // Year shelves are derived from the journal itself, so they update as new years are added.
  const years = [...new Set(reviewed.map((entry) => entry.year).filter((year): year is number => typeof year === "number"))].sort((a, b) => b - a);
  for (const year of years.slice(0, 2)) {
    const inYear = byRecent.filter((entry) => entry.year === year);
    if (inYear.length >= 2) shelves.push({ id: `year-${year}`, title: `${year} verdicts`, entries: inYear.slice(0, 14), accent: "Year" });
  }

  const topRated = reviewed.filter((entry) => entry.rating >= 7).sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title));
  if (topRated.length >= 2) shelves.push({ id: "top", title: "Top rated", entries: topRated.slice(0, 14), accent: "Top 10", ranked: true });

  // Ranked "Top 10" shelves for the biggest languages in the latest two years.
  const shelfYears = [...new Set(reviewed.map((entry) => entry.year).filter((year): year is number => typeof year === "number"))].sort((a, b) => b - a).slice(0, 2);
  for (const language of topLanguages(reviewed, 4)) {
    for (const year of shelfYears) {
      const ranked = reviewed
        .filter((entry) => entry.language === language && entry.year === year && entry.rating > 0)
        .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
        .slice(0, 10);
      if (ranked.length >= 3) {
        shelves.push({
          id: `top-${language.toLowerCase()}-${year}`,
          title: `Top ${languageLabel(language)} ${year}`,
          entries: ranked,
          accent: "Top 10",
          ranked: true,
        });
      }
    }
  }

  const favorites = byRecent.filter((entry) => entry.favorite);
  if (favorites.length >= 2) shelves.push({ id: "favorites", title: "All-time favourites", entries: favorites.slice(0, 14), accent: "Loved" });

  const genres = allGenres(reviewed).slice(0, maxGenres);
  for (const genre of genres) {
    const inGenre = byRecent.filter((entry) => entry.genres.includes(genre));
    if (inGenre.length >= 2) {
      shelves.push({ id: `genre-${genre.toLowerCase()}`, title: `${genre} picks`, entries: inGenre.slice(0, 14), accent: "Genre" });
    }
  }
  return shelves;
}

export interface UpcomingStatus {
  key: "upcoming" | "soon" | "released" | "unknown";
  label: string;
  days: number | null;
}

function dayTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isFinite(time) ? time : null;
}

export function upcomingStatus(releaseDate: string | null | undefined, today = new Date().toISOString().slice(0, 10)): UpcomingStatus {
  const release = dayTime(releaseDate);
  const now = dayTime(today);
  if (release === null || now === null) return { key: "unknown", label: "Date TBA", days: null };
  const days = Math.round((release - now) / 86400000);
  if (days <= 0) return { key: "released", label: "In cinemas", days };
  if (days === 1) return { key: "soon", label: "Tomorrow", days };
  if (days <= 30) return { key: "soon", label: `In ${days} days`, days };
  return { key: "upcoming", label: "Coming soon", days };
}

/** Soonest release first; undated titles stay at the end in their saved order. */
export function sortUpcomingFilms(films: UpcomingFilm[]): UpcomingFilm[] {
  const key = (film: UpcomingFilm) => film.releaseDate?.trim() || "9999-99-99";
  return [...films].sort((a, b) => key(a).localeCompare(key(b)) || a.title.localeCompare(b.title));
}

export interface SiteStats {
  reviewCount: number;
  averageRating: number;
  topGenre: string;
  latestYear: number | null;
}

export function siteStats(entries: ReviewEntry[]): SiteStats {
  const topGenre = allGenres(entries)[0] ?? "—";
  const years = entries.map((entry) => entry.year).filter((year): year is number => typeof year === "number");
  return {
    reviewCount: entries.length,
    averageRating: averageRating(entries),
    topGenre,
    latestYear: years.length ? Math.max(...years) : null,
  };
}

export interface AboutProfile {
  reviewCount: number;
  languageCount: number;
  genreCount: number;
  averageRating: number;
  highestRatedCount: number;
  rewatchCount: number;
  favoriteCount: number;
  favoriteFilms: ReviewEntry[];
  rewatches: ReviewEntry[];
  topLanguages: { language: string; count: number; share: number }[];
  topGenres: { genre: string; count: number }[];
  latestWatched: string;
}

/** Taste snapshot derived from the catalogue, used by the public About panel. */
export function aboutProfile(entries: ReviewEntry[]): AboutProfile {
  const languages = new Map<string, number>();
  const genres = new Map<string, number>();
  const favoriteFilms: ReviewEntry[] = [];
  const rewatches: ReviewEntry[] = [];
  let highestRatedCount = 0;
  let latestWatched = "";
  for (const entry of entries) {
    if (entry.language) languages.set(entry.language, (languages.get(entry.language) ?? 0) + 1);
    for (const genre of entry.genres) genres.set(genre, (genres.get(genre) ?? 0) + 1);
    if (entry.favorite) favoriteFilms.push(entry);
    if (entry.rewatch) rewatches.push(entry);
    if (entry.rating >= 9) highestRatedCount += 1;
    if (entry.watchedDate && entry.watchedDate > latestWatched) latestWatched = entry.watchedDate;
  }
  const byRating = (a: ReviewEntry, b: ReviewEntry) => b.rating - a.rating || a.title.localeCompare(b.title);
  const totalLanguages = [...languages.values()].reduce((sum, count) => sum + count, 0);
  return {
    reviewCount: entries.length,
    languageCount: languages.size,
    genreCount: genres.size,
    averageRating: averageRating(entries),
    highestRatedCount,
    rewatchCount: rewatches.length,
    favoriteCount: favoriteFilms.length,
    favoriteFilms: [...favoriteFilms].sort(byRating),
    rewatches: [...rewatches].sort(byRating),
    topLanguages: [...languages.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([language, count]) => ({ language, count, share: totalLanguages ? count / totalLanguages : 0 })),
    topGenres: [...genres.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([genre, count]) => ({ genre, count })),
    latestWatched,
  };
}

export function languageLabel(code: string): string {
  const map: Record<string, string> = {
    ml: "Malayalam",
    ta: "Tamil",
    te: "Telugu",
    hi: "Hindi",
    kn: "Kannada",
    bn: "Bengali",
    mr: "Marathi",
    pa: "Punjabi",
    gu: "Gujarati",
    en: "English",
    ja: "Japanese",
    ko: "Korean",
    fr: "French",
    es: "Spanish",
    de: "German",
    it: "Italian",
  };
  return map[code.toLowerCase()] ?? code;
}
