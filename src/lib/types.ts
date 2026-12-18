export interface SiteSettings {
  title: string;
  tagline: string;
  author: string;
  bio: string;
  links: { label: string; url: string }[];
}

export interface ReviewEntry {
  id: string;
  title: string;
  originalTitle?: string;
  year?: number | null;
  director?: string;
  genres: string[];
  language?: string;
  runtime?: number | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  cast?: string[];
  rating: number;
  review: string;
  spoiler: boolean;
  watchedDate: string;
  rewatch: boolean;
  favorite: boolean;
  tags: string[];
  favoriteScene?: string;
  tmdbId?: number | null;
  /** Public release date (YYYY-MM-DD) when known. */
  releaseDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpcomingFilm {
  id: string;
  title: string;
  year?: number | null;
  releaseDate?: string;
  language?: string;
  overview?: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  tmdbRating?: number | null;
  tmdbId?: number | null;
  addedAt: string;
}

export interface SiteContent {
  version: 1;
  updatedAt: string;
  site: SiteSettings;
  entries: ReviewEntry[];
  upcoming: UpcomingFilm[];
  featuredIds: string[];
}
