/// <reference lib="dom" />
// The "This week" screen (2026-12-11): the list shows before anything is
// saved, Start saves one key, ticks survive a reload and clear on Monday, the
// erase control removes it, the calendar file repeats weekly, and the
// installed app opens on it once it holds data.

import { expect, test, type Page } from '@playwright/test'

const KEY = 'switchkarle.this-week.v1'
// Friday 11 Dec 2026, IST. Its week began Monday 7 Dec.
const FRIDAY = new Date('2026-12-11T10:00:00+05:30')

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

/** Opens the screen and waits until it has read storage (the Start button or the week line shows). */
async function openWeek(page: Page, path = '/this-week/') {
  await open(page, path)
  await expect(page.locator('[data-start], [data-week-status]').first()).toBeVisible()
}

const saved = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY)

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FRIDAY)
})

test('Start, tick, reload: the ticks are still there', async ({ page }) => {
  await openWeek(page)
  await page.getByRole('button', { name: 'Start week 1' }).click()
  await expect(page.getByRole('heading', { name: 'Week 1 of your search' })).toBeVisible()
  await expect(page.getByText('0 of 5 done this week')).toBeVisible()
  expect(JSON.parse((await saved(page))!)).toEqual({ startedOn: '2026-12-11', week: '2026-12-07', ticks: {} })

  await page.getByRole('checkbox', { name: /Apply to three roles/ }).check()
  await page.getByRole('checkbox', { name: /Update one thing on your Naukri profile/ }).check()
  await expect(page.getByText('2 of 5 done this week')).toBeVisible()
  await expect(page.getByText('Ticks clear on Monday, 14 December 2026.')).toBeVisible()

  await page.reload()
  await openWeek(page)
  await expect(page.getByRole('checkbox', { name: /Apply to three roles/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: /Update one thing on your Naukri profile/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: /Ask one person for a referral/ })).not.toBeChecked()
  await expect(page.getByText('2 of 5 done this week')).toBeVisible()

  // Unticking is saved too.
  await page.getByRole('checkbox', { name: /Apply to three roles/ }).uncheck()
  await page.reload()
  await openWeek(page)
  await expect(page.getByRole('checkbox', { name: /Apply to three roles/ })).not.toBeChecked()
  await expect(page.getByText('1 of 5 done this week')).toBeVisible()
})
