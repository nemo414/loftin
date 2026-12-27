import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, 'src', 'data', 'catalog.ts');
const THUMB_DIR = path.join(ROOT, 'public', 'thumbnails', 'items');
const MAX_BYTES = 20 * 1024;

const src = fs.readFileSync(CATALOG_PATH, 'utf8');

// Extract constant ID aliases defined at the top of catalog.ts
const constMap = {};
for (const m of src.matchAll(/export const ([A-Z0-9_]+)\s*=\s*'([^']+)';/g)) {
  constMap[m[1]] = m[2];
}

const ids = new Set();
// Literal id: '...'
for (const m of src.matchAll(/\bid:\s*'([^']+)'/g)) {
  ids.add(m[1]);
}
// Constant alias id: STARTER_DESK_ID
for (const m of src.matchAll(/\bid:\s*([A-Z0-9_]+)\s*,/g)) {
  if (constMap[m[1]]) ids.add(constMap[m[1]]);
}

const missing = [];
const oversized = [];
let totalBytes = 0;

for (const id of ids) {
  const file = path.join(THUMB_DIR, `${id}.webp`);
  if (!fs.existsSync(file)) {
    missing.push(id);
    continue;
  }
  const sz = fs.statSync(file).size;
  totalBytes += sz;
  if (sz === 0 || sz > MAX_BYTES) {
    oversized.push(`${id} (${sz} B)`);
  }
}

console.log(`Checked ${ids.size} catalog thumbnails: total=${(totalBytes / 1024).toFixed(1)} KB`);

if (missing.length > 0) {
  console.error(`Missing thumbnails (${missing.length}):`, missing.join(', '));
  process.exit(1);
}
if (oversized.length > 0) {
  console.error(`Invalid/oversized thumbnails (>20 KB):`, oversized.join(', '));
  process.exit(1);
}
console.log('All thumbnails valid and <= 20 KB.');
