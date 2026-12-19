# Contributing

Node 20 LTS. Run the full gate before proposing changes: `npm ci && npm run typecheck && npm test && npm run build && npx playwright install --with-deps chromium && npm run test:e2e`. Keep domain logic in `src/domain/` free of React/storage/Electron. Artifact names live in `docs/release.md` — change them everywhere or not at all.
