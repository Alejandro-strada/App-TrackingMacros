# Limitations

- A photo can omit ingredients, mislabel objects or hide cooking methods and added fats. The model offers suggestions and supplies neither grams nor confidence scores. Portion weights come from the user.
- Mixed plates are harder to recognize. The included rice-and-beans example illustrates incomplete recognition. The catalog search is available during inspection and after an error.
- The dataset combines broad English USDA coverage with 54 localized entries. It does not exhaust regional recipes, packaged products or all variations of a given dish.
- Model startup needs access to public static assets on a fresh cache. The model weights are approximately 179 MB, plus runtime and metadata. Cache eviction, CSP, hardware, memory, browser and CDN policy can affect repeat use.
- The scanner accepts JPEG, PNG and WebP. HEIC and other file types need conversion to a supported format. Camera capture is exposed through the device's file picker. Platform-specific capture behavior varies.
- Mobile browser emulation exercises layout and interaction. Physical mobile camera, installed iOS/Android PWA behavior, peak model RAM, real-device thermal impact and broad model accuracy have not been measured.
- IndexedDB is origin-specific. A different browser, profile, port or domain has a separate diary. Use JSON backup and restore to move diary data.
