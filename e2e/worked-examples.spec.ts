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

// A saved 24L offer with a 4L bonus: its own CTC keeps the bonus (fixed 20L, so the same 1,36,089
// as 20L above); a 20L counter typed beside it has no bonus anyone typed, so also 1,36,089. The
// saved bonus once came off the counter too: 1,11,898, and a 24,191 gap that is not there.
const SAVED_24L = JSON.stringify({ ctcAnnual: 2_400_000, variableAnnual: 400_000 })
/** Types over a prefilled box the way a person does: select it all, then type. */
async function retype(page: Page, label: string, value: string) {
  await page.getByLabel(label, { exact: true }).click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(value)
  await page.keyboard.press('Tab')
}
test('counter-offer: the bonus of a saved offer stays with that offer', async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem('switchkarle.decoder.v1', v), SAVED_24L)
  await open(page, '/counter-offer/')
  for (const [label, v] of [['Current CTC', '1600000'], ['Counter they offered', '2000000'], ['Outside offer', '2400000']]) await retype(page, label!, v!)
  await expect(hero(page)).toContainText('In-hand each month: ₹1,36,089 from the outside offer, ₹1,36,089 from the counter.')
})

// The same saved offer moved city at another CTC: 18L with no bonus, Delhi, as in the test above.
test('city move: a CTC other than the saved one keeps no bonus', async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem('switchkarle.decoder.v1', v), SAVED_24L)
  await open(page, '/relocation/')
  await retype(page, 'Total CTC', '1800000')
  await page.getByLabel('To state', { exact: true }).selectOption('DL')
  await expect(page.locator('main')).toContainText('₹1,24,323 → ₹1,24,531/month')
})

// 12L + 12L gross. One standard deduction: 23,25,000 taxable. Tax 2,81,250 (20,000 + 40,000 +
// 60,000 + 80,000 + 25% of 3,25,000) + 4% = 2,92,500. Less 1,20,000 TDS = 1,72,500.
// The label once said "taxable salary": 11,25,000 typed in each box gave 1,33,500, 39,000 too low.
const TWO_JOBS = [
  { path: '/form16-shock/', gross: ['First employer: gross salary', 'Second employer: gross salary'], tds: ['First employer: TDS', 'Second employer: TDS'], hint: 'Before the standard deduction.' },
  { path: '/hi/form16-shock/', gross: ['पहला employer: gross salary', 'दूसरा employer: gross salary'], tds: ['पहला employer: TDS', 'दूसरा employer: TDS'], hint: 'Standard deduction से पहले की salary।' },
]
for (const { path, gross, tds, hint } of TWO_JOBS) {
  test(`two-job tax check (${path}): asks for gross salary, and the tax due matches`, async ({ page }) => {
    await open(page, path)
    await expect(page.getByText(hint).first()).toBeVisible()
    await type(page, { [gross[0]!]: '1200000', [gross[1]!]: '1200000', [tds[0]!]: '60000', [tds[1]!]: '60000' })
    await expect(hero(page)).toContainText('₹1,72,500')
    await expect(hero(page)).toContainText('₹2,92,500')
  })
}

test('in-hand salary: 18L CTC in Karnataka', async ({ page }) => {
  await open(page, '/decoder/')
  await type(page, { 'Total CTC': '18' })
  await expect(hero(page)).toContainText('₹1,24,323/month')
  await expect(page.locator('main')).toContainText('₹1,32,829')
})

// A: 18L with 2L bonus: fixed 16L, gross 15,23,200, taxable 14,48,200, tax 1,01,119, in hand
// 1,11,898. B: 20L with 2L bonus: fixed 18L, in hand 1,24,323.
test('offer comparison: the bonus is left out of what reaches the bank', async ({ page }) => {
  await open(page, '/offer-comparison/')
  const ctc = page.getByLabel('Total CTC', { exact: true })
  const bonus = page.getByLabel('Variable in CTC', { exact: true })
  await ctc.nth(0).fill('1800000')
  await bonus.nth(0).fill('200000')
  await ctc.nth(1).fill('2000000')
  await bonus.nth(1).fill('200000')
  await expect(hero(page)).toContainText(/Offer A\s*₹1,11,898\/month/)
  await expect(hero(page)).toContainText(/Offer B\s*₹1,24,323\/month/)
})

// 15L: gross 14,28,000, taxable 13,53,000, tax 86,268, in hand 1,05,603. 20L: 1,36,089.
test('in-hand hike: 15L to 20L', async ({ page }) => {
  await open(page, '/real-hike/')
  await type(page, { 'Current CTC': '1500000', 'Current variable': '0', 'New CTC': '2000000', 'New variable': '0' })
  await expect(hero(page)).toContainText('+₹30,486')
})

// Fixed 18L is sure. The 2L bonus is taxed at 20% + 4% cess = 41,600, so 1,58,400 is kept:
// 13,200 a month in full, 6,600 at half.
test('variable pay: sure, half and full', async ({ page }) => {
  await open(page, '/variable-reality/')
  await type(page, { 'Total CTC': '2000000', 'Variable in CTC': '200000' })
  await expect(hero(page)).toContainText('₹1,24,323/month')
  await expect(hero(page)).toContainText('₹1,37,523/month')
  await expect(page.locator('main')).toContainText('₹1,30,923/month')
  await expect(page.locator('main')).toContainText('₹1,58,400')
})

// 1 May 2019 to 15 December 2026 is 7 years 7 months, so 8 years are paid:
// 15/26 x 78,000 x 8 = 3,60,000.
test('gratuity: a part year over six months counts as a year', async ({ page }) => {
  await open(page, '/gratuity/')
  await type(page, { 'Monthly basic + DA': '78000', 'Join date': '2019-05-01', 'Last working day': '2026-12-15' })
  await expect(hero(page)).toContainText('₹3,60,000')
})

// 20 days x 78,000 / 26 = 60,000. On a 30-day month, 52,000. (Not 30 days: that pays the monthly
// basic itself, which the page prints anyway.)
test('leave encashment: both ways of counting a month', async ({ page }) => {
  await open(page, '/leave-encashment/')
  await type(page, { 'Leave days': '20', 'Monthly basic': '78000' })
  await expect(hero(page)).toContainText('₹60,000')
  await page.getByLabel('Daily rate', { exact: true }).selectOption('30')
  await expect(hero(page)).toContainText('₹52,000')
})

// 30 days short, 10 set against leave: 20 x 60,000 / 30 = 40,000 on basic.
// On gross, 20 x 1,20,000 / 30 = 80,000.
test('notice buyout: basic or gross, less leave', async ({ page }) => {
  await open(page, '/notice-buyout/')
  await type(page, { 'Unserved days': '30', 'Leave days set against notice': '10', 'Monthly basic': '60000', 'Monthly gross': '120000' })
  await expect(hero(page)).toContainText('₹40,000')
  await page.getByLabel('Letter uses', { exact: true }).selectOption('gross')
  await expect(hero(page)).toContainText('₹80,000')
})

// Tax on 18L taxable is 1,66,400 and on 15L is 1,09,200, so the bonus costs 57,200 in tax and
// 2,42,800 is kept. Leaving inside the 12 months returns the full 3,00,000.
test('joining bonus payback: the gross goes back, the tax does not', async ({ page }) => {
  await open(page, '/bonus-clawback/')
  await type(page, {
    'Joining bonus (gross)': '300000',
    'Must stay': '12',
    'Bonus credited on': '2026-04-01',
    'Planned last working day': '2026-12-31',
    'Notice period': '60',
    'Taxable income without the bonus': '1500000',
  })
  await expect(hero(page)).toContainText('₹3,00,000')
  await expect(hero(page)).toContainText('You kept ₹2,42,800 after tax.')
  await expect(hero(page)).toContainText('₹57,200')
})

// 1,000 shares at a 100 strike cost 1,00,000. Gain at a 500 value: 4,00,000, taxed as salary on
// top of a 24L offer (taxable 22,09,800): tax goes from 2,62,548 to 3,77,458, so 1,14,910 more.
// Cash needed 2,14,910.
test('ESOP: strike price plus tax on the gain', async ({ page }) => {
  await open(page, '/decoder/')
  await type(page, { 'Total CTC': '24' })
  await expect(hero(page)).toContainText('₹1,58,713/month')
  await open(page, '/esop-reality/')
  await type(page, { Shares: '1000', 'Strike price': '100', 'FMV at exercise': '500', Cliff: '12', 'Fully vests by': '48' })
  await expect(hero(page)).toContainText('₹2,14,910')
})

// 18L, 60,000 rent, Uttar Pradesh (no metro city). HRA exemption is the least of HRA received
// 3,60,000, rent less 10% of basic 6,48,000, and 40% of basic 2,88,000.
test('tax declaration: HRA exemption outside the metros, and the cheaper regime', async ({ page }) => {
  await open(page, '/tax-declaration/')
  await type(page, { 'CTC driving these numbers': '1800000', 'Monthly rent (old-regime HRA)': '60000' })
  await page.getByLabel('Work state', { exact: true }).selectOption('UP')
  await expect(hero(page)).toContainText('New regime')
  await expect(page.locator('main')).toContainText('₹2,88,000/year')
})

// Old-regime rent exemption, Rule 279(1)(c): least of HRA received, rent less 10% of basic, and
// 50% of basic in the eight cities (40% elsewhere). 18L CTC, no bonus: basic 40% = 7,20,000; HRA
// 50% of basic = 3,60,000. Rent 40,000 a month = 4,80,000, less 72,000 = 4,08,000. Bengaluru:
// least is 3,60,000. Elsewhere in Karnataka: 40% of basic, 2,88,000. With no city box the tool
// always used the 40% figure.
test('tax declaration: a Bengaluru rent gets the 50% limb', async ({ page }) => {
  await open(page, '/tax-declaration/')
  await type(page, { 'CTC driving these numbers': '1800000', 'Monthly rent (old-regime HRA)': '40000' })
  const city = page.getByLabel('Work city', { exact: true })
  await city.selectOption('other')
  await expect(page.getByText('HRA exemption in the old-regime math: ₹2,88,000/year.')).toBeVisible()
  await city.selectOption('bengaluru')
  await expect(page.getByText('HRA exemption in the old-regime math: ₹3,60,000/year.')).toBeVisible()
})

// Same rent sum as above, with an offer saved in the Decoder at 24L with a 4L bonus. A different
// CTC typed here keeps none of that bonus, so 18L still gives basic 7,20,000 and the same figures.
// Before, the 4L came off the 18L: ₹2,24,000 and ₹2,80,000 (2026-12-26 hand check).
test('tax declaration: a saved bonus is not taken off a different CTC', async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem('switchkarle.decoder.v1', v), SAVED_24L)
  await open(page, '/tax-declaration/')
  await retype(page, 'CTC driving these numbers', '1800000')
  await retype(page, 'Monthly rent (old-regime HRA)', '40000')
  const city = page.getByLabel('Work city', { exact: true })
  await city.selectOption('other')
  await expect(page.getByText('HRA exemption in the old-regime math: ₹2,88,000/year.')).toBeVisible()
  await city.selectOption('bengaluru')
  await expect(page.getByText('HRA exemption in the old-regime math: ₹3,60,000/year.')).toBeVisible()
})

// The page said "saved in this browser", but only its two switches came back after a reload
// (2026-12-26). What is typed here now stays; a visit that changes nothing saves no copy of the
// Decoder's offer.
test('tax declaration: what is typed here is still there after a reload', async ({ page }) => {
  await page.addInitScript((v) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('switchkarle.decoder.v1', v)
      sessionStorage.setItem('seeded', '1')
    }
  }, SAVED_24L)
  await open(page, '/tax-declaration/')
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('switchkarle.tax-declaration.v1') ?? '{}'))
  expect((await stored()).entries).toBeUndefined()
  await retype(page, 'CTC driving these numbers', '1800000')
  await retype(page, 'Monthly rent (old-regime HRA)', '40000')
  await page.getByLabel('Work state', { exact: true }).selectOption('DL')
  await page.reload()
  await expect(page.getByLabel('CTC driving these numbers')).toHaveValue('18,00,000')
  await expect(page.getByLabel('Monthly rent (old-regime HRA)')).toHaveValue('40,000')
  await expect(page.getByLabel('Work state', { exact: true })).toHaveValue('DL')
  await expect(page.getByLabel('Work city', { exact: true })).toHaveValue('delhi')
})


// Saved 24L with a 4L bonus, counter 20L: both read ₹1,36,089 a month, so the page says "₹0/month
// more" for the bigger offer. It now says why: the saved offer's bonus is yearly (2026-12-26).
for (const [path, note] of [
  ['/counter-offer/', /Your saved 24 LPA offer includes a ₹4,00,000 yearly bonus\./],
] as const) {
  test(`counter-offer (${path}): a saved bonus left out of the monthly figure is named`, async ({ page }) => {
    await page.addInitScript((v) => localStorage.setItem('switchkarle.decoder.v1', v), SAVED_24L)
    await open(page, path)
    const boxes = page.locator('[data-tool] input[inputmode=decimal]')
    for (const [i, v] of [[0, '1600000'], [1, '2000000'], [2, '2400000']] as const) {
      await boxes.nth(i).click()
      await page.keyboard.press('ControlOrMeta+A')
      await page.keyboard.type(v)
      await page.keyboard.press('Tab')
    }
    await expect(page.getByText(note)).toBeVisible()
  })
}
