import { describe, expect, it } from 'vitest'
import { cliffs, earliestCleanDate, hikeCliffDate, markForfeited, timeline, trades } from './switchCalendar'
import type { Cliff } from './switchCalendar'
import { addDays, lastWorkingDay } from './dates'
import { gratuity } from './gratuity'

/**
 * Goldens hand-worked from docs/DIRECTION.md Part 3 and Part 13, updated for
 * the s.54(B)(a) working-day fast path (2026-09-27): the 190/240 count is
 * days actually worked, so it is counted Mon–Fri / Mon–Sat from the fourth
 * anniversary, not calendar days.
 *
 * Ravi: joined 12 January 2022, 90 days' notice, hike money reaches his account
 * in May. Today is 6 September 2026.
 *   4y anniversary                    12 Jan 2026 (a Monday)
 *   + 190 working days (5-day week)    2 Oct 2026  (still ahead of 6 Sep 2026)
 *   + 240 working days (6-day week)   17 Oct 2026  (still ahead of 6 Sep 2026)
 *   hike cliff                        31 May 2027   (last day of the next May)
 *   keep the hike                      1 Jun 2027   (the day after that cliff)
 *   offer in hand by                  18 May 2027   (14 days before)
 *   start applying by                 23 Mar 2027   (8 weeks = 56 days before that)
 */
const RAVI = {
  joinDate: '2022-01-12',
  noticePeriodDays: 90,
  hikeCreditMonth: 5,
  asOf: '2026-09-06',
} as const

function byId(list: readonly Cliff[]): Record<string, Cliff> {
  return Object.fromEntries(list.map((c) => [c.id, c]))
}

describe('cliffs — dated, both work weeks until the user says which is theirs', () => {
  it('Ravi has three, the past one is kept, and neither week is labelled his', () => {
    // RAVI.asOf (6 Sep 2026) is now before BOTH readings once the fast path
    // counts working days, so this test asks as of 10 Oct 2026 instead —
    // between the two — to keep the "one past, one still ahead" shape the
    // test is named for. gratuity-5-day: 2 Oct 2026, 8 days ago. gratuity-6-day:
    // 17 Oct 2026, 7 days away.
    const asOfBetweenTheTwo = { ...RAVI, asOf: '2026-10-10' }
    const found = byId(cliffs(asOfBetweenTheTwo))
    expect(Object.keys(found).sort()).toEqual(['gratuity-5-day', 'gratuity-6-day', 'hike'])
    expect(found['gratuity-5-day']).toMatchObject({
      date: '2026-10-02',
      kind: 'statutory',
      daysAway: -8,
      passed: true,
      forfeited: null,
    })
    expect(found['gratuity-6-day']).toMatchObject({
      date: '2026-10-17',
      kind: 'statutory',
      daysAway: 7,
      passed: false,
    })
    expect(found['hike']).toMatchObject({
      date: '2027-05-31',
      kind: 'contractual',
      daysAway: 233,
      passed: false,
    })
  })

  it('fewer than ten employees: the Act does not cover them, so no gratuity cliff', () => {
    // coveredByAct is asked, never assumed. A statutory cliff for an employer
    // the statute does not reach is exactly the invented number this product
    // exists to be better than.
    expect(cliffs({ ...RAVI, coveredByAct: false }).map((c) => c.id)).toEqual(['hike'])
  })
})

describe('the hike cliff prints a year, and it is always a month still to come', () => {
  it('February lands on the 29th in a leap year', () => {
    expect(hikeCliffDate(2, '2027-06-01')).toBe('2028-02-29')
    expect(hikeCliffDate(2, '2026-06-01')).toBe('2027-02-28')
  })
})

describe('trades — options that name what each date keeps', () => {
  it('Ravi gets three options and none of them is recommended', () => {
    const options = trades({ ...RAVI, workWeekDays: 5 })
    expect(options.map((o) => o.id)).toEqual(['keep-the-hike', 'keep-what-is-earned', 'own-date'])

    expect(options[0]).toMatchObject({
      resignDate: '2027-06-01',
      offerBy: '2027-05-18',
      startApplyingBy: '2027-03-23',
      startApplyingByPassed: false,
      earliestDate: null,
    })
    // "Keep only what is already earned" shows earliestCleanDate, but the date
    // it invites the user to pick starts at today — which is why the screen
    // says, in words, that they would already be late to start applying.
    expect(options[1]).toMatchObject({
      resignDate: '2027-06-01',
      earliestDate: '2026-09-06',
      startApplyingByPassed: true,
    })
    expect(options[2]).toMatchObject({
      resignDate: null,
      earliestDate: null,
      offerBy: null,
      startApplyingBy: null,
      startApplyingByPassed: false,
    })
  })
})

describe('timeline — the backward plan, and only once a date exists', () => {
  it("Ravi's dates from 1 June 2027 on 90 days' notice", () => {
    const plan = timeline('2027-06-01', 90, '2026-09-06')
    expect(plan.resignDate).toBe('2027-06-01')
    expect(plan.daysAway).toBe(268)
    expect(plan.needOfferBy).toMatchObject({ date: '2027-05-18', kind: 'convention' })
    expect(plan.startApplyingBy).toMatchObject({ date: '2027-03-23', kind: 'convention' })
    // lastWorkingDay() in dates.ts leaves the resignation day out (the courts'
    // default): 1 June + 90 = 30 August.
    expect(plan.lastWorkingDay).toMatchObject({ date: '2027-08-30', kind: 'contractual' })
  })
})

describe('forfeited — never silently dropped', () => {
  it('resigning on the last day of the hike month still gives the hike up; the next day keeps it', () => {
    // Hike cliff 31 May 2027. Resigning that day puts you on notice the day it
    // lands, and the plan's "Resign on 1 June 2027" card says the same.
    const onCliff = byId(markForfeited(cliffs({ ...RAVI, workWeekDays: 5 }), '2027-05-31'))
    const dayAfter = byId(markForfeited(cliffs({ ...RAVI, workWeekDays: 5 }), '2027-06-01'))
    expect(onCliff['hike']!.forfeited).toBe(true)
    expect(dayAfter['hike']!.forfeited).toBe(false)
  })

  it('the clean date the plan offers is never one that gives anything up', () => {
    const list = cliffs({ ...RAVI, workWeekDays: 5 })
    const clean = earliestCleanDate(list, RAVI.asOf, RAVI.noticePeriodDays)
    expect(clean).toBe('2027-06-01')
    const judged = markForfeited(list, clean, RAVI.noticePeriodDays)
    expect(judged.every((c) => c.forfeited === false)).toBe(true)
  })
})

/**
 * Gratuity is judged on the day employment ends, not the day the letter goes
 * in. `gratuity()` takes the last working day as its exit date, so the door
 * has to agree with it: notice is service.
 *
 * Ravi on a five-day week, gratuity 2 October 2026, 90 days' notice. Resign
 * 4 July 2026 and the last working day is 2 October 2026 (the resignation
 * day is left out of the notice), which reaches it. Resign a day earlier and it does not.
 */
describe('gratuity counts the notice period, because gratuity() does', () => {
  const EARLY = { ...RAVI, workWeekDays: 5 as const, asOf: '2026-03-01' }

  it('agrees with gratuity() on every resign date around the line', () => {
    for (let offset = -120; offset <= 10; offset++) {
      const resign = addDays('2026-10-02', offset)
      const door = byId(markForfeited(cliffs(EARLY), resign, RAVI.noticePeriodDays))['gratuity-5-day']!
      const tool = gratuity({
        joinDate: RAVI.joinDate,
        exitDate: lastWorkingDay(resign, RAVI.noticePeriodDays),
        workWeekDays: 5,
        coveredByAct: true,
        lastDrawnBasicDA: 50_000,
      })
      expect({ resign, forfeited: door.forfeited }).toEqual({ resign, forfeited: !tool.eligible })
    }
  })
})
