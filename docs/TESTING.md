# Verification

The verification suite includes Vitest tests for USDA joined values, gram scaling, search and alias handling, model text parsing, CSV safety, backup validation and calendar ranges. Playwright uses the production preview for real IndexedDB, the manifest, offline service worker behavior and header policy.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit
```

The standard browser suite uses installed Google Chrome in desktop and Pixel 7 emulated viewports. Optional WebKit uses an iPhone 15 viewport on the local Mac:

```sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/.data-cache/playwright" npx playwright install webkit
PLAYWRIGHT_BROWSERS_PATH="$PWD/.data-cache/playwright" MACROLENS_WEBKIT=1 npm run test:e2e
```

The real model test requires downloads on the first scan. It counts asset requests without capturing photos, tests cache reuse and confirms a banana suggestion becomes a USDA-backed meal. Run it with `MACROLENS_REAL_AI=1 npm run test:e2e -- --project desktop -g 'real local worker'`.

Automated accessibility checks cover four routes on desktop and emulated mobile. Screenshots at 390, 768 and 1440 px were reviewed during development. There is no pixel-regression baseline. There has been no manual screen-reader pass or physical mobile camera check.

## Recorded outcome

2026-12-19, Apple M4 Pro, macOS 27.2.1.

- Vitest: six passing tests. ESLint, TypeScript and Vite production compilation completed.
- Playwright: 14 passing scenarios and four project-specific skips. The suite included real Chrome inference with offline reuse and iPhone-profile WebKit tests.
- Chromium's installability diagnostics returned zero errors in a disposable non-private profile.
- The generated dist directory contains 24 files, approximately 2.95 MB. Its largest file is the 1,421,866-byte catalog.
- The catalog regenerated to the same checksum. npm audit reported zero known vulnerabilities for the resolved dependencies.
- Keyboard Tab and the skip link reached main content. A local cancellation smoke test cleared progress and restored the scan button. Visual checks at 390, 768 and 1440 px reported no horizontal overflow.
- A production WASM smoke test verified photo recognition and saving a two-ingredient meal.
