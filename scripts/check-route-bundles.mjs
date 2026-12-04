// Enforce actual built chunk isolation, not just the presence of lazy() calls.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const initial = new Set();
function visit(key) {
  if (initial.has(key)) return;
  const chunk = manifest[key];
  if (!chunk) throw new Error("Missing manifest chunk " + key);
  initial.add(key);
  for (const imported of chunk.imports ?? []) visit(imported);
}
for (const [key, chunk] of Object.entries(manifest)) {
  if (chunk.isEntry) visit(key);
}
if (!initial.size) throw new Error("No build entry found");
for (const page of ["GiftGuide", "Wishes", "PersonPage", "Wizard", "AdminEntry", "Settings", "Privacy", "Quick"]) {
  const key = Object.keys(manifest).find(key => key.endsWith("/" + page + ".tsx"));
  if (!key || initial.has(key) || !manifest[key].isDynamicEntry) {
    throw new Error(page + " must be a separate, on-demand route chunk");
  }
}
let raw = 0;
let compressed = 0;
const files = new Set([...initial].map(key => manifest[key].file).filter(file => file.endsWith(".js")));
for (const file of files) {
  const bytes = readFileSync("dist/" + file);
  raw += bytes.length;
  compressed += gzipSync(bytes).length;
}
console.log("Initial JS (static dependency closure): " + raw + " bytes, " + compressed + " gzip bytes");
console.log("Verified eight feature routes are excluded from initial JS.");
// Before route splitting the entry alone was about 496 kB raw / 149 kB gzip.
if (raw > 440_000 || compressed > 135_000) throw new Error("Initial JavaScript budget exceeded");
