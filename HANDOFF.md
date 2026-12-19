# Lexicon handoff

Product: Lexicon v1.0.0 (candidate) · Publisher: Purysho · Owner: Oliver Mclennan · MIT · Tagline: Learn it. Recall it. Keep it.
Target repo: https://github.com/purysho/Lexicon · Target site: https://purysho.github.io/Lexicon/

## Status (honest, per playbook §11/§13 — update after local gates run)
- Source implemented: YES (React+TS+Vite, IndexedDB, Electron, workflows, tests in-tree)
- Clean local gates: recorded below after run (do not claim green without printout)
- CI gates: NOT RUN (owner push to GitHub)
- Pages live: NOT RUN (needs Settings → Pages → Source: GitHub Actions after push)
- Candidate packages: NOT RUN (manual workflow_dispatch on GitHub, or local electron-builder)
- Tagged release: NOT RUN (needs v1.0.0 tag; downloads 404 by design until then)
- Public download verification: NOT RUN (post-tag curl + sha256 check in docs/release.md)
- Native install verification: NOT RUN (needs real Windows/macOS/Linux machines; CI --smoke is not a substitute)
- Signing: none (unsigned installers; see README first-launch notes)

## Local gate log (filled by build session)
Fresh Linux job, Node v24 (package.json engines >=20; CI pins Node 20):
- `npm install` → exit 0, lockfile generated (511 packages)
- `npm run typecheck` → exit 0 (after fixing map index + saveEntry syntax defects)
- `npm test` (Vitest) → 25/25 passed
- `npm run build` → exit 0 (dist/index.html + assets ~195 kB JS / 63 kB gzip)
- `npx playwright install --with-deps chromium` + `npm run test:e2e` → 7/7 passed against production dist/ served under /Lexicon/
- `npm run capture:screenshots` → docs/screenshots/{library,deck,flashcards}.jpg captured from built app
- `node scripts/verify-contract.mjs` → Contract OK
- Electron syntax: main/preload are plain CJS (node --check in clean job recommended); --smoke NOT RUN locally (needs packaged app + display)
Note: at an earlier sandbox stage Chromium failed with missing libatk-bridge without --with-deps; with `--with-deps` e2e passed 7/7 — CI must use --with-deps (playbook #25/mistake reaffirmed).
Clean-tree rerun (configs renamed to spec names vite.config.js/vitest.config.js): typecheck ✓, unit 25/25 ✓, build ✓, e2e 7/7 ✓, contract OK, electron syntax ok.
Source ZIP: `Lexicon-source.zip` (352 KB, 55 files) SHA-256 693b8c41ac8c3712915b04c0f6150b48a9b8edc659f6a68928f8c52ce37172e7 — integrity OK, forbidden absent, required present (asserted on archive by scripts/package-source.py); extracted to clean dir and listed OK. GitHub publication/tag/Pages/native installs: NOT RUN from this workspace (no credentials) — follow owner steps below.

## Owner steps to publish
1. Extract `Lexicon-source.zip` into a fresh folder (or this tree), verify no `wrangler.jsonc`/`freecode.jsonc`.
2. Commit + push `main` to purysho/Lexicon (create repo if absent, public, MIT — LICENSE included).
3. Repo Settings → Pages → Source: **GitHub Actions**. About: website https://purysho.github.io/Lexicon/, topics (vocabulary, flashcards, education, offline), social image `public/icons/social-preview.png` if prompted.
4. Watch CI (typecheck → unit → build → e2e). Fix from log if red; do not weaken tests.
5. Verify https://purysho.github.io/Lexicon/ loads, sample deck runs, console clean.
6. Push tag `v1.0.0` (must equal package.json). Desktop workflow publishes Release with 5 installers + SHA256SUMS.txt.
7. Run post-tag curl loop in docs/release.md; download each asset; `sha256sum -c SHA256SUMS.txt`.
8. Real-machine install checks per OS; record in docs/SHIPPING-PLAYBOOK.md §13 (L-rows); update README status note.

## Known limitations
- Unsigned desktop installers. Local storage not encrypted; clearing browser data deletes decks (export backup!).
- Review scheduling is a transparent heuristic (Again 0d / Hard 1d / Good 2d→double cap 30d), not validated adaptive learning.
- No AI/TTS/accounts/cloud/multiplayer in v1.0 by design. WCAG 2.2 AA target, not certified.
- Screenshots must be regenerated from built app: `npm run build && node scripts/serve-dist.mjs & npm run capture:screenshots`.
