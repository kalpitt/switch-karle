// One worked example per money tool, typed the way a visitor types it: fields are found by the
// words on their labels, and the rupee figure on the page is checked against a sum done by hand.
// If a label starts asking for a different figure, or the sum changes, a test here fails.
//
// Rates used by the sums, FY 2026-27 (sources: src/data/sources.ts and the headers in src/engine):
// new regime 0-4L nil, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, above 30%;
// standard deduction 75,000; cess 4%; PF 12% of basic; Karnataka professional tax 2,500 a year.
// Salary split a tool assumes until told otherwise: basic 40% of fixed pay, employer PF inside CTC.
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-31T09:00:00+05:30') })
})

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

async function type(page: Page, fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) await page.getByLabel(label, { exact: true }).fill(value)
}

const hero = (page: Page) => page.locator('[data-result-hero]')

// 18L CTC, no bonus, Karnataka: basic 7,20,000; PF 86,400 each side; gross 17,13,600; taxable
// 16,38,600; tax (20,000 + 40,000 + 60,000 + 20% of 38,600) + 4% = 1,32,829.
// In hand (17,13,600 - 1,32,829 - 86,400 - 2,500) / 12 = 1,24,323.
// 20L the same way: gross 19,04,000; taxable 18,29,000; tax 1,72,432; in hand 1,36,089.
test('counter-offer: with nothing saved, no bonus is assumed', async ({ page }) => {
  await open(page, '/counter-offer/')
  await type(page, { 'Current CTC': '1500000', 'Counter they offered': '1800000', 'Outside offer': '2000000' })
  await expect(hero(page)).toContainText('In-hand each month: ₹1,36,089 from the outside offer, ₹1,24,323 from the counter.')
  await expect(hero(page)).toContainText('₹11,766/month')
})

// Delhi has no professional tax: 2,500 / 12 = 208 more a month.
test('city move: with nothing saved, no bonus is assumed', async ({ page }) => {
  await open(page, '/relocation/')
  await type(page, { 'Total CTC': '1800000' })
  await page.getByLabel('To state', { exact: true }).selectOption('DL')
  await expect(hero(page)).toContainText('+₹208/month')
  await expect(page.locator('main')).toContainText('₹1,24,323 → ₹1,24,531/month')
})
