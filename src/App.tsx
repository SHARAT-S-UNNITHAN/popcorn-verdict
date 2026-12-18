import { useEffect, useMemo, useRef, useState } from "react";
import tmdbLogo from "./assets/tmdb-logo.svg";
import {
  EMPTY_CONTENT,
  aboutProfile,
  allGenres,
  allLanguages,
  allYears,
  averageRating,
  buildShelves,
  featuredReviews,
  filterReviews,
  formatDate,
  formatRating,
  formatRuntime,
  languageLabel,
  loadSiteContent,
  randomRatedEntry,
  topLanguages,
  sortUpcomingFilms,
  upcomingStatus,
  type ReviewSort,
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

function ShuffleIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h3.5c4.5 0 6.5 10 11 10H21" />
      <path d="M3 17h3.5c1.4 0 2.6-1 3.6-2.3" />
      <path d="M13.9 9.3C14.9 8 16.1 7 17.5 7H21" />
      <path d="M18 4l3 3-3 3" />
      <path d="M18 14l3 3-3 3" />
    </svg>
  );
}

function ShareIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="2.6" />
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="19" r="2.6" />
      <path d="M8.3 10.8l7.4-4.4" />
      <path d="M8.3 13.2l7.4 4.4" />
    </svg>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function reviewShareUrl(entry: ReviewEntry): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("review", entry.id);
  return url.toString();
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === "left" ? <polyline points="15 5 8 12 15 19" /> : <polyline points="9 5 16 12 9 19" />}
    </svg>
  );
}

function HeartIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.7 1.1 5.4 3 1.7-1.9 3.4-3 5.4-3 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

function FilmIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5" />
    </svg>
  );
}

function PopcornIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 9.5h13l-1.2 9.8a1.5 1.5 0 0 1-1.5 1.2H8.2a1.5 1.5 0 0 1-1.5-1.2L5.5 9.5Z" />
      <path d="M5.8 9.5c-.8-1.1-.4-2.6.9-3 .2-1.2 1.4-2 2.6-1.6.7-1 2.1-1.1 3-.3.9-.8 2.3-.7 3 .3 1.2-.4 2.4.4 2.6 1.6 1.3.4 1.7 1.9.9 3" />
      <path d="M9 13.5c.8.8 1.5 1.2 2 1.2s1.2-.4 2-1.2M13.5 16.5c-.6.5-1.4.5-2 0" />
    </svg>
  );
}

function PosterImage({ src, fallback, alt }: { src: string | null | undefined; fallback: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = !failed && src && src.trim() ? src : fallback;
  return <img src={resolved} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

function TmdbBrand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`tmdb-brand ${compact ? "compact" : ""}`}>
      <img src={tmdbLogo} alt="The Movie Database (TMDB)" />
      <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
    </div>
  );
}

function PosterCard({ entry, onOpen, rank }: { entry: ReviewEntry; onOpen: (entry: ReviewEntry) => void; rank?: number }) {
  const art = generatedPoster(entry.title, entry.year, entry.id);
  return (
    <button type="button" className={`poster-card ${rank ? "is-ranked" : ""}`} onClick={() => onOpen(entry)} aria-label={`Open review of ${entry.title}`}>
      {rank ? <span className="poster-rank" aria-hidden="true">{rank}</span> : null}
      <div className="poster-frame">
        <PosterImage src={entry.posterUrl} fallback={art} alt={`${entry.title} poster`} />
        <div className="poster-overlay" aria-hidden="true">
          <span className="poster-cta">
            <PlayIcon /> Read review
          </span>
        </div>
        {entry.rating > 0 ? (
          <span className="poster-rating">
            <StarIcon size={11} />
            {formatRating(entry.rating)}
          </span>
        ) : (
          <span className="poster-rating unrated">Unrated</span>
        )}
        {entry.favorite ? (
          <span className="poster-fav" title="All-time favourite">
            <HeartIcon />
          </span>
        ) : null}
        {entry.spoiler ? <span className="poster-spoiler">Spoilers</span> : null}
      </div>
      <span className="poster-info">
        <span className="poster-title">{entry.title}</span>
        <span className="poster-sub">
          {[entry.year, entry.genres[0]].filter(Boolean).join(" · ") || "Review"}
        </span>
      </span>
    </button>
  );
}

function Shelf({
  title,
  entries,
  onOpen,
  accent,
  ranked = false,
}: {
  title: string;
  entries: ReviewEntry[];
  onOpen: (entry: ReviewEntry) => void;
  accent?: string;
  ranked?: boolean;
}) {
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
          <span className="shelf-count">{entries.length} titles</span>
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
      <div className={`shelf-track ${ranked ? "ranked-track" : ""}`} ref={trackRef}>
        {entries.map((entry, index) => (
          <PosterCard key={entry.id} entry={entry} onOpen={onOpen} rank={ranked && index < 10 ? index + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}

function UpcomingCard({ film }: { film: UpcomingFilm }) {
  const art = generatedPoster(film.title, film.year, film.id);
  const release = film.releaseDate ? formatDate(film.releaseDate) : film.year ? String(film.year) : "Coming soon";
  const status = upcomingStatus(film.releaseDate);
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
        <span className={`poster-soon upcoming-${status.key}`}>{status.label}</span>
      </div>
      <span className="poster-info">
        <span className="poster-title">{film.title}</span>
        <span className="poster-sub">
          {[film.language ? languageLabel(film.language) : null, release].filter(Boolean).join(" · ")}
        </span>
      </span>
    </article>
  );
}

function UpcomingShelf({ films }: { films: UpcomingFilm[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const sorted = useMemo(() => sortUpcomingFilms(films), [films]);
  const scrollBy = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(300, track.clientWidth * 0.8), behavior: "smooth" });
  };
  if (sorted.length === 0) return null;
  return (
    <section className="shelf upcoming-shelf" aria-label="On the radar" data-testid="upcoming-shelf">
      <div className="shelf-head">
        <div className="shelf-title-wrap">
          <span className="shelf-accent">Coming soon</span>
          <h2>On the radar</h2>
          <span className="shelf-count">{sorted.length} titles</span>
        </div>
        <div className="shelf-arrows">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Scroll On the radar left">
            <ChevronIcon direction="left" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Scroll On the radar right">
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>
      <div className="shelf-track upcoming-track" ref={trackRef}>
        {sorted.map((film) => (
          <UpcomingCard key={film.id} film={film} />
        ))}
      </div>
    </section>
  );
}

function MovieMarquee({ entries, onOpen }: { entries: ReviewEntry[]; onOpen: (entry: ReviewEntry) => void }) {
  const items = entries.slice(0, 16);
  if (items.length < 3) return null;
  const loop = [...items, ...items];
  return (
    <section className="movie-marquee" aria-label="Spotlight movie reel" data-testid="movie-marquee">
      <div className="movie-marquee-head">
        <span className="movie-marquee-title">
          <span className="eyebrow">Spotlight reel</span>
          <strong>Verdicts in motion</strong>
        </span>
        <span className="movie-marquee-hint">Hover or focus to pause — tap a poster to read the review</span>
      </div>
      <div className="movie-marquee-viewport">
        <div className="movie-marquee-track">
          {loop.map((entry, index) => {
            const duplicate = index >= items.length;
            const art = generatedPoster(entry.title, entry.year, entry.id);
            return (
              <button
                key={`${entry.id}-${index}`}
                type="button"
                className="movie-marquee-item"
                tabIndex={duplicate ? -1 : 0}
                aria-hidden={duplicate || undefined}
                aria-label={duplicate ? undefined : `Open review of ${entry.title}`}
                onClick={() => onOpen(entry)}
                data-testid={duplicate ? undefined : "marquee-item"}
              >
                <span className="marquee-poster">
                  <PosterImage src={entry.posterUrl} fallback={art} alt="" />
                  {entry.rating > 0 ? (
                    <span className="marquee-score">
                      <StarIcon size={10} />
                      {formatRating(entry.rating)}
                    </span>
                  ) : null}
                </span>
                <span className="marquee-meta">
                  <strong>{entry.title}</strong>
                  <small>{[entry.year, entry.language ? languageLabel(entry.language) : entry.genres[0]].filter(Boolean).join(" · ") || "Verdict"}</small>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HeroTitle({ entry }: { entry: ReviewEntry }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const logo = !logoFailed && entry.logoUrl ? entry.logoUrl.trim() : "";
  useEffect(() => {
    setLogoFailed(false);
  }, [entry.id]);
  return (
    <h1 className={logo ? "has-logo" : ""}>
      {logo ? <img className="hero-title-logo" src={logo} alt="" onError={() => setLogoFailed(true)} /> : null}
      <span className={logo ? "sr-only" : "hero-title-text"}>{entry.title}</span>
    </h1>
  );
}

function Hero({
  entries,
  onOpen,
  onBrowse,
  onSurprise,
}: {
  entries: ReviewEntry[];
  onOpen: (entry: ReviewEntry) => void;
  onBrowse: () => void;
  onSurprise: () => void;
}) {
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
  const posterArt = generatedPoster(entry.title, entry.year, entry.id);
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
      <div className="hero-content" key={entry.id}>
        <div className="hero-badges">
          <span className="badge badge-live">
            <span className="live-dot" aria-hidden="true" /> Featured verdict
          </span>
          {entry.favorite ? (
            <span className="badge badge-amber">
              <HeartIcon size={11} /> All-time favourite
            </span>
          ) : null}
          {entry.spoiler ? <span className="badge badge-muted">Spoiler gate</span> : null}
        </div>
        <HeroTitle entry={entry} />
        {entry.originalTitle && entry.originalTitle !== entry.title ? <p className="hero-original">{entry.originalTitle}</p> : null}
        <div className="hero-meta">
          <span className="rating-chip">
            <StarIcon /> {formatRating(entry.rating)}<small>/10</small>
          </span>
          {entry.year ? <span className="meta-plain">{entry.year}</span> : null}
          {entry.runtime ? <span className="meta-plain">{formatRuntime(entry.runtime)}</span> : null}
          {entry.language ? <span className="meta-plain">{languageLabel(entry.language)}</span> : null}
          {entry.genres.slice(0, 3).map((genre) => (
            <span key={genre} className="meta-pill">
              {genre}
            </span>
          ))}
        </div>
        {entry.director ? <p className="hero-director">Directed by <strong>{entry.director}</strong></p> : null}
        {excerpt ? <p className="hero-excerpt">{excerpt.length > 250 ? `${excerpt.slice(0, 247)}…` : excerpt}</p> : null}
        <div className="hero-actions">
          <button type="button" className="btn primary" onClick={() => onOpen(entry)}>
            <PlayIcon /> Read review
          </button>
          <button type="button" className="btn ghost" onClick={onBrowse}>
            Browse all reviews
          </button>
          <button type="button" className="btn ghost" onClick={onSurprise}>
            <ShuffleIcon /> Surprise me
          </button>
        </div>
      </div>
      <aside className="hero-spotlight" aria-hidden="true">
        <div className="hero-poster-card" key={entry.id}>
          <PosterImage src={entry.posterUrl} fallback={posterArt} alt="" />
          <span className="hero-poster-score">
            <StarIcon size={13} /> {formatRating(entry.rating)}
          </span>
        </div>
        <span className="hero-spotlight-label">
          Spotlight {String(index + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}
        </span>
      </aside>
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
  const [shared, setShared] = useState("");
  const [logoFailed, setLogoFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const copy = async () => {
    const ok = await copyText(`${entry.title} (${entry.year ?? "—"}) — ${formatRating(entry.rating)}/10\n\n${entry.review}`);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2000);
  };

  const share = async () => {
    const url = reviewShareUrl(entry);
    const title = `${entry.title}${entry.year ? ` (${entry.year})` : ""} — Popcorn Verdict`;
    const text = `${entry.title} — ${formatRating(entry.rating)}/10`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        setShared("Shared");
        window.setTimeout(() => setShared(""), 2000);
        return;
      }
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
    }
    const ok = await copyText(url);
    setShared(ok ? "Link copied" : "Copy failed");
    window.setTimeout(() => setShared(""), 2200);
  };

  const backdrop = backdropFor(entry, entry.id);
  const paragraphs = entry.review.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const logo = !logoFailed && entry.logoUrl ? entry.logoUrl.trim() : "";

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Review of ${entry.title}`} onClick={onClose}>
      <div className="review-modal" onClick={(event) => event.stopPropagation()}>
        <div className="review-hero">
          <div className="review-hero-bg" style={{ backgroundImage: `url("${backdrop}")` }} />
          {entry.backdropUrl ? <div className="review-hero-bg photo" style={{ backgroundImage: `url("${entry.backdropUrl}")` }} /> : null}
          <div className="review-hero-shade" />
          <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close review">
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
                    <HeartIcon size={11} /> All-time favourite
                  </span>
                ) : null}
                {entry.rewatch ? <span className="badge badge-blue">Rewatched</span> : null}
                {entry.spoiler ? <span className="badge badge-muted">Spoiler gate below</span> : null}
              </div>
              {logo ? <img className="review-title-logo" src={logo} alt="" onError={() => setLogoFailed(true)} /> : null}
              <h2>{entry.title}</h2>
              {entry.originalTitle && entry.originalTitle !== entry.title ? <p className="hero-original">{entry.originalTitle}</p> : null}
              <div className="hero-meta">
                {entry.rating > 0 ? (
                  <span className="rating-chip">
                    <StarIcon /> {formatRating(entry.rating)}<small>/10</small>
                  </span>
                ) : (
                  <span className="meta-pill">Not rated yet</span>
                )}
                {entry.year ? <span className="meta-plain">{entry.year}</span> : null}
                {entry.runtime ? <span className="meta-plain">{formatRuntime(entry.runtime)}</span> : null}
                {entry.language ? <span className="meta-plain">{languageLabel(entry.language)}</span> : null}
              </div>
              {entry.director ? <p className="review-director">Directed by <strong>{entry.director}</strong></p> : null}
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
            {entry.watchedDate ? (
              <span className="review-date">Watched {formatDate(entry.watchedDate)}</span>
            ) : entry.year ? (
              <span className="review-date">Released {entry.year}</span>
            ) : null}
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
            <button type="button" className="btn mini share-btn" onClick={() => void share()}>
              <ShareIcon /> {shared || "Share link"}
            </button>
          </div>
          {entry.cast && entry.cast.length > 0 ? (
            <p className="review-cast">
              <span>Starring</span> {entry.cast.join(" · ")}
            </p>
          ) : null}
          {!revealed ? (
            <div className="spoiler-gate">
              <strong>This review contains spoilers.</strong>
              <p>Plot details and endings are discussed below.</p>
              <button type="button" className="btn primary" onClick={() => setRevealed(true)}>
                Reveal review
              </button>
            </div>
          ) : paragraphs.length > 0 ? (
            <div className="review-text">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="review-empty">No verdict written for this title yet. It is part of the 2025–2026 release catalogue.</p>
          )}
          {entry.favoriteScene && revealed ? (
            <blockquote className="favourite-scene">
              <span>Favourite scene</span>
              {entry.favoriteScene}
            </blockquote>
          ) : null}
          {entry.tmdbId ? (
            <div className="review-credit">
              <img src={tmdbLogo} alt="TMDB" />
              <span>Film metadata and artwork sourced from TMDB.</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AboutModal({ content, onClose }: { content: SiteContent; onClose: () => void }) {
  const profile = useMemo(() => aboutProfile(content.entries), [content.entries]);
  const author = content.site.author.trim() || "Sharat S Unnithan";
  const words = author.split(/\s+/).filter(Boolean);
  const initials =
    words.length > 1
      ? `${(words[0].match(/\w/)?.[0] ?? "").toUpperCase()}${(words[words.length - 1].match(/\w/)?.[0] ?? "").toUpperCase()}`
      : words[0]?.slice(0, 2).toUpperCase() || "PV";
  const latest = profile.latestWatched ? formatDate(profile.latestWatched) : "";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="About Popcorn Verdict" onClick={onClose}>
      <div className="about-modal" data-testid="about-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close dark" onClick={onClose} aria-label="Close about">
          <CloseIcon />
        </button>
        <header className="about-hero">
          <div className="about-avatar" aria-hidden="true">
            {initials}
          </div>
          <div className="about-hero-text">
            <span className="eyebrow">About this journal</span>
            <h2>{content.site.title}</h2>
            {content.site.tagline ? <p className="about-tagline">{content.site.tagline}</p> : null}
            <p className="about-byline">
              Written &amp; curated by <strong>{author}</strong>
              {latest ? <span>Latest verdict {latest}</span> : null}
            </p>
          </div>
        </header>

        <p className="about-bio">{content.site.bio || "Movie reviews, ratings and recommendations."}</p>

        <div className="about-stats" aria-label="Journal at a glance">
          <div>
            <strong>{profile.reviewCount.toLocaleString("en-IN")}</strong>
            <span>Films reviewed</span>
          </div>
          <div>
            <strong>{profile.languageCount}</strong>
            <span>Languages</span>
          </div>
          <div>
            <strong>{profile.averageRating ? profile.averageRating.toFixed(1) : "-"}</strong>
            <span>Avg score</span>
          </div>
          <div>
            <strong>{profile.highestRatedCount.toLocaleString("en-IN")}</strong>
            <span>9+ scores</span>
          </div>
          <div>
            <strong>{profile.rewatchCount}</strong>
            <span>Rewatches</span>
          </div>
          <div>
            <strong>{content.upcoming.length}</strong>
            <span>On radar</span>
          </div>
        </div>

        {profile.favoriteFilms.length > 0 ? (
          <section className="about-block" data-testid="about-favourites">
            <div className="about-block-head">
              <span className="eyebrow">All-time favourites</span>
              <small>
                {profile.favoriteCount} {profile.favoriteCount === 1 ? "film" : "films"} with a permanent place
              </small>
            </div>
            <div className="about-favourites">
              {profile.favoriteFilms.slice(0, 3).map((entry) => (
                <article key={entry.id} className="about-favourite">
                  <div className="about-favourite-poster">
                    <PosterImage
                      src={entry.posterUrl}
                      fallback={generatedPoster(entry.title, entry.year, entry.id)}
                      alt={`${entry.title} poster`}
                    />
                  </div>
                  <div className="about-favourite-info">
                    <strong>{entry.title}</strong>
                    <small>{[entry.year, entry.language ? languageLabel(entry.language) : null].filter(Boolean).join(" / ")}</small>
                    {entry.rating > 0 ? (
                      <span className="about-favourite-score">
                        <StarIcon size={10} /> {formatRating(entry.rating)}
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <div className="about-taste-grid">
          {profile.topLanguages.length > 0 ? (
            <section className="about-block about-languages" data-testid="about-languages">
              <div className="about-block-head">
                <span className="eyebrow">Most-watched languages</span>
              </div>
              <ul className="about-bars">
                {profile.topLanguages.map((item) => (
                  <li key={item.language}>
                    <div className="about-bar-label">
                      <span>{languageLabel(item.language)}</span>
                      <small>{item.count.toLocaleString("en-IN")}</small>
                    </div>
                    <div className="about-bar" aria-hidden="true">
                      <span style={{ width: `${Math.max(4, Math.round(item.share * 100))}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {profile.topGenres.length > 0 || profile.rewatches.length > 0 ? (
            <section className="about-block about-genres" data-testid="about-genres">
              {profile.topGenres.length > 0 ? (
                <>
                  <div className="about-block-head">
                    <span className="eyebrow">Signature genres</span>
                  </div>
                  <div className="about-chips">
                    {profile.topGenres.map((item) => (
                      <span key={item.genre} className="about-chip">
                        {item.genre}
                        <small>{item.count.toLocaleString("en-IN")}</small>
                      </span>
                    ))}
                  </div>
                </>
              ) : null}
              {profile.rewatches.length > 0 ? (
                <>
                  <div className="about-block-head about-rewatch-head">
                    <span className="eyebrow">Comfort rewatches</span>
                  </div>
                  <div className="about-chips about-chips-plain">
                    {profile.rewatches.map((entry) => (
                      <span key={entry.id} className="about-chip about-chip-soft">
                        {entry.title}
                      </span>
                    ))}
                  </div>
                </>
              ) : null}
            </section>
          ) : null}
        </div>

        {content.site.links.length > 0 ? (
          <div className="about-links">
            {content.site.links.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer noopener">
                {link.label}
              </a>
            ))}
          </div>
        ) : null}
        <div className="about-attribution">
          <TmdbBrand />
        </div>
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
  const [year, setYear] = useState<number | "">("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [selected, setSelected] = useState<ReviewEntry | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(60);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVisibleCount(60);
  }, [query, year, genre, language, sort]);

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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable));
      if (event.key === "/" && !typing && !selected && !aboutOpen) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, aboutOpen]);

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
  const marqueeEntries = useMemo(() => {
    const pool = entries.filter((entry) => entry.rating > 0 || entry.favorite);
    const source = pool.length >= 3 ? pool : entries;
    return [...source]
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.rating - a.rating || a.title.localeCompare(b.title))
      .slice(0, 16);
  }, [entries]);
  const genres = useMemo(() => allGenres(entries), [entries]);
  const languages = useMemo(() => allLanguages(entries), [entries]);
  const years = useMemo(() => allYears(entries), [entries]);
  const quickLanguages = useMemo(() => topLanguages(entries, 10), [entries]);
  const homeLanguages = useMemo(() => topLanguages(entries, 6), [entries]);
  const filtered = useMemo(
    () => filterReviews(entries, { query, year, genre, language, sort }),
    [entries, query, year, genre, language, sort],
  );
  const avg = entries.length ? averageRating(entries) : 0;
  const lastUpdated = useMemo(() => {
    const stamps = [content.updatedAt, ...content.entries.map((entry) => entry.updatedAt), ...content.upcoming.map((film) => film.addedAt)]
      .map((value) => Date.parse(value))
      .filter((value) => Number.isFinite(value));
    return stamps.length ? new Date(Math.max(...stamps)).toISOString() : "";
  }, [content]);

  const openReviews = () => {
    setView("reviews");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openReview = (entry: ReviewEntry) => {
    setSelected(entry);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get("review") !== entry.id) {
        url.searchParams.set("review", entry.id);
        window.history.replaceState({}, "", url);
      }
    } catch {
      // URL updates are optional (for example on file:// previews).
    }
  };

  const closeReview = () => {
    setSelected(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("review")) {
        url.searchParams.delete("review");
        window.history.replaceState({}, "", url);
      }
    } catch {
      // Ignore.
    }
  };

  // Open a shared review link such as ?review=manjummel-boys.
  useEffect(() => {
    if (loading || error || selected) return;
    let id = "";
    try {
      id = new URLSearchParams(window.location.search).get("review") ?? "";
    } catch {
      id = "";
    }
    if (!id) return;
    const entry = entries.find((item) => item.id === id) ?? entries.find((item) => item.id.toLowerCase() === id.toLowerCase());
    if (entry) setSelected(entry);
  }, [loading, error, entries, selected]);

  // Keep the tab title and description in sync for sharing.
  useEffect(() => {
    const baseTitle = `${content.site.title || "Popcorn Verdict"} — Movie Reviews`;
    const baseDescription =
      "Popcorn Verdict — movie reviews by Sharat S Unnithan. A colorful poster wall of honest verdicts on Malayalam, Indian and world cinema.";
    document.title = selected
      ? `${selected.title}${selected.year ? ` (${selected.year})` : ""} — ${formatRating(selected.rating)}/10 — Popcorn Verdict`
      : baseTitle;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      const excerpt = selected ? selected.review.replace(/\s+/g, " ").trim() : "";
      meta.setAttribute("content", selected ? `${selected.title} review: ${excerpt.slice(0, 150)}${excerpt.length > 150 ? "…" : ""}` : baseDescription);
    }
  }, [selected, content.site.title]);

  const surprise = () => {
    const pick = randomRatedEntry(entries, selected?.id);
    if (pick) openReview(pick);
  };

  const browseWith = (patch: { year?: number | ""; language?: string }) => {
    if ("year" in patch) setYear(patch.year ?? "");
    if ("language" in patch) setLanguage(patch.language ?? "");
    setQuery("");
    setGenre("");
    setSort("newest");
    setView("reviews");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onHeaderSearch = (value: string) => {
    setQuery(value);
    if (value.trim() && view === "home") setView("reviews");
  };

  const clearFilters = () => {
    setQuery("");
    setYear("");
    setGenre("");
    setLanguage("");
    setSort("newest");
  };

  return (
    <div className="app">
      <div className="ambient ambient-a" aria-hidden="true" />
      <div className="ambient ambient-b" aria-hidden="true" />
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => {
            setView("home");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <PopcornIcon size={19} />
          </span>
          <span className="brand-text">
            <strong>{content.site.title}</strong>
            <small>Reviews by {content.site.author || "Sharat S Unnithan"}</small>
          </span>
        </button>
        <nav className="nav" aria-label="Primary">
          <button type="button" className={view === "home" && !aboutOpen ? "active" : ""} onClick={() => setView("home")}>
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
            ref={searchRef}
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
            <FilmIcon size={26} />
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
                <FilmIcon size={26} />
                <h2>No reviews published yet</h2>
                <p>New verdicts will appear here as soon as they are published.</p>
              </div>
            ) : (
              <>
                <Hero entries={featured} onOpen={openReview} onBrowse={openReviews} onSurprise={surprise} />
                <MovieMarquee entries={marqueeEntries} onOpen={openReview} />
                <div className="home-stats">
                  <div className="home-stat">
                    <span className="home-stat-label">Titles in journal</span>
                    <strong>{entries.length}</strong>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat-label">Average score</span>
                    <strong>{avg.toFixed(1)}<small>/10</small></strong>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat-label">Genres covered</span>
                    <strong>{genres.length}</strong>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat-label">On the radar</span>
                    <strong>{content.upcoming.length}</strong>
                  </div>
                </div>
                <section className="quick-browse" aria-label="Quick browse by year and language">
                  <div className="quick-browse-group">
                    <span className="quick-browse-label">Browse by year</span>
                    <div className="filter-row">
                      {years.map((item) => (
                        <button key={item} type="button" className="chip" onClick={() => browseWith({ year: item, language: "" })}>
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="quick-browse-group">
                    <span className="quick-browse-label">Browse by language</span>
                    <div className="filter-row">
                      {homeLanguages.map((item) => (
                        <button key={item} type="button" className="chip" onClick={() => browseWith({ year: "", language: item })}>
                          {languageLabel(item)}
                        </button>
                      ))}
                      <button type="button" className="chip quick-all" onClick={openReviews}>
                        All titles
                      </button>
                    </div>
                  </div>
                </section>
                <div className="shelves">
                  {shelves.map((shelf, index) => (
                    <Shelf
                      key={shelf.id}
                      title={shelf.title}
                      entries={shelf.entries}
                      onOpen={openReview}
                      accent={shelf.accent ?? (index === 0 ? "Fresh" : shelf.id === "top" ? "Top 10" : shelf.id === "favorites" ? "Loved" : undefined)}
                      ranked={shelf.ranked ?? shelf.id === "top"}
                    />
                  ))}
                  {content.upcoming.length > 0 ? <UpcomingShelf films={content.upcoming} /> : null}
                </div>
              </>
            )}
          </>
        ) : (
          <section className="reviews-view">
            <div className="reviews-head">
              <div className="reviews-heading">
                <span className="eyebrow">The archive</span>
                <h1>All titles</h1>
                <p>
                  {filtered.length} of {entries.length} titles
                </p>
              </div>
              <div className="review-controls">
                <div className="quick-filter-block">
                  <div className="quick-filter-row">
                    <span className="quick-filter-label">Year</span>
                    <div className="filter-row">
                      <button type="button" className={year === "" ? "chip active" : "chip"} onClick={() => setYear("")}>
                        All years
                      </button>
                      {years.map((item) => (
                        <button key={item} type="button" className={year === item ? "chip active" : "chip"} onClick={() => setYear(year === item ? "" : item)}>
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="quick-filter-row">
                    <span className="quick-filter-label">Quick picks</span>
                    <div className="filter-row">
                      <button type="button" className={language === "" ? "chip active" : "chip"} onClick={() => setLanguage("")}>
                        All languages
                      </button>
                      {quickLanguages.slice(0, 6).map((item) => (
                        <button key={item} type="button" className={language === item ? "chip active" : "chip"} onClick={() => setLanguage(language === item ? "" : item)}>
                          {languageLabel(item)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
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
                    <select value={sort} onChange={(event) => setSort(event.target.value as ReviewSort)} data-testid="site-sort">
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="rating">Highest rated</option>
                      <option value="rating-asc">Lowest rated</option>
                      <option value="year-desc">Newest release year</option>
                      <option value="year-asc">Oldest release year</option>
                      <option value="title">Title A–Z</option>
                      <option value="title-desc">Title Z–A</option>
                    </select>
                  </label>
                  <button type="button" className="btn mini surprise-btn" onClick={surprise}>
                    <ShuffleIcon /> Surprise me
                  </button>
                </div>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="state-card compact">
                <FilmIcon size={24} />
                <h2>No matches</h2>
                <p>Try another title, director or genre.</p>
                <button type="button" className="btn mini" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="poster-grid">
                  {filtered.slice(0, visibleCount).map((entry) => (
                    <PosterCard key={entry.id} entry={entry} onOpen={openReview} />
                  ))}
                </div>
                {filtered.length > visibleCount ? (
                  <div className="load-more">
                    <button type="button" className="btn mini" onClick={() => setVisibleCount((count) => count + 60)}>
                      Show more titles ({filtered.length - visibleCount} remaining)
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="footer-brand">
          <span className="brand-mark small" aria-hidden="true">
            <PlayIcon />
          </span>
          <div>
            <strong>{content.site.title}</strong>
            {content.site.author ? <span> · Reviews by {content.site.author}</span> : null}
          </div>
        </div>
        <div className="footer-note">
          {lastUpdated ? <span>Last updated {formatDate(lastUpdated.slice(0, 10))}</span> : null}
          <TmdbBrand compact />
        </div>
      </footer>

      {selected ? <ReviewModal entry={selected} onClose={closeReview} /> : null}
      {aboutOpen ? <AboutModal content={content} onClose={() => setAboutOpen(false)} /> : null}
    </div>
  );
}
