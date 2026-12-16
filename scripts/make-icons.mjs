import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(here, "..", "public");
mkdirSync(resolve(publicDir, "icons"), { recursive: true });

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, draw) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = draw(x, y, width, height);
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function iconPixel(x, y, width, height) {
  const nx = x / width;
  const ny = y / height;
  const radius = 0.22;
  const dx = Math.min(nx, 1 - nx);
  const dy = Math.min(ny, 1 - ny);
  const corner = (() => {
    const cx = dx < radius ? radius - dx : 0;
    const cy = dy < radius ? radius - dy : 0;
    return Math.hypot(cx, cy) > radius;
  })();
  if (corner) return [0, 0, 0, 0];
  const t = Math.min(1, (nx + ny) / 2);
  const r = Math.round(251 - 60 * t);
  const g = Math.round(191 - 78 * t);
  const b = Math.round(36 + 112 * t);
  // Play triangle in the centre with soft edges.
  const inTriangle = nx > 0.36 && nx < 0.72 && Math.abs(ny - 0.5) < ((0.72 - nx) / 0.36) * 0.25;
  if (inTriangle) return [10, 16, 32, 255];
  // Film perforation dots along the left edge.
  const strip = nx > 0.12 && nx < 0.2 && Math.abs(((ny * 5) % 1) - 0.5) < 0.18;
  if (strip) return [255, 255, 255, 70];
  return [r, g, b, 255];
}

for (const size of [192, 512]) {
  const png = encodePng(size, size, iconPixel);
  writeFileSync(resolve(publicDir, "icons", `icon-${size}.png`), png);
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbbf24"/>
      <stop offset="0.55" stop-color="#fb7185"/>
      <stop offset="1" stop-color="#818cf8"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#g)"/>
  <path d="M25 18l24 14-24 14z" fill="#0a1020"/>
</svg>`;
writeFileSync(resolve(publicDir, "favicon.svg"), favicon);
console.log("icons written");
