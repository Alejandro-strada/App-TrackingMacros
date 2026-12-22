# Privacy and security

The scan works with an in-memory photo. The app checks size, media type and signature, decodes it locally and passes a resized JPEG blob to a dedicated worker. Canvas re-encoding removes original photo metadata. The worker sends model suggestions to the same browser tab and is then terminated. Only when Save photo is selected, the resized JPEG is stored in IndexedDB with the meal. It is excluded from backups and deleted with the meal.

Barcode decoding runs locally using ZXing. Only an explicit product search sends the numeric code to Open Food Facts, without the camera image, diary, credentials or referrer. The service can observe network metadata. Saved product nutrients and codes are included in diary exports. Recent products can be reused locally.

The initial inference makes static asset requests to Hugging Face and jsDelivr. These hosts can observe network metadata such as IP address. There are no tracking scripts, logins, API secrets, uploads, or server-side inference requests in the app. Selecting a USDA citation opens the source record.

Diary records are stored by origin. People with access to the browser profile can access local records. Private browsing can discard data on exit. Settings supports JSON backup, CSV export, deletion of meals, and removal of downloaded model/runtime files. Browser cache eviction can affect both the app's offline resources and stored data.

The build ships a restrictive Pages header policy for resource origins and framing. It permits local workers, WASM execution, blob URLs required by the runtime, and inline styles required by the chart library. The preview uses the same policy. The source code and lockfile contain no secrets.
