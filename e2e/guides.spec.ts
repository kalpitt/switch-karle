/// <reference lib="dom" />
// "Common questions" under five pages (2026-12-16, src/data/guides.ts): the
// answers are in the served HTML, in the page's language, with FAQ JSON-LD
// built from the same strings, and every link stays in the page's language.
import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

const PAGES = [
  { path: '/notice-buyout/', id: 'notice-buyout', items: 6, title: 'Notice period buyout: common questions', links: { 5: '/what-to-say/#early-release', 6: '/what-to-say/#buyout-ask' } },
  { path: '/referral-finder/', id: 'referral-finder', items: 4, title: 'Asking for a referral: common questions', links: { 4: '/this-week/' } },
  { path: '/real-hike/', id: 'real-hike', items: 4, title: 'Salary hike when switching jobs: common questions', links: { 3: '/what-to-say/#expected-ctc', 4: '/variable-reality/' } },
  { path: '/start/leaving/', id: 'no-offer', items: 4, title: 'Resigning before you have an offer: common questions', links: { 2: '/resign-date/', 3: '/what-to-say/#notice-period-reply', 4: '/insurance-gap/' } },
  { path: '/start/laid-off/', id: 'laid-off', items: 5, title: 'After a layoff: common questions', links: { 1: '/fnf-checker/', 3: '/insurance-gap/', 4: '/what-to-say/#layoff-reason', 5: '/this-week/' } },
] as const

for (const p of PAGES) {
  for (const lang of ['en', 'hi'] as const) {
    const pre = lang === 'hi' ? '/hi' : ''
    test(`common questions on ${pre}${p.path}`, async ({ page }) => {
      const res = await page.request.get(`${pre}${p.path}`)
      const html = await res.text()
      // In the served page, before any script runs.
      expect(html).toContain(`data-guide="${p.id}"`)
      const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]!))
      const faq = ld.find((x) => x['@type'] === 'FAQPage')
      expect(faq.mainEntity).toHaveLength(p.items)
      expect(faq.inLanguage).toBe(lang === 'hi' ? 'hi-IN' : 'en-IN')

      await open(page, `${pre}${p.path}`)
      const guide = page.locator(`[data-guide="${p.id}"]`)
      await expect(guide.locator('h3')).toHaveCount(p.items)
      expect(await guide.locator('h3').allTextContents()).toEqual(faq.mainEntity.map((q: { name: string }) => q.name))
      if (lang === 'en') await expect(guide.getByRole('heading', { level: 2 })).toHaveText(p.title)
      for (const [n, href] of Object.entries(p.links)) {
        await expect(guide.locator(`[data-guide-item="${n}"] a[data-guide-link]`)).toHaveAttribute('href', `${pre}${href}`)
      }
    })
  }
}

test('legal answers name their primary document', async ({ page }) => {
  await open(page, '/notice-buyout/')
  await expect(page.locator('[data-guide-item="4"] [data-guide-source] a')).toHaveAttribute('href', 'https://cbic-gst.gov.in/pdf/cir-178-08-2022-cgst.pdf')
  await expect(page.locator('[data-guide-item="3"] [data-guide-source] a')).toHaveAttribute('href', 'https://indiankanoon.org/doc/53365697/')
  await open(page, '/start/laid-off/')
  await expect(page.locator('[data-guide-item="1"] [data-guide-source]')).toContainText('Industrial Relations Code, 2020 s.70')
})

test('the laid-off page has its own search title and description, in each language', async ({ page }) => {
  await open(page, '/start/laid-off/')
  await expect(page).toHaveTitle(/^Laid off in India: what you are owed and what to do next/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /how long your savings last/)
  await open(page, '/hi/start/laid-off/')
  await expect(page).toHaveTitle(/^India में layoff/)
})

test('a page without a guide shows none', async ({ page }) => {
  await open(page, '/gratuity/')
  await expect(page.locator('[data-guide]')).toHaveCount(0)
})
