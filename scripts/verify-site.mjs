import assert from "node:assert/strict";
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
const consoleErrors = [];
page.on("pageerror", (error) => consoleErrors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

await page.goto(baseUrl, { waitUntil: "networkidle" });
await page.locator(".hero h1").waitFor();
assert.match(await page.title(), /Popcorn Verdict/);

// Home: hero + shelves + poster cards.
assert.ok((await page.locator(".shelf").count()) >= 3, "expected several shelves");
assert.ok((await page.locator(".poster-card").count()) >= 10, "expected poster cards on home");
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

// Genre + language + sort controls.
await page.locator(".topbar-search input").fill("");
await page.locator(".review-controls .chip", { hasText: "Thriller" }).click();
assert.ok((await page.locator(".poster-grid .poster-card").count()) >= 1);
await page.locator(".review-controls .chip", { hasText: "All genres" }).click();
await page.locator(".select-row select").nth(1).selectOption("rating");
const firstTitle = await page.locator(".poster-grid .poster-card .poster-title").first().innerText();
assert.equal(firstTitle, "Interstellar");

// About modal and attribution.
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "About" }).click();
await page.locator(".about-modal").waitFor();
assert.match(await page.locator(".about-modal").innerText(), /TMDB/);
await page.getByRole("button", { name: "Close about" }).click();

// Upcoming shelf on home.
await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Home" }).click();
await page.locator(".upcoming-track").waitFor();
assert.ok((await page.locator(".upcoming-card").count()) >= 3);

// Mobile layout smoke test.
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
assert.ok(overflow <= 2, `mobile horizontal overflow: ${overflow}px`);

assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join("; ")}`);
await browser.close();
console.log("public site browser verification passed");
