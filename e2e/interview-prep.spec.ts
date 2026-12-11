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

for (const lang of ['en', 'hi'] as const) {
  const path = lang === 'hi' ? '/hi/interview-prep/' : '/interview-prep/'
  test(`${path} renders in ${lang === 'hi' ? 'Hindi' : 'English'}, empty, with four prompts and the list`, async ({ page }) => {
    const errors = trackErrors(page)
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('h1')).toHaveText(lang === 'hi' ? 'Interview की तैयारी करें' : 'Prepare for an interview')
    // PRODUCT rule 1: the fields start empty, never on a sample.
    for (const field of await page.locator('[data-tool="interview-prep"] input').all()) await expect(field).toHaveValue('')
    await expect(page.locator('[data-interview-prompts] h3')).toHaveCount(4)
    await expect(page.locator('[data-before-call] li')).toHaveCount(5)
    await expect(page.locator('[data-expected-ctc]')).toHaveAttribute('href', lang === 'hi' ? '/hi/what-to-say/#expected-ctc' : '/what-to-say/#expected-ctc')
    expect(errors).toEqual([])
  })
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

test('a tracker card id in the link fills company and role from this device, and changes nothing stored', async ({ page }) => {
  const errors = trackErrors(page)
  const id = '3f2b8c1e-9d4a-4b6f-a1c2-7e5d9f0b1a2c'
  const board = [
    { id, company: 'Acme Corp', role: 'Data Analyst', stage: 'interviewing', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  ]
  await page.addInitScript((value) => {
    if (!localStorage.getItem('switchkarle.tracker.v1')) localStorage.setItem('switchkarle.tracker.v1', value)
  }, JSON.stringify(board))
  await page.goto(`/interview-prep/?card=${id}`)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)

  await expect(page.getByLabel('Company')).toHaveValue('Acme Corp')
  await expect(page.getByLabel('Role')).toHaveValue('Data Analyst')
  await expect(page.locator('[data-from-card]')).toContainText('Acme Corp')
  await expect(page.locator('[data-interview-prompts] pre').first()).toContainText('Acme Corp', { useInnerText: false })
  expect(await page.evaluate(() => localStorage.getItem('switchkarle.tracker.v1'))).toBe(JSON.stringify(board))

  // An id that is not on this board fills nothing.
  await page.goto('/interview-prep/?card=not-on-this-board')
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByLabel('Company')).toHaveValue('')
  await expect(page.locator('[data-from-card]')).toHaveCount(0)
  expect(errors).toEqual([])
})
