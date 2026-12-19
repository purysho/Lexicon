# Shipping Playbook

How to take a Purysho app from "works in the workspace" to a public GitHub repo with a green CI, a live site, and working download buttons — without burning three rounds of "CI failed, here's the log, fix it, re-upload" per project.

Core principle: **release first, buttons second.** Pages and download badges are decoration on top of a tagged, CI-verified source tree. If the tag is not pushed and the workflow has not published the Release, every download link 404s by design — that is expected, not a bug, and the README must say so.

> **How to use this document.** Sections 1–11 are the standing workflow. Section 12 is the mistake catalogue — read it before shipping anything new. Section 13 is the per-project log. When a new project hits a new failure, add a row to its log *and* promote the lesson into Section 12 so the next project inherits it. A lesson that lives only in a chat thread is lost.

> Note (Lexicon handoff): extracted from the baseline supplied with the Lexicon one-shot specification (markers `BEGIN/END SHIPPING PLAYBOOK`), then updated with Lexicon rows in §13 and mistakes 26–27 in §12. Orbit (O1–O10) and Uncover (U1) history retained.

## 1. Scope the work first
Name exact repo, version, deliverable. Write artifact contract before code (builder config, workflow matrix, in-app panel, README, tests — one name each). Decide manual dispatch = artifacts only (Purysho default); only `v*` tags publish.

## 2. Scaffold from a template — then delete what the template left behind
Build must pass on exact handoff folder. Workspace files (`wrangler.jsonc`, `freecode.jsonc`) never committed.

## 3. Write the tests *in the folder*, not just in the workspace
Delivered folder must contain `tests/*.spec.js`, root `playwright.config.js` whose webServer serves production `dist/` via committed `scripts/serve-dist.mjs`, `@playwright/test` in devDeps + lockfile, CI installs Chromium `--with-deps`. Locator discipline: `getByRole('heading',{name:'Orbit',exact:true})` (no collisions with "Download Orbit"). Full gate: `npm ci → typecheck → test → build → test:e2e`. If sandbox can't run e2e, say so in HANDOFF; CI is authoritative; never claim green without a run.

## 4. Typecheck means a config and a dependency, not a hope
`tsc` script requires `typescript` devDep (+lockfile) AND root `tsconfig.json`. For plain JS: `allowJs:true, checkJs:false, noEmit:true`.

## 5. Pairing/search logic: validate independently, never relax silently
Independent validator re-checks every plan; reject invalid, keep last valid. Every size-changing branch needs a test with exclusions active. Distinguish proven infeasible from search-budget exhausted; never silently relax.

## 6. CSP vs inline styles
Strict CSP blocks inline `<style>`. Keep styles external or allow `unsafe-inline` for styles only, deliberately. Check console on first load.

## 7. Repo front page: badges, hero, real screenshots
Title+pitch, ▶ Open live app, shields for-the-badge one per line (Windows #0067c0 text-only — no logo=windows/apple; macOS #2f2f2f logo=apple; AppImage #fcc624 logo=linux; Debian #a80030 logo=debian), status note (404 until first tag), hero `public/icons/social-preview.png` 1600×900, real Playwright screenshots ~1280px JPEG (`npm run capture:screenshots`), features/docs/license. Assert every README image exists.

## 8. Workflows: three files, each with one job
`ci.yml` typecheck→unit→build+audit, separate browser job with `--with-deps`. `pages.yml` deploy-pages on main (Settings→Pages→GitHub Actions). `desktop-release.yml` v* tags + workflow_dispatch (artifacts only), tag==version gate, per-OS runners (macos-15 arm64 / macos-15-intel x64), headless --smoke, checksum generate+verify, refuse-overwrite, only tag path `gh release create`.

## 9. The handoff ZIP: allowlist, then prove it
Copy only allowlisted dirs/files; exclude node_modules, dist, release, test-results, playwright-report, *.zip, wrangler/freecode, *.log. Assert ON the archive: testzip integrity, forbidden absent, required present (incl. tests, configs, workflows, lockfile, playbook). Adapt must-list per project (playbook §9 python snippet).

## 10. Installing and verifying on the owner's machine
Extract over repo, commit/push main, Pages Source=GitHub Actions, watch CI, fix one named cause per round, push tag v<version>, verify every artifact URL 200 via curl loop, record bytes/hashes. Native install checks need real machines.

## 11. Honest reporting rules
"Verified" = command ran and printed result this session. Sandbox limits reported plainly. Fresh-machine jobs: combine install+build+test in one command. Unsigned/404/localStorage tradeoffs in HANDOFF.

## 12. Mistake catalogue
1. Buttons before release (404 by design). 2. Artifact-name drift. 3. Tag≠version. 4. Hand-edited/missing lockfile. 5. Manual dispatch expected to publish. 6. 404 badges reported as bug. 7. Pages left on branch deploy. 8. Unsigned-installer surprise. 9. Mock-up/wrong/missing screenshot. 10. Workspace files shipped. 11. SW cache not bumped. 12. README promises unbuilt feature. 13. Overwriting published release/tag. 14. macOS arch mixed on one runner. 15. Checksums generated never verified. 16. "Verified on macOS/Windows" from CI smoke alone.
17. tsc no config/no dep (Orbit O1). 18. E2E not in delivered folder/ZIP (O2). 19. webServer wrong root (O3). 20. Strict-mode locator collision (O4). 21. Trio branch at 4 remaining (O5). 22. CSP blocks boot inline styles (O6). 23. Template leftovers (O7). 24. Wrong shields logo (Windows text-only). 25. Sandbox-only verification claimed broadly.
26. **React/TS app delivered without src/ or tsconfig in ZIP allowlist.** Playbook §9's original allowlist predates React source trees. *Prevention:* include `src/`, `index.html`, all tsconfigs in allowlist + archive must-list (Lexicon adaptation).
27. **Electron IndexedDB on file:// origin silently loses data.** Chromium treats file origins as opaque/unreliable. *Prevention:* privileged custom protocol (e.g. `lexicon://`) with stable origin; --smoke must probe IDB, not just heading.

## 13. Project log
Format: ID — Symptom → Cause → Fix → State.

### Orbit (v1.0.0, Dec 2026)
| ID | Symptom | Cause | Fix | State |
|---|---|---|---|---|
| O1 | CI typecheck prints help, exits 1 | No tsconfig, typescript not a dep | Added tsconfig + typescript devDep/lockfile | Fixed |
| O2 | E2E missing/stale in delivered folder | Tests/config/serve script not in ZIP | Completed e2e+config+serve script; CI --with-deps; archive assertions | Fixed |
| O3 | webServer wrong root | vite preview vs custom outDir | Serve dist/ via serve-dist.mjs :4173 | Fixed |
| O4 | Strict-mode heading collision | Loose accessible name | exact:true | Fixed |
| O5 | 4-member "trio" rejected | Trio branch fired at 4 remaining | Trio only odd totals, final 3 | Fixed |
| O6 | CSP console error | Inline style vs style-src 'self' | style-src 'self' 'unsafe-inline' (deliberate) | Fixed |
| O7 | Template leftovers in public/ | Engine swap without cleanup | Removed unused files; build verified | Fixed |
| O8 | README referenced missing screenshots; wrong badge logo | Front page before captures; logo=apple on Windows | Real captures + hero; Windows text-only; asserted in ZIP | Fixed |
| O9 | Download badges 404 | No v1.0.0 tag yet | Owner pushes tag | Open by design |
| O10 | Native install unproven | Unsigned; no real-machine test | CI --smoke evidence; owner confirms | Open |

### Uncover
| U1 | Buttons live before any Release; 404s | Linked before first tag | "Release first, buttons second" + status note + curl check | Closed |

### Lexicon (v1.0.0, Dec 2026)
| ID | Symptom | Cause | Fix | State |
|---|---|---|---|---|
| L1 | Playbook §9 allowlist omits src/index.html/tsconfigs | Playbook written for vanilla-JS trees | Adapted allowlist + must-list includes src/, index.html, vite.config.ts, vitest.config.ts | Fixed in package-source.py |
| L2 | Electron file:// IndexedDB risk | Opaque file origin | lexicon:// privileged protocol + IDB probe in --smoke | Fixed in electron/main.cjs |
| L3 | Download links 404 pre-release | No v1.0.0 tag published | Status note in README/app; publish only via tag | Open by design |
| L4 | Native install/signing unverified | Unsigned; no real machines in sandbox | CI --smoke per OS; owner real-machine checks listed in HANDOFF | Open |

## 14. Pre-push checklist
- [ ] npm ci clean → typecheck 0 (tsconfig iff tsc script; typescript in lockfile)
- [ ] npm test green; npm run build green
- [ ] test:e2e green OR sandbox limit in HANDOFF with CI authoritative
- [ ] E2E folder complete: tests/*.spec.js, playwright.config.js, serve script, @playwright/test dep+script
- [ ] Locators collision-checked (exact:true)
- [ ] No template leftovers; no wrangler/freecode files
- [ ] Artifact names identical everywhere; tag == package version
- [ ] Every README image/badge exists; badges eyeballed (Windows text-only)
- [ ] Console clean (no CSP errors)
After ZIP: integrity OK, forbidden absent, required present incl tests/config/workflows/lockfile/playbook.
After push: Pages=GitHub Actions; first CI green; tag→Release→curl 200 check; native first-launch per OS; new failures → log row + §12 promotion same day.

*Last updated: Lexicon v1.0.0 (candidate), December 2026 — L1–L4 and mistakes 26–27 added; Orbit O1–O10 and Uncover U1 retained.*
