/// <reference lib="dom" />
// The "This week" screen (2026-12-11): the list shows before anything is
// saved, Start saves one key, ticks survive a reload and clear on Monday, the
// erase control removes it, the calendar file repeats weekly, and the
// installed app opens on it once it holds data.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const KEY = 'switchkarle.this-week.v1'
// Friday 11 Dec 2026, IST. Its week began Monday 7 Dec.
const FRIDAY = new Date('2026-12-11T10:00:00+05:30')
const NEXT_MONDAY = new Date('2026-12-14T09:00:00+05:30')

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
const savedKeys = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('switchkarle.')))

function watchErrors(page: Page): string[] {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console.error: ${m.text()}`)
  })
  return problems
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FRIDAY)
})

test('English: the five actions show, labelled, before Start, and nothing is saved', async ({ page }) => {
  const problems = watchErrors(page)
  await openWeek(page)
  await expect(page.locator('h1')).toHaveText('This week: your five steps')
  await expect(page.getByRole('heading', { name: 'What you do each week' })).toBeVisible()
  await expect(page.locator('[data-action]')).toHaveCount(5)
  await expect(page.locator('[data-action]').first()).toContainText('Apply to three roles you would say yes to')
  // A preview, not a result: no tick boxes, no week count, no done count.
  await expect(page.locator('[data-weekly-actions] input[type="checkbox"]')).toHaveCount(0)
  await expect(page.locator('[data-week-status]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Start week 1' })).toBeVisible()
  // Every action links to the tool that does it.
  await expect(page.locator('[data-action="apply"] a')).toHaveAttribute('href', '/where-to-find-openings/')
  await expect(page.locator('[data-action="follow-up"] a')).toHaveAttribute('href', '/what-to-say/#recruiter-followup')
  await expect(page.locator('[data-action="profile"] a')).toHaveAttribute('href', '/fix-my-profile/')
  await expect(page.locator('[data-action="interview"] a')).toHaveAttribute('href', '/interview-prep/')
  await expect(page.locator('[data-action="referral"] a')).toHaveAttribute('href', '/referral-finder/')
  expect(await savedKeys(page)).toEqual([])
  expect(problems).toEqual([])
})

test('shows neither the tax-rules footer line nor the legal-guidance line, in English and Hindi', async ({ page }) => {
  const lines = [
    ['/this-week/', 'estimates, not tax or legal advice', 'General guidance, not legal advice'],
    ['/hi/this-week/', 'tax या कानूनी सलाह नहीं', 'कानूनी सलाह नहीं। आपका अपना'],
  ]
  for (const [path, rules, guide] of lines) {
    await openWeek(page, path)
    const body = page.locator('body')
    await expect(body).not.toContainText(rules)
    await expect(body).not.toContainText(guide)
    // The footer itself still renders; only the tax-rules lines are gone.
    await expect(page.locator('footer').last().getByRole('link', { name: /^(About|परिचय)$/ })).toBeVisible()
  }
})

test('Hindi: the same screen in Hindi, links to the Hindi twins', async ({ page }) => {
  await openWeek(page, '/hi/this-week/')
  await expect(page.locator('h1')).toHaveText('इस हफ़्ते: आपके पाँच क़दम')
  await expect(page.locator('[data-action]')).toHaveCount(5)
  await expect(page.getByRole('button', { name: 'Week 1 शुरू करें' })).toBeVisible()
  await expect(page.locator('[data-action="apply"] a')).toHaveAttribute('href', '/hi/where-to-find-openings/')
  await page.getByRole('button', { name: 'Week 1 शुरू करें' }).click()
  await expect(page.getByRole('heading', { name: 'आपकी job search का हफ़्ता 1' })).toBeVisible()
  await expect(page.getByText('इस हफ़्ते 5 में से 0 काम हो गए')).toBeVisible()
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

test('a new week: on Monday the ticks are clear and it is week 2', async ({ page }) => {
  await openWeek(page)
  await page.getByRole('button', { name: 'Start week 1' }).click()
  await page.getByRole('checkbox', { name: /Apply to three roles/ }).check()
  await expect(page.getByText('1 of 5 done this week')).toBeVisible()

  await page.clock.setFixedTime(NEXT_MONDAY)
  await page.reload()
  await openWeek(page)
  await expect(page.getByRole('heading', { name: 'Week 2 of your search' })).toBeVisible()
  await expect(page.getByText('0 of 5 done this week')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Apply to three roles/ })).not.toBeChecked()
})

test('the erase control clears it, and the screen goes back to Start', async ({ page }) => {
  await openWeek(page)
  await page.getByRole('button', { name: 'Start week 1' }).click()
  await page.getByRole('checkbox', { name: /Apply to three roles/ }).check()
  expect(await saved(page)).not.toBeNull()

  await page.getByRole('button', { name: 'Erase saved data' }).click()
  await page.getByRole('button', { name: 'Erase everything' }).click()
  await expect(page.getByText(/^Erased\./)).toBeVisible()
  expect(await saved(page)).toBeNull()

  await page.reload()
  await openWeek(page)
  await expect(page.getByRole('button', { name: 'Start week 1' })).toBeVisible()
  await expect(page.locator('[data-week-status]')).toHaveCount(0)
  expect(await saved(page)).toBeNull()
})

test('the calendar file repeats every Monday, twelve times, and links back here', async ({ page }) => {
  await openWeek(page)
  await page.getByRole('button', { name: 'Start week 1' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download the calendar file' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('this-week.ics')
  const ics = readFileSync(await download.path(), 'utf8')
  expect(ics).toContain('DTSTART;VALUE=DATE:20261214\r\n')
  expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=12\r\n')
  expect(ics).toContain('SUMMARY:Your five steps for this week\r\n')
  expect(ics).toContain('URL:https://switchkarle.fyi/this-week/\r\n')
  expect(ics).not.toContain('VALARM')
  await expect(page.getByText(/^Downloaded\./)).toBeVisible()
})

/**
 * The installed app. Playwright cannot install a PWA, so `display-mode:
 * standalone` is answered by a stand-in `matchMedia`; everything after that
 * (the inline script, its CSP hash, the redirect) is the real page.
 */
async function asInstalledApp(page: Page) {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window)
    window.matchMedia = (query: string) =>
      query.includes('display-mode: standalone')
        ? ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
        : real(query)
  })
}

async function seed(page: Page, values: Record<string, string>) {
  // Any page of the site, to reach its localStorage, then write the values.
  await page.goto('/robots.txt')
  await page.evaluate((v) => {
    for (const [k, value] of Object.entries(v)) localStorage.setItem(k, value)
  }, values)
}

const STARTED = JSON.stringify({ startedOn: '2026-12-11', week: '2026-12-07', ticks: {} })

test('installed app with a started week: opens on This week', async ({ page }) => {
  const problems = watchErrors(page)
  await asInstalledApp(page)
  await seed(page, { [KEY]: STARTED })
  await page.goto('/open/')
  await expect(page).toHaveURL(/\/this-week\/$/)
  await expect(page.getByRole('heading', { name: 'Week 1 of your search' })).toBeVisible()
  expect(problems).toEqual([])
})

test('installed app, Hindi chosen last: opens on the Hindi This week', async ({ page }) => {
  await asInstalledApp(page)
  await seed(page, { [KEY]: STARTED, 'switchkarle.lang.v1': 'hi' })
  await page.goto('/open/')
  await expect(page).toHaveURL(/\/hi\/this-week\/$/)
})

test('installed app with nothing saved: opens on the home page, as before', async ({ page }) => {
  const problems = watchErrors(page)
  await asInstalledApp(page)
  await page.goto('/open/')
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/$/)
  expect(await savedKeys(page)).toEqual([])
  expect(problems).toEqual([])
})

test('a browser tab, even with a started week: the open page goes home and the home page stays put', async ({ page }) => {
  await seed(page, { [KEY]: STARTED })
  await page.goto('/open/')
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/$/)
  await open(page, '/')
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/$/)
})

test('the manifest starts the app on the open page, which is not in the sitemap', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.start_url).toBe('./open/')
  expect(manifest.id).toBe('/')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).not.toContain('/open/')
  expect(sitemap).toContain('/this-week/')
  expect(sitemap).toContain('/hi/this-week/')
})

// Persona walk at 360px (2026-12-16): each action's link is a full-size tap
// target (44px), before Start and after.
test('each action link is at least 44px tall on a 360px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openWeek(page)
  const heights = () => page.locator('[data-action] a').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))
  expect(await heights()).toHaveLength(5)
  for (const h of await heights()) expect(h).toBeGreaterThanOrEqual(44)
  await page.getByRole('button', { name: 'Start week 1' }).click()
  await expect(page.locator('[data-week-status]')).toBeVisible()
  for (const h of await heights()) expect(h).toBeGreaterThanOrEqual(44)
})

// Follow-up dates (Kalpit, 2026-12-18): a follow-up set on a card on Monday
// shows on the next Monday's list, by company, linked to the script, until it
// is cleared. Nothing is set until the tap.
const TRACKER_KEY = 'switchkarle.tracker.v1'
const followUpOn = (page: Page) =>
  page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? '[]') as { followUpOn?: string }[])[0]?.followUpOn ?? null, TRACKER_KEY)

async function addApplied(page: Page, company: string) {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill(company)
  await page.getByLabel('Stage', { exact: true }).selectOption('applied')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
}

test('follow-up: set on Monday with one tap, it is on the next Monday list, and Done clears it', async ({ page }) => {
  const problems = watchErrors(page)
  await page.clock.setFixedTime(NEXT_MONDAY)
  await addApplied(page, 'Acme')
  const line = page.locator('[data-follow-up]')
  await expect(line).toHaveAttribute('data-follow-up', 'unset')
  await expect(line).toContainText('Heard nothing? Pick a day to follow up.')
  expect(await followUpOn(page)).toBeNull()
  await page.getByRole('button', { name: 'In 7 days (Mon, 21 Dec)' }).click()
  await expect(line).toHaveAttribute('data-follow-up', 'set')
  await expect(line).toContainText('Follow up on Mon, 21 Dec')
  await expect(line).toContainText('It shows on this card and on your This week list. No email or alert.')
  await expect(line.getByRole('link', { name: 'This week' })).toHaveAttribute('href', '/this-week/')
  expect(await followUpOn(page)).toBe('2026-12-21')

  // Due next week, so this week's list does not show it yet.
  await openWeek(page)
  await expect(page.locator('[data-follow-ups]')).toHaveCount(0)

  await page.clock.setFixedTime(new Date('2026-12-21T09:00:00+05:30'))
  await openWeek(page)
  const item = page.locator('[data-follow-up-item="Acme"]')
  await expect(item).toContainText('Follow up with Acme (due today)')
  await expect(item.getByRole('link', { name: 'What to write' })).toHaveAttribute('href', '/what-to-say/#recruiter-followup')

  await openWeek(page, '/hi/this-week/')
  await expect(page.locator('[data-follow-up-item="Acme"]')).toContainText('Acme से follow up करें (आज करना है)')
  await expect(page.locator('[data-follow-up-item="Acme"] a')).toHaveAttribute('href', '/hi/what-to-say/#recruiter-followup')

  await openWeek(page)
  await page.getByRole('button', { name: 'Done, Acme' }).click()
  await expect(page.locator('[data-follow-ups]')).toHaveCount(0)
  expect(await followUpOn(page)).toBeNull()
  expect(problems).toEqual([])
})

test('follow-up: overdue shows in red on the card, and it can be changed and cleared', async ({ page }) => {
  await page.clock.setFixedTime(NEXT_MONDAY)
  await addApplied(page, 'Zeta Labs')
  await page.getByRole('button', { name: /^In 7 days/ }).click()
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00+05:30'))
  await open(page, '/tracker/')
  const line = page.locator('[data-follow-up]')
  await expect(line).toHaveAttribute('data-follow-up', 'due')
  await expect(line).toContainText('Follow-up was due Mon, 21 Dec')
  await page.getByRole('button', { name: 'Change' }).click()
  await page.locator('[data-follow-up-date]').fill('2026-12-30')
  await expect(line).toContainText('Follow up on Wed, 30 Dec')
  expect(await followUpOn(page)).toBe('2026-12-30')
  await page.getByRole('button', { name: 'Clear, Zeta Labs' }).click()
  await expect(line).toHaveAttribute('data-follow-up', 'unset')
  expect(await followUpOn(page)).toBeNull()
})
