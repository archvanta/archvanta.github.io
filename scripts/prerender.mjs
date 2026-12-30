#!/usr/bin/env node
/**
 * Prerender every page of the built site, in English and Persian, so each address is a real HTML file with its own
 * title, description, canonical, hreflang, Open Graph and JSON-LD, readable without JavaScript, which the browser
 * then hydrates (src/main.tsx).
 *
 *   node scripts/prerender.mjs [dist] [--mode mock]
 *
 * How: build the build-time renderer (prerender.html → src/prerender-entry.tsx, react-dom/server) into a temporary
 * folder, open each page address in headless Chromium (the same Playwright the tests use) and let the page render
 * itself with renderToString in a real browser, so the HTML is exactly what the app renders on load. Save it with its
 * head into dist/<path>/index.html. Pages are found by following the site's own links from / and /fa/, so a new
 * project page is picked up with no list to maintain, and a link that lands on "Page not found" fails the build.
 * Then write dist/404.html (the app shell for any other address) and dist/sitemap.xml (both languages, hreflang).
 */
import { createServer } from 'node:http';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const modeAt = args.indexOf('--mode');
const mode = modeAt >= 0 ? args[modeAt + 1] : 'production';
const dist = resolve(args.find((a, i) => !a.startsWith('--') && (modeAt < 0 || i !== modeAt + 1)) ?? 'dist');
const ORIGIN = 'https://archvanta.github.io';
const template = readFileSync(join(dist, 'index.html'), 'utf8');
if (!template.includes('<div id="root"></div>')) {
  console.error(`${dist}/index.html is already prerendered: run this once, on a fresh build.`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), 'archvanta-prerender-'));
execSync(`npx vite build --mode ${mode} --outDir ${work} --emptyOutDir --logLevel error`, {
  stdio: 'inherit',
  env: { ...process.env, PRERENDER: '1' },
});
const renderer = readFileSync(join(work, 'prerender.html'), 'utf8');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

// Page addresses (ending in "/") get the renderer page; everything else is a file of the renderer build.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  const file = join(work, path);
  if (!path.endsWith('/') && file.startsWith(work) && existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
    return;
  }
  res.writeHead(200, { 'content-type': TYPES['.html'] });
  res.end(renderer);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
// Use the existing build browser to encode responsive copies of the white studio render.
const modelPage = await browser.newPage();
const model = readFileSync(join(dist, 'images', 'architecture-model.png'));
const copies = await modelPage.evaluate(async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return [680, 1180, 1721].map(width => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(width * image.height / image.width);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, width, canvas.height);
    return { width, data:canvas.toDataURL('image/webp', 0.9).split(',')[1] };
  });
}, 'data:image/png;base64,' + model.toString('base64'));
for (const { width, data } of copies) {
  writeFileSync(join(dist, 'images', `architecture-model-${width}.webp`), Buffer.from(data, 'base64'));
}
await modelPage.close();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
// Every page is rendered as a first-time visitor sees it: no stored language or theme (like a crawler).
await context.addInitScript(() => localStorage.clear());
// Only the HTML is needed: no images, fonts or media.
await context.route(/\.(webp|png|jpe?g|svg|avif|woff2?|mp4|webm|glb|obj|pdf)(\?|$)/i, (route) => route.abort());
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const isPage = (p) => p.endsWith('/') && !/^\/frontier(\/|$)/.test(p);
const queue = ['/', '/fa/'];
const from = new Map([['/', '(start)'], ['/fa/', '(start)']]);
const seen = new Set(queue);
const pages = [];
const broken = [];

while (queue.length) {
  const path = queue.shift();
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  const handle = await page.waitForFunction(() => window.__PRERENDER__, null, { timeout: 20000 });
  const snap = await handle.jsonValue();
  if (snap.error) {
    console.error(`Rendering ${path} failed:\n${snap.error}`);
    process.exit(1);
  }
  if (snap.notFound) {
    broken.push(`${path} (linked from ${from.get(path)})`);
    continue;
  }
  if (snap.moved) continue; // an older name of a page; the page's one address is crawled itself
  for (const href of snap.links) {
    const u = new URL(href);
    if (u.origin !== base || !isPage(u.pathname) || seen.has(u.pathname)) continue;
    seen.add(u.pathname);
    from.set(u.pathname, path);
    queue.push(u.pathname);
  }
  pages.push({ path, ...snap });
}
await browser.close();
server.close();
rmSync(work, { recursive: true, force: true });

if (broken.length) {
  console.error(`Links to missing pages:\n  ${broken.join('\n  ')}`);
  process.exit(1);
}
if (errors.length) {
  console.error(`Page errors while prerendering:\n  ${[...new Set(errors)].join('\n  ')}`);
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// The tags each page writes for itself (src/lib/head.ts) replace the defaults in index.html.
const shell = template
  .replace(/<meta\s+name="description"[^>]*>\s*/s, '')
  .replace(/<link\s+rel="canonical"[^>]*>\s*/s, '')
  .replace(/<meta\s+property="og:(title|description|url|image|image:width|image:height|locale)"[^>]*>\s*/gs, '')
  .replace(/<script type="application\/ld\+json">.*?<\/script>\s*/s, '');

for (const p of pages) {
  const html = shell
    // data-boot: content waiting for a scroll reveal stays visible until the app has hydrated (src/site/site.css).
    .replace(/<html[^>]*>/, `<html lang="${p.lang}" dir="${p.dir}" data-theme="dark" data-site="brand" data-boot="prerendered">`)
    .replace(/<title>.*?<\/title>/s, `<title>${esc(p.title)}</title>`)
    .replace('</head>', `    ${p.head.join('\n    ')}\n  </head>`)
    .replace(/<noscript[\s\S]*?<\/noscript\s*>\s*/, '')
    .replace('<div id="root"></div>', `<div id="root" data-prerendered="${p.path}">${p.html}</div>`);
  const dir = join(dist, p.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

// Any other address: the app shell, which shows the page if the address is valid, else "Page not found".
writeFileSync(
  join(dist, '404.html'),
  template
    .replace(/<title>.*?<\/title>/s, '<title>Page not found — ARCHVANTA</title>')
    .replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>'),
);

let lastmod = new Date().toISOString().slice(0, 10);
try {
  lastmod = execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim() || lastmod;
} catch {
  /* not a git checkout: build date */
}
const indexed = pages.filter((p) => !p.noindex);
const english = indexed.filter((p) => !p.path.startsWith('/fa/'));
const urls = indexed.map((p) => {
  const en = p.path.replace(/^\/fa\//, '/');
  const fa = `/fa${en}`;
  const alt = english.some((x) => x.path === en) && indexed.some((x) => x.path === fa);
  return [
    '  <url>',
    `    <loc>${ORIGIN}${p.path}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    ...(alt
      ? [
          `    <xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}${en}"/>`,
          `    <xhtml:link rel="alternate" hreflang="fa" href="${ORIGIN}${fa}"/>`,
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${en}"/>`,
        ]
      : []),
    '  </url>',
  ].join('\n');
});
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
);

console.log(`Prerendered ${pages.length} pages (${indexed.length} in sitemap.xml) into ${dist}; wrote 404.html.`);
