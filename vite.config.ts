import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Share the static-host policy with preview and hosts that use the HTML fallback.
const headers = Object.fromEntries(readFileSync(new URL('./public/_headers', import.meta.url), 'utf-8')
  .split('\n').filter(line => line.startsWith('  ')).map(line => {
    const separator = line.indexOf(':')
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()]
  }))

const contentPolicy = headers['Content-Security-Policy'].replace(/; frame-ancestors [^;]+/, '')

export default defineConfig({
  base: process.env.MACROLENS_BASE || '/',
  preview: { headers },
  plugins: [
    react(), tailwind(),
    {
      name: 'macrolens-content-policy',
      apply: 'build',
      transformIndexHtml: () => [{
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: contentPolicy },
        injectTo: 'head-prepend',
      }],
    },
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'MacroLens AI', short_name: 'MacroLens', description: 'Diario nutricional privado con análisis local de fotos.',
        lang: 'es', start_url: './', scope: './', display: 'standalone',
        theme_color: '#f6f7f2', background_color: '#f6f7f2',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,mjs,css,json,woff2,png,webp}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/scripts\//],
      },
    }),
  ],
  resolve: { conditions: ['module', 'browser', 'development|production', 'onnxruntime-web-use-extern-wasm'] },
  worker: { format: 'es' },
})
