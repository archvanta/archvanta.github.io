#!/usr/bin/env node
/**
 * Seals the private project material for the site.
 *
 *   npm run private:seal
 *
 * Reads the git-ignored folder `private/` and writes only encrypted files to `public/private/`.
 * See docs/PRIVATE-ACCESS.md. The first run creates the folder with an example to copy.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seal } from '../src/lib/vault.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'private');
const out = join(root, 'public', 'private');
const fail = (msg) => {
  console.error(`private:seal: ${msg}`);
  process.exit(1);
};

if (!existsSync(src)) {
  mkdirSync(join(src, 'projects'), { recursive: true });
  writeFileSync(join(src, 'users.json'), '[\n  { "username": "", "password": "" }\n]\n');
  writeFileSync(
    join(src, 'projects', '_example.json'),
    JSON.stringify(
      {
        en: { facts: [['Client', '…'], ['Site', '…']], paragraphs: ['…'] },
        fa: { facts: [['کارفرما', '…'], ['محل', '…']], paragraphs: ['…'] },
        images: [{ file: 'ground-floor.png', alt: { en: 'Ground floor plan', fa: 'پلان طبقهٔ همکف' } }],
      },
      null,
      2,
    ) + '\n',
  );
  console.log('Created private/ (ignored by git). Fill in private/users.json and add private/projects/<slug>.json, then run this again.');
  process.exit(0);
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.avif': 'image/avif' };
const portfolio = JSON.parse(readFileSync(join(root, 'src', 'content', 'portfolio-source.json'), 'utf8'));
const known = new Set(portfolio.projects.map((p) => p.slug));

const users = JSON.parse(readFileSync(join(src, 'users.json'), 'utf8'));
if (!Array.isArray(users) || !users.length) fail('private/users.json needs at least one { "username", "password" }.');
const seen = new Set();
for (const u of users) {
  const name = String(u.username ?? '').trim().toLowerCase();
  if (!name) fail('every user needs a username.');
  if (seen.has(name)) fail(`username "${u.username}" appears twice.`);
  seen.add(name);
  if (String(u.password ?? '').length < 12) fail(`the password for "${u.username}" is shorter than 12 characters.`);
}

const projects = {};
const files = {};
const dir = join(src, 'projects');
for (const f of existsSync(dir) ? readdirSync(dir) : []) {
  if (!f.endsWith('.json') || f.startsWith('_')) continue;
  const slug = f.slice(0, -5);
  if (!known.has(slug)) fail(`private/projects/${f}: no project with the slug "${slug}" on the site.`);
  const p = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  for (const img of p.images ?? []) {
    const path = join(dir, slug, img.file);
    if (!existsSync(path)) fail(`private/projects/${slug}/${img.file} is missing.`);
    const type = MIME[extname(img.file).toLowerCase()];
    if (!type) fail(`${img.file}: use PNG, JPG, WebP, AVIF or SVG.`);
    const key = `${slug}/${img.file}`;
    files[key] = new Uint8Array(readFileSync(path));
    img.type = type;
    img.alt = { en: img.alt?.en ?? '', fa: img.alt?.fa ?? '' };
    img.file = key;
  }
  projects[slug] = p;
}
if (!Object.keys(projects).length) fail('no private/projects/<slug>.json yet.');

const iterations = Number(process.env.VAULT_ITERATIONS) || undefined;
const { vault, files: sealed } = await seal({ projects, files, users, iterations });

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'a'), { recursive: true });
writeFileSync(join(out, 'vault.json'), JSON.stringify(vault));
for (const [name, bytes] of Object.entries(sealed)) writeFileSync(join(out, name), bytes);
console.log(
  `Sealed ${Object.keys(projects).length} project(s), ${Object.keys(sealed).length} file(s), ${users.length} user(s) into public/private/. ` +
    'Commit public/private/ and push. Nothing in private/ is committed.',
);
