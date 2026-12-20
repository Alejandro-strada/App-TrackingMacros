# Technical research

Consulted 2026-12-19. Exact dependency versions are in package-lock.json. The browser probe used Transformers.js 4.3.2 and its browser runtime ONNX Runtime Web 1.31.0-dev.20260914-8d85527a0.

- **Model execution.** Transformers.js loads public models and quantized per-component files. The Hub hosts static weights. ONNX Runtime Web executes the model. A dedicated module worker takes care of session initialization and inference. A secure origin enables adapter detection through WorkerNavigator.
- **Device compatibility.** Chrome supports WebGPU on macOS and eligible Android devices. WebKit documents WebGPU from Safari 26 on macOS, iOS and iPadOS. ONNX's generic execution provider table has older Safari entries, so this build tries an actual adapter and falls back to WASM. Browser version, SIMD, memory, drivers and OS can still affect each request.
- **Multiple foods.** The VLM can name several concepts, yet the rice-and-beans probe omitted a visible ingredient and suggested a wrong one. Keep suggestions editable. Ranked exact phrase lookup maps candidate text to USDA entries. Avoid ambiguous automated matches.
- **Portions.** Nutrition5k research used labeled ingredient weights and investigated paired RGB and depth inputs. This app has no calibration or mass estimator. Users supply weighed or estimated grams. The tracker calculates macros from verified per-100 g data.
- **Offline.** The service worker precaches the UI and catalog. IndexedDB stores meals and Cache Storage can retain model/runtime assets. Browser quota and eviction apply. Install prompts vary with platform.
- **Costs.** The app uses bundled public-domain data and public model artifacts. Compute and storage are on the user's device. A future Pages Free upload can serve the app within its file and account limits. External downloads consume user bandwidth and public asset hosts can rate-limit access.

See [sources](SOURCES.md) and [measured results](AI_BENCHMARKS.md).
