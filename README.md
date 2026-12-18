# Popcorn Verdict

A read-only movie review journal by **Sharat S Unnithan** — a colorful poster wall with a dark, streaming-service feel, spoiler-safe review cards, rating badges, curated shelves and a "On the radar" upcoming row.

Live site: <https://sharat-s-unnithan.github.io/popcorn-verdict/>

## Popcorn Verdict Studio

The public site is read-only, but it is powered by **Popcorn Verdict Studio** — a private desktop (Electron) and Android companion app that keeps this journal up to date.

The Studio handles the parts that never belong in a public repo: searching TMDB, writing and editing reviews, private drafts and watchlists, arranging the **On the radar** shelf, previewing every change, and publishing one atomic update to this site. It also includes a passcode lock with Android fingerprint unlock.

![Animated tour of Popcorn Verdict Studio](docs/studio/studio-tour.gif)

| Desktop | Android |
| :---: | :---: |
| ![Popcorn Verdict Studio on desktop](docs/studio/desktop-layout.png) | ![Popcorn Verdict Studio on Android](docs/studio/android-publish.png) |

### Source code and custom builds

**The Studio admin source code is not published here.** Keeping it private keeps tokens and admin-only code out of the public site.

If you want the Studio source code, a custom version for your own site, or something similar built from scratch, I offer **paid software development at low cost**. Contact **Sharat S Unnithan** at [sharatsunnithan3@gmail.com](mailto:sharatsunnithan3@gmail.com) to discuss it.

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
