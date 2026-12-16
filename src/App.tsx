import { useEffect, useMemo, useRef, useState } from "react";
import {
  EMPTY_CONTENT,
  allGenres,
  allLanguages,
  averageRating,
  buildShelves,
  featuredReviews,
  filterReviews,
  formatDate,
  formatRating,
  formatRuntime,
  languageLabel,
  loadSiteContent,
} from "./lib/content";
import { backdropFor, generatedPoster } from "./lib/poster";
import type { ReviewEntry, SiteContent, UpcomingFilm } from "./lib/types";

function StarIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9L12 2.6z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15l13-7.5-13-7.5z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === "left" ? <polyline points="15 5 8 12 15 19" /> : <polyline points="9 5 16 12 9 19" />}
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.7 1.1 5.4 3 1.7-1.9 3.4-3 5.4-3 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

function PosterImage({ src, fallback, alt }: { src: string | null | undefined; fallback: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = !failed && src && src.trim() ? src : fallback;
  return <img src={resolved} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

function PosterCard({ entry, onOpen }: { entry: ReviewEntry; onOpen: (entry: ReviewEntry) => void }) {
  const art = generatedPoster(entry.title, entry.year, entry.id);
  return (
    <button type="button" className="poster-card" onClick={() => onOpen(entry)} aria-label={`Open review of ${entry.title}`}>
      <div className="poster-frame">
        <PosterImage src={entry.posterUrl} fallback={art} alt={`${entry.title} poster`} />
        <span className="poster-rating">
          <StarIcon size={11} />
          {formatRating(entry.rating)}
        </span>
        {entry.favorite ? (
          <span className="poster-fav" title="All-time favourite">
            <HeartIcon />
          </span>
        ) : null}
        {entry.spoiler ? <span className="poster-spoiler">Spoilers</span> : null}
      </div>
      <span className="poster-title">{entry.title}</span>
      <span className="poster-sub">
        {[entry.year, entry.genres[0]].filter(Boolean).join(" · ") || "Review"}
      </span>
    </button>
  );
}

function Shelf({ title, entries, onOpen, accent }: { title: string; entries: ReviewEntry[]; onOpen: (entry: ReviewEntry) => void; accent?: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollBy = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(320, track.clientWidth * 0.8), behavior: "smooth" });
  };
  if (entries.length === 0) return null;
  return (
    <section className="shelf" aria-label={title}>
      <div className="shelf-head">
        <div className="shelf-title-wrap">
          {accent ? <span className="shelf-accent">{accent}</span> : null}
          <h2>{title}</h2>
          <span className="shelf-count">{entries.length}</span>
        </div>
        <div className="shelf-arrows">
          <button type="button" onClick={() => scrollBy(-1)} aria-label={`Scroll ${title} left`}>
            <ChevronIcon direction="left" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label={`Scroll ${title} right`}>
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>
      <div className="shelf-track" ref={trackRef}>
        {entries.map((entry) => (
          <PosterCard key={entry.id} entry={entry} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

function UpcomingCard({ film }: { film: UpcomingFilm }) {
  const art = generatedPoster(film.title, film.year, film.id);
  const release = film.releaseDate ? formatDate(film.releaseDate) : film.year ? String(film.year) : "Coming soon";
  return (
    <article className="poster-card upcoming-card">
      <div className="poster-frame">
        <PosterImage src={film.posterUrl} fallback={art} alt={`${film.title} poster`} />
        {film.tmdbRating ? (
          <span className="poster-rating">
            <StarIcon size={11} />
            {film.tmdbRating.toFixed(1)}
          </span>
        ) : null}
        <span className="poster-soon">In cinemas</span>
      </div>
      <span className="poster-title">{film.title}</span>
      <span className="poster-sub">
        {[film.language ? languageLabel(film.language) : null, release].filter(Boolean).join(" · ")}
      </span>
    </article>
  );
}

function Hero({ entries, onOpen, onBrowse }: { entries: ReviewEntry[]; onOpen: (entry: ReviewEntry) => void; onBrowse: () => void }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (entries.length <= 1 || paused) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % entries.length), 7500);
    return () => window.clearInterval(timer);
  }, [entries.length, paused]);
  useEffect(() => {
    if (index >= entries.length) setIndex(0);
  }, [entries.length, index]);
  if (entries.length === 0) return null;
  const entry = entries[Math.min(index, entries.length - 1)];
  const backdrop = backdropFor(entry, entry.id);
  const excerpt = entry.review.replace(/\s+/g, " ").trim();
  return (
    <section
      className="hero"
      aria-label="Featured review"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-backdrop" style={{ backgroundImage: `url("${backdrop}")` }} />
      {entry.backdropUrl ? <div className="hero-backdrop photo" style={{ backgroundImage: `url("${entry.backdropUrl}")` }} /> : null}
      <div className="hero-shade" />
      <div className="hero-content">
        <div className="hero-badges">
          <span className="badge badge-blue">Featured verdict</span>
          {entry.favorite ? (
            <span className="badge badge-amber">
              <HeartIcon /> All-time favourite
            </span>
          ) : null}
          {entry.spoiler ? <span className="badge badge-muted">Spoiler-free first</span> : null}
        </div>
        <h1>{entry.title}</h1>
        {entry.originalTitle && entry.originalTitle !== entry.title ? <p className="hero-original">{entry.originalTitle}</p> : null}
        <div className="hero-meta">
          <span className="rating-chip">
            <StarIcon /> {formatRating(entry.rating)}/10
          </span>
          {entry.year ? <span>{entry.year}</span> : null}
          {entry.runtime ? <span>{formatRuntime(entry.runtime)}</span> : null}
          {entry.language ? <span>{languageLabel(entry.language)}</span> : null}
          {entry.genres.slice(0, 3).map((genre) => (
            <span key={genre} className="meta-pill">
              {genre}
            </span>
          ))}
        </div>
        {entry.director ? <p className="hero-director">Directed by {entry.director}</p> : null}
        {excerpt ? <p className="hero-excerpt">{excerpt.length > 260 ? `${excerpt.slice(0, 257)}…` : excerpt}</p> : null}
        <div className="hero-actions">
          <button type="button" className="btn primary" onClick={() => onOpen(entry)}>
            <PlayIcon /> Read review
          </button>
          <button type="button" className="btn ghost" onClick={onBrowse}>
            Browse all reviews
          </button>
        </div>
      </div>
      {entries.length > 1 ? (
        <div className="hero-controls">
          <button
            type="button"
            className="hero-arrow"
            onClick={() => setIndex((current) => (current - 1 + entries.length) % entries.length)}
            aria-label="Previous featured review"
          >
            <ChevronIcon direction="left" />
          </button>
          <div className="hero-dots">
            {entries.map((item, dotIndex) => (
              <button
                key={item.id}
                type="button"
                className={dotIndex === index ? "active" : ""}
                onClick={() => setIndex(dotIndex)}
                aria-label={`Show featured review ${dotIndex + 1}: ${item.title}`}
              />
            ))}
          </div>
          <button
            type="button"
            className="hero-arrow"
            onClick={() => setIndex((current) => (current + 1) % entries.length)}
            aria-label="Next featured review"
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ReviewModal({ entry, onClose }: { entry: ReviewEntry; onClose: () => void }) {
  const [revealed, setRevealed] = useState(!entry.spoiler);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${entry.title} (${entry.year ?? "—"}) — ${formatRating(entry.rating)}/10\n\n${entry.review}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const backdrop = backdropFor(entry, entry.id);
  const paragraphs = entry.review.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Review of ${entry.title}`} onClick={onClose}>
      <div className="review-modal" onClick={(event) => event.stopPropagation()}>
        <div className="review-hero">
          <div className="review-hero-bg" style={{ backgroundImage: `url("${backdrop}")` }} />
          {entry.backdropUrl ? <div className="review-hero-bg photo" style={{ backgroundImage: `url("${entry.backdropUrl}")` }} /> : null}
          <div className="review-hero-shade" />
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close review">
            <CloseIcon />
          </button>
          <div className="review-hero-body">
            <div className="review-poster">
              <PosterImage src={entry.posterUrl} fallback={generatedPoster(entry.title, entry.year, entry.id)} alt={`${entry.title} poster`} />
            </div>
            <div className="review-head-info">
              <div className="hero-badges">
                {entry.favorite ? (
                  <span className="badge badge-amber">
                    <HeartIcon /> All-time favourite
                  </span>
                ) : null}
                {entry.rewatch ? <span className="badge badge-blue">Rewatched</span> : null}
              </div>
              <h2>{entry.title}</h2>
              {entry.originalTitle && entry.originalTitle !== entry.title ? <p className="hero-original">{entry.originalTitle}</p> : null}
              <div className="hero-meta">
                <span className="rating-chip">
                  <StarIcon /> {formatRating(entry.rating)}/10
                </span>
                {entry.year ? <span>{entry.year}</span> : null}
                {entry.runtime ? <span>{formatRuntime(entry.runtime)}</span> : null}
                {entry.language ? <span>{languageLabel(entry.language)}</span> : null}
              </div>
              {entry.director ? <p className="review-director">Directed by {entry.director}</p> : null}
              <div className="review-genres">
                {entry.genres.map((genre) => (
                  <span key={genre} className="meta-pill">
                    {genre}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="review-body">
          <div className="review-meta-row">
            <span>Watched {formatDate(entry.watchedDate)}</span>
            {entry.tags.length > 0 ? (
              <span className="review-tags">
                {entry.tags.map((tag) => (
                  <span key={tag} className="tag">
                    #{tag}
                  </span>
                ))}
              </span>
            ) : null}
            <button type="button" className="btn mini" onClick={copy}>
              {copied ? "Copied" : "Copy review"}
            </button>
          </div>
          {!revealed ? (
            <div className="spoiler-gate">
              <strong>This review contains spoilers.</strong>
              <p>Plot details and endings are discussed below.</p>
              <button type="button" className="btn primary" onClick={() => setRevealed(true)}>
                Reveal review
              </button>
            </div>
          ) : (
            <div className="review-text">
              {paragraphs.length > 0 ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>No written review yet.</p>}
            </div>
          )}
          {entry.favoriteScene && revealed ? (
            <blockquote className="favourite-scene">
              <span>Favourite scene</span>
              {entry.favoriteScene}
            </blockquote>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AboutModal({ content, onClose }: { content: SiteContent; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="About Popcorn Verdict" onClick={onClose}>
      <div className="about-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close dark" onClick={onClose} aria-label="Close about">
          <CloseIcon />
        </button>
        <span className="eyebrow">About</span>
        <h2>{content.site.title}</h2>
        {content.site.tagline ? <p className="about-tagline">{content.site.tagline}</p> : null}
        <p className="about-bio">{content.site.bio || "Movie reviews, ratings and recommendations."}</p>
        <div className="about-stats">
          <div>
            <strong>{content.entries.length}</strong>
            <span>Reviews</span>
          </div>
          <div>
            <strong>{averageRating(content.entries) ? averageRating(content.entries).toFixed(1) : "—"}</strong>
            <span>Average score</span>
          </div>
          <div>
            <strong>{content.upcoming.length}</strong>
            <span>On the radar</span>
          </div>
        </div>
        {content.site.author ? <p className="about-author">Written by {content.site.author}</p> : null}
        {content.site.links.length > 0 ? (
          <div className="about-links">
            {content.site.links.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer noopener">
                {link.label}
              </a>
            ))}
          </div>
        ) : null}
        <p className="about-attribution">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </div>
    </div>
  );
}

export default function App() {
  const [content, setContent] = useState<SiteContent>(EMPTY_CONTENT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "reviews">("home");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "rating" | "title">("newest");
  const [selected, setSelected] = useState<ReviewEntry | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadSiteContent(controller.signal)
      .then((data) => {
        setContent(data);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : "Could not load reviews.");
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const entries = content.entries;
  const featured = useMemo(() => {
    const byId = new Map(entries.map((entry) => [entry.id, entry]));
    const picked: ReviewEntry[] = [];
    const seen = new Set<string>();
    for (const id of content.featuredIds) {
      const entry = byId.get(id);
      if (entry && !seen.has(entry.id)) {
        picked.push(entry);
        seen.add(entry.id);
      }
    }
    for (const entry of featuredReviews(entries, 5)) {
      if (picked.length >= 5) break;
      if (!seen.has(entry.id)) {
        picked.push(entry);
        seen.add(entry.id);
      }
    }
    return picked;
  }, [entries, content.featuredIds]);
  const shelves = useMemo(() => buildShelves(entries), [entries]);
  const genres = useMemo(() => allGenres(entries), [entries]);
  const languages = useMemo(() => allLanguages(entries), [entries]);
  const filtered = useMemo(
    () => filterReviews(entries, { query, genre, language, sort }),
    [entries, query, genre, language, sort],
  );

  const openReviews = () => {
    setView("reviews");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onHeaderSearch = (value: string) => {
    setQuery(value);
    if (value.trim() && view === "home") setView("reviews");
  };

  const clearFilters = () => {
    setQuery("");
    setGenre("");
    setLanguage("");
    setSort("newest");
  };

  return (
    <div className="app">
      <div className="ambient ambient-a" aria-hidden="true" />
      <div className="ambient ambient-b" aria-hidden="true" />
      <header className="topbar">
        <button type="button" className="brand" onClick={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <span className="brand-mark" aria-hidden="true">
            <PlayIcon />
          </span>
          <span className="brand-text">
            <strong>{content.site.title}</strong>
            <small>Movie reviews</small>
          </span>
        </button>
        <nav className="nav" aria-label="Primary">
          <button type="button" className={view === "home" ? "active" : ""} onClick={() => setView("home")}>
            Home
          </button>
          <button type="button" className={view === "reviews" ? "active" : ""} onClick={openReviews}>
            Reviews
          </button>
          <button type="button" onClick={() => setAboutOpen(true)}>
            About
          </button>
        </nav>
        <div className="topbar-search">
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => onHeaderSearch(event.target.value)}
            placeholder="Search reviews, directors, genres…"
            aria-label="Search reviews"
          />
          <kbd>/</kbd>
        </div>
      </header>

      <main>
        {loading ? (
          <div className="state-card">
            <div className="spinner" />
            <p>Loading reviews…</p>
          </div>
        ) : error ? (
          <div className="state-card">
            <h2>Reviews are taking a break</h2>
            <p>{error}</p>
            <button type="button" className="btn primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : view === "home" ? (
          <>
            {entries.length === 0 ? (
              <div className="state-card">
                <h2>No reviews published yet</h2>
                <p>New verdicts will appear here as soon as they are published.</p>
              </div>
            ) : (
              <>
                <Hero entries={featured} onOpen={setSelected} onBrowse={openReviews} />
                <div className="home-stats">
                  <span>{entries.length} reviews</span>
                  <span className="dot" />
                  <span>{averageRating(entries).toFixed(1)} average score</span>
                  <span className="dot" />
                  <span>{genres.length} genres</span>
                </div>
                <div className="shelves">
                  {shelves.map((shelf) => (
                    <Shelf key={shelf.id} title={shelf.title} entries={shelf.entries} onOpen={setSelected} />
                  ))}
                  {content.upcoming.length > 0 ? (
                    <section className="shelf" aria-label="On the radar">
                      <div className="shelf-head">
                        <div className="shelf-title-wrap">
                          <span className="shelf-accent">Coming soon</span>
                          <h2>On the radar</h2>
                          <span className="shelf-count">{content.upcoming.length}</span>
                        </div>
                      </div>
                      <div className="shelf-track upcoming-track">
                        {content.upcoming.map((film) => (
                          <UpcomingCard key={film.id} film={film} />
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              </>
            )}
          </>
        ) : (
          <section className="reviews-view">
            <div className="reviews-head">
              <div>
                <span className="eyebrow">The archive</span>
                <h1>All reviews</h1>
                <p>
                  {filtered.length} of {entries.length} verdicts
                </p>
              </div>
              <div className="review-controls">
                <div className="filter-row">
                  <button type="button" className={genre === "" ? "chip active" : "chip"} onClick={() => setGenre("")}>
                    All genres
                  </button>
                  {genres.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={genre === item ? "chip active" : "chip"}
                      onClick={() => setGenre(genre === item ? "" : item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="select-row">
                  <label>
                    Language
                    <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                      <option value="">All languages</option>
                      {languages.map((item) => (
                        <option key={item} value={item}>
                          {languageLabel(item)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Sort
                    <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="rating">Highest rated</option>
                      <option value="title">Title A–Z</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="state-card compact">
                <h2>No matches</h2>
                <p>Try another title, director or genre.</p>
                <button type="button" className="btn mini" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="poster-grid">
                {filtered.map((entry) => (
                  <PosterCard key={entry.id} entry={entry} onOpen={setSelected} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <div>
          <strong>{content.site.title}</strong>
          {content.site.author ? <span> · Reviews by {content.site.author}</span> : null}
        </div>
        <div className="footer-note">
          {content.updatedAt ? <span>Last updated {formatDate(content.updatedAt.slice(0, 10))} · </span> : null}
          <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        </div>
      </footer>

      {selected ? <ReviewModal entry={selected} onClose={() => setSelected(null)} /> : null}
      {aboutOpen ? <AboutModal content={content} onClose={() => setAboutOpen(false)} /> : null}
    </div>
  );
}
