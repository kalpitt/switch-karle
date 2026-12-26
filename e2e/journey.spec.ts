/// <reference lib="dom" />
// One thread through the switch: the home plan's dates reach the tools, and
// every result points at one next tool, in English and in Hindi.
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-31T09:00:00+05:30') })
})

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

/** What the home plan saves once the questions are answered and a date is picked. */
async function seedPlan(page: Page, extra: Record<string, unknown> = {}) {
  await page.addInitScript((more) => {
    localStorage.setItem('switchkarle.current-job.v1', JSON.stringify({ joinDate: '2022-01-12', noticePeriodDays: 60 }))
    localStorage.setItem('switchkarle.plan.v1', JSON.stringify({ resignDate: '2027-06-01' }))
    for (const [key, value] of Object.entries(more)) localStorage.setItem(key, JSON.stringify(value))
  }, extra)
}

test('gratuity opens on the plan’s join date and last working day, and says so', async ({ page }) => {
  await seedPlan(page)
  await open(page, '/gratuity/')
  await expect(page.getByLabel('Join date', { exact: true })).toHaveValue('2022-01-12')
  // 1 June 2027 + 60 days, the resignation day left out.
  await expect(page.getByLabel('Last working day', { exact: true })).toHaveValue('2027-07-31')
  await expect(page.locator('[data-plan-dates]')).toContainText('From your plan: join date 12 January 2022')
  await expect(page.locator('[data-plan-dates]')).toContainText('last working day 31 July 2027')
  // How the notice is counted is a convention, and the receipt keeps saying so once there is an answer.
  await page.getByLabel('Monthly basic + DA', { exact: true }).fill('80000')
  await expect(page.locator('[data-receipt]')).toContainText('Convention, not law: Last working day')

  // Changing a date in the tool makes it the person's own: the line stops claiming it.
  await page.getByLabel('Last working day', { exact: true }).fill('2027-09-15')
  await expect(page.locator('[data-plan-dates]')).not.toContainText('last working day')
})
