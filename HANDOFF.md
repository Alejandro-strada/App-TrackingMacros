# Handoff

MacroLens AI lives at the workspace root. The implementation is a local React/Vite PWA. Start with [README.md](README.md) and [TASKS.md](TASKS.md). See [architecture](docs/ARCHITECTURE.md), [decisions](DECISIONS.md) and [model evidence](docs/AI_BENCHMARKS.md) for rationale.

## Point of entry

- `src/pages/App.tsx` links the four user destinations and the shared meal editor.
- `src/ai/workers/scan.worker.ts`, `src/ai/models/foodVision.ts` and `src/ai/parse.ts` implement local inference, backend selection and output validation.
- `src/features/nutrition` and `src/services/catalog.ts` handle source selection and recalculation.
- `src/database/diary.ts` and `src/services/backup.ts` own persistence and backup format.
- `scripts/build-foods.py` and `scripts/food-names.tsv` reproduce the USDA catalog.
- `vite.config.ts` controls static bundling, preview headers and PWA precaching.
- `graphify-out/GRAPH_REPORT.md` is the local structural map. See `AGENTS.md` for how to refresh it and use RTK.

## Continuation

Start with the pending physical-device checks and the constraints in [LIMITATIONS.md](docs/LIMITATIONS.md). Run the small automated suite before editing any scanner or history behavior. See [TESTING.md](docs/TESTING.md) for the browser and worker commands and [DEPLOYMENT.md](docs/DEPLOYMENT.md) for the GitHub Pages workflow and the optional Cloudflare hosting steps.
