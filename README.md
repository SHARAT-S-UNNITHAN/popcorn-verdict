# Popcorn Verdict

A read-only movie review journal by **Sharat S Unnithan** — a colorful poster wall with a dark, streaming-service feel, spoiler-safe review cards, rating badges, curated shelves and a "On the radar" upcoming row.

Live site: <https://sharat-s-unnithan.github.io/popcorn-verdict/>

## What's inside

- **Home** — rotating hero backdrop, featured verdicts, shelves built from the published reviews (latest, top rated, all-time favourites, genre picks) and the upcoming "On the radar" row.
- **Reviews** — searchable, filterable (genre, language) and sortable poster wall. Every card opens a full review with rating, director, runtime, favourite scene, tags and a spoiler gate when needed.
- **About** — the author, site bio and links.
- **Installable PWA** — web manifest + a small network-first service worker so recent content loads offline.
- **No accounts, no comments, no tracking, no keys.** The site is pure static files. All content is pre-built into `public/data/site.json`, so visitors never need any API key.

## Tech

- [Vite](https://vite.dev/) + React 19 + TypeScript, hand-written CSS
- Vitest unit tests + a Playwright browser smoke test
- GitHub Pages deployment through GitHub Actions

## Run locally

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run build      # production build into dist/
npm run preview    # serve the built site locally (port 4173)
npm run check:dist # verify the production output
npm run verify:browser # Playwright smoke test against a local preview
```

## Content

All published content lives in [`public/data/site.json`](public/data/site.json), with any uploaded images under `public/data/images/`. The format is documented in [`docs/CONTENT.md`](docs/CONTENT.md).

Poster and backdrop artwork falls back to deterministic generated SVG art when no image is provided, so the site always looks complete without shipping copyrighted stills.

## Deployment

Pushes to `main` are checked by `ci.yml` and deployed to GitHub Pages by `deploy.yml` (Pages source: GitHub Actions). No server or environment variables are needed.

## Credits & attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. TMDB metadata and image URLs referenced in the content are courtesy of [The Movie Database (TMDB)](https://www.themoviedb.org/). Reviews are original writing by Sharat S Unnithan.

## License

MIT © 2026 Sharat S Unnithan. See [LICENSE](LICENSE).
