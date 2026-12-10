// Draws the home-screen icons (SM-17) from the favicon's design, as PNGs in
// public/icons/. Run again only if the favicon changes:
//   node scripts/make-icons.mjs
// Uses Playwright's Chromium (already installed for the e2e tests) to turn
// SVG into PNG, so no image tool is needed.
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const ORANGE = '#d4561c' // the favicon's square
const mark = (scale) => {
  // The favicon's ball (circle and cross) on a 32x32 grid, shrunk around the centre by `scale`.
  const t = `translate(16 16) scale(${scale}) translate(-16 -16)`
  return `<g transform="${t}"><circle cx="16" cy="16" r="9" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M16 7v18M7 16h18" stroke="#fff" stroke-width="2"/></g>`
}
// "any": the favicon itself, rounded corners on a clear background.
const any = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${ORANGE}"/>${mark(1)}</svg>`
// "maskable": the phone cuts its own shape (circle, squircle), so the colour
// fills every corner and the ball stays inside the middle 80% (the safe zone).
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${ORANGE}"/>${mark(0.75)}</svg>`

const icons = [
  ['icon-192.png', 192, any],
  ['icon-512.png', 512, any],
  ['icon-maskable-512.png', 512, maskable],
]

mkdirSync('public/icons', { recursive: true })
const browser = await chromium.launch()
try {
  for (const [file, size, svg] of icons) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
    await page.screenshot({ path: `public/icons/${file}`, omitBackground: true })
    await page.close()
    console.log(`public/icons/${file} (${size}x${size})`)
  }
} finally {
  await browser.close()
}
