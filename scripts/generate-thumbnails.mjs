import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'thumbnails', 'items');
const CACHE_PATH = path.join(ROOT, 'scripts', '.thumbnail-cache.json');
const OVERRIDES_PATH = path.join(ROOT, 'scripts', 'thumbnail-overrides.json');
const PORT = 5199;
const HARNESS_URL = `http://127.0.0.1:${PORT}/thumbnail-harness.html`;

const args = process.argv.slice(2);
const force = args.includes('--force');
const onlyArg = args.find((a) => a.startsWith('--only='));
const onlySet = onlyArg
  ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

fs.mkdirSync(OUT_DIR, { recursive: true });

const overrides = fs.existsSync(OVERRIDES_PATH)
  ? JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf8'))
  : {};
const cache = !force && fs.existsSync(CACHE_PATH)
  ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'))
  : {};

function computeHash(spec) {
  const h = createHash('sha256');
  h.update(JSON.stringify(spec));
  h.update(JSON.stringify(overrides[spec.id] ?? {}));
  let modelRel = spec.modelUrl;
  if (!modelRel && spec.id === 'pet_cat') modelRel = '/models/loftin_pet_cat.glb';
  if (!modelRel && spec.id === 'pet_shiba') modelRel = '/models/loftin_pet_shiba.glb';
  if (modelRel) {
    const abs = path.join(ROOT, 'public', modelRel.replace(/^\//, ''));
    if (fs.existsSync(abs)) {
      const stat = fs.statSync(abs);
      h.update(`${stat.size}:${stat.mtimeMs}`);
    }
  }
  return h.digest('hex').slice(0, 16);
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`);
}

const viteEntry = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(
  process.execPath,
  [viteEntry, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'pipe'],
  },
);
let serverErr = '';
server.stderr.on('data', (chunk) => {
  serverErr += chunk.toString();
});

let browser;
try {
  try {
    await waitForServer(HARNESS_URL);
  } catch (err) {
    if (serverErr.trim()) console.error('Vite stderr:', serverErr.trim());
    throw err;
  }
  browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 320, height: 320 } });
  page.on('pageerror', (err) => console.error('Harness pageerror:', err));
  await page.goto(HARNESS_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__THUMB_HARNESS_READY__), { timeout: 20000 });

  const specs = await page.evaluate(() => window.__LOFTIN_THUMB_SPECS__);
  let rendered = 0;
  let skipped = 0;
  let totalBytes = 0;
  let maxBytes = 0;

  for (const spec of specs) {
    if (onlySet && !onlySet.has(spec.id)) continue;
    const outFile = path.join(OUT_DIR, `${spec.id}.webp`);
    const hash = computeHash(spec);

    if (!force && cache[spec.id] === hash && fs.existsSync(outFile)) {
      skipped++;
      const sz = fs.statSync(outFile).size;
      totalBytes += sz;
      if (sz > maxBytes) maxBytes = sz;
      continue;
    }

    const payload = { ...spec, override: overrides[spec.id] };
    const dataUrl = await page.evaluate((s) => window.__renderThumbnail(s), payload);
    const base64 = dataUrl.split(',')[1];
    const buf = Buffer.from(base64, 'base64');
    fs.writeFileSync(outFile, buf);
    cache[spec.id] = hash;
    rendered++;
    totalBytes += buf.length;
    if (buf.length > maxBytes) maxBytes = buf.length;
  }

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
  console.log(
    `Thumbnails complete: rendered=${rendered}, cached=${skipped}, total=${(totalBytes / 1024).toFixed(1)} KB, max=${(maxBytes / 1024).toFixed(1)} KB`,
  );
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
