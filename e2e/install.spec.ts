import { expect, test } from './test.js'

/**
 * SM-17: the web app manifest, so "Add to Home screen" on Android gives a
 * real app icon that opens full screen. Installing itself needs a real phone
 * (see the report); this checks everything the phone reads.
 */

/** A PNG's width and height, from its header. */
function pngSize(body: Buffer): string {
  expect(body.subarray(1, 4).toString('latin1')).toBe('PNG')
  return `${body.readUInt32BE(16)}x${body.readUInt32BE(20)}`
}

test('SM-17: the manifest and every icon it lists are served', { tag: '@live' }, async ({ page, request }) => {
  await page.goto('/')
  // The page points to the manifest and sets the bar colour to the page's background.
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest')
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim())
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', bg)

  const response = await request.get('/manifest.webmanifest')
  expect(response.status()).toBe(200)
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    name: 'StatMuse Builder',
    short_name: 'StatMuse',
    display: 'standalone',
    start_url: '/',
    background_color: bg,
    theme_color: bg,
  })
  const icons = manifest.icons as { src: string; sizes: string; type: string; purpose: string }[]
  expect(icons.map((icon) => `${icon.sizes} ${icon.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable'])
  for (const icon of icons) {
    const file = await request.get(icon.src)
    expect(file.status(), icon.src).toBe(200)
    expect(icon.type).toBe('image/png')
    expect(pngSize(await file.body()), icon.src).toBe(icon.sizes)
  }
})
