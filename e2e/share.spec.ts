/// <reference lib="dom" />
// "Send this to a friend" and the per-page preview cards (2026-11-28). The
// links carry the page's live address and a fixed message, never anything the
// visitor typed.
import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

const block = (page: Page) => page.locator('aside[data-share]')

// Chromium on Linux has no phone share sheet but on a Mac it does: remove it so
// every machine sees the same buttons. The share-sheet test adds its own after
// this one (init scripts run in the order they are added).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  })
})

test('a tool page offers WhatsApp, LinkedIn and Copy link with only the page address', async ({ page }) => {
  await open(page, '/gratuity/')
  await expect(block(page)).toBeVisible()
  await expect(block(page)).toContainText('Know someone who is also switching?')
  // Type numbers into the tool first: none of them may reach a link.
  const fields = page.locator('main input[inputmode="numeric"], main input[type="number"], main input[type="text"]')
  for (let i = 0; i < Math.min(await fields.count(), 3); i++) await fields.nth(i).fill(String(4321987 + i))
  const wa = block(page).locator('a[data-share-whatsapp]')
  await wa.focus()
  const href = (await wa.getAttribute('href'))!
  expect(decodeURIComponent(href)).toBe(
    'https://wa.me/?text=This might be useful. It’s free and needs no login: Gratuity calculator https://switchkarle.fyi/gratuity/',
  )
  await expect(wa).toHaveAttribute('target', '_blank')
  await expect(wa).toHaveAttribute('rel', 'noopener noreferrer')
  const li = block(page).locator('a[data-share-linkedin]')
  await expect(li).toHaveAttribute('href', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://switchkarle.fyi/gratuity/')}`)
  for (const a of await block(page).locator('a').all()) expect(await a.getAttribute('href')).not.toMatch(/432198/)
})

test('Copy link copies the page address only', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, '/start/offer/')
  await block(page).getByRole('button', { name: 'Copy link' }).click()
  await expect(block(page).getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://switchkarle.fyi/start/offer/')
  await expect(page.locator('textarea')).toHaveCount(0)
})

test('What to say shares the situation that is picked now', async ({ page }) => {
  await open(page, '/what-to-say/')
  await page.getByRole('link', { name: /^Expected CTC reply/ }).click()
  await expect(page).toHaveURL(/#expected-ctc$/)
  const wa = block(page).locator('a[data-share-whatsapp]')
  await wa.focus()
  const text = decodeURIComponent((await wa.getAttribute('href'))!)
  expect(text).toContain('Expected CTC reply https://switchkarle.fyi/what-to-say/#expected-ctc')
})

test('home, a step page, the plan and Hindi pages show it; info pages do not', async ({ page }) => {
  for (const path of ['/', '/start/laid-off/', '/resign-date/', '/hi/gratuity/']) {
    await open(page, path)
    await expect(block(page), path).toBeVisible()
  }
  // A Hindi page shares the Hindi address.
  await expect(block(page).locator('a[data-share-linkedin]')).toHaveAttribute('href', /switchkarle\.fyi%2Fhi%2Fgratuity%2F$/)
  for (const path of ['/about/', '/privacy/', '/tools/']) {
    await open(page, path)
    await expect(block(page), path).toHaveCount(0)
  }
})

test('the block fits a 320px phone, with 44px buttons', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await open(page, '/decoder/')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  for (const el of await block(page).locator('a, button').all()) {
    const box = (await el.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
  }
})

test('each page names its own preview card', async ({ page }) => {
  const cases: Array<[string, RegExp]> = [
    ['/', /\/og\/p\/home\.png\?v=[0-9a-f]{8}$/],
    ['/gratuity/', /\/og\/p\/gratuity\.png\?v=/],
    ['/start/notice/', /\/og\/p\/start-notice\.png\?v=/],
    ['/about/', /\/og\/default\.png\?v=/],
  ]
  for (const [path, re] of cases) {
    await page.goto(path)
    const src = (await page.locator('meta[property="og:image"]').getAttribute('content'))!
    expect(src, path).toMatch(re)
    const res = await page.request.get(new URL(src).pathname)
    expect(res.status(), src).toBe(200)
    expect(res.headers()['content-type']).toContain('image/png')
  }
})

test('where the phone has a share sheet, More opens it with the message and address, and LinkedIn steps aside', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shared: unknown[] }
    w.__shared = []
    Object.defineProperty(navigator, 'share', {
      value: async (data: unknown) => {
        w.__shared.push(data)
      },
      configurable: true,
    })
  })
  await open(page, '/gratuity/')
  await expect(block(page).getByRole('button', { name: 'More' })).toBeVisible()
  await expect(block(page).locator('a[data-share-linkedin]')).toHaveCount(0)
  await block(page).getByRole('button', { name: 'More' }).click()
  const shared = await page.evaluate(() => (window as unknown as { __shared: Array<{ text: string; url: string }> }).__shared)
  expect(shared).toHaveLength(1)
  expect(shared[0]!.url).toBe('https://switchkarle.fyi/gratuity/')
  expect(shared[0]!.text).toBe('This might be useful. It’s free and needs no login: Gratuity calculator')
})

// Hindi twins preview in Hindi (2026-12-16): their own card, served as a PNG.
test('a Hindi page shares its own Hindi preview card', async ({ page }) => {
  await page.goto('/hi/gratuity/')
  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(image).toMatch(/\/og\/hi\/gratuity\.png\?v=[0-9a-f]{8}$/)
  const res = await page.request.get(new URL(image!).pathname)
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('image/png')
  // The Hindi page's own tool name, whatever it is translated to.
  const h1 = (await page.locator('h1').textContent())!.trim()
  expect(await page.locator('meta[property="og:image:alt"]').getAttribute('content')).toContain(h1)
  await page.goto('/hi/about/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/default-hi\.png$/)
})
