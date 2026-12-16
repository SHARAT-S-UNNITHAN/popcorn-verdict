import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");

function fail(message) {
  console.error(`check-dist: ${message}`);
  process.exit(1);
}

for (const file of ["index.html", "manifest.webmanifest", "sw.js", "favicon.svg", "data/site.json", "icons/icon-192.png", "icons/icon-512.png"]) {
  if (!existsSync(resolve(dist, file))) fail(`missing ${file}`);
}

const html = readFileSync(resolve(dist, "index.html"), "utf8");
if (!html.includes("./assets/")) fail("index.html does not reference built assets");
if (html.includes("/src/")) fail("index.html still references source files");

const content = JSON.parse(readFileSync(resolve(dist, "data/site.json"), "utf8"));
if (content.version !== 1) fail("site.json version must be 1");
if (!Array.isArray(content.entries) || content.entries.length === 0) fail("site.json has no entries");
if (!Array.isArray(content.upcoming)) fail("site.json has no upcoming list");
for (const entry of content.entries) {
  if (!entry.title || typeof entry.rating !== "number") fail("entry missing title or rating");
  if (entry.rating < 0 || entry.rating > 10) fail(`entry rating out of range: ${entry.title}`);
}

let total = 0;
for (const file of readdirSync(dist)) {
  if (file === "data" || file === "icons") continue;
  total += statSync(resolve(dist, file)).size;
}
if (total > 1_500_000) fail(`dist is unexpectedly large: ${total} bytes`);

const assetText = readdirSync(resolve(dist, "assets"))
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFileSync(resolve(dist, "assets", file), "utf8"))
  .join("\n");
if (/localhost:\d+|api\.github\.com/i.test(assetText)) {
  fail("public bundle contains unexpected development references");
}

console.log(`distribution checks passed — ${content.entries.length} entries, ${total} bytes of shell assets`);
