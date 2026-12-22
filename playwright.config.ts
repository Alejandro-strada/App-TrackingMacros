import { defineConfig, devices } from '@playwright/test'

const previewPort = Number(process.env.MACROLENS_PREVIEW_PORT ?? '4173')
const baseURL = 'http://127.0.0.1:' + previewPort
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  timeout: 45_000,
  workers: 2,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
    ...(process.env.MACROLENS_WEBKIT === '1' ? [{ name: 'webkit', use: { ...devices['iPhone 15'] } }] : []),
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port ' + previewPort + ' --strictPort',
    url: baseURL,
    reuseExistingServer: process.env.MACROLENS_REUSE_PREVIEW === '1',
  },
})
