import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  for (const [name, size, maskable] of [
    ['icon-192', 192, false], ['icon-512', 512, false],
    ['maskable-512', 512, true], ['apple-touch-icon', 180, true],
  ]) {
    const data = await page.evaluate(({ size, maskable }) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.scale(size / 100, size / 100)
      ctx.fillStyle = '#15392c'
      ctx.beginPath()
      ctx.roundRect(0, 0, 100, 100, maskable ? 0 : 22)
      ctx.fill()
      ctx.strokeStyle = '#b5e5c5'
      ctx.lineWidth = 4.6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      const corners = [
        [[28, 40], [28, 28], [40, 28]], [[60, 28], [72, 28], [72, 40]],
        [[72, 60], [72, 72], [60, 72]], [[40, 72], [28, 72], [28, 60]],
      ]
      for (const [start, bend, end] of corners) {
        ctx.moveTo(...start)
        ctx.lineTo(...bend)
        ctx.lineTo(...end)
      }
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(50, 49, 7.5, 12, Math.PI / 4, 0, 2 * Math.PI)
      ctx.fillStyle = '#b5e5c5'
      ctx.fill()
      return canvas.toDataURL('image/png').split(',')[1]
    }, { size, maskable })
    await writeFile('public/icons/' + name + '.png', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
