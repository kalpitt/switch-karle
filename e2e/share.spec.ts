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

test('Copy link copies the page address only', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, '/start/offer/')
  await block(page).getByRole('button', { name: 'Copy link' }).click()
  await expect(block(page).getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://switchkarle.fyi/start/offer/')
  await expect(page.locator('textarea')).toHaveCount(0)
})
