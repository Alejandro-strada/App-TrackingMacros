import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome', headless: process.env.HEADED !== '1', args: ['--enable-unsafe-webgpu'] })
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  page.on('pageerror', error => console.error(error))
  page.on('requestfailed', request => console.error(request.failure()?.errorText, new URL(request.url()).hostname))
  await page.goto('http://127.0.0.1:4174/scripts/probe.html' + (process.argv[2] ? '?device=' + process.argv[2] : ''))
  for (const fixture of process.argv.slice(3).length ? process.argv.slice(3) : ['tests/fixtures/banana.jpg', 'tests/fixtures/banana.jpg']) {
    await page.locator('input').setInputFiles(fixture)
    await page.getByRole('button', { name: 'Run probe' }).click()
    await page.waitForFunction(() => /^(RESULT|ERROR)/.test(document.querySelector('pre').textContent), null, { timeout: 240000 })
    const outcome = await page.locator('pre').textContent()
    console.log(outcome)
    if (outcome.startsWith('ERROR')) process.exitCode = 1
  }
} finally {
  await browser.close()
}
