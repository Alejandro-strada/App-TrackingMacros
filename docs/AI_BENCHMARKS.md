# Browser inference evidence

Recorded 2026-12-19 on Mac16,7 (Apple M4 Pro, 24 GiB), macOS 27.2.1, arm64 Chrome 159.0.8154.108. These timings are individual lab observations with headless Chrome and WebGPU enabled. They show feasibility and do not represent mobile or population-level performance.

## Standalone probe before app UI

`scripts/probe.html` ran inference in an isolated browser page. The probe resized each real image to 512 px wide. Cold/warm describes a fresh or reused browser cache in the probe run. Loading time also includes small image-preparation overhead.

| File | Backend | Cache | Load | Inference | Observed output |
| --- | --- | --- | ---: | ---: | --- |
| Banana | WebGPU | Cold | 15.626 s | 1.141 s | Banana plus a white-background comment |
| Banana | WebGPU | Warm | 0.300 s | 0.455 s | Same output |
| Banana | WASM CPU | Cold | 15.581 s | 8.210 s | Banana plus a white-background comment |
| Rice and beans plate | WASM CPU | Warm | 0.201 s | 6.625 s | Rice and vegetables, plus a bread suggestion. Beans were omitted |

The sources and licensing are listed in [SOURCES.md](SOURCES.md). The probe received a real photograph from a file picker. The running app downsizes the longest edge to 640 px. A separate check with that preprocessing returned “The visible foods in this photo are a banana.” The production parser handles that phrasing and the probe's line-based lists.

## Reproduce

Start `npm run dev -- --host 127.0.0.1 --port 4174`, then run:

```sh
node scripts/probe-browser.mjs webgpu
node scripts/probe-browser.mjs wasm tests/fixtures/banana.jpg public/images/rice-and-beans.webp
```

Use `MACROLENS_REAL_AI=1 npm run test:e2e -- --project desktop -g 'real local worker'` following a production build for a full worker test.

Peak resident memory, cache-eviction rates, physical-device speed and broad recognition accuracy were not measured. The prompt asks for names only. Weights, estimated confidence values and image-derived nutrition are excluded.

A production worker also recognized the banana in Playwright WebKit 27.2 on the Mac using the iPhone 15 browser profile and WebGPU. The end-to-end time was 23.210 s with a fresh browser context. This was desktop-engine emulation. It does not measure iPhone GPU speed, memory, camera behavior or installation.

On the final production build, Chrome recognized the banana in 15.416 s end to end on the first worker scan. The worker had 11 entries in its inference asset cache and repeated the scan in 1.339 s with networking disabled. The test then confirmed the USDA banana entry at 120 g and saved a meal displaying 107 kcal. The browser network observer recorded static model asset hosts and no outgoing photo request.

A separate production Chrome smoke test explicitly selected the WASM worker path. It recognized the banana in 22.492 s end to end. The editor successfully saved a meal with 125 g of banana and 100 g of corn tortilla, displaying 329 kcal.
