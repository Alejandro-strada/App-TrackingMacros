# Tasks

## Completed and verified

- [x] Confirm the local scope and tooling. Graphify 0.9.131 and RTK 1.4.0 ran locally. Requested optional Superpowers skills were found in the local plugin cache.
- [x] Compare model candidates and run real browser probes with WebGPU and WASM.
- [x] Build React/Vite/TypeScript, Spanish and English settings, dark and light themes, responsive screens and charts.
- [x] Generate the release-pinned USDA catalog and verify reproducibility by checksum.
- [x] Validate photos and execute inference in the browser worker. Verify WebGPU, WASM, cached recognition and records with multiple ingredients.
- [x] Store, edit and remove meals, import and export backups, and browse day, week and month.
- [x] Verify automated accessibility checks, skip navigation, Chromium installability and offline diary use.
- [x] Build static output below the Pages file limit and run Vitest, Playwright, lint, TypeScript and npm audit.

## Findings addressed

- The first production bundle emitted an oversized ONNX WASM binary. The revised build keeps matching JavaScript factories and loads the binary as a cacheable static asset.
- The worker's tokenizer metadata made a default-branch request with networking disabled. The remote path template now resolves all model requests to the pinned revision and its cached files.
- Free-form answers may include background prose. The parser handles list and short sentence formats. The editor requires user review of foods and weights.

## Next tasks

- [ ] Verify camera capture, installed mode and memory behavior on physical iPhone and Android devices.
- [ ] Expand labeled photo benchmarks and localized USDA aliases if the owner wants greater regional coverage.
- [x] Configure GitHub Pages with a repository-scoped production build. See [deployment](docs/DEPLOYMENT.md).
