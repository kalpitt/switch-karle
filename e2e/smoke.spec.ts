/// <reference lib="dom" />
// Every page in the sitemap, in both languages: it loads, hydrates without a
// page error or a console error (CSP violations are console errors), names
// itself with an <h1>, and does not scroll sideways on a phone.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const sitemap = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname)

test('the sitemap lists both languages', () => {
  expect(routes).toContain('/')
  expect(routes).toContain('/hi/')
  expect(routes.length).toBeGreaterThan(20)
  // What to say is the one page; its situations are picked inside it (2026-11-07).
  expect(routes).toContain('/what-to-say/')
  // The plan's own page and the five step pages (rebuild, 2026-11-16), and the
  // openings guide (2026-12-11), in both languages.
  for (const path of ['/resign-date/', '/start/leaving/', '/start/applying/', '/start/offer/', '/start/notice/', '/start/joining/', '/start/laid-off/', '/where-to-find-openings/']) {
    expect(routes).toContain(path)
    expect(routes).toContain(`/hi${path}`)
  }
  for (const gone of ['/expected-ctc/', '/buyout-ask/', '/manager-script/', '/hi/decline-accepted/']) {
    expect(routes).not.toContain(gone)
  }
})

for (const route of routes) {
  test(`renders ${route}`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console.error: ${m.text()}`)
    })

    const response = await page.goto(route)
    expect(response?.status(), 'HTTP status').toBe(200)
    // Hydrated: Astro drops the `ssr` attribute once an island is live.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).not.toBeEmpty()

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, 'horizontal scroll in px').toBeLessThanOrEqual(1)
    expect(problems).toEqual([])
  })
}

// The same pages opened 100 days after the build. A first render that reads
// today's date must use the build day (src/lib/useToday.ts), or the browser
// renders different text from the HTML and React throws #418. The daily
// production smoke test failed this way on every day but deploy day.
for (const route of routes) {
  test(`hydrates cleanly on a later day: ${route}`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console.error: ${m.text()}`)
    })
    await page.clock.setFixedTime(new Date(Date.now() + 100 * 86_400_000))
    await page.goto(route)
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
    expect(problems).toEqual([])
  })
}
