# Content format (`site.json`)

The public site loads `./data/site.json` at runtime (with a cache-busting query string) and renders everything from it. Uploaded images are referenced relative to the site base, e.g. `data/images/img-1a2b3c4d5e6f7890.jpg`.

```jsonc
{
  "version": 1,
  "updatedAt": "2026-12-16T00:00:00.000Z",
  "site": {
    "title": "Popcorn Verdict",
    "tagline": "Honest verdicts on Malayalam, Indian and world cinema.",
    "author": "Sharat S Unnithan",
    "bio": "Short author bio shown in the About panel.",
    "links": [{ "label": "Letterboxd", "url": "https://letterboxd.com/..." }]
  },
  "featuredIds": ["manjummel-boys-2024", "rrr-2022", "interstellar-2014"],
  "entries": [
    {
      "id": "manjummel-boys-2024",
      "title": "Manjummel Boys",
      "originalTitle": "മഞ്ഞുമ്മൽ ബോയ്സ്",
      "year": 2024,
      "director": "Chidambaram",
      "genres": ["Thriller", "Drama", "Survival"],
      "language": "Malayalam",
      "runtime": 135,
      "posterUrl": null,
      "backdropUrl": null,
      "rating": 9,
      "review": "Review paragraphs separated by blank lines.",
      "spoiler": false,
      "watchedDate": "2026-11-08",
      "rewatch": false,
      "favorite": true,
      "tags": ["survival", "friendship", "malayalam"],
      "favoriteScene": "Optional pull quote shown at the top of the review.",
      "tmdbId": null,
      "createdAt": "2026-11-08T18:30:00.000Z",
      "updatedAt": "2026-11-08T18:30:00.000Z"
    }
  ],
  "upcoming": [
    {
      "id": "lokah-chapter-2",
      "title": "Lokah Chapter 2",
      "year": 2026,
      "releaseDate": "2026-08-14",
      "language": "Malayalam",
      "overview": "Short synopsis.",
      "posterUrl": null,
      "backdropUrl": null,
      "tmdbRating": null,
      "tmdbId": null,
      "addedAt": "2026-12-16T00:00:00.000Z"
    }
  ]
}
```

## Field notes

- **`entries`** — published reviews only. Empty titles are ignored by the site. `rating` is clamped to `0–10`; `spoiler: true` hides the review text behind a reveal button.
- **`featuredIds`** — ordered ids of reviews that lead the rotating home-page hero (up to five). Missing or unknown ids are skipped; remaining slots are filled from favourites and the highest-rated reviews.
- **`posterUrl` / `backdropUrl`** — an `https://` image URL, a relative `data/images/...` file, or `null`. When `null`, the site generates unique deterministic SVG poster and backdrop art from the title and year.
- **`upcoming`** — the "On the radar" row on the home page, in display order.
- **`site.links`** — only `http(s)` URLs are shown; other schemes are dropped when the site loads.
- **`version`** — currently `1`.
