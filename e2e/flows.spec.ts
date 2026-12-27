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

test('plan in Hindi: the same door, headline first', async ({ page }) => {
  await answerAsRavi(page, '/hi/resign-date/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('h1')).toHaveCount(1)
  await page.locator('[data-tool="plan"] button.w-full').first().click()
  await expect(page.locator('[data-trade]').first()).toBeVisible()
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

// Someone who has applied nowhere has a company in mind and no job title yet.
test('tracker: a card saves with a company and no role', async ({ page }) => {
  await open(page, '/tracker/')
  await page.getByRole('button', { name: '+ Add application' }).click()
  await page.getByRole('textbox', { name: 'Company', exact: true }).fill('Zeta Labs')
  await page.getByRole('button', { name: 'Add application', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: /^Added Zeta Labs to / })).toHaveCount(1)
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

// Joining on or before the last working day read "Next-day join" above the PF overlap warning.
for (const [path, verdict] of [
  ['/insurance-gap/', 'No gap in cover: you join on or before your last working day. Read the PF note below.'],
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

// "24" in a rupee box read as ₹24, and "24 LPA" as nothing (2026-12-26).
for (const [path, hint] of [
  ['/counter-offer/', 'Read as ₹24. For 24 lakh, type 24L.'],
] as const) {
  test(`money box (${path}): a figure that looks like lakhs says how to type lakhs`, async ({ page }) => {
    await open(page, path)
    const box = page.locator('[data-tool] input[inputmode=decimal]').first()
    await box.click()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type('24')
    await expect(page.getByText(hint)).toBeVisible()
    await page.keyboard.type(' LPA')
    await expect(page.getByText(hint)).toHaveCount(0)
    await expect(page.getByText('₹24,00,000', { exact: true })).toBeVisible()
  })
}

// Variable 400000 on a 24 LPA CTC, or 30 on 24, read ₹0 a month with no word why (2026-12-26).
for (const [path, inLakhs, over] of [
  ['/decoder/', 'This box is in lakhs (LPA). For ₹18,00,000 a year, type 18.', 'More than the Total CTC. Variable pay is part of the CTC, so it cannot be bigger.'],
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


// With a rupee figure in the lakhs box, the warning showed beside a monthly figure in the crores
// (2026-12-26). The answer now waits, and so does the phone bar.
test('decoder: no answer beside the lakhs warning', async ({ page }) => {
  await open(page, '/decoder/')
  const ctc = page.getByLabel('Total CTC', { exact: true })
  await ctc.fill('1800000')
  await expect(page.getByText('This box is in lakhs (LPA). For ₹18,00,000 a year, type 18.')).toBeVisible()
  await expect(page.locator('[data-result-hero]')).not.toContainText('/month')
  await expect(page.locator('[data-sticky-inhand]')).toHaveCount(0)
  await ctc.fill('18')
  await expect(page.locator('[data-result-hero]')).toContainText('₹')
})

// On a first visit the form is at the top, and the in-hand bar was drawn under the site header,
// so typing a CTC changed nothing on screen (2026-12-26).
test('decoder on a phone: the in-hand bar is on top of the header on a first visit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/decoder/')
  await page.getByLabel('Total CTC', { exact: true }).fill('24')
  const bar = page.locator('[data-sticky-inhand]')
  await expect(bar).toHaveText(/^In your bank ₹[\d,]+\/month$/)
  await page.evaluate(() => window.scrollTo(0, 0))
  expect(
    await bar.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.left + 20, r.top + r.height / 2))
    }),
  ).toBe(true)
})

// Picking Delhi as the new state chose "Elsewhere in Delhi" (40% of basic, not 50%), unlike the
// in-hand calculator and the tax page (2026-12-26).
test('city move: a state with one of the eight cities picks that city', async ({ page }) => {
  await open(page, '/relocation/')
  await page.getByLabel('To state', { exact: true }).selectOption('DL')
  await expect(page.getByLabel('To city', { exact: true })).toHaveValue('delhi')
  await page.getByLabel('To state', { exact: true }).selectOption('MH')
  await expect(page.getByLabel('To city', { exact: true })).toHaveValue('other')
})

// With a personal floater the gap still has its days without group cover; it read 0 (2026-12-26).
test('insurance gap: a personal floater does not turn a 14-day gap into 0 days', async ({ page }) => {
  await open(page, '/insurance-gap/')
  const dates = page.locator('[data-tool] input[type=date]')
  await dates.nth(0).fill('2027-01-31')
  await dates.nth(1).fill('2027-02-15')
  const hero = page.locator('[data-result-hero]')
  await expect(hero).toContainText('14 days without cover after')
  await page.getByRole('switch', { name: /personal/ }).click()
  await expect(hero).toContainText('14 days between jobs, but you already have personal cover.')
  await expect(hero.getByText(/^0 days$/)).toHaveCount(0)
})
