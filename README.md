# MacroLens AI

A local-first nutrition diary. Review food names suggested from a photo, enter portion weights, and track energy and macros using USDA FoodData Central records. The interface opens in Spanish. Quick picks and recent foods support manual entry. To log a packaged product, scan an EAN/UPC, upload its image, or enter the code. Confirm the Open Food Facts lookup, compare with the label, and enter grams. A new product lookup requires connectivity.

## Open the app

[MacroLens AI on GitHub Pages](https://alejandro-strada.github.io/App-TrackingMacros/)

## Run locally

Use Node.js 22.13+ on the 22 release line, Node.js 24, or Node.js 26+.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. To check service-worker caching and installation, use the production build.

```sh
npm run build
npm run preview
```

Use **Escáner** to upload a JPG, PNG, or WebP. The first inference downloads the model and the ONNX runtime. Use **Registrar manualmente** to enter a meal directly. Each item needs an explicit weight. The diary, settings, exports, and cached app are local to this browser origin. Changing ports produces a separate diary.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit
```

The end-to-end suite uses installed Google Chrome. To opt into a real model download and worker/cache verification, run `MACROLENS_REAL_AI=1 npm run test:e2e -- --project desktop -g 'real local worker'`. Run `npm run data` with Python 3 to recreate the catalog from USDA.

See [handoff](HANDOFF.md), [data](docs/NUTRITION_DATA.md), [benchmark evidence](docs/AI_BENCHMARKS.md), and [static hosting instructions](docs/DEPLOYMENT.md).
