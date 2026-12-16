/// <reference lib="dom" />
// Batch 6 structure: the two-place nav, the all-tools page, and the one What to
// say page. Since 2026-11-07 the situations have no addresses of their own: a
// link picks one in the page through the hash, in English and in Hindi.
import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' })

test('the nav has home and all tools, and marks the page you are on', async ({ page }) => {
  await open(page, '/')
  await expect(nav(page).getByRole('link')).toHaveText(['Home', 'All tools'])
  await expect(nav(page).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  await nav(page).getByRole('link', { name: 'All tools' }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/tools\/$/)
  await expect(nav(page).getByRole('link', { name: 'All tools' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('button', { name: 'Search tools' })).toBeVisible()
})

test('the nav speaks Hindi on Hindi pages', async ({ page }) => {
  await open(page, '/hi/gratuity/')
  await expect(page.getByRole('navigation', { name: 'मुख्य' }).getByRole('link')).toHaveText(['होम', 'सारे tools'])
  await page.getByRole('navigation', { name: 'मुख्य' }).getByRole('link', { name: 'सारे tools' }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/hi\/tools\/$/)
})

test('the nav fits a 320px phone without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of ['/', '/hi/', '/hi/what-to-say/']) {
    await open(page, path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(1)
    for (const link of await nav(page).or(page.getByRole('navigation', { name: 'मुख्य' })).getByRole('link').all()) {
      expect((await link.boundingBox())!.height, path).toBeGreaterThanOrEqual(44)
    }
  }
})

test('/tools/ lists the five steps, each lead first, and What to say once per step it has a situation in', async ({ page }) => {
  await open(page, '/tools/')
  await expect(page.locator('h1')).toHaveText('All tools, by step')
  await expect(page.locator('main h2')).toHaveText(['Thinking of leaving', 'Applying or interviewing', 'I have an offer', 'Notice period and exit', 'Joining a new job'])
  await expect(page.locator('main')).not.toContainText('Stage 1')
  for (const id of ['leaving', 'applying', 'offer', 'notice', 'joining']) {
    await expect(page.locator(`section:has(h2#${id}) li`).first().locator('a')).toContainText('Start here')
  }
  await expect(page.locator('section:has(h2#leaving) a[data-entry="resign-date"]')).toHaveAttribute('href', '/resign-date/')
  const wts = page.locator('a[data-entry="what-to-say"]')
  await expect(wts).toHaveCount(3)
  await expect(wts.nth(0)).toHaveAttribute('href', '/what-to-say/#expected-ctc')
  await expect(wts.nth(0)).toContainText('What to say to recruiters and interviewers')
  await expect(wts.nth(1)).toHaveAttribute('href', '/what-to-say/#decline-accepted')
  await expect(wts.nth(1)).toContainText('What to say about an offer')
  await expect(wts.nth(2)).toHaveAttribute('href', '/what-to-say/#manager-script')
  await expect(wts.nth(2)).toContainText('What to say when you resign and leave')
  // The plain names (COPY-05), linking to the unchanged addresses.
  await expect(page.locator('a[data-entry="decoder"]')).toContainText('In-hand salary calculator')
  await expect(page.locator('a[data-entry="decoder"]')).toHaveAttribute('href', '/decoder/')
  await expect(page.locator('a[data-entry="tracker"]')).toHaveAttribute('href', '/tracker/')
  await expect(page.locator('a[data-entry="prompts"]')).toHaveAttribute('href', '/prompts/')
})

test('/tools/ jump links reach each step and fit a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await open(page, '/tools/')
  const jump = page.getByRole('navigation', { name: 'Jump to a step' })
  await expect(jump.getByRole('link')).toHaveText(['Leaving', 'Applying', 'Offer', 'Notice', 'Joining'])
  for (const link of await jump.getByRole('link').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
  await jump.getByRole('link', { name: 'Joining' }).click()
  await expect(page).toHaveURL(/#joining$/)
  // The bar stays on screen and the heading is not hidden under it.
  await expect(jump).toBeInViewport()
  const bar = (await jump.boundingBox())!
  const heading = (await page.locator('h2#joining').boundingBox())!
  expect(heading.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1)
})

test('/hi/tools/ is the Hindi list, linking to Hindi pages', async ({ page }) => {
  await open(page, '/hi/tools/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('a[data-entry="decoder"]')).toHaveAttribute('href', '/hi/decoder/')
  await expect(page.locator('a[data-entry="what-to-say"]').first()).toHaveAttribute('href', '/hi/what-to-say/#expected-ctc')
})

test('the home page links to the full list instead of keeping its own, and the list links back', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('a[data-all-tools]')).toHaveAttribute('href', '/tools/')
  await open(page, '/tools/')
  await expect(page.locator('a[data-pick-step]')).toHaveText('Not sure where to start? Pick your step')
  await expect(page.locator('a[data-pick-step]')).toHaveAttribute('href', '/')
})

test('search still finds a tool by its old name', async ({ page }) => {
  await open(page, '/')
  await page.getByRole('button', { name: 'Search tools' }).click()
  await page.getByRole('combobox', { name: 'Search tools' }).fill('decoder')
  await expect(page.getByRole('option').first()).toContainText('In-hand salary calculator')
  await page.getByRole('combobox', { name: 'Search tools' }).fill('scripts')
  await expect(page.getByRole('option').first()).toContainText('What to say')
})

test('What to say opens on the picker; picking swaps the situation in place and names it in the hash', async ({ page }) => {
  await open(page, '/what-to-say/')
  await expect(page.locator('h1')).toHaveText('What to say')
  await expect(page.locator('main h2')).toHaveCount(0)
  await expect(page.locator('a[data-next-step]')).toHaveCount(0)

  await page.getByRole('link', { name: /^Expected CTC reply/ }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/#expected-ctc$/)
  await expect(page.locator('main h2')).toHaveText('Expected CTC reply')
  await expect(page.getByRole('heading', { name: 'Expected CTC reply' })).toBeFocused()
  await expect(page).toHaveTitle('Expected CTC reply — Switch Karle')
  await expect(page.getByLabel('Role', { exact: true })).toBeVisible()
  await expect(page.locator('a[data-next-step="notice-period-reply"]')).toHaveAttribute('href', '/what-to-say/#notice-period-reply')

  // A Next link to another situation stays on this page and picks it.
  await page.locator('a[data-next-step="notice-period-reply"]').click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/#notice-period-reply$/)
  await expect(page.locator('main h2')).toHaveText('Notice period reply')
  await expect(page.getByRole('heading', { name: 'Notice period reply' })).toBeFocused()

  await page.getByRole('link', { name: 'Resignation talk script' }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/#manager-script$/)
  await expect(page.getByRole('link', { name: 'Resignation talk script' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('main h2')).toHaveText('Resignation talk script')
  await expect(page.locator('a[data-next-step="counter-offer"]')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/#notice-period-reply$/)
  await expect(page.locator('main h2')).toHaveText('Notice period reply')
  await page.goBack()
  await page.goBack()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/$/)
  await expect(page.locator('main h2')).toHaveCount(0)
})

test('a situation in the address opens What to say with it picked, and the language switch keeps it', async ({ page }) => {
  await open(page, '/what-to-say/#buyout-ask')
  await expect(page.locator('h1')).toHaveText('What to say')
  await expect(page.getByRole('link', { name: 'Notice buyout email' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('main h2')).toHaveText('Notice buyout email')
  await expect(page.getByRole('button', { name: /copy/i }).first()).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://switchkarle.fyi/what-to-say/')

  // The Hindi twin opens on the same situation.
  await open(page, '/hi/what-to-say/#buyout-ask')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('main h2')).toHaveText('Notice buyout का email')
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/what-to-say\/#buyout-ask$/)
  await expect(page.locator('main h2')).toHaveText('Notice buyout email')
})

test('in Hindi, क्या कहें opens on the situation the address names', async ({ page }) => {
  await open(page, '/hi/what-to-say/#decline-accepted')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('h1')).toHaveText('क्या कहें')
  await expect(page.getByRole('link', { name: 'मंज़ूर किया हुआ offer ठुकराने का email' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('main h2')).toHaveText('मंज़ूर किया हुआ offer ठुकराने का email')
  await expect(page).toHaveTitle('मंज़ूर किया हुआ offer ठुकराने का email — Switch Karle')
  // Backed out of an accepted offer: Next goes back to the plan.
  await expect(page.locator('a[data-next-step="plan"]')).toHaveAttribute('href', '/hi/resign-date/')
})

test('the situations have no pages of their own any more', async ({ page }) => {
  for (const path of ['/expected-ctc/', '/buyout-ask/', '/hi/manager-script/', '/hi/decline-accepted/']) {
    const res = await page.goto(path)
    expect(res?.status(), path).toBe(404)
  }
})

test('on a phone the answer is first in reading order and has a heading', async ({ page }) => {
  await open(page, '/gratuity/')
  await expect(page.getByRole('heading', { level: 2, name: 'Your result' })).toHaveCount(1)
  // The result heading comes before the form heading in the page, as it does on screen.
  const order = await page.locator('main h2').allTextContents()
  expect(order.indexOf('Your result')).toBeGreaterThanOrEqual(0)
  expect(order.indexOf('Your result')).toBeLessThan(order.indexOf('Your service and pay'))
  await open(page, '/hi/gratuity/')
  await expect(page.getByRole('heading', { level: 2, name: 'आपका नतीजा' })).toHaveCount(1)
})

// The step pages (rebuild, 2026-11-16): one tool to start with, as the only dark
// button, then at most four more, then the way to every tool for this step.
test('a step page leads with one tool and lists the rest', async ({ page }) => {
  await open(page, '/start/offer/')
  await expect(page.locator('h1')).toHaveText('I have an offer')
  await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('href', '/real-hike/')
  const rows = page.locator('main li a[data-entry]')
  await expect(rows).toHaveCount(4)
  await expect(rows.first()).toHaveAttribute('href', '/decoder/')
  await expect(rows.first()).toContainText('Only the offer, without your current pay:')
  await expect(page.getByRole('link', { name: 'All tools for this step' })).toHaveAttribute('href', '/tools/#offer')
  await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/')
})

// Applying rebuild (Kalpit, 2026-12-11): the profile fixer first, then
// referrals, interview prep, tracking and where openings are; no CTC tool up front.
for (const lang of ['en', 'hi'] as const) {
  test(`the applying step leads with the profile fixer (${lang})`, async ({ page }) => {
    const pre = lang === 'hi' ? '/hi' : ''
    await open(page, `${pre}/start/applying/`)
    await expect(page.locator('[data-door-lead]')).toHaveAttribute('href', `${pre}/fix-my-profile/`)
    await expect(page.locator('main li a[data-entry]')).toHaveCount(4)
    expect(await page.locator('main li a[data-entry]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-entry')))).toEqual([
      'referral-finder',
      'interview-prep',
      'tracker',
      'where-to-find-openings',
    ])
    for (const slug of ['real-hike', 'expected-ctc', 'decoder']) await expect(page.locator(`main a[href*="${slug}"]`)).toHaveCount(0)
  })

  // The weekly routine sits under the tools (2026-12-16); other steps do not show it.
  test(`the applying step links to This week under its tools (${lang})`, async ({ page }) => {
    const pre = lang === 'hi' ? '/hi' : ''
    await open(page, `${pre}/start/applying/`)
    const week = page.locator('[data-door-week]')
    await expect(week.getByRole('heading')).toHaveText(lang === 'hi' ? 'Apply करते हुए हर हफ़्ते' : 'Every week while you apply')
    await expect(week.locator('a[data-door-week-link]')).toHaveAttribute('href', `${pre}/this-week/`)
    await week.locator('a[data-door-week-link]').click()
    await expect(page).toHaveURL(new RegExp(`${pre}/this-week/$`))
    for (const other of ['leaving', 'offer', 'notice', 'joining', 'laid-off']) {
      await open(page, `${pre}/start/${other}/`)
      await expect(page.locator('[data-door-week]')).toHaveCount(0)
    }
  })
}

// PRODUCT rule 1 (2026-12-03): a tool that opens on its question puts the form
// above the answer on a phone, however the visitor arrived, and keeps it there
// once the answer appears. (Decision A, 2026-11-28, did this from step pages only.)
test('a tool opening on its question has the form above the answer, before and after typing', async ({ page }) => {
  const formAboveExample = () =>
    page.evaluate(() => {
      const form = document.querySelector('[data-tool] input')!.getBoundingClientRect().top
      const answer = document.querySelector('[data-result-hero]')!.getBoundingClientRect().top
      return form < answer
    })
  await open(page, '/real-hike/')
  expect(await formAboveExample()).toBe(true)
  await page.getByLabel('Current CTC').fill('780000')
  await page.getByLabel('New CTC').fill('960000')
  await page.getByLabel('New CTC').blur()
  await expect(page.locator('[data-result-hero]')).not.toHaveAttribute('data-waiting')
  expect(await formAboveExample()).toBe(true)
  await open(page, '/start/offer/')
  await page.getByRole('link', { name: 'Start' }).click()
  await expect(page).toHaveURL(/\/real-hike\/$/)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  expect(await formAboveExample()).toBe(true)
})

// Decision D, 2026-11-28: a page of its own for someone who did not choose to leave.
test('the laid-off page leads with the settlement check and has no all-tools link', async ({ page }) => {
  await open(page, '/start/laid-off/')
  await expect(page.locator('h1')).toHaveText('Laid off or asked to leave')
  await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('href', '/fnf-checker/')
  await expect(page.locator('main li a[data-entry]')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'All tools for this step' })).toHaveCount(0)
})

test('a step page links a What to say script straight to that script', async ({ page }) => {
  await open(page, '/start/notice/')
  await expect(page.locator('main a[data-entry="manager-script"]')).toHaveAttribute('href', '/what-to-say/#manager-script')
  await open(page, '/start/leaving/')
  await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('href', '/resign-date/')
  await open(page, '/start/notice/')
  // The notice checklist leads (2026-11-19 follow-ups); the letter is a row, for someone not resigned yet.
  await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('href', '/notice-tracker/')
  await expect(page.locator('main a[data-entry="resignation-letter"]')).toContainText('Not resigned yet:')
  await expect(page.locator('main a[data-entry="resignation-letter"]')).toHaveAttribute('href', '/resignation-letter/')
  await expect(page.getByText('Already resigned or on notice?')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Laid off or asked to leave? Check what you are owed' })).toHaveAttribute(
    'href',
    '/start/laid-off/',
  )
  // The way in for someone let go comes before the card.
  const detour = (await page.locator('[data-door-detour]').boundingBox())!
  const card = (await page.locator('[data-door-lead]').boundingBox())!
  expect(detour.y).toBeLessThan(card.y)
})

test('the plan has its own page', async ({ page }) => {
  await open(page, '/resign-date/')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('[data-tool="resign-date"] input').first()).toBeVisible()
})

// The frame around every tool (rebuild 4.7).
test('a tool names the step it belongs to, one tap from the rest', async ({ page }) => {
  await open(page, '/decoder/')
  const more = page.locator('[data-more-for]')
  await expect(more).toContainText('More for:')
  await expect(more.getByRole('link', { name: 'I have an offer' })).toHaveAttribute('href', '/start/offer/')
  // real-hike is on the offer step only since the applying rebuild (2026-12-11).
  await open(page, '/real-hike/')
  await expect(page.locator('[data-more-for] a')).toHaveText(['I have an offer'])
  await open(page, '/interview-prep/')
  await expect(page.locator('[data-more-for] a')).toHaveText(['Applying or interviewing'])
  await open(page, '/resign-date/')
  await expect(page.locator('[data-more-for] a')).toHaveText(['Thinking of leaving'])
  await open(page, '/tools/')
  await expect(page.locator('[data-more-for]')).toHaveCount(0)
})

test('the buyout calculator and the buyout email point at each other', async ({ page }) => {
  await open(page, '/notice-buyout/')
  await expect(page.locator('[data-see-also="buyout-ask"] a')).toHaveAttribute('href', '/what-to-say/#buyout-ask')
  await open(page, '/what-to-say/#buyout-ask')
  await expect(page.locator('[data-see-also="notice-buyout"] a')).toHaveAttribute('href', '/notice-buyout/')
})

test('Where to find openings says we list no jobs, links out plainly, and /tools/ says it too', async ({ page }) => {
  await open(page, '/where-to-find-openings/')
  await expect(page.locator('h1')).toContainText('Where to find job openings')
  await expect(page.locator('main')).toContainText('Switch Karle does not list jobs, by choice.')
  const boards = page.locator('[data-board] a')
  await expect(boards).toHaveCount(7)
  for (const link of await boards.all()) {
    const href = (await link.getAttribute('href'))!
    // Plain links: no query string, no hash, so no tracking or affiliate codes.
    expect(new URL(href).search, href).toBe('')
    expect(new URL(href).hash, href).toBe('')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  }
  await expect(page.locator('a[data-fixer-link]')).toHaveAttribute('href', '/fix-my-profile/')

  await open(page, '/tools/')
  const line = page.locator('[data-no-listings]')
  await expect(line).toContainText('Switch Karle does not list jobs, by choice.')
  await expect(line.getByRole('link')).toHaveAttribute('href', '/where-to-find-openings/')
  await expect(page.locator('section:has(h2#applying) a[data-entry="where-to-find-openings"]')).toHaveAttribute('href', '/where-to-find-openings/')

  await open(page, '/hi/where-to-find-openings/')
  await expect(page.locator('main')).toContainText('Switch Karle पर jobs की list नहीं है')
  await expect(page.locator('a[data-fixer-link]')).toHaveAttribute('href', '/hi/fix-my-profile/')
})

test('search finds Where to find openings by "naukri kahan" and "jobs"', async ({ page }) => {
  await open(page, '/')
  await page.getByRole('button', { name: 'Search tools' }).click()
  for (const q of ['naukri kahan', 'job openings']) {
    await page.getByRole('combobox', { name: 'Search tools' }).fill(q)
    await expect(page.getByRole('option').first(), q).toContainText('Where to find job openings')
  }
})

// From IT services to a product company (2026-12-16): a text page, a side path
// that rejoins at the referral finder, every link in the page's language.
for (const lang of ['en', 'hi'] as const) {
  test(`services to product: sections and links (${lang})`, async ({ page }) => {
    const pre = lang === 'hi' ? '/hi' : ''
    await open(page, `${pre}/services-to-product/`)
    const tool = page.locator('[data-tool="services-to-product"]')
    expect(await tool.locator('h2[data-section]').evaluateAll((hs) => hs.map((h) => h.getAttribute('data-section')))).toEqual([
      'different',
      'describe',
      'interviews',
      'wayin',
      'notice',
      'pay',
    ])
    for (const [slug, href] of [
      ['fix-my-profile', '/fix-my-profile/'],
      ['interview-prep', '/interview-prep/'],
      ['referral-finder', '/referral-finder/'],
      ['where-to-find-openings', '/where-to-find-openings/'],
      ['notice-period-reply', '/what-to-say/#notice-period-reply'],
      ['real-hike', '/real-hike/'],
      ['esop-reality', '/esop-reality/'],
    ]) {
      await expect(tool.locator(`a[data-link="${slug}"]`)).toHaveAttribute('href', `${pre}${href}`)
    }
    await expect(page.locator('a[data-next-step="referral-finder"]')).toHaveAttribute('href', `${pre}/referral-finder/`)
    if (lang === 'en') await expect(page.locator('h1')).toHaveText('From IT services to a product company')
  })
}

// Persona walk at 360px (2026-12-16): someone sent from the laid-off page to
// the F&F check has one tap back to it from "More for:", in both languages.
for (const lang of ['en', 'hi'] as const) {
  test(`a tool on the laid-off page links back to it from "More for:" (${lang})`, async ({ page }) => {
    const pre = lang === 'hi' ? '/hi' : ''
    await open(page, `${pre}/fnf-checker/`)
    const links = page.locator('[data-more-for] a')
    await expect(links).toHaveCount(2)
    await expect(links.nth(0)).toHaveAttribute('href', `${pre}/start/notice/`)
    await expect(links.nth(1)).toHaveAttribute('href', `${pre}/start/laid-off/`)
    await open(page, `${pre}/real-hike/`)
    await expect(page.locator('[data-more-for] a[href$="/start/laid-off/"]')).toHaveCount(0)
  })
}
