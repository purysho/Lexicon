# Architecture

React 18 + Vite + strict TypeScript. Domain logic in `src/domain/` is pure (no React/storage/Electron): types/limits, normalisation, seeded RNG (Fisher–Yates), CSV import/export with formula-injection guard, backup validation, generators + independent validator, review scheduling.

Storage: IndexedDB (`lexicon-db`, kv store) holds decks/reviews/settings atomically in one transaction per debounced save. Session snapshots are frozen clones so deck edits don't mutate an active round.

Activities: Flashcards (reveal + Again/Hard/Good), Matching (click/keyboard, batches 4–8), Spelling (NFC/whitespace normalisation, optional case sensitivity, teacher aliases, IME composition guard), Multiple choice (2–4 distinct options, reverse optional). Every generated round passes the independent validator before render.

Web: base `/Lexicon/`, service worker `lexicon-v1.0.0` caches app shell/assets only (never user data). Desktop: Electron with `lexicon://` privileged protocol for a stable IndexedDB origin, contextIsolation+sandbox, no nodeIntegration, `--smoke` handshake (`window.__lexiconReady` + heading + IDB probe).

i18n: full en-GB / zh-Hans dictionaries in `src/i18n/index.ts`; UI locale is independent of deck content language.
