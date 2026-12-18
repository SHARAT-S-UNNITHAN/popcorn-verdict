import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

const baseUrl = process.env.PREVIEW_URL || "http://127.0.0.1:4173";

async function launchBrowser() {
  for (const channel of ["msedge", "chrome"]) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Try the next installed channel.
    }
  }
  return chromium.launch();
}

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
// Desktop Edge exposes navigator.share, which opens a native dialog; exercise the copy-link fallback instead.
await page.addInitScript(() => {
  try {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  } catch {
    // Ignore environments where navigator.share cannot be overridden.
  }
});
const consoleErrors = [];
page.on("pageerror", (error) => consoleErrors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

await page.goto(baseUrl, { waitUntil: "networkidle" });
await page.locator(".hero h1").waitFor();
assert.match(await page.title(), /Popcorn Verdict/);

// Home: quick year/language chips, ranked top-10 shelves and Surprise me.
assert.ok((await page.locator(".quick-browse").count()) === 1, "expected quick browse chips on home");
const shelfTitles = await page.locator(".shelf-title-wrap h2").allInnerTexts();
assert.ok(shelfTitles.some((title) => /Top Malayalam 2026/i.test(title)), `expected a Top Malayalam 2026 shelf, got ${shelfTitles.join(" | ")}`);
assert.ok(shelfTitles.some((title) => /Top Hindi 2026/i.test(title)), `expected a Top Hindi 2026 shelf, got ${shelfTitles.join(" | ")}`);
assert.ok((await page.locator(".quick-browse .chip", { hasText: "2026" }).count()) >= 1, "expected a 2026 year chip");
await page.getByRole("button", { name: /Surprise me/ }).first().click();
await page.locator(".review-modal").waitFor();
const surpriseTitle = await page.locator(".review-modal h2").innerText();
assert.ok(surpriseTitle.length > 0);
assert.ok(page.url().includes("?review="), `expected review deep link in URL, got ${page.url()}`);
const sharedUrl = page.url();
await page.locator(".review-modal .share-btn").click();
await page.waitForFunction(() => ["Link copied", "Shared"].includes(document.querySelector(".review-modal .share-btn")?.textContent?.trim() ?? ""));
if ((await page.locator(".review-modal .share-btn").innerText()).includes("Link copied")) {
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), sharedUrl);
}
await page.getByRole("button", { name: "Close review" }).click();
await page.locator(".review-modal").waitFor({ state: "detached" });
assert.ok(!page.url().includes("?review="), "expected review query to clear after closing");

// Home: quick language chip jumps to the filtered archive.
await page.locator(".quick-browse .chip", { hasText: "Malayalam" }).click();
await page.locator(".reviews-view").waitFor();
const malayalamCount = await page.locator(".poster-grid .poster-card").count();
assert.ok(malayalamCount >= 10, `expected Malayalam reviews, got ${malayalamCount}`);
assert.equal(await page.locator(".quick-filter-row .chip.active", { hasText: "Malayalam" }).count(), 1);
await page.locator(".quick-filter-row .chip", { hasText: "All languages" }).click();
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Home" }).click();
await page.locator(".hero").waitFor();

// Home: hero + shelves + poster cards.
assert.ok((await page.locator(".shelf").count()) >= 3, "expected several shelves");
assert.ok((await page.locator(".poster-card").count()) >= 10, "expected poster cards on home");
await page.locator(".movie-marquee").waitFor();
assert.ok((await page.locator('[data-testid="marquee-item"]').count()) >= 3, "expected spotlight marquee items");
assert.match(await page.locator(".movie-marquee-track").evaluate((el) => getComputedStyle(el).animationName), /marquee-drift/i);
await page.locator(".poster-card").first().waitFor();
await page.locator(".hero").hover();
await page.waitForTimeout(250);
const heroTitle = await page.locator(".hero h1").innerText();
assert.ok(heroTitle.length > 0);
await page.locator(".shelf-arrows button").first().click();

// Open a review from the hero and close it.
await page.getByRole("button", { name: /Read review/ }).click();
await page.locator(".review-modal").waitFor();
assert.match(await page.locator(".review-modal h2").innerText(), new RegExp(heroTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
await page.getByRole("button", { name: "Close review" }).click();
await page.locator(".review-modal").waitFor({ state: "detached" });

// Reviews view: search, filter, sort.
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Reviews" }).click();
await page.locator(".reviews-view").waitFor();
const allCount = await page.locator(".poster-grid .poster-card").count();
assert.ok(allCount >= 10, `expected all reviews, got ${allCount}`);
await page.locator(".topbar-search input").fill("manjummel");
assert.equal(await page.locator(".poster-grid .poster-card").count(), 1);
assert.match(await page.locator(".poster-grid").innerText(), /Manjummel Boys/);

// Spoiler gate on Tumbbad.
await page.locator(".topbar-search input").fill("tumbbad");
await page.locator(".poster-grid .poster-card").first().click();
await page.locator(".review-modal").waitFor();
await page.getByRole("button", { name: "Reveal review" }).click();
await page.locator(".review-text").waitFor();
await page.getByRole("button", { name: "Close review" }).click();
await page.locator(".review-modal").waitFor({ state: "detached" });

// Genre + year + language + sort controls.
await page.locator(".topbar-search input").fill("");
await page.locator(".review-controls .chip", { hasText: "Thriller" }).click();
assert.ok((await page.locator(".poster-grid .poster-card").count()) >= 1);
await page.locator(".review-controls .chip", { hasText: "All genres" }).click();
await page.locator(".quick-filter-row .chip", { hasText: "2025" }).click();
assert.equal(await page.locator(".quick-filter-row .chip.active", { hasText: "2025" }).count(), 1);
const yearFilteredCount = await page.locator(".poster-grid .poster-card").count();
assert.ok(yearFilteredCount >= 10, `expected 2025 reviews, got ${yearFilteredCount}`);
assert.match(await page.locator(".reviews-heading p").innerText(), /^[0-9,]+ of 3119 titles$/);
await page.locator(".quick-filter-row .chip", { hasText: "All years" }).click();
assert.ok((await page.locator(".select-row select").nth(1).locator("option").count()) >= 8, "expected richer sort options");
await page.locator(".select-row select").nth(1).selectOption("rating");
const firstTitle = await page.locator(".poster-grid .poster-card .poster-title").first().innerText();
assert.equal(firstTitle, "Interstellar");
await page.locator(".select-row select").nth(1).selectOption("rating-asc");
const lowestTitle = await page.locator(".poster-grid .poster-card .poster-title").first().innerText();
assert.notEqual(lowestTitle, "Interstellar", "lowest rated sort should change the first card");
await page.locator(".select-row select").nth(1).selectOption("rating");

// Shared review deep link opens the review directly.
const deepPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await deepPage.goto(sharedUrl, { waitUntil: "networkidle" });
await deepPage.locator(".review-modal").waitFor();
assert.match(await deepPage.locator(".review-modal h2").innerText(), new RegExp(surpriseTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(await deepPage.title(), /Popcorn Verdict/);
await deepPage.close();

// About modal and attribution.
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "About" }).click();
await page.locator(".about-modal").waitFor();
assert.match(await page.locator(".about-modal").innerText(), /TMDB/);
assert.equal(await page.locator(".about-avatar").innerText(), "SU", "author monogram uses initials");
assert.match(await page.locator(".about-modal").innerText(), /Sharat S Unnithan/);
assert.ok((await page.locator(".about-stats div").count()) >= 6, "about panel shows journal stats");
assert.match(await page.locator(".about-stats").innerText(), /3,119|3119/);
assert.match(await page.locator(".about-stats").innerText(), /Languages/i);
const aboutFavourites = await page.locator('[data-testid="about-favourites"]').innerText();
assert.match(aboutFavourites, /Manjummel Boys/);
assert.match(aboutFavourites, /Interstellar/);
assert.equal(await page.locator('[data-testid="about-languages"] .about-bars li').count(), 5, "top five languages shown");
assert.match(await page.locator('[data-testid="about-languages"]').innerText(), /Hindi/);
assert.match(await page.locator('[data-testid="about-genres"]').innerText(), /Drama/);
assert.match(await page.locator('[data-testid="about-genres"]').innerText(), /RRR/, "comfort rewatches include RRR");
await page.getByRole("button", { name: "Close about" }).click();

// Upcoming shelf on home.
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Home" }).click();
await page.locator(".upcoming-track").waitFor();
assert.ok((await page.locator(".upcoming-card").count()) >= 3);
assert.ok((await page.locator(".upcoming-shelf").innerText()).includes("On the radar"));
assert.equal(await page.locator(".upcoming-shelf .shelf-arrows button").count(), 2, "upcoming shelf has scroll arrows");
assert.match(await page.locator(".upcoming-card .poster-soon").first().innerText(), /in \d+ days|tomorrow|in cinemas/i);
const upcomingTitles = await page.locator(".upcoming-card .poster-title").allInnerTexts();
assert.ok(upcomingTitles.length >= 3);
const publishedSite = JSON.parse(fs.readFileSync(new URL("../public/data/site.json", import.meta.url), "utf8"));
assert.deepEqual(upcomingTitles, publishedSite.upcoming.map((film) => film.title), "On the radar follows the manual Studio shelf order");

// Mobile layout smoke test.
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
assert.ok(overflow <= 2, `mobile horizontal overflow: ${overflow}px`);

assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join("; ")}`);
await browser.close();
console.log("public site browser verification passed");
