const PALETTES: [string, string, string][] = [
  ["#1d4ed8", "#7c3aed", "#fbbf24"],
  ["#0f766e", "#0369a1", "#f472b6"],
  ["#b91c1c", "#ea580c", "#fde68a"],
  ["#4338ca", "#db2777", "#fbcfe8"],
  ["#065f46", "#0d9488", "#fcd34d"],
  ["#7e22ce", "#2563eb", "#a7f3d0"],
  ["#be123c", "#7e22ce", "#fecdd3"],
  ["#92400e", "#b45309", "#fef3c7"],
  ["#155e75", "#1e40af", "#f0abfc"],
  ["#3f6212", "#15803d", "#fef08a"],
];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && lines[maxLines - 1].length > maxChars) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxChars - 1)}…`;
  }
  return lines;
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Deterministic poster art used whenever a film has no poster image. */
export function generatedPoster(title: string, year?: number | null, seed?: string): string {
  const key = `${title}|${year ?? ""}|${seed ?? ""}`;
  const hash = hashString(key);
  const [c1, c2, c3] = PALETTES[hash % PALETTES.length];
  const safeTitle = escapeXml(title || "Untitled");
  const lines = wrapText(safeTitle, 12, 4);
  const fontSize = lines.length <= 2 ? 78 : lines.length === 3 ? 64 : 54;
  const lineHeight = fontSize * 1.08;
  const startY = 450 - ((lines.length - 1) * lineHeight) / 2;
  const angles = (hash % 60) - 30;
  const circles = [0, 1, 2].map((index) => {
    const cx = 100 + ((hash >> (index * 3)) % 420);
    const cy = 120 + ((hash >> (index * 5 + 2)) % 700);
    const r = 120 + ((hash >> (index * 7 + 1)) % 220);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${index === 0 ? c3 : index === 1 ? c2 : c1}" opacity="${0.22 + index * 0.08}" />`;
  });
  const textLines = lines
    .map(
      (line, index) =>
        `<text x="300" y="${(startY + index * lineHeight).toFixed(1)}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="${fontSize}" fill="#ffffff" letter-spacing="-1">${escapeXml(line)}</text>`,
    )
    .join("");
  const yearLabel = year ? `<text x="300" y="842" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="34" fill="rgba(255,255,255,0.82)" letter-spacing="6">${year}</text>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${c1}" />
        <stop offset="0.55" stop-color="${c2}" />
        <stop offset="1" stop-color="${c1}" />
      </linearGradient>
      <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.4" stop-color="rgba(0,0,0,0)" />
        <stop offset="1" stop-color="rgba(0,0,0,0.6)" />
      </linearGradient>
    </defs>
    <rect width="600" height="900" fill="url(#bg)" />
    <g transform="rotate(${angles} 300 450)">${circles.join("")}</g>
    <rect width="600" height="900" fill="url(#shade)" />
    <rect x="28" y="28" width="544" height="844" rx="26" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="3" />
    <text x="300" y="102" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="24" fill="rgba(255,255,255,0.72)" letter-spacing="8">POPCORN VERDICT</text>
    ${textLines}
    ${yearLabel}
    <line x1="220" y1="782" x2="380" y2="782" stroke="${c3}" stroke-width="6" stroke-linecap="round" />
  </svg>`;
  return svgDataUrl(svg);
}

/** Deterministic widescreen backdrop used for hero banners without artwork. */
export function generatedBackdrop(title: string, seed?: string): string {
  const hash = hashString(`${title}|${seed ?? ""}|backdrop`);
  const [c1, c2, c3] = PALETTES[(hash + 3) % PALETTES.length];
  const blobs = [0, 1, 2, 3].map((index) => {
    const cx = 100 + ((hash >> (index * 4)) % 1300);
    const cy = 80 + ((hash >> (index * 5 + 3)) % 500);
    const r = 220 + ((hash >> (index * 6 + 2)) % 260);
    const fill = [c2, c1, c3, c2][index];
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${0.5 - index * 0.08}" />`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${c1}" />
        <stop offset="0.55" stop-color="#0b1226" />
        <stop offset="1" stop-color="${c2}" />
      </linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="70" /></filter>
    </defs>
    <rect width="1600" height="900" fill="url(#bg)" />
    <g filter="url(#blur)">${blobs.join("")}</g>
    <rect width="1600" height="900" fill="rgba(4,8,20,0.32)" />
  </svg>`;
  return svgDataUrl(svg);
}

export function posterFor(entry: { title: string; year?: number | null; posterUrl?: string | null }, seed?: string): string {
  return entry.posterUrl?.trim() ? entry.posterUrl : generatedPoster(entry.title, entry.year, seed);
}

export function backdropFor(entry: { title: string; backdropUrl?: string | null }, seed?: string): string {
  return entry.backdropUrl?.trim() ? entry.backdropUrl : generatedBackdrop(entry.title, seed);
}
