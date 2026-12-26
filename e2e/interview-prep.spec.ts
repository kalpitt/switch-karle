/// <reference lib="dom" />
// Interview prep (Kalpit, 2026-12-11): prompts for the person's own AI and a
// short list for before the call. Opens empty, fills from a tracker card named
// only by its id, puts nothing typed in the URL, sends and saves nothing.
import { expect, test, type Page } from '@playwright/test'

function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return errors
}

test('typed company, role, round and job description go into the copied prompt, and nothing is sent or saved', async ({ page }) => {
  const errors = trackErrors(page)
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`)
  })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/interview-prep/')
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)

  await page.getByLabel('Company').fill('Acme Corp')
  await page.getByLabel('Role').fill('Data Analyst')
  await page.getByLabel('Which round is next?').selectOption('manager')
  await page.getByLabel(/Job description/).fill('Must know SQL and Power BI.')

  const stories = page.locator('[data-interview-prompts] > *').nth(1)
  await stories.getByRole('button', { name: 'Copy prompt' }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain('hiring manager round at Acme Corp for Data Analyst')
  expect(copied).toContain('<job_post>\nMust know SQL and Power BI.')
  expect(copied).toContain('Never invent an employer')

  expect(page.url()).not.toContain('Acme')
  expect(sent).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('switchkarle.')))).toEqual([])
  expect(errors).toEqual([])
})
