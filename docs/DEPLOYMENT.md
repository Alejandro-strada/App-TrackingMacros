# Static hosting

Build using the locked package versions.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

## GitHub Pages

The repository publishes [MacroLens AI](https://alejandro-strada.github.io/App-TrackingMacros/) through GitHub Actions. The Pages workflow builds on pushes to main and can be run manually. It sets the Vite base using the Pages path, while local builds default to the origin root. The manifest resolves its start URL and icons relative to itself.

The HTML build includes a fallback Content Security Policy for hosts that serve static files without custom headers. Cloudflare also serves the additional directives in the included header file.

## Cloudflare Pages

For a separate manual publish on Cloudflare Pages, choose [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) and upload the contents of `dist/` at the site's root. For Git integration configured by the owner, the build command would be `npm run build` and the output directory `dist`. Cloudflare treats Direct Upload and Git integration as different project modes. The project needs no server functions or credentials in the frontend.

The Pages Free per-file cap is 25 MiB. The model and large ONNX runtime binaries are fetched by the browser from public static asset hosts. The catalog is the largest local deployment asset at about 1.42 MB. Keep `_headers`, `manifest.webmanifest` and the service worker files in the output. The included content security policy applies on Pages.

Check the HTTPS origin with both a fresh profile and a cached profile. Verify offline manual logging after the service worker has controlled the page, and check the browser's installation entry. Export local test-origin diary data as JSON if needed before switching origins.
