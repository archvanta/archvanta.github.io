# Quality gates

Every pull request runs `.github/workflows/ci.yml`. Any failing step fails the check.

| Gate | Where |
|---|---|
| Lint, typecheck, unit tests | `npm run lint`, `npm run typecheck`, `npm test` |
| Secrets, media, confidential DC material | `check-bundle-keys.mjs`, `check:media`, `check-confidential.mjs` |
| Built files: CSP on every page, no inline script (JSON-LD only), `rel=noopener` on new-tab links, every internal link/asset resolves, every sitemap URL has a page | `npm run quality` |
| Mobile screenshots 360 / 390 / 768 px, no horizontal overflow (artifact `quality-report`) | `npm run quality` |
| Lighthouse mobile (median of 3): Performance ≥ 70, Accessibility / Best Practices / SEO = 100, CLS ≤ 0.05 | `npm run quality`, budgets in `quality-budgets.json` |
| axe WCAG 2.1 A/AA, both languages and both themes; layout at 360–1920 px | `npm run test:e2e` |

To make a failing gate block merging, turn on branch protection for `main` with the CI check required (Settings → Branches).

Performance budget is the lab score measured on the CI runner (simulated throttling), which was 76–81 when the gate was added; raise it as the site gets faster. The four standalone 3D viewer pages in `public/work-media/models/*.html` are skipped: nothing links to them and they load a missing `three-d-stage.js` (TODO(amin): keep or delete).
