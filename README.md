# Lexicon

**Learn it. Recall it. Keep it.** — a local-first vocabulary teaching and revision studio for classrooms and tutors.

▶ [Open the live app](https://purysho.github.io/Lexicon/)

> **Download status:** installer links below return **404 by design** until the first `v1.0.0` tag publishes a GitHub Release. A manual *Run workflow* in `desktop-release.yml` builds artifacts only and never publishes. After a verified release this note will be updated.

[![Windows](https://img.shields.io/badge/Download-Windows_x64-0067c0?style=for-the-badge)](https://github.com/purysho/Lexicon/releases/latest/download/Lexicon-Windows-x64-Setup.exe)
[![macOS Apple Silicon](https://img.shields.io/badge/Download-macOS_Apple_Silicon-2f2f2f?style=for-the-badge&logo=apple)](https://github.com/purysho/Lexicon/releases/latest/download/Lexicon-macOS-arm64.dmg)
[![macOS Intel](https://img.shields.io/badge/Download-macOS_Intel-2f2f2f?style=for-the-badge&logo=apple)](https://github.com/purysho/Lexicon/releases/latest/download/Lexicon-macOS-x64.dmg)
[![Linux AppImage](https://img.shields.io/badge/Download-Linux_AppImage-fcc624?style=for-the-badge&logo=linux)](https://github.com/purysho/Lexicon/releases/latest/download/Lexicon-Linux-x64.AppImage)
[![Linux Debian](https://img.shields.io/badge/Download-Linux_Debian-a80030?style=for-the-badge&logo=debian)](https://github.com/purysho/Lexicon/releases/latest/download/Lexicon-Linux-x64.deb)
[![Checksums](https://img.shields.io/badge/SHA--256-SHA256SUMS.txt-705B88?style=for-the-badge)](https://github.com/purysho/Lexicon/releases/latest/download/SHA256SUMS.txt)

![Lexicon hero](public/icons/social-preview.png)

## Screenshots

| Library | Flashcards |
|---|---|
| ![Library](docs/screenshots/library.jpg) | ![Flashcards](docs/screenshots/flashcards.jpg) |

*Real captures from the built app (fictional sample data). Regenerate with `npm run capture:screenshots` while `node scripts/serve-dist.mjs` is running.*

## Features

- One editable vocabulary bank feeding four modes: **Flashcards** (reveal + Again/Hard/Good self-rating), **Matching** (click/keyboard batches of 4–8), **Spelling** (meaning/hint cue, aliases, optional case sensitivity, IME-safe), **Multiple choice** (2–4 distinct options, forward/reverse).
- Import by pasting terms or tab-separated term/gloss/example, or UTF-8 CSV (BOM/CRLF/quoted fields) with preview, duplicate and blank-gloss warnings. Export CSV (formula-injection guarded) and versioned JSON backup; merge-or-replace import with confirmation.
- Local review queue (Again due now, Hard +1 day, Good +2 days doubling to a 30-day cap) — a transparent heuristic, not a validated adaptive model. It belongs to this device/deck, not to individual pupils.
- Projector mode (large prompt, answer hidden until reveal, Space/Esc), session summary that never conflates self-ratings with objective scores, light/dark theme, English / 简体中文 interface, offline after first load, fully offline desktop app.
- Private by design: no accounts, tracking, ads, analytics or network requirement. Local storage is not encrypted by the app — export backups before clearing browser data.

## Install

Web: open the live app — works offline after first successful load. Desktop: download your platform above once released. Installers are **unsigned** in v1.0.0: Windows SmartScreen → *More info → Run anyway*; macOS → right-click → *Open*; Linux AppImage → `chmod +x Lexicon-Linux-x64.AppImage` then run. Do not disable OS protections globally.

## Develop

Node 20 LTS. `npm ci && npm run typecheck && npm test && npm run build && npm run test:e2e` (install Chromium with `npx playwright install --with-deps chromium` for e2e).

## Docs

[Architecture](docs/architecture.md) · [Release contract](docs/release.md) · [Privacy](docs/privacy.md) · [Accessibility](docs/accessibility.md) · [Shipping Playbook](docs/SHIPPING-PLAYBOOK.md) · [Handoff](HANDOFF.md)

Licence: MIT — © Purysho. Owner: Oliver Mclennan.

<!-- purysho-education-collection -->
## Purysho education collection

Explore the [classroom tool catalogue](https://purysho.github.io/#tools) and [developer portfolio](https://github.com/purysho). Consult this repository's licence, release notes and limitations before deployment.
