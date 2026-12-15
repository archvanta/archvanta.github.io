# Baseline audit — 2026-12-15 (main @ e8ffaa4)

Phase 0 of the upgrade plan. Nothing in the site changed; this folder only records where we start.

## Gate
- `npm ci && npm run check`: green (typecheck, lint, 188 unit tests in 28 files, build, work-media check 65 images / 4 models, confidential check).

## Lighthouse 12, `vite preview` (local, simulated throttling)
`lighthouse-preview.json` holds the scores, metrics and every audit under 0.9. Persian runs use Chrome `--lang=fa` (the site picks Persian from `navigator.language`, confirmed `lang="fa"`).

| run | Perf | A11y | BP | SEO | LCP | CLS | TBT | KiB |
|---|---|---|---|---|---|---|---|---|
| en mobile | 70 | 100 | 96 | 100 | 6.2 s | 0.123 | 133 ms | 1619 |
| en desktop | 77 | 100 | 96 | 100 | 0.8 s | 0.617 | 0 ms | 2060 |
| fa mobile | 71 | 100 | 96 | 100 | 5.8 s | 0.123 | 131 ms | 1619 |
| fa desktop | 77 | 100 | 96 | 100 | 0.8 s | 0.656 | 0 ms | 2060 |

Best Practices 96 is the sandbox: its proxy blocks third-party hosts, which logs a console error. Not a site defect.

Main findings:
- **CLS**: the footer is painted in the first viewport while the lazy page chunk loads, then pushed down (0.62 desktop, 0.12 mobile). On desktop the footer wordmark is even the LCP element.
- **Mobile LCP 6 s**: hero intro text waits on fonts + the 300 KB main stylesheet (`index-*.css`, 301 KB raw) and a 291 KB main JS chunk.
- `uses-responsive-images` / image delivery: about 1.3 MB of avoidable image bytes on desktop.
- 37 woff2 files from 9 font families in the build.

## Lighthouse on the live site (owner's machine, Chrome DevTools)
The build sandbox cannot reach `github.io`, so the live run used the owner's Chrome. That tool reports everything except Performance.
- `https://archvanta.github.io/`, mobile, EN: Accessibility 100, Best Practices 100, SEO 100.
- Desktop and the Persian live runs timed out on the owner's connection; not recorded.

## axe-core (WCAG 2.1 A/AA), 390 px
`axe-preview.json`: 7 pages (`#/`, `#/work`, a project, `#/drawings`, `#/ventures`, `#/about`, `#/contact`) × EN/FA × dark/light = 28 runs, **0 violations**. Screen-reader duplication (hover-roll titles, marquee copy) is not an axe rule, so it is fixed by hand in phase 1.

## Screenshots
Taken at 360/390/768/1440 px in EN and FA for internal checks; not committed (the owner asked for text-only reports).
