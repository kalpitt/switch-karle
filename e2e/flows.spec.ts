/// <reference lib="dom" />
// The handful of journeys that matter most, run in a real browser against the
// built site. If one of these breaks, a visitor would notice.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// Dates on the home page are worked out from today. A fixed clock keeps the
// flow the same on every run.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-31T09:00:00+05:30') })
})

/** Opens a page and waits until its island is live, so a click is not lost on
 * the server-rendered HTML before React has attached its handlers. */
async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

/** Opens the plan and waits until it has read the clock and any saved answers
 * (its button stops saying "Loading…"), so typing is not overwritten by the
 * mount effect. Hydration can finish a moment after Astro marks the island live. */
async function openPlan(page: Page, path = '/resign-date/') {
  await open(page, path)
  await expect(page.locator('[data-tool="plan"] button[aria-busy="false"]').first()).toBeVisible()
}

const savedKeys = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('switchkarle.')))

async function answerThreeQuestions(page: Page) {
  await openPlan(page)
  await page.locator('main input[type="date"]').fill('2023-04-10')
  await page.locator('main input[type="number"]').fill('60')
  // The dates follow the answers live; the work week is asked because, for
  // this join date, it changes the gratuity date.
  await expect(page.getByRole('button', { name: /^I work five days a week/ })).toBeVisible()
  // With nothing else missing, the tap goes straight to the options: no
  // second press of "See my options" (round 3, 1.1).
  await page.getByRole('button', { name: /^I work five days a week/ }).click()
  await expect(page.getByRole('heading', { name: /^Earliest safe day to resign: / })).toBeFocused()
  await page.getByRole('button', { name: /^Choose / }).first().click()
  await expect(page.getByRole('heading', { name: 'Your plan' })).toBeVisible()
}

/** Ravi's answers (the example's own): joined 12 January 2022, 90 days' notice, hike in May.
 * The fields start empty since the rebuild (2026-11-16), so a test types them. */
async function answerAsRavi(page: Page, path = '/resign-date/') {
  await openPlan(page, path)
  await page.locator('main input[type="date"]').fill('2022-01-12')
  await page.locator('main input[type="number"]').fill('90')
  await page.locator('main select').first().selectOption('5')
}

test('plan: three questions lead to dated steps that are still there after a reload', async ({ page }) => {
  await answerThreeQuestions(page)
  await expect(page.getByText(/^Resign on /)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/^Resign on /)).toBeVisible()
  await expect(page.locator('main input[type="date"]')).toHaveCount(0)
})

test('plan: before anything is typed the only dates are one boxed example line; yours follow your answers', async ({ page }) => {
  await open(page, '/resign-date/')
  await expect(page.getByRole('heading', { level: 1, name: 'Find the safest day to resign.' })).toBeVisible()
  // The fields start empty, and the example is one line worked out from today, never worded as yours.
  await expect(page.locator('main input[type="date"]')).toHaveValue('')
  await expect(page.locator('main input[type="number"]')).toHaveValue('')
  await expect(page.locator('[data-example-line]')).toHaveText(
    'ExampleJoined 12 January 2022, 90 days’ notice, hike in May. Earliest safe day to resign: 1 June 2027.',
  )
  await expect(page.getByText(/^Your gratuity/)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Your dates' })).toHaveCount(0)
  // The privacy line sits above the first field (R7).
  await expect(page.locator('main [data-privacy-line]')).toBeVisible()

  await answerAsRavi(page)
  await expect(page.locator('[data-example-line]')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Your dates' })).toBeVisible()
  // Six-day reading: fourth anniversary Monday 12 January 2026, plus 240
  // Monday-to-Saturday working days = 40 weeks, ending Saturday 17 October.
  await expect(page.getByText(/^Your gratuity was already safe on 17 October 2026/)).toBeVisible()
  await expect(page.getByText(/^Your hike lands in May 2027\./)).toBeVisible()
  // The plain five-year date (join + 60 months) sits beside the earlier one (round 3, S1).
  await expect(page.getByText(/Your 5-year date, 12 January 2027, is the date no one can argue with\.$/)).toBeVisible()
  // Both readings behind Ravi: the week would change nothing, so it is not asked.
  await expect(page.getByRole('button', { name: /^I work five days a week/ })).toHaveCount(0)

  await page.getByLabel('Which month will your current job credit your hike?').selectOption({ label: 'No hike at current job, skip' })
  await expect(page.getByText(/^Your hike lands/)).toHaveCount(0)
})

test('plan: a press with something missing says what, and the week is asked only when it matters', async ({ page }) => {
  await openPlan(page)
  await page.locator('main input[type="date"]').fill('2022-01-12')
  await page.getByRole('button', { name: 'See my options' }).click()
  // Focus moves to the field, which reads its error once through its description (N12).
  await expect(page.getByText('Enter your notice in days, at least 1.')).toBeVisible()
  await expect(page.locator('main input[type="number"]')).toBeFocused()
  await expect(page.locator('main input[type="number"]')).toHaveAccessibleDescription(/Enter your notice in days, at least 1\./)
  await expect(page.getByRole('alert').filter({ hasText: 'Enter your notice in days, at least 1.' })).toHaveCount(0)

  await page.locator('main input[type="number"]').fill('60')
  await page.locator('main input[type="date"]').fill('2023-04-10')
  await page.getByRole('button', { name: 'See my options' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Tap your work week to see your safe resign date.' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^I work five days a week/ })).toBeFocused()

  // The tap alone goes on, as "See my options" would (round 3, 1.1).
  await page.getByRole('button', { name: /^I work six days a week/ }).click()
  // The answer is the heading: the earliest safe day, and what waiting for it keeps (R3).
  await expect(page.getByRole('heading', { name: /^Earliest safe day to resign: / })).toBeFocused()
  await expect(page.getByText('Resign on or after this day and you keep your gratuity.')).toBeVisible()
  // The week tapped is the one kept, not the state from before the tap.
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('button', { name: /^I work six days a week/ })).toHaveAttribute('aria-pressed', 'true')
})

test('plan: the dates screen states the answer, and only the option that loses nothing is dark', async ({ page }) => {
  await answerAsRavi(page)
  await page.getByRole('button', { name: 'See my options' }).click()
  await expect(page.getByRole('heading', { name: 'Earliest safe day to resign: 1 June 2027' })).toBeFocused()
  await expect(page.getByText('Resign on or after this day and you keep your hike.')).toBeVisible()
  await expect(page.locator('[data-trade="keep-what-is-earned"]')).toContainText(
    'Resign on 9 January 2027 and you lose your hike. From 1 June 2027 you lose nothing.',
  )
  // One dark button (R8): the option tagged "Loses nothing".
  const dark = page.locator('[data-trade] button.bg-ink')
  await expect(dark).toHaveCount(1)
  await expect(dark).toHaveText('Choose 1 June 2027')
})

test('plan: a skipped hike is never named in the answer', async ({ page }) => {
  await openPlan(page)
  await page.locator('main input[type="date"]').fill('2023-04-10')
  await page.locator('main input[type="number"]').fill('60')
  await page.getByRole('button', { name: /^I work five days a week/ }).click()
  await expect(page.getByText('Resign on or after this day and you keep your gratuity.')).toBeVisible()
  await expect(page.getByText(/your hike/)).toHaveCount(0)
})

test('plan: "what this is worth" answers in rupees inside the recap', async ({ page }) => {
  await answerAsRavi(page)
  await page.getByRole('button', { name: 'See my options' }).click()
  await expect(page.getByText('Loses nothing')).toBeVisible()
  await page.getByRole('button', { name: 'Choose 1 June 2027' }).click()
  await expect(page.getByRole('heading', { name: 'Your plan' })).toBeFocused()
  // No tool list under the recap (IA-17).
  await expect(page.getByText(/^All \d+ tools/)).toHaveCount(0)

  await page.getByRole('button', { name: 'See what your gratuity is worth' }).click()
  await page.getByLabel('Monthly basic + DA').fill('72000')
  // 15/26 × ₹72,000 × 6 payable years (5 years 7 months to 30 August 2027).
  const worth = page.locator('[data-worth] [role="status"]')
  await expect(worth).toContainText('Your gratuity with a last working day of 30 August 2027')
  await expect(worth).toContainText('₹2,49,231')
  await expect(worth).toContainText('At least this much.')
  await expect(page.getByRole('link', { name: 'Open the full gratuity calculator' })).toHaveAttribute('href', '/gratuity/')
})

test('plan: the recap shows the first actions, and a start-applying date already gone says so', async ({ page }) => {
  await answerAsRavi(page)
  await page.getByRole('button', { name: 'See my options' }).click()
  const own = page.locator('[data-trade="own-date"]')
  await own.locator('input[type="date"]').fill('2026-11-20')
  await own.getByRole('button', { name: 'Choose 20 November 2026' }).click()
  await expect(page.getByRole('heading', { name: 'Your plan' })).toBeFocused()
  // N5: the action list is on the first visit, not only after a reload.
  await expect(page.getByRole('heading', { name: 'Your first ten actions' })).toBeVisible()
  // UX-07: on 90 days' notice the start-applying date is long gone.
  await expect(page.getByText(/^Start applying now\. .* has already passed\.$/)).toBeVisible()
  await expect(page.getByText(/^Start applying by /)).toHaveCount(0)
})

test('plan: "I want to start looking now" hands focus to the line that replaces it, and announces it', async ({ page }) => {
  await answerAsRavi(page)
  await page.getByRole('button', { name: 'See my options' }).click()
  await page.getByRole('button', { name: 'Choose 1 June 2027' }).click()
  const looking = page.getByRole('button', { name: 'I want to start looking now' })
  await looking.focus()
  await page.keyboard.press('Enter')
  await expect(looking).toHaveCount(0)
  const since = page.getByRole('status').filter({ hasText: /^Looking since 31 October 2026\./ })
  await expect(since).toBeVisible()
  await expect(since).toBeFocused()
})

// Hindi pages, checked by structure so a reworded Hindi line does not break them.
test('plan in Hindi: the start-looking line is announced and focused too', async ({ page }) => {
  await answerAsRavi(page, '/hi/resign-date/')
  await page.locator('[data-tool="plan"] button.w-full').first().click()
  await page.locator('[data-trade]').getByRole('button').first().click()
  await page.getByRole('button', { name: 'मुझे अभी से देखना शुरू करना है' }).click()
  const since = page.getByRole('status').filter({ hasText: /से देख रहे हैं।/ })
  await expect(since).toBeFocused()
})

test('plan: each resign-date option is a named group, and its date field says which option it belongs to', async ({ page }) => {
  await answerAsRavi(page)
  await page.getByRole('button', { name: 'See my options' }).click()
  await expect(page.getByRole('group', { name: /^Leave sooner/ })).toBeVisible()
  await expect(page.getByRole('group', { name: 'I already have a date' })).toBeVisible()
  await expect(page.locator('[data-trade="keep-what-is-earned"] input[type="date"]')).toHaveAccessibleName(
    'Leave sooner Resignation date',
  )
  await expect(page.locator('[data-trade="own-date"] input[type="date"]')).toHaveAccessibleName(
    'I already have a date Resignation date',
  )
})

test('plan in Hindi: the same door, headline first', async ({ page }) => {
  await answerAsRavi(page, '/hi/resign-date/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('h1')).toHaveCount(1)
  await page.locator('[data-tool="plan"] button.w-full').first().click()
  await expect(page.locator('[data-trade]').first()).toBeVisible()
})

// The home page (rebuild, 2026-11-19): what the site is, then which step you are at.
test('home: says what the site is and offers five steps', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('h1')).toHaveText('Changing jobs? Free tools for every step.')
  await expect(page.locator('[data-privacy-line]')).toContainText('Nothing you type is sent anywhere.')
  await expect(page.getByRole('heading', { level: 2, name: 'Which step are you at?' })).toBeVisible()
  const cards = page.locator('a[data-door-card]')
  await expect(cards).toHaveCount(5)
  await expect(cards.first()).toHaveAttribute('href', '/start/leaving/')
  await expect(cards.first()).toContainText('Thinking of leaving')
  for (const card of await cards.all()) expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(64)
  await expect(page.getByRole('link', { name: 'Check what you are owed' })).toHaveAttribute('href', '/start/laid-off/')
  await expect(page.locator('a[data-all-tools]')).toHaveAttribute('href', '/tools/')
  await expect(page.locator('a[data-all-tools]')).toHaveText(/^See all \d+ tools$/)
  await expect(page.getByRole('link', { name: 'Why I built this' })).toHaveAttribute('href', '/about/')
  await cards.nth(2).click()
  await expect(page).toHaveURL(/\/start\/offer\/$/)
})

test('home in Hindi: the same five steps, linking to Hindi pages', async ({ page }) => {
  await open(page, '/hi/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('a[data-door-card]')).toHaveCount(5)
  await expect(page.locator('a[data-door-card]').first()).toHaveAttribute('href', '/hi/start/leaving/')
})

test('home: no form field on the page, and nothing is saved by opening it', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('main input, main select, main textarea')).toHaveCount(0)
  await expect(page.locator('[data-saved-plan]')).toHaveCount(0)
  expect(await savedKeys(page)).toEqual([])
})

test('home: a saved resign date shows the strip below the cards and links to the plan', async ({ page }) => {
  await answerThreeQuestions(page)
  await open(page, '/')
  const strip = page.locator('[data-saved-plan]')
  await expect(strip).toContainText(/^Your saved plan: resign on \d{1,2} \w+ \d{4}\./)
  await expect(strip.getByRole('link', { name: 'Open your plan' })).toHaveAttribute('href', '/resign-date/')
  const lastCard = (await page.locator('a[data-door-card]').last().boundingBox())!
  expect((await strip.boundingBox())!.y).toBeGreaterThan(lastCard.y)
})

test('decoder: changing the CTC changes the in-hand figure, and the bar matches its percent', async ({ page }) => {
  await open(page, '/decoder/')
  await page.getByLabel('Total CTC').fill('24')
  const figure = page.getByText(/actually pays$/).locator('xpath=following-sibling::p[1]')
  const before = await figure.innerText()
  expect(before).toMatch(/₹/)

  await page.getByLabel('Total CTC').fill('40')
  await expect(figure).not.toHaveText(before)

  const { barPct, textPct } = await page.evaluate(() => {
    const rect = document.querySelector('main svg rect[data-seg="in-hand"]')!
    const svg = rect.closest('svg')!
    const label = svg.nextElementSibling!.querySelector('span')!.textContent!
    return {
      barPct: (rect.getBoundingClientRect().width / svg.getBoundingClientRect().width) * 100,
      textPct: parseFloat(label),
    }
  })
  expect(Math.abs(barPct - textPct)).toBeLessThan(1.5)
})

// PRODUCT rule 1 (2026-12-03): the form comes first on a phone and the answer
// under it, so the bar shows the figure while the answer is out of view.
test('decoder on a phone: a thin bar keeps the in-hand figure while the result card is out of view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/decoder/')
  const bar = page.locator('[data-sticky-inhand]')
  // No CTC yet: no figure to keep on screen.
  await expect(bar).toHaveCount(0)
  await page.getByLabel('Total CTC').fill('24')
  await expect(bar).toBeVisible()
  await expect(bar).toHaveText(/^In your bank ₹[\d,]+\/month$/)
  await page.locator('[data-result-hero]').scrollIntoViewIfNeeded()
  await expect(bar).toHaveCount(0)

  // Desktop never shows it: the result column stays in view there.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.mouse.wheel(0, 3000)
  await expect(bar).toBeHidden()
})

test('decoder on a phone in Hindi: the bar speaks Hindi', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/hi/decoder/')
  await page.locator('[data-tool] input[type="number"]').first().fill('24')
  await expect(page.locator('[data-sticky-inhand]')).toHaveText(/^आपके bank में ₹[\d,]+\/month$/)
})

// PRODUCT rule 1 (2026-12-03): the five persona tools open on their question.
// No figure, no sample, no Example bar until the visitor types.
for (const [path, wait] of [
  ['/decoder/', 'Type the CTC on your offer.'],
  ['/real-hike/', 'Type your current CTC and the new one: from the offer, or the CTC you plan to ask for.'],
  ['/notice-tracker/', 'Enter the day you resigned'],
  ['/fnf-checker/', 'Fill in four boxes'],
  ['/epf-transfer/', 'Enter when you joined and when you left'],
] as const) {
  test(`${path} opens on its question, with no sample answer`, async ({ page }) => {
    await open(page, path)
    const hero = page.locator('[data-result-hero]')
    await expect(hero).toHaveAttribute('data-waiting')
    await expect(hero).toContainText(wait)
    await expect(hero).not.toContainText('₹')
    await expect(page.locator('[data-example-bar]')).toHaveCount(0)
  })
}

test('decoder: the CTC box starts empty with a faded hint, and the answer follows the first figure', async ({ page }) => {
  await open(page, '/decoder/')
  const ctc = page.getByLabel('Total CTC')
  await expect(ctc).toHaveValue('')
  await expect(ctc).toHaveAttribute('placeholder', 'e.g. 24')
  await ctc.fill('24')
  await expect(page.locator('[data-result-hero]')).not.toHaveAttribute('data-waiting')
  await expect(page.locator('[data-result-hero]')).toContainText('₹')
})

test('a missing Hindi page is in Hindi, and its other-language button goes to the English home', async ({ page }) => {
  await page.goto('/hi/no-such-page/')
  await expect(page.getByRole('heading', { level: 1, name: 'यह page मौजूद नहीं है।' })).toBeVisible()
  const english = page.getByRole('link', { name: 'English home' })
  await expect(english).toHaveAttribute('href', '/')
  await expect(page.getByRole('link', { name: 'होम page पर जाएं' })).toHaveAttribute('href', '/hi/')
})

test('language toggle keeps you on the same tool', async ({ page }) => {
  await open(page, '/gratuity/')
  await page.getByRole('link', { name: /Hindi/ }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/hi\/gratuity\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/gratuity\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('every English page offers the Hindi switch (Hindi pass, 2026-12-03)', async ({ page }) => {
  for (const path of ['/', '/tools/', '/gratuity/']) {
    await page.goto(path)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('link', { name: /Hindi/ }), path).toHaveCount(1)
  }
})

// 2026-12-03: when HR's sheet leaves gratuity off, one total says everything owed.
async function fillFnf(page: Page) {
  await page.getByLabel('Join date').fill('2021-08-01')
  await page.getByLabel('Last working day').fill('2026-08-31')
  await page.getByLabel('Monthly basic').fill('80000')
  await page.getByLabel(/^Monthly gross/).fill('150000')
  await page.getByLabel(/^Monthly gross/).blur()
}

test('F&F check: one total with the gratuity the sheet left off', async ({ page }) => {
  await open(page, '/fnf-checker/')
  await fillFnf(page)
  await expect(page.getByText(/^Add the gratuity missing from the sheet and you are owed ₹[\d,]+ in all\.$/)).toBeVisible()
})

// 2026-12-03: the checklist says when the money is due by law, what to do if it is late,
// and which papers to take on the last day, in both languages.
test('notice checklist: money due dates and last-day papers', async ({ page }) => {
  await open(page, '/notice-tracker/')
  await page.getByLabel('Resignation date').fill('2026-10-01')
  await page.getByLabel('Notice period').fill('90')
  await expect(page.getByRole('heading', { name: 'When your money is due' })).toBeVisible()
  await expect(page.getByText(/^Last salary: by /)).toBeVisible()
  await expect(page.getByText(/^Gratuity, if you have completed 5 years: by /)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'If it is late' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Papers to collect on your last day' })).toBeVisible()
  await expect(page.getByText('Experience letter')).toBeVisible()
  await open(page, '/hi/notice-tracker/')
  await page.locator('[data-tool] input[type="date"]').first().fill('2026-10-01')
  await page.locator('[data-tool] input[type="number"]').first().fill('90')
  await expect(page.getByRole('heading', { name: 'आपका पैसा कब तक आना चाहिए' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'आख़िरी दिन ये काग़ज़ ज़रूर लें' })).toBeVisible()
})

// 2026-12-03: the headline number says how it was worked out, in both languages.
test('headline numbers carry a how-it-was-worked-out line', async ({ page }) => {
  const fillGratuity = async () => {
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
    const tool = page.locator('[data-tool]')
    await tool.locator('input[inputmode="numeric"], input[type="text"]').first().fill('50000')
    await tool.locator('input[type="date"]').nth(0).fill('2019-04-01')
    await tool.locator('input[type="date"]').nth(1).fill('2026-03-31')
  }
  await open(page, '/gratuity/')
  await fillGratuity()
  await expect(page.getByText(/^How it is worked out: 15 days of your last basic \+ DA/)).toBeVisible()
  await open(page, '/leave-encashment/')
  await page.getByLabel('Leave days', { exact: true }).fill('20')
  await page.getByLabel('Monthly basic', { exact: true }).fill('50000')
  await expect(page.getByText(/^How it is worked out: \d+ days of leave × your basic/)).toBeVisible()
  await open(page, '/counter-offer/')
  await page.getByLabel('Counter they offered', { exact: true }).fill('3000000')
  await page.getByLabel('Outside offer', { exact: true }).fill('3600000')
  await expect(page.getByText(/^In-hand each month: ₹[\d,]+ from the outside offer/)).toBeVisible()
  // The figures typed on the English page are saved, so the Hindi page answers on them.
  await open(page, '/hi/gratuity/')
  await expect(page.getByText(/^हिसाब ऐसे बना:/)).toBeVisible()
})

// 2026-12-03: Karnataka means Bengaluru unless the person picks elsewhere.
test('offer check: picking Karnataka picks Bengaluru as the city', async ({ page }) => {
  await open(page, '/decoder/')
  await page.getByLabel('Work state').selectOption('TN')
  await page.getByLabel('Work state').selectOption('KA')
  await expect(page.getByLabel(/^Work city/)).toHaveValue('bengaluru')
  await expect(page.getByText(/^Old regime only\. Tax-free rent allowance/)).toBeVisible()
})

test('erase removes everything the site saved', async ({ page }) => {
  await answerThreeQuestions(page)
  expect((await savedKeys(page)).length).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Erase saved data' }).click()
  await page.getByRole('button', { name: 'Erase everything' }).click()
  await expect(page.getByText(/^Erased\./)).toBeVisible()
  expect(await savedKeys(page)).toEqual([])
})

test('backup file restores everything into an empty browser', async ({ page }) => {
  await answerThreeQuestions(page)
  const before = (await savedKeys(page)).sort()

  await page.getByRole('button', { name: 'Back up or restore' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup file' }).click(),
  ])
  const file = await download.path()
  expect(JSON.parse(readFileSync(file, 'utf8')).version).toBe(2)

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back up or restore' }).click()
  await page.locator('[role="dialog"] input[type="file"]').setInputFiles(file)
  await page.getByRole('button', { name: 'Restore', exact: true }).click()
  await expect(page.getByText(/^Restored \d+ saved items?\./)).toBeVisible()
  expect((await savedKeys(page)).sort()).toEqual(before)

  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText(/^Resign on /)).toBeVisible()
})

test('a browser that cannot save is told so once', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'QuotaExceededError')
    }
  })
  await openPlan(page)
  const notice = page.getByText(/isn’t keeping your answers/)
  await expect(notice).toBeHidden()
  await page.locator('main input[type="number"]').fill('45')
  await page.locator('main input[type="date"]').fill('2023-04-10')
  await page.getByRole('button', { name: /^I work five days a week/ }).click()
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: 'OK', exact: true }).click()
  await expect(notice).toBeHidden()
})

test('tracker: keyboard focus follows the form and the card, and each change is announced', async ({ page }) => {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await expect(page.getByRole('textbox', { name: 'Company', exact: true })).toBeFocused()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill('Acme')
  await page.getByRole('textbox', { name: 'Role (optional)', exact: true }).fill('Analyst')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
  await expect(page.getByRole('button', { name: '+ Add application' })).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: /^Added Acme to / })).toHaveCount(1)

  await page.getByRole('button', { name: 'Move to next stage' }).click()
  await expect(page.getByRole('button', { name: 'Move to next stage' })).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: /^Moved Acme to / })).toHaveCount(1)
})

// Someone who has applied nowhere has a company in mind and no job title yet.
test('tracker: a card saves with a company and no role', async ({ page }) => {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill('Zeta Labs')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: /^Added Zeta Labs to / })).toHaveCount(1)
})

// Applying rebuild (Kalpit, 2026-12-11): an Interviewing card opens interview
// prep filled with its company and role, read on this device. The link carries
// only the card's random id, never the company or role.
test('tracker: an Interviewing card opens interview prep with its company and role, and none of it in the URL', async ({ page }) => {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill('Acme Analytics')
  await page.getByRole('textbox', { name: 'Role (optional)', exact: true }).fill('Data Analyst')
  await page.getByLabel('Stage', { exact: true }).selectOption('interviewing')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: /^Added Acme Analytics to / })).toHaveCount(1)

  const prep = page.locator('a[data-doorway="interview-prep"]')
  await expect(prep).toHaveText('Prepare for an interview')
  await expect(page.locator('a[data-doorway="expected-ctc"]')).toHaveAttribute('href', '/what-to-say/#expected-ctc')
  await expect(page.locator('a[data-doorway="real-hike"]')).toHaveCount(0)
  await prep.click()
  await expect(page).toHaveURL(/\/interview-prep\/\?card=[A-Za-z0-9-]+$/)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByLabel('Company')).toHaveValue('Acme Analytics')
  await expect(page.getByLabel('Role')).toHaveValue('Data Analyst')
  const url = decodeURIComponent(page.url()).toLowerCase()
  for (const word of ['acme', 'analytics', 'data', 'analyst']) expect(url, word).not.toContain(word)
})

test('tracker: an Applied card offers the profile fixer and the follow-up', async ({ page }) => {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill('Zeta Labs')
  await page.getByLabel('Stage', { exact: true }).selectOption('applied')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
  await expect(page.locator('a[data-doorway="fix-my-profile"]')).toHaveText('No reply yet? Fix your profile')
  await expect(page.locator('a[data-doorway="fix-my-profile"]')).toHaveAttribute('href', '/fix-my-profile/')
  await expect(page.locator('a[data-doorway="recruiter-followup"]')).toHaveAttribute('href', '/what-to-say/#recruiter-followup')
})

test('backup dialog holds focus and gives it back on Escape', async ({ page }) => {
  await open(page, '/')
  const opener = page.getByRole('button', { name: 'Back up or restore' })
  await opener.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator(':focus')).toHaveCount(1)
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    await expect(dialog.locator(':focus')).toHaveCount(1)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('gratuity and F&F: five days a week until the person picks, and the screen says so', async ({ page }) => {
  await open(page, '/gratuity/')
  const week = page.getByRole('switch', { name: /^5-day work week/ })
  await expect(week).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('We assume a five-day week. Switch this if you work six days.')).toBeVisible()
  await week.click()
  await expect(week).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('We assume a five-day week.', { exact: false })).toHaveCount(0)

  // The pick is shared: the F&F checker now reads six days and stops assuming.
  await open(page, '/fnf-checker/')
  await expect(page.getByRole('switch', { name: /^5-day work week/ })).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('We assume a five-day week.', { exact: false })).toHaveCount(0)
})

test('F&F checker in Hindi says the five-day week is assumed', async ({ page }) => {
  await open(page, '/hi/fnf-checker/')
  await expect(page.getByRole('switch', { name: /^5-day work week/ })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('हम 5-day week मानकर चल रहे हैं।', { exact: false })).toBeVisible()
})

test('tool pages on a phone: Next comes after the form, on screen and in reading order (R-07)', async ({ page }) => {
  for (const path of ['/gratuity/', '/decoder/', '/offer-comparison/']) {
    await open(page, path)
    const order = await page.evaluate(() => {
      const next = document.querySelector('a[data-next-step]')!
      const field = document.querySelector('[data-tool] input:not([type="hidden"]), [data-tool] select')!
      return {
        domAfter: Boolean(field.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING),
        below: next.getBoundingClientRect().top > field.getBoundingClientRect().top,
      }
    })
    expect(order, path).toEqual({ domAfter: true, below: true })
  }
})

// 2026-11-28: someone laid off usually has no settlement sheet yet. Arriving
// from the laid-off page opens the estimate; Neha's own numbers give salary for
// 12 of 31 days plus 7 years' gratuity, both lines and the total on one screen.
test('F&F from the laid-off page: estimate mode, Neha’s total with salary, gratuity and layoff lines', async ({ page }) => {
  await open(page, '/start/laid-off/')
  await page.getByRole('link', { name: 'Start' }).click()
  await expect(page).toHaveURL(/\/fnf-checker\/$/)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'I don’t have it yet' })).toHaveAttribute('aria-pressed', 'true')
  // No sheet, so no mail and none of its fields, and no "(claimed)".
  await expect(page.getByLabel('Your name')).toHaveCount(0)
  await expect(page.getByLabel('Monthly gross (claimed)')).toHaveCount(0)

  await page.getByLabel('Join date', { exact: true }).fill('2020-03-02')
  await page.getByLabel('Last working day', { exact: true }).fill('2026-12-12')
  // A money field swaps its lakh commas for plain digits on focus; focus first so
  // fill() replaces the whole figure instead of landing after that re-render.
  for (const [name, value] of [['Monthly basic', '35000'], ['Monthly gross', '85000']]) {
    const field = page.getByLabel(name, { exact: true })
    await field.click()
    await field.fill(value)
  }

  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('HR should pay you about')
  // Arriving from the laid-off page, "laid off" starts answered: layoff pay and
  // notice pay join the lines (IR Code s.70, 2026-12-03).
  await expect(page.getByRole('switch', { name: /^My company ended my job \(layoff\)/ })).toBeChecked()
  await expect(hero.locator('[data-estimate-line="retrenchment"]')).toContainText('15 days of basic (₹35,000 ÷ 30 × 15) for each of 7 years')
  await expect(hero.locator('[data-estimate-line="notice-pay"]')).toContainText('One month of basic (₹35,000)')
  await expect(hero).toContainText('₹1,22,500')
  await expect(hero).toContainText('₹3,31,749')
  await expect(hero.locator('[data-layoff-note]')).toContainText('Industrial Relations Code, 2020 s.70')
  await expect(page.locator('[data-receipt]')).toContainText('Industrial Relations Code, 2020')
  // A month's written notice takes notice pay away.
  await page.getByRole('switch', { name: /^They gave me at least one month’s written notice/ }).click()
  await expect(hero.locator('[data-estimate-line="notice-pay"]')).toHaveCount(0)
  await expect(hero).toContainText('₹2,96,749')
  // A mainly managerial role is outside the Code's "worker": no layoff lines, and the note says so.
  await page.getByRole('switch', { name: /^I mainly manage people or do admin work/ }).click()
  await expect(hero.locator('[data-estimate-line="retrenchment"]')).toHaveCount(0)
  await expect(hero.locator('[data-layoff-note]')).toContainText('severance policy')
  // Not laid off at all: back to salary and gratuity.
  await page.getByRole('switch', { name: /^My company ended my job \(layoff\)/ }).click()
  await expect(hero.locator('[data-layoff-note]')).toHaveCount(0)
  await expect(hero).toContainText('₹1,74,249')
  await expect(hero).not.toContainText('claimed')
  await hero.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  const salary = hero.locator('[data-estimate-line="salary-final-month"]')
  const gratuity = hero.locator('[data-estimate-line="gratuity"]')
  await expect(salary).toContainText('Salary up to 12 December 2026')
  await expect(salary).toContainText('12 of 31 days × ₹85,000')
  await expect(gratuity).toContainText('15 days of basic (₹35,000 × 15/26) for each of 7 years')
  await expect(hero.getByText('₹32,903')).toBeInViewport()
  await expect(hero.getByText('₹1,41,346')).toBeInViewport()
  await expect(hero.getByText('Total, gratuity included')).toBeInViewport()
  await expect(page.getByRole('heading', { name: 'What to ask HR for in writing' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dispute mail draft' })).toHaveCount(0)
  // When the money is due by law, and a request mail she can copy (2026-12-03).
  await expect(page.locator('[data-money-due]')).toHaveText(
    'By law, unpaid salary is due by 15 December 2026 and gratuity by 11 January 2027.',
  )
  await expect(page.locator('[data-hr-mail]')).toContainText('My last working day is 12 December 2026.')
  await expect(page.locator('[data-hr-mail]')).toContainText('with gratuity as its own line')
  await expect(page.locator('[data-hr-mail]')).toContainText('about ₹1,74,249 is due before tax and PF')

  // Leave days add a line; the choice and the figures survive a reload.
  await page.getByLabel('Leave days left (optional)').fill('18')
  await expect(hero.locator('[data-estimate-line="leave-encashment"]')).toContainText('18 days × ₹35,000 ÷ 30')
  await expect(hero).toContainText('₹1,95,249')
  await page.reload()
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'I don’t have it yet' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-result-hero]')).toContainText('₹1,95,249')
  // A later visit that does not come from the laid-off page keeps the estimate she typed into.
  await open(page, '/fnf-checker/')
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'I don’t have it yet' })).toHaveAttribute('aria-pressed', 'true')
})

test('F&F opened directly stays the sheet checker, and a tapped choice is kept', async ({ page }) => {
  await open(page, '/fnf-checker/')
  await expect(page.getByRole('button', { name: 'I have HR’s settlement sheet' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Monthly gross (claimed)')).toBeVisible()
  await page.getByRole('button', { name: 'I don’t have it yet' }).click()
  await expect(page.getByLabel('Monthly gross', { exact: true })).toBeVisible()
  // Switching mode is not typing: nothing is filled in, so there is still no answer.
  await expect(page.locator('[data-result-hero][data-waiting]')).toBeVisible()
  await page.getByRole('button', { name: 'I have HR’s settlement sheet' }).click()
  await page.getByLabel('Unpaid leave days').fill('1')
  await page.getByRole('button', { name: 'I don’t have it yet' }).click()
  await page.reload()
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'I don’t have it yet' })).toHaveAttribute('aria-pressed', 'true')
})

// ---- Round 3 persona review (2026-11-28): tool pages say what to do and why ----

test('in-hand hike: says what the bonus does, and the floor if no bonus pays', async ({ page }) => {
  // Sunita: 7.8L with no bonus now; 9.6L with a 60,000 bonus offered; Maharashtra.
  await page.addInitScript(() => {
    localStorage.setItem(
      'switchkarle.hike.v1',
      JSON.stringify({
        currentCtc: 780000,
        currentVariable: 0,
        currentState: 'MH',
        nextCtc: 960000,
        nextVariable: 60000,
        nextState: 'MH',
        nextBasicPercent: 40,
        haircut: false,
      }),
    )
  })
  await open(page, '/real-hike/')
  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('+₹14,040')
  const lines = page.locator('[data-bonus-lines]')
  await expect(lines).toContainText("The new job's ₹60,000 bonus is counted in full, after tax, spread over 12 months. Your current job has none.")
  // realHike with payout 0: ₹67,592 − ₹58,552.
  await expect(lines).toContainText('If no bonus pays at all, you take home ₹9,040 more a month.')
  // The 70% toggle has its own note; the full-bonus sentence goes, the floor stays.
  await page.getByText('Count only 70% of my bonus').click()
  await expect(lines).not.toContainText('counted in full')
  await expect(lines).toContainText('₹9,040 more a month')
})

test('notice checklist: plain task names, a reason each, links that say what they do, no repeated count', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('switchkarle.notice.v1', JSON.stringify({ resignDate: '2026-10-01', noticePeriodDays: 90, done: [] }))
  })
  await open(page, '/notice-tracker/')
  const hero = page.locator('[data-result-hero]')
  // 1 October 2026 + 90 days, the resignation day left out.
  await expect(hero).toContainText('Last working day: 30 December 2026.')
  await expect(hero).not.toContainText('days to last working day')
  await expect(page.getByText('Your company health cover ends')).toBeVisible()
  await expect(page.getByText('Background checks can stall without this letter.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Count days without health cover' })).toHaveAttribute('href', '/insurance-gap/')
  await expect(page.getByRole('link', { name: 'Draft the reminder emails' })).toHaveAttribute('href', '/relieving-chaser/')
})

test('PF transfer guide: the hero says what to do first, and it is not repeated below', async ({ page }) => {
  await open(page, '/epf-transfer/')
  await page.getByLabel('Joined this employer').fill('2023-04-01')
  // A last day still to come, so the hero does not name it (the next test covers that).
  await page.getByLabel('Last working day / date of exit').fill('2027-08-31')
  // Date of exit not marked (the starting answer): that is the hero's answer.
  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('What to do first')
  await expect(hero).toContainText('Ask your old employer to mark your date of exit')
  await expect(page.locator('[data-do-first]')).toHaveCount(0)
  await expect(page.getByText(/^Ask your old employer to mark your date of exit/)).toHaveCount(1)
  // Marked: the claim itself is the first thing.
  await page.getByText('My old employer has marked my date of exit').click()
  await expect(hero).toContainText('Your date of exit is marked. File Form 13')
  // Taking the money out before 5 years: the bad news leads, with no transfer claim.
  await page.getByLabel('What you want to do').selectOption('withdraw')
  await expect(hero).not.toContainText('Form 13')
  await expect(hero).toContainText('Transfer instead')
})

test('PF transfer guide: a last day that has passed is named in the hero', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'switchkarle.epf.v1',
      JSON.stringify({
        intent: 'transfer',
        joinDate: '2022-01-10',
        exitDate: '2025-01-31',
        dateOfExitMarked: false,
        nameMatchesAadhaar: true,
        dobMatchesAadhaar: true,
      }),
    )
  })
  await open(page, '/epf-transfer/')
  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('Your last day was 31 January 2025. Ask your old employer to mark your date of exit')
  await expect(hero).toContainText('Full years with this employer: 3.')
})

test('BGV prep: the documents are a list', async ({ page }) => {
  await open(page, '/bgv-prep/')
  const docs = page.locator('[data-core-docs]')
  await expect(docs).toContainText('Keep these ready, as colour scans:')
  await expect(docs.locator('li')).toHaveCount(6)
  await expect(docs.locator('li').first()).toHaveText('PAN card')
})

test('BGV prep: what the check looks at, and a short numbered list before you join', async ({ page }) => {
  await open(page, '/bgv-prep/')
  await expect(page.locator('[data-bgv-looks]')).toContainText('What the check usually looks at')
  await expect(page.locator('[data-bgv-looks] li')).toHaveCount(4)
  const todo = page.locator('[data-bgv-todo] li')
  await expect(todo).toHaveCount(1)
  await expect(todo.first()).toContainText('Keep your papers ready as colour scans')
  // No verdict before any answer (2026-12-03), then the verdict says so plainly.
  await expect(page.locator('[data-bgv-unanswered]')).toContainText('Answer the questions below')
  await expect(page.getByText(/Nothing here will be flagged/)).toHaveCount(0)
  await page.getByLabel(/Gap between jobs/).fill('1')
  await expect(page.getByText(/^Nothing here will be flagged\./)).toBeVisible()
  await page.getByText('Previous relieving letter still pending').click()
  await expect(page.getByText(/^Nothing here will be flagged\./)).toHaveCount(0)
  await expect(page.getByText(/Nothing you entered is a hard stop/)).toBeVisible()
  await expect(todo).toHaveCount(2)
  await expect(todo.first()).toContainText('Send the first reminder email')
  // Shown in the list, so not repeated as a loose line.
  await expect(page.getByText(/Send the first reminder email/)).toHaveCount(1)
})

test('BGV prep: answers left at their defaults still get a verdict', async ({ page }) => {
  await open(page, '/bgv-prep/')
  // A 0 typed over the 0 already there counts as an answer.
  await page.getByLabel(/Gap between jobs/).fill('0')
  await expect(page.getByText(/^Nothing here will be flagged\./)).toBeVisible()
  await page.reload()
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'None of these apply to me' }).click()
  await expect(page.getByText(/^Nothing here will be flagged\./)).toBeVisible()
})

// Round 6 (2026-12-02): one joining page. The answer is a short numbered list;
// the email to old HR copies with its brackets in, and goes once both answers say
// nothing is pending.
test('joining checklist: five steps first, then the email, and both answers take the email away', async ({ page }) => {
  await open(page, '/joining-checklist/')
  const mail = page.locator('[data-joining-mail]')
  const steps = page.locator('[data-joining-steps] > li')
  await expect(mail).toBeVisible()
  await expect(steps).toHaveCount(5)
  // The whole plan comes before the email, and step 1 points down to it.
  const listTop = (await page.locator('[data-joining-steps]').boundingBox())!.y
  const mailTop = (await mail.boundingBox())!.y
  expect(listTop).toBeLessThan(mailTop)
  await expect(steps.first().getByRole('link', { name: 'Email your old HR. The email is ready below.' })).toHaveAttribute('href', '#joining-mail')
  await expect(page.locator('[data-result-hero]')).toContainText('Today')
  // The claim time limit carries its source (EPF Scheme para 72).
  await expect(page.locator('[data-joining-claim-time]')).toContainText('settled within 30 days')
  await expect(page.locator('[data-tool="joining-checklist"]')).toContainText('EPF Scheme, 1952')
  // Each term is explained the first time the answer uses it.
  await expect(page.locator('[data-result-hero]')).toContainText('date of exit (the leaving date your old employer tells EPFO)')
  await expect(page.locator('[data-result-hero]')).toContainText('Form 13 (the transfer claim)')
  await expect(steps.nth(1)).toContainText('UAN (your one PF number across jobs)')
  // Both asks: the reminder link and the portal line.
  const ifSlow = page.locator('[data-joining-if-slow]')
  await expect(ifSlow.getByRole('link', { name: 'Send a reminder email' })).toHaveAttribute('href', '/relieving-chaser/')
  await expect(ifSlow).toContainText('You can also raise the date of exit on the EPFO member portal.')

  await page.getByLabel('HR name').fill('Priya')
  await expect(mail).toContainText('Hi Priya,')
  await expect(mail).toContainText('[Your name]')
  await expect(page.getByRole('button', { name: 'Copy email' })).toBeEnabled()
  await expect(page.getByText('Anything in [brackets] is still blank. Fill it in after you copy.')).toBeVisible()

  // Relieving letter in hand, date of exit not sure: no reminder link, the portal line covers it.
  await page.getByText('I have my relieving letter').click()
  await expect(steps).toHaveCount(5)
  await expect(ifSlow.getByRole('link')).toHaveCount(0)
  await expect(ifSlow).toContainText('EPFO member portal')

  await page.getByLabel('Has your old employer marked your PF date of exit?').selectOption('yes')
  await expect(mail).toHaveCount(0)
  await expect(steps).toHaveCount(4)
  await expect(ifSlow).toHaveCount(0)
  // The hero now leads with KYC, so it explains UAN, and the Form 13 step explains date of exit.
  await expect(page.locator('[data-result-hero]')).toContainText('UAN (your one PF number across jobs)')
  await expect(steps.last()).toContainText('date of exit (the leaving date your old employer tells EPFO)')
})

test('joining checklist: the step page leads to it, and on a phone the answer stays above the form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/start/joining/')
  const lead = page.locator('a[data-door-lead="joining-checklist"]')
  await expect(lead).toHaveAttribute('href', '/joining-checklist/')
  await lead.click()
  await expect(page).toHaveURL(/\/joining-checklist\/$/)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-from-step', '')
  const heroTop = (await page.locator('[data-result-hero]').boundingBox())!.y
  const formTop = (await page.getByRole('heading', { name: 'Your situation' }).boundingBox())!.y
  expect(heroTop).toBeLessThan(formTop)
})

test('expected CTC reply: copies with the brackets still in, under a method and how to read the market', async ({ page }) => {
  await open(page, '/what-to-say/#expected-ctc')
  await expect(page.getByText('Not sure which number to give?')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open the in-hand hike calculator' })).toHaveAttribute('href', '/real-hike/')
  await expect(page.getByText('Check the market yourself')).toBeVisible()
  await expect(page.locator('main button').filter({ hasText: /^Copy/ })).toHaveCount(1)
  await expect(page.getByText('Anything in [brackets] is still blank. Fill it in after you copy.')).toBeVisible()
  await expect(page.getByText('If they insist on one number')).toBeVisible()
  await expect(page.getByText('If they say it is too high')).toBeVisible()
  // The page never suggests a percentage; it only says what the person's own ask is.
  await expect(page.locator('[data-ask-pct]')).toHaveCount(0)
  await page.getByLabel('Current CTC (per year)').fill('8')
  await page.getByLabel('Expected CTC (per year)').fill('10.5')
  await expect(page.locator('[data-ask-pct]')).toHaveText(
    'That is 31% more than your current CTC, on paper. What lands in your bank each month usually goes up by less, so check it in the calculator.',
  )
})

test('decoder: what a full variable adds, after tax, averaged over the year', async ({ page }) => {
  await open(page, '/decoder/')
  await page.getByLabel('Total CTC').fill('24')
  await page.getByLabel('Variable in CTC').fill('2.4')
  // 24L with 2.4L variable; monthlyWithVariable(offer, 1).
  await expect(page.locator('[data-with-variable]')).toHaveText(
    'If the ₹2,40,000 variable pays in full, you get about ₹1,60,383 a month after tax, averaged over the year.',
  )
  await expect(page.getByText('Used here only for the Offer check, which flags a notice period over 60 days.')).toBeVisible()
})

test('offer gone quiet: three things to do now and a ready email, not an AI prompt', async ({ page }) => {
  await open(page, '/offer-goes-cold/')
  await expect(page.locator('[data-do-now] li')).toHaveCount(3)
  await expect(page.getByText('Follow-up email prompt')).toHaveCount(0)
  const email = page.locator('[data-cold-email] pre')
  await expect(email).toContainText('Dear [Name],')
  await expect(page.getByText('Anything in [brackets] is still blank. Fill it in after you copy.').first()).toBeVisible()
  await page.getByLabel('Recruiter or HR name').fill('Asha')
  await page.getByLabel('New company').fill('Acme')
  await page.getByLabel('Role you were offered').fill('Data Analyst')
  await page.getByLabel('Your last working day').fill('2027-01-15')
  await expect(email).toContainText('Subject: Data Analyst offer: confirming my joining date')
  await expect(email).toContainText('Dear Asha,')
  await expect(email).toContainText('the Data Analyst role at Acme')
  await expect(page.locator('[data-cold-email]').getByText('Anything in [brackets]')).toHaveCount(0)
})

// 2026-12-11 (Kalpit: stay the guide, more on the laid-off page): how long
// savings last, opening empty (PRODUCT rule 1), the bad news first, nothing saved.
test('laid-off page: the runway check opens empty and answers in months and days, saving nothing', async ({ page }) => {
  await open(page, '/start/laid-off/')
  const runway = page.locator('[data-runway]')
  const hero = runway.locator('[data-result-hero]')
  await expect(hero).toHaveAttribute('data-waiting')
  await expect(hero).not.toContainText('days')
  for (const [name, value] of [['Savings you can use', '270000'], ['Fixed costs each month', '60000']]) {
    const field = page.getByLabel(name, { exact: true })
    await field.click()
    await field.fill(value)
  }
  // 2,70,000 ÷ 60,000 = 4 whole months; 30,000 left is 15 days of a 30-day month.
  await expect(hero).toContainText('With no pay coming in, your savings run out in')
  await expect(hero).toContainText('4 months 15 days')
  await expect(hero).toContainText('Your final settlement, notice pay or layoff pay adds to it')
  // Under a month is told as it is.
  const savings = page.getByLabel('Savings you can use', { exact: true })
  await savings.click()
  await savings.fill('50000')
  await expect(hero).toContainText('25 days')
  await expect(hero).toContainText('Less than a month.')
  // A typed zero is an answer: no runway at all.
  await savings.click()
  await savings.fill('0')
  await expect(hero).toContainText('No savings to draw on.')
  // Clearing the box is no answer: back to waiting, not the red result.
  await savings.click()
  await savings.fill('')
  await expect(hero).toHaveAttribute('data-waiting')
  await expect(hero).not.toContainText('No savings to draw on.')
  // A lone rupee sign is the first keystroke of an amount, not an answer.
  await savings.fill('₹')
  await expect(hero).toHaveAttribute('data-waiting')
  expect(await savedKeys(page)).toEqual([])
})

// 2026-12-17: the leaving step asks the same two numbers for someone thinking
// of resigning before an offer, in its own words: no layoff pay, notice is paid.
test('leaving step: the savings check for resigning before an offer, saving nothing', async ({ page }) => {
  await open(page, '/start/leaving/')
  const runway = page.locator('[data-runway="leaving"]')
  await expect(runway.getByRole('heading', { level: 2 })).toHaveText('Resigning before you have an offer?')
  const hero = runway.locator('[data-result-hero]')
  await expect(hero).toHaveAttribute('data-waiting')
  for (const [name, value] of [['Savings you can use', '270000'], ['Fixed costs each month', '60000']]) {
    const field = page.getByLabel(name, { exact: true })
    await field.click()
    await field.fill(value)
  }
  await expect(hero).toContainText('4 months 15 days')
  await expect(hero).toContainText('your notice period comes before it, with pay')
  await expect(hero).not.toContainText('layoff pay')
  const savings = page.getByLabel('Savings you can use', { exact: true })
  await savings.click()
  await savings.fill('50000')
  await expect(hero).toContainText('resign once an offer is in writing')
  expect(await savedKeys(page)).toEqual([])
})

// 2026-12-17: what you leave behind, added up into the joining bonus to ask
// for. Opens empty, answers on the first amount, writes the message, saves nothing.
test('leave behind: totals what you give up, rounds the ask up, writes the message, saves nothing', async ({ page }) => {
  await open(page, '/leave-behind/')
  const hero = page.locator('[data-tool="leave-behind"] [data-result-hero]')
  await expect(hero).toHaveAttribute('data-waiting')
  for (const [name, value] of [
    ['Shares or options you lose by leaving', '400000'],
    ['Bonus or variable pay you would miss', '180000'],
    ['Joining bonus you would repay', '150000'],
    ['Notice buyout you would pay', '69230'],
  ]) {
    const field = page.getByLabel(name, { exact: true })
    await field.click()
    await field.fill(value)
  }
  // 4,00,000 + 1,80,000 + 1,50,000 + 69,230 = 7,99,230; the ask rounds up to 8,00,000.
  await expect(hero).toContainText('₹7,99,230')
  await expect(hero).toContainText('A joining bonus of ₹8,00,000, before tax, would cover it.')
  const message = page.locator('[data-leave-behind-message]')
  await expect(message).toContainText('I leave behind about ₹7,99,230: ₹4,00,000 in shares that would have vested had I stayed, ₹1,80,000 in bonus I would no longer be paid, ₹1,50,000 of joining bonus I would have to repay and ₹69,230 to buy out my notice period.')
  await expect(message).toContainText('a joining bonus of ₹8,00,000 (gross)')
  await expect(page.locator('a[data-leave-behind-helper="bonus-clawback"]')).toHaveAttribute('href', '/bonus-clawback/')
  expect(await savedKeys(page)).toEqual([])
})

test('leave behind in Hindi: the message is in Hindi', async ({ page }) => {
  await open(page, '/hi/leave-behind/')
  await page.locator('[data-tool="leave-behind"] input').first().fill('250000')
  await page.locator('[data-tool="leave-behind"] input').first().blur()
  await expect(page.locator('[data-leave-behind-message]')).toContainText('₹2,50,000 के shares जो रुकने पर vest होते')
  await expect(page.locator('a[data-leave-behind-helper="esop-reality"]')).toHaveAttribute('href', '/hi/esop-reality/')
})

test('the referral finder and the job-site page show no tax-rules footer line', async ({ page }) => {
  for (const path of ['/referral-finder/', '/where-to-find-openings/']) {
    await open(page, path)
    await expect(page.locator('body')).not.toContainText('estimates, not tax or legal advice')
    await expect(page.locator('footer').last().getByRole('link', { name: /^About$/ })).toBeVisible()
  }
})

test('laid-off page: immediate joiner line with its dated source, the profile fixer and the layoff answer', async ({ page }) => {
  await open(page, '/start/laid-off/')
  const join = page.locator('[data-immediate-joiner]')
  await expect(join.getByRole('heading', { name: 'Available to join immediately' })).toBeVisible()
  await expect(join.locator('[data-join-line]')).toHaveText('Available to join immediately. [Your role], [X] years in [your field].')
  await expect(join.locator('[data-join-source]')).toContainText('27% of job ads in 2026 asked for an “Immediate Joiner”, up from 18% in 2024')
  await expect(join.getByRole('link', { name: /foundit Insights Tracker, Feb 2026 Hiring Trends/ })).toHaveAttribute(
    'href',
    'https://www.foundit.in/career-advice/wp-content/uploads/2026/03/foundit-Insights-Tracker-Feb26-Trends.pdf',
  )
  await expect(page.locator('a[data-laid-off-link="fix-my-profile"]')).toHaveAttribute('href', '/fix-my-profile/')
  await expect(page.locator('a[data-laid-off-link="this-week"]')).toHaveAttribute('href', '/this-week/')
  await expect(page.locator('a[data-laid-off-link="layoff-reason"]')).toHaveAttribute('href', '/what-to-say/#layoff-reason')

  await page.locator('a[data-laid-off-link="layoff-reason"]').click()
  await expect(page).toHaveURL(/\/what-to-say\/#layoff-reason$/)
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.locator('[data-tool="what-to-say"]')).toHaveAttribute('data-situation', 'layoff-reason')
  await expect(page.locator('[data-layoff-script="role"]')).toContainText('My role was eliminated in a restructuring')
  await page.getByLabel('What happened').selectOption('disagreed')
  await expect(page.locator('[data-layoff-script="disagreed"]')).toContainText('I did not agree with every decision in it')
  await page.getByLabel('What happened').selectOption('resigned')
  await expect(page.locator('[data-layoff-script="resigned"]')).toContainText('I was asked to resign rather than be let go')
  await expect(page.getByText('Say what your relieving letter says')).toBeVisible()
  await expect(page.getByText('never a resignation')).toHaveCount(0)
  await expect(page.locator('a[data-next-step="expected-ctc"]')).toHaveAttribute('href', '/what-to-say/#expected-ctc')
})

test('laid-off page in Hindi: the same sections, Hindi links', async ({ page }) => {
  await open(page, '/hi/start/laid-off/')
  await expect(page.getByRole('heading', { name: 'आपकी savings कितने दिन चलेंगी' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'तुरंत join करने के लिए available' })).toBeVisible()
  await expect(page.locator('a[data-laid-off-link="fix-my-profile"]')).toHaveAttribute('href', '/hi/fix-my-profile/')
  await expect(page.locator('a[data-laid-off-link="this-week"]')).toHaveAttribute('href', '/hi/this-week/')
  await expect(page.locator('a[data-laid-off-link="layoff-reason"]')).toHaveAttribute('href', '/hi/what-to-say/#layoff-reason')

  await page.locator('a[data-laid-off-link="layoff-reason"]').click()
  await expect(page).toHaveURL(/\/hi\/what-to-say\/#layoff-reason$/)
  await page.locator('select').first().selectOption('resigned')
  await expect(page.locator('[data-layoff-script="resigned"]')).toContainText('मुझसे निकाले जाने के बजाय resign करने को कहा गया')
  await expect(page.getByText('वही कहें जो आपके relieving letter में लिखा है')).toBeVisible()
})

test('referral finder: opens empty, then steps, a filled message and a list kept on this device', async ({ page }) => {
  // Rule 14: the page links out to LinkedIn and never calls it itself.
  const toLinkedIn: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).hostname.endsWith('linkedin.com')) toLinkedIn.push(r.url())
  })
  await open(page, '/referral-finder/')
  // PRODUCT rule 1: the first question, empty; no steps or message until a company is typed.
  await expect(page.getByLabel('Company you want to join')).toHaveValue('')
  await expect(page.locator('[data-result-hero][data-waiting]')).toContainText('Type the company you want to join.')
  await expect(page.locator('[data-steps]')).toHaveCount(0)
  await expect(page.getByText('No one yet. Add each person you find')).toBeVisible()
  expect(await savedKeys(page)).not.toContain('switchkarle.referral.v1')

  await page.getByLabel('Company you want to join').fill('Acme Analytics')
  await page.getByLabel('Role (optional)').fill('Data Analyst')
  await page.getByLabel('Your college').fill('NIT Example')
  await page.getByLabel('A company you worked at before').fill('Globex Services')
  await page.getByLabel('Job link or job ID (optional)').fill('JOB-4821')
  const steps = page.locator('[data-steps] li')
  await expect(steps.first()).toContainText('type Acme Analytics and press Enter')
  await expect(steps.filter({ hasText: 'Under Past company, pick Globex Services.' })).toHaveCount(1)
  await expect(steps.filter({ hasText: 'School set to NIT Example' })).toHaveCount(1)
  await expect(page.locator('a[data-open-linkedin]')).toHaveAttribute('href', 'https://www.linkedin.com/')

  await page.getByLabel('Name', { exact: true }).fill('Priya')
  await page.getByRole('button', { name: 'Add to list' }).click()
  await expect(page.locator('[data-person]')).toContainText('Priya')
  await page.getByRole('button', { name: 'Write message' }).click()
  const message = page.locator('[data-referral-message] pre')
  await expect(message).toContainText('Hi Priya,')
  await expect(message).toContainText('We worked together at Globex Services.')
  await expect(message).toContainText('I am applying for the Data Analyst role there.')
  await expect(message).toContainText('- Job: JOB-4821')
  await expect(page.locator('[data-attach] li')).toHaveCount(3)

  await page.getByLabel('How you know them').first().selectOption('stranger')
  await expect(message).toHaveText(
    'Hi Priya, I am applying for Data Analyst at Acme Analytics. We have not met. Could I send you a short message about a referral? No pressure. Thank you.',
  )
  await expect(page.locator('[data-note-count]')).toContainText('of 200 characters. It fits a LinkedIn connection note.')

  await page.getByLabel('Status for Priya').selectOption('asked')
  await page.reload()
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
  await expect(page.getByLabel('Company you want to join')).toHaveValue('Acme Analytics')
  await expect(page.getByLabel('Status for Priya')).toHaveValue('asked')
  expect(toLinkedIn).toEqual([])
})

test('referral finder in Hindi: the message is in Hindi, filled with what was typed', async ({ page }) => {
  await open(page, '/hi/referral-finder/')
  await page.getByLabel('जिस company में जाना चाहते हैं').fill('Acme')
  await page.getByLabel('पहले जिस company में काम किया').fill('Globex')
  const message = page.locator('[data-referral-message] pre')
  await expect(message).toContainText('नमस्ते [नाम],')
  await expect(message).toContainText('हमने Globex में साथ काम किया था।')
})

// Persona walk at 360px (2026-12-16): a fresher opening the bond check sees no
// "two citations above" before anything is pasted, and the caveat follows a
// flag that names a court case.
test('bond check: the case-law caveat does not point at citations that are not there', async ({ page }) => {
  await open(page, '/bond-scanner/')
  await expect(page.getByText('Nothing has been checked yet', { exact: false })).toBeVisible()
  await expect(page.getByText('two citations above')).toHaveCount(0)
  await expect(page.getByText('A court case named in a flag shows a principle courts have applied')).toBeVisible()
  await open(page, '/hi/bond-scanner/')
  await expect(page.getByText('दो citations')).toHaveCount(0)
})

// 2026-12-19: once a letter is checked, the fake-offer page says where to
// report a scam: 1930 (tap to call) and cybercrime.gov.in. Not before.
for (const [lang, path, title, call] of [
  ['en', '/fake-offer/', 'Already paid money or sent documents?', 'Call 1930'],
  ['hi', '/hi/fake-offer/', 'पैसे दे चुके हैं या documents भेज चुके हैं?', '1930 पर call करें'],
] as const) {
  test(`fake offer (${lang}): a checked letter shows where to report, with 1930 to tap`, async ({ page }) => {
    await open(page, path)
    await expect(page.locator('[data-if-paid]')).toHaveCount(0)
    await page.locator('[data-tool="fake-offer"] textarea').fill('Pay a refundable security deposit of Rs 5,000 to confirm your joining.')
    await expect(page.locator('[data-if-paid]')).toHaveText(title)
    await expect(page.getByRole('link', { name: call })).toHaveAttribute('href', 'tel:1930')
    await expect(page.getByRole('link', { name: 'https://cybercrime.gov.in/' })).toHaveAttribute('href', 'https://cybercrime.gov.in/')
    // A hard stop puts it straight under the verdict, above the flag cards.
    const above = await page.evaluate(() => {
      const card = document.querySelector('[data-if-paid]')!
      const flag = [...document.querySelectorAll('[data-tool="fake-offer"] p')].find((p) => /upfront|अग्रिम|पहले/i.test(p.textContent ?? ''))
      return !!flag && !!(card.compareDocumentPosition(flag) & Node.DOCUMENT_POSITION_FOLLOWING)
    })
    expect(above).toBe(true)
  })
}

test('fake offer: with no hard stop the report card stays below the checks', async ({ page }) => {
  await open(page, '/fake-offer/')
  await page.locator('[data-tool="fake-offer"] textarea').fill('We are pleased to offer you the role of analyst. Please reply to confirm.')
  await expect(page.locator('[data-if-paid]')).toBeVisible()
  const below = await page.evaluate(() => {
    const card = document.querySelector('[data-if-paid]')!
    const checks = [...document.querySelectorAll('[data-tool="fake-offer"] p')].filter((p) => /MCA/.test(p.textContent ?? ''))
    return checks.length > 0 && checks.every((p) => !!(card.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_PRECEDING))
  })
  expect(below).toBe(true)
})

// 2026-12-19: notice buyout works unserved days out from dates, seeded from the
// notice tracker. 1 Dec 2026 + 90 days ends on 1 Mar 2027; leaving on 1 Feb
// leaves 28 days. Nothing new is saved: only "Use" writes the unserved days.
for (const [lang, path, toggle, use, result] of [
  ['en', '/notice-buyout/', 'Work it out from dates', 'Use 28 days', /ends on 1 March 2027\. Leaving on 1 February 2027 leaves 28 days unserved/],
  ['hi', '/hi/notice-buyout/', 'Dates से निकालें', '28 दिन भरें', /28 दिन unserved रहेंगे/],
] as const) {
  test(`notice buyout (${lang}): dates from the notice tracker give the unserved days, and Use fills them`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('switchkarle.notice.v1', JSON.stringify({ resignDate: '2026-12-01', noticePeriodDays: 90, done: [] }))
      localStorage.setItem('switchkarle.current-job.v1', JSON.stringify({ monthlyBasic: 80_000, monthlyGross: 120_000 }))
    })
    await open(page, path)
    const before = await page.evaluate(() => Object.keys(localStorage).sort())
    await page.getByText(toggle, { exact: true }).click()
    const box = page.locator('[data-from-dates]')
    await expect(box.locator('input[type="date"]').first()).toHaveValue('2026-12-01')
    await expect(box.locator('input[type="number"]')).toHaveValue('90')
    await box.locator('input[type="date"]').nth(1).fill('2027-02-01')
    await expect(box).toContainText(result)
    await page.getByRole('button', { name: use }).click()
    await expect(page.locator('[data-tool="notice-buyout"] input[type="number"]').first()).toHaveValue('28')
    // 80,000 / 30 × 28 = 74,666.67 → ₹74,667
    await expect(page.locator('[data-tool="notice-buyout"]')).toContainText('₹74,667')
    // The count is a convention, so the receipt names it while a date is shown.
    await expect(page.locator('[data-receipt]')).toContainText(lang === 'en' ? 'Last working day' : 'last working day', { ignoreCase: true })
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('switchkarle.notice-buyout.v1') ?? '{}'))
    expect(saved.unservedDays).toBe(28)
    expect(Object.keys(saved).sort()).toEqual(['basis', 'leaveDaysApplied', 'mode', 'monthlyBasic', 'monthlyGross', 'unservedDays'])
    const after = await page.evaluate(() => Object.keys(localStorage).sort())
    expect(after.filter((k) => !before.includes(k))).toEqual(before.includes('switchkarle.notice-buyout.v1') ? [] : ['switchkarle.notice-buyout.v1'])
  })
}

test('notice buyout: leaving on or after the notice end says there is nothing to buy out', async ({ page }) => {
  await open(page, '/notice-buyout/')
  await page.getByText('Work it out from dates', { exact: true }).click()
  const box = page.locator('[data-from-dates]')
  await box.locator('input[type="date"]').first().fill('2026-12-01')
  await box.locator('input[type="number"]').fill('30')
  await box.locator('input[type="date"]').nth(1).fill('2027-01-05')
  await expect(box).toContainText('Your full notice ends on 31 December 2026, so leaving then or later leaves nothing to buy out.')
  await expect(box.getByRole('button')).toHaveCount(0)
})

test('bonus clawback: a day short of the window does not read as the full window', async ({ page }) => {
  await open(page, '/bonus-clawback/')
  await page.getByLabel('Joining bonus').fill('200000')
  await page.getByLabel('Must stay').fill('12')
  await page.getByLabel('Bonus credited on').fill('2026-01-31')
  await page.getByLabel('Planned last working day').fill('2027-01-30')
  await page.getByLabel('Notice period').fill('60')
  await page.getByLabel('Taxable income without the bonus').fill('1500000')
  // 11.97 months served: the full bonus is repaid, so the line must not say 12.0.
  await expect(page.getByText('11.9 months served against a 12-month window.')).toBeVisible()
})

test('offer comparison names no winner while an offer is still blank', async ({ page }) => {
  await open(page, '/offer-comparison/')
  const ctc = page.getByLabel('Total CTC')
  await ctc.nth(0).fill('18L')
  await ctc.nth(1).fill('17L')
  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('pays more each month')
  await page.getByRole('button', { name: 'Add a third offer' }).click()
  // Offer C has no CTC yet: no answer, so no winner either.
  await expect(hero).not.toContainText('pays more each month')
  await expect(hero).toContainText('Side by side')
})

test.describe('keyboard on a desktop', () => {
  // A desktop browser selects a field's whole value when Tab lands on it; a phone puts the caret at the end.
  test.use({ isMobile: false, hasTouch: false })

  test('a money box tabbed into replaces its figure, not appends to it', async ({ page }) => {
    await open(page, '/form16-shock/')
    const first = page.getByLabel(/^First employer: (taxable|gross) salary/)
    await first.click()
    await page.keyboard.type('1200000')
    await page.getByLabel('First employer: TDS').click()
    // Shift+Tab selects the whole figure; typing must replace it.
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.type('800000')
    await page.keyboard.press('Tab')
    await expect(first).toHaveValue('8,00,000')
  })
})

// Joining on or before the last working day read "Next-day join" above the PF overlap warning.
for (const [path, verdict] of [
  ['/insurance-gap/', 'No gap in cover: you join on or before your last working day. Read the PF note below.'],
  ['/hi/insurance-gap/', 'Cover में कोई gap नहीं: आप अपने last working day पर या उससे पहले join कर रहे हैं। नीचे PF वाली बात पढ़ें।'],
] as const) {
  test(`insurance gap (${path}): an early join is not called a next-day join`, async ({ page }) => {
    await open(page, path)
    const dates = page.locator('[data-tool] input[type=date]')
    await dates.nth(0).fill('2027-01-31')
    await dates.nth(1).fill('2027-01-15')
    await expect(page.getByText(verdict)).toBeVisible()
    await dates.nth(1).fill('2027-02-01')
    await expect(page.getByText(verdict)).toHaveCount(0)
  })
}

// Case names were wrapped in markdown asterisks that nothing renders: "(*Kailash Nath ... v. DDA*".
for (const path of ['/bond-scanner/', '/hi/bond-scanner/']) {
  test(`bond scanner (${path}): case names show without asterisks`, async ({ page }) => {
    await open(page, path)
    await page.locator('textarea').fill(
      'You must serve 24 months. A training bond of Rs. 2,00,000 applies if you leave earlier, payable as liquidated damages.',
    )
    const result = page.locator('[data-tool]')
    await expect(result).toContainText('Kailash Nath Associates v. DDA')
    await expect(result).toContainText('Sicpa India v. Manas Pratim Deb')
    await expect(result).not.toContainText('*')
  })
}

// A rupee CTC typed into the decoder's lakhs box read as "1800000 LPA": crores a month.
for (const [path, label, warning] of [
  ['/decoder/', 'Total CTC', 'This box is in lakhs (LPA). For ₹18,00,000 a year, type 18.'],
  ['/hi/decoder/', null, 'यह box lakh (LPA) में है। ₹18,00,000 सालाना के लिए 18 लिखें।'],
] as const) {
  test(`decoder (${path}): a rupee figure in the lakhs box is pointed out`, async ({ page }) => {
    await open(page, path)
    const ctc = label ? page.getByLabel(label, { exact: true }) : page.locator('[data-tool] input[type=number]').first()
    await ctc.fill('1800000')
    await expect(page.getByText(warning)).toBeVisible()
    await ctc.fill('18')
    await expect(page.getByText(warning)).toHaveCount(0)
  })
}

// Variable 400000 on a 24 LPA CTC, or 30 on 24, read ₹0 a month with no word why (2026-12-26).
for (const [path, inLakhs, over] of [
  ['/decoder/', 'This box is in lakhs (LPA). For ₹18,00,000 a year, type 18.', 'More than the Total CTC. Variable pay is part of the CTC, so it cannot be bigger.'],
  ['/hi/decoder/', 'यह box lakh (LPA) में है। ₹18,00,000 सालाना के लिए 18 लिखें।', 'यह Total CTC से ज़्यादा है। Variable pay CTC का ही हिस्सा है, इसलिए उससे बड़ी नहीं हो सकती।'],
] as const) {
  test(`decoder (${path}): a variable box figure that cannot be right is pointed out`, async ({ page }) => {
    await open(page, path)
    const [ctc, variable] = [0, 1].map((i) => page.locator('[data-tool] input[type=number]').nth(i))
    await ctc.fill('24')
    await variable.fill('400000')
    await expect(page.getByText(inLakhs)).toBeVisible()
    await variable.fill('30')
    await expect(page.getByText(over)).toBeVisible()
    await variable.fill('4')
    await expect(page.getByText(over)).toHaveCount(0)
    await expect(page.getByText(inLakhs)).toHaveCount(0)
  })
}
