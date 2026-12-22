# Sources

Official documentation, primary papers, and asset records consulted 2026-12-19.

| Topic | Source |
| --- | --- |
| Transformers.js 4 API, local quantization and devices | [Transformers.js](https://huggingface.co/docs/transformers.js/index) and [asset configuration](https://huggingface.co/docs/transformers.js/en/custom_usage) |
| SmolVLM models and licensing | [256M model card](https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct) and [500M model card](https://huggingface.co/HuggingFaceTB/SmolVLM-500M-Instruct) |
| Florence-2 alternative | [ONNX model card and inference usage](https://huggingface.co/onnx-community/Florence-2-base-ft) |
| ONNX Runtime Web execution providers | [Web deployment guide](https://onnxruntime.ai/docs/get-started/with-javascript/web.html) |
| WebGPU and WASM | [Chrome WebGPU overview](https://developer.chrome.com/docs/web-platform/webgpu/overview), [WebKit in Safari 26](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) and [MDN WebAssembly](https://developer.mozilla.org/en-US/docs/WebAssembly) |
| Workers | [MDN Web Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API) and [WorkerNavigator.gpu](https://developer.mozilla.org/en-US/docs/Web/API/WorkerNavigator/gpu) |
| Portion and multi-food assessment | [Thames et al., Nutrition5k, CVPR 2021](https://openaccess.thecvf.com/content/CVPR2021/papers/Thames_Nutrition5k_Towards_Automatic_Nutritional_Understanding_of_Generic_Food_CVPR_2021_paper.pdf) |
| Install and cache | [MDN installable PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) and [Vite PWA guide](https://vite-pwa-org.netlify.app/guide/) |
| Local persistence | [MDN IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [quota and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [Dexie](https://dexie.org/docs/) |
| Nutrient data | [USDA downloadable releases](https://fdc.nal.usda.gov/download-datasets/) and [USDA CC0 statement](https://fdc.nal.usda.gov/) |
| Hosting | [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) |

## Photographs and font

- Test fixture `tests/fixtures/banana.jpg`: [Banana-Single.jpg by Evan-Amos](https://commons.wikimedia.org/wiki/File:Banana-Single.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Dashboard scanner artwork `public/images/scan-bowl.webp` was generated with OpenAI ImageGen and encoded as WebP.
- In-app example `public/images/rice-and-beans.webp`: [Limón - Rice and Beans, AndSalx95](https://commons.wikimedia.org/wiki/File:Lim%C3%B3n_-_Rice_and_Beans.jpg), CC0. Resized and encoded as WebP.
- DM Sans Variable is self-hosted from the locked Fontsource package under the SIL Open Font License.

## Barcode lookup

- [Open Food Facts](https://world.openfoodfacts.org/) provides product data under the [Open Database License](https://world.openfoodfacts.org/data). Each product links to its source. The app stores the barcode separately from USDA IDs.
- ZXing decodes EAN and UPC locally. The test fixture is a synthetic EAN-13 generated with bwip-js.
