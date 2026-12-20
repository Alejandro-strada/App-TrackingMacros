# Architecture

```mermaid
flowchart LR
  UI[React screens] --> Editor[Meal editor]
  Photo[Photo file or camera] --> Normalize[Validate and resize in memory]
  Normalize --> Worker[Vision module worker]
  Static[Public Hub weights and ONNX runtime] --> Worker
  Worker --> Labels[Validated suggestion text]
  Labels --> Editor
  USDA[Local USDA catalog] --> Editor
  Editor --> Calc[Portion calculation]
  Editor --> DB[(IndexedDB diary)]
  DB --> UI
  DB --> Backup[CSV and JSON download]
  SW[Workbox service worker] --> App[Cached UI and catalog]
  Worker --> Cache[Cache Storage for inference assets]
```

Vite builds the static application and worker. Heavy charts and non-default screens are dynamically imported. The worker loads the model when requested and terminates after results, cancellation, timeout, error, or navigation away. Cache Storage retains downloads to avoid holding a model session open across scans.

Dexie indexes meals by date. A save uses one record write. Backup restore validates the full payload and merges within one transaction. Restore conflicts favor the newer timestamp for each ID. The browser stores language and theme preferences in localStorage.

Graphify's local structural graph is in `graphify-out`. Use `graphify update .` after architectural changes and `graphify callers sumNutrition` to trace the common nutrient calculation.
