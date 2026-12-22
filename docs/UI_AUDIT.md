# Interface review

## Accessibility and navigation

- src/pages/App.tsx:53 — Wait for lazy routes to mount before moving keyboard focus. Keep the skip link first on initial load.
- src/pages/App.tsx:74 — Confirm before leaving an edited meal.
- src/features/nutrition/MealEditor.tsx:99 — Prevent Enter in catalog search from saving a meal.
- src/features/nutrition/MealEditor.tsx:133 — Associate invalid portion feedback with the corresponding input.
- src/components/TrendChart.tsx:20 — Name the metric control group.
- src/styles/app.css:56 — Reserve focus space above the fixed mobile tabs.
- src/styles/app.css:222 — Limit scanner movement to two passes and honor reduced motion.

## Layout and diary behavior

- src/styles/app.css:269 — Align phone date and meal controls, and separate scanner actions.
- src/styles/app.css:277 — Keep the Spanish carbohydrate label within its column at 320 CSS pixels.
- src/features/history/History.tsx:24 — Keep monthly markers when the meal list is filtered to a day or week.
- src/features/history/History.tsx:45 — Align the first day without filling earlier weekday slots with later dates.
- src/components/DatePicker.tsx:9 — Disable stepping outside the supported date range.
- src/utils/dates.ts:17 — Stop iteration at the end of December 9999.

## Loading and performance

- index.html:8 — Preload the locally hosted Latin font.
- src/features/dashboard/Dashboard.tsx:43 — Prioritize the scanner photograph.
- src/components/MealTrend.tsx:12 — Defer the chart module until data exists. The service worker still caches the module for offline use.
- src/components/MealList.tsx:12 — Assign and release local JPEG object URLs at runtime. The static missing-source warning refers to this assignment. Load the first five thumbnails eagerly for WebKit.
- src/styles/app.css:257 — Defer rendering meal rows beyond the first 50.

## Verification scope

Playwright MCP exercised navigation and photo preview at 320, 390, 768 and 1440 CSS pixels. Playwright Test used the desktop Chrome, Pixel 7 and iPhone 15 WebKit profiles. Automated accessibility checks use axe WCAG 2.0 and 2.1 A and AA tags. Physical camera capture and screen-reader operation require separate device testing.

In a single local Chrome load with the service worker blocked, the empty dashboard had layout shifts of 0.0032 on desktop and 0 on Pixel 7 emulation. Largest contentful paint was 92 ms and 80 ms respectively. These are local observations, not field benchmarks.

## Barcode and quick entry

- src/features/dashboard/Dashboard.tsx:51 — Place barcode entry immediately below the photo action.
- src/features/barcode/BarcodeDialog.tsx:100 — Use a labelled native modal, camera and file options, numeric entry, and explicit lookup consent.
- src/features/nutrition/MealEditor.tsx:115 — Keep barcode entry in the editor so it can be combined with existing ingredients.
- src/features/nutrition/QuickFoods.tsx:27 — Use keyboard-accessible food buttons, per-100-g values and recently logged products.
- src/features/barcode/decode.ts:11 — Load the decoder only for camera and file input. Exercise a synthetic EAN-13 photo and a simulated camera stream.
