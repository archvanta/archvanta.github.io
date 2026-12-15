#!/usr/bin/env node
// Lists English text written straight into JSX (text nodes and aria-label/title/alt/placeholder
// literals) under the given folders, so every visible string can go through the EN/FA copy.
// Report only: exit code 0. Names that stay Latin in Persian (brands, software) are allow-listed.
// Usage: node scripts/find-hardcoded-en.mjs src/site src/components
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ALLOW = new Set([
  'ARCHVANTA', 'FRONTIER', 'BIM', 'Revit', 'AutoCAD', 'SketchUp', 'Enscape', 'GitHub', 'LinkedIn', 'PDF',
  'React', 'GIS', 'IFC', 'DXF', 'RSS', 'AI', 'UTC', 'OK', 'EN', 'FA',
]);
// The owner's display lines stay English on the Persian site too (his decision, 2026-12-15):
// the hero "Architecture, drawn with intent." and the contact line "Let's draw something.".
const INTENTIONAL = new Set(['Architecture,', 'drawn', 'with', 'intent.', "Let's draw", 'something.']);
const roots = process.argv.slice(2);
if (!roots.length) roots.push('src/site');

const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx$/.test(f) && !/\.test\.tsx$/.test(f)) files.push(p);
  }
};
roots.forEach(walk);

const TEXT = />\s*([A-Za-z][A-Za-z ,.'’!?&-]{2,})\s*</g;
const ATTR = /\b(aria-label|title|alt|placeholder)="([^"{}]*[A-Za-z]{3,}[^"{}]*)"/g;
const isAllowed = (s) => s.split(/[\s/·,.-]+/).filter(Boolean).every((w) => ALLOW.has(w));

let count = 0;
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    for (const re of [TEXT, ATTR]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        const text = (m[2] ?? m[1]).trim();
        if (!/[a-z]{3,}/i.test(text) || isAllowed(text) || INTENTIONAL.has(text)) continue;
        count++;
        console.log(`${relative(process.cwd(), file)}:${i + 1}: ${text}`);
      }
    }
  });
}
console.log(count ? `\n${count} hard-coded English string(s) to review.` : 'No hard-coded English strings found.');
