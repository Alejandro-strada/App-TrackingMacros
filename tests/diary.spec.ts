import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium, expect, test } from '@playwright/test'

test('logs, edits, exports, restores and removes a meal', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrar manualmente' }).last().click()
  const search = page.getByRole('searchbox', { name: 'Buscar alimentos' })
  await search.fill('platano')
  await page.getByRole('button', { name: /Plátano Crudo/ }).click()
  await expect(page.getByRole('button', { name: 'Guardar comida' })).toBeDisabled()
  await page.getByRole('spinbutton', { name: /Plátano · Peso/ }).fill('125')
  await page.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Comida guardada.' })).toBeVisible()
  await expect(page.locator('.daily-values strong')).toHaveText('111')
  await page.reload()
  await expect(page.locator('.daily-values strong')).toHaveText('111')
  await page.getByRole('link', { name: 'Historial' }).click()
  await expect(page.getByRole('heading', { name: 'Historial' })).toBeVisible()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await page.getByRole('spinbutton', { name: /Plátano · Peso/ }).fill('200')
  await page.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(page.locator('.meal-kcal')).toHaveText('178 kcal')
  await page.getByRole('link', { name: 'Ajustes' }).click()
  const jsonPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Respaldar JSON' }).click()
  const json = await jsonPromise
  const backup = await readFile((await json.path())!, 'utf-8')
  expect(JSON.parse(backup).meals[0].items[0].grams).toBe(200)
  const csvPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar CSV' }).click()
  const csv = await csvPromise
  expect(await readFile((await csv.path())!, 'utf-8')).toContain('"173944","Bananas, raw","Plátano","200","178"')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Eliminar todas las comidas' }).click()
  await expect(page.getByText('Historial eliminado.')).toBeVisible()
  await page.getByLabel('Restaurar JSON').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
  await expect(page.getByText('Comidas restauradas · 1')).toBeVisible()
  await page.getByRole('link', { name: 'Historial' }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(page.getByText('Tu registro está vacío')).toBeVisible()
})

test('switches language and theme and preserves them offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Overview' }).click()
  await page.getByRole('button', { name: 'Log manually' }).last().click()
  await page.getByRole('searchbox', { name: 'Find foods' }).fill('banana')
  await page.getByRole('button', { name: /Bananas, raw Raw/ }).click()
  await page.getByRole('spinbutton', { name: /Bananas, raw · Weight/ }).fill('100')
  await page.getByRole('button', { name: 'Save meal' }).click()
  await expect(page.locator('.daily-values strong')).toHaveText('89')
})

test('renders without horizontal overflow and passes automated accessibility checks', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  for (const name of ['Resumen', 'Escáner', 'Historial', 'Ajustes']) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.locator('h1')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    const analysis = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(analysis.violations.map(({ id, nodes }) => ({ id, selector: nodes.map(node => node.target) }))).toEqual([])
  }
  expect(errors).toEqual([])
})

test('advertises an installable manifest for Chromium', async ({ baseURL }, info) => {
  test.skip(info.project.name !== 'desktop', 'Check Chromium installation in a non-incognito profile')
  const profile = await chromium.launchPersistentContext(info.outputPath('chrome-profile'), { channel: 'chrome' })
  try {
    const page = profile.pages()[0]
    await page.goto(baseURL!)
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
    const cdp = await profile.newCDPSession(page)
    const manifest = await cdp.send('Page.getAppManifest')
    expect(manifest.errors).toEqual([])
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
    expect(installabilityErrors).toEqual([])
  } finally {
    await profile.close()
  }
})

test('validates local photos and supports the example preview', async ({ page }) => {
  await page.goto('/#scanner')
  await page.getByLabel('Elegir foto').setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<html>') })
  await expect(page.getByRole('alert')).toContainText('No pude abrir')
  await page.getByRole('button', { name: 'Probar foto de ejemplo' }).click()
  await expect(page.getByRole('img', { name: 'Foto seleccionada' })).toBeVisible()
  await page.getByRole('button', { name: 'Quitar foto' }).click()
  await expect(page.getByRole('img', { name: 'Foto seleccionada' })).toHaveCount(0)
})

test('runs real local worker inference, reuses offline model cache and registers one suggestion', async ({ page, context }, info) => {
  test.skip(process.env.MACROLENS_REAL_AI !== '1' || info.project.name !== 'desktop', 'Exercise large public model assets only on demand')
  test.setTimeout(330_000)
  const failures: string[] = []
  const network = new Set<string>()
  page.on('worker', worker => console.log('worker', worker.url()))
  page.on('console', entry => { if (entry.type() === 'error') console.log('browser error', entry.text().slice(0, 700)) })
  context.on('request', request => {
    const url = new URL(request.url())
    if (url.hostname !== '127.0.0.1' && url.protocol === 'https:') {
      network.add(url.hostname)
      if (!['GET', 'HEAD'].includes(request.method()) || request.postData()) failures.push(request.method() + ' ' + url.hostname)
    }
  })
  await page.goto('/#scanner')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await page.getByLabel('Elegir foto').setInputFiles('tests/fixtures/banana.jpg')
  await expect(page.getByRole('img', { name: 'Foto seleccionada' })).toBeVisible()
  const start = Date.now()
  await page.getByRole('button', { name: 'Identificar alimentos' }).click()
  await expect(page.getByRole('heading', { name: 'Sugerencias de la foto' })).toBeVisible({ timeout: 245_000 })
  console.log('worker result ms:', Date.now() - start, 'backend:', await page.locator('[data-backend]').getAttribute('data-backend'), 'static asset hosts:', [...network])
  await expect(page.getByRole('button', { name: 'Plátano · Crudo' })).toBeVisible()
  const cacheCount = await page.evaluate(async () => (await (await caches.open('macrolens-model-v1')).keys()).length)
  console.log('cached inference resources:', cacheCount)
  expect(cacheCount).toBeGreaterThan(3)
  await context.setOffline(true)
  const cachedStart = Date.now()
  await page.getByRole('button', { name: 'Identificar alimentos' }).click()
  const suggestion = page.getByRole('button', { name: 'Plátano · Crudo' })
  await expect(suggestion.or(page.getByRole('alert'))).toBeVisible({ timeout: 60_000 })
  await expect(suggestion).toBeVisible()
  console.log('offline worker result ms:', Date.now() - cachedStart)
  await page.getByRole('button', { name: 'Plátano · Crudo' }).click()
  await page.getByRole('spinbutton', { name: /Plátano · Peso/ }).fill('120')
  await page.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(page.locator('.daily-values strong')).toHaveText('107')
  expect(failures).toEqual([])
})

test('requires each photo portion and keeps the optional picture with the meal', async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class extends EventTarget {
      onmessage?: (event: MessageEvent) => void
      postMessage() {
        this.onmessage?.(new MessageEvent('message', { data: {
          status: 'result', backend: 'wasm', labels: ['lettuce', 'carrots', 'chicken', 'other greens'],
        } }))
      }
      terminate() {}
    } as unknown as typeof Worker
  })
  await page.goto('/#scanner')
  await page.getByLabel('Elegir foto').setInputFiles('tests/fixtures/banana.jpg')
  await page.getByRole('button', { name: 'Identificar alimentos' }).click()
  const panel = page.locator('.scan-results')
  const grams = panel.getByRole('spinbutton')
  await expect(grams).toHaveCount(3)
  expect(await panel.locator('.preparations').evaluateAll(rows =>
    rows.every(row => row.scrollWidth <= row.clientWidth + 1))).toBe(true)
  const save = panel.getByRole('button', { name: 'Guardar comida' })
  await grams.first().fill('45')
  await panel.getByLabel(/Zanahoria · Peso/).fill('50')
  await expect(save).toBeDisabled()
  await grams.last().fill('0')
  await expect(save).toBeDisabled()
  await grams.last().fill('110')
  await expect(save).toBeEnabled()
  const photo = page.getByRole('checkbox', { name: /Guardar foto/ })
  await expect(photo).not.toBeChecked()
  await photo.check()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await save.click()
  await expect(page.locator('.meal-detail')).toContainText('Zanahoria')
  await page.reload()
  await expect(page.locator('img.meal-icon')).toHaveJSProperty('naturalWidth', 640)
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(photo).toBeChecked()
  await expect(page.getByLabel(/Zanahoria · Peso/)).toHaveValue('50')
  await photo.uncheck()
  await page.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(page.locator('span.meal-icon')).toBeVisible()
})

test('keeps unfinished portions, prevents accidental submission and marks logged days', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.trend-panel .empty-state')).toBeVisible()
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(entry =>
    entry.name.includes('/TrendChart-') && (entry as PerformanceResourceTiming).initiatorType === 'script'))).toBe(false)
  await page.getByRole('button', { name: 'Registrar manualmente' }).first().click()
  const search = page.getByRole('searchbox')
  await search.fill('platano')
  await page.getByRole('button', { name: /Plátano Crudo/ }).click()
  const portion = page.getByRole('spinbutton')
  await portion.fill('10001')
  await expect(portion).toHaveAttribute('aria-invalid', 'true')
  await portion.fill('120')
  await search.press('Enter')
  await expect(portion).toHaveValue('120')
  page.once('dialog', dialog => dialog.dismiss())
  await page.getByRole('link', { name: 'Historial' }).click()
  await expect(portion).toHaveValue('120')
  await page.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(page.locator('.daily-values strong')).toHaveText('107')
  await page.getByRole('link', { name: 'Historial' }).click()
  const logged = page.locator('.calendar-days .has-meal')
  await expect(logged).toHaveCount(1)
  await page.locator('.calendar-days button:not(.has-meal)').first().click()
  await expect(page.getByRole('button', { name: 'Día', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(logged).toHaveCount(1)
  await logged.click()
  await expect(page.locator('.chart-wrap svg').first()).toBeVisible()
  await expect(page.locator('.meal-kcal')).toHaveText('107 kcal')
})

test('keeps dashboard labels readable at narrow widths and in dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#settings')
  await page.getByRole('button', { name: 'Oscuro' }).click()
  await page.getByRole('link', { name: 'Resumen' }).click()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.compact')).toBeVisible()
  expect(await page.locator('.compact dt').evaluateAll(labels => labels.every(label => label.scrollWidth <= label.clientWidth + 1))).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(audit.violations.map(v => v.id)).toEqual([])
  await page.getByLabel('Fecha', { exact: true }).fill('1900-01-01')
  await expect(page.getByRole('button', { name: 'Día anterior' })).toBeDisabled()
})

test('aligns calendar dates with weekdays and keeps keyboard focus visible', async ({ page, browserName }) => {
  await page.goto('/#history')
  await page.getByLabel('Fecha', { exact: true }).fill('2026-12-01')
  const days = page.locator('.calendar-days button')
  await expect(days.first()).toHaveAttribute('aria-pressed', 'true')
  const positions = await days.evaluateAll(nodes => nodes.map(node => {
    const { x, y } = node.getBoundingClientRect()
    return [x, y]
  }))
  expect(positions[1][0]).toBeGreaterThan(positions[0][0])
  expect(positions[6][1]).toBeGreaterThan(positions[5][1])
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
  // macOS WebKit uses Option+Tab to include buttons in sequential navigation.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(page.getByRole('button', { name: 'Español' })).toBeFocused()
  await page.getByRole('button', { name: 'Oscuro' }).click()
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(audit.violations.map(v => v.id)).toEqual([])
})

test.describe('product lookup', () => {
  // A controlling service worker can bypass Playwright interception in WebKit.
  test.use({ serviceWorkers: 'block' })

  test('decodes an EAN photo, confirms product lookup and reuses the meal offline', async ({ page, context }) => {
    let requests = 0
    await page.route('https://world.openfoodfacts.org/api/**', route => {
      requests++
      expect(route.request().url()).toContain('/3017620422003.json')
      expect(route.request().method()).toBe('GET')
      return route.fulfill({ json: { status: 1, code: '3017620422003', product: {
        product_name: 'Nutella', nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, fat_100g: 30.9, carbohydrates_100g: 57.5 },
      } } })
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'Escanear código de barras' }).click()
    const dialog = page.getByRole('dialog')
    const find = dialog.getByRole('button', { name: 'Buscar producto' })
    await dialog.getByRole('textbox').fill('3017620422004')
    await expect(find).toBeDisabled()
    await dialog.getByLabel('Elegir foto del código').setInputFiles('tests/fixtures/ean13.png')
    await expect(dialog.getByRole('textbox')).toHaveValue('3017620422003')
    expect(requests).toBe(0)
    await find.click()
    await expect(dialog.getByText('Nutella')).toBeVisible()
    expect(requests).toBe(1)
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(audit.violations.map(v => v.id)).toEqual([])
    await dialog.getByText('Agregar a la comida').click()
    await page.getByRole('spinbutton').fill('20')
    await page.getByText('Guardar comida').click()
    await expect(page.locator('.daily-values strong')).toHaveText('108')
    await context.setOffline(true)
    await page.getByText('Registrar manualmente').first().click()
    await page.getByText('Recientes').click()
    await page.getByRole('button', { name: /Nutella/ }).click()
    await expect(page.getByRole('link', { name: 'Open Food Facts' })).toHaveAttribute('href', /3017620422003$/)
    await page.getByRole('spinbutton').fill('10')
    await page.getByText('Guardar comida').click()
    await expect(page.locator('.daily-values strong')).toHaveText('162')
  })
})

test('quick food grid supports keyboard and explicit portions', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Registrar manualmente').first().click()
  await expect(page.locator('.quick-grid button')).toHaveCount(12)
  await page.getByRole('button', { name: /Plátano/ }).press('Enter')
  await expect(page.getByRole('spinbutton')).toBeFocused()
  await expect(page.getByText('Guardar comida')).toBeDisabled()
  await page.getByRole('spinbutton').fill('120')
  await page.getByText('Guardar comida').click()
  await expect(page.locator('.daily-values strong')).toHaveText('107')
})
