import { describe, expect, it } from 'vitest'
import { addMonths, completedYearsWithDayCount, isIsoDate, lastWorkingDay, nthWorkingDayFrom } from './dates'

describe('addMonths — month-end clamping', () => {
  it('Jan 31 + 1 month in a leap year lands on Feb 29', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
  })
})

describe('addDays and lastWorkingDay', () => {
  it('LWD is resignation + notice calendar days (the resignation day is left out)', () => {
    expect(lastWorkingDay('2026-08-01', 30)).toBe('2026-08-31')
    expect(lastWorkingDay('2026-08-01', 1)).toBe('2026-08-02')
  })
})

describe('completedYearsWithDayCount — 4 years 240 days', () => {
  /**
   * Join 2020-01-01, last day 2024-08-28:
   * four anniversaries have passed, and 2024-01-01 → 2024-08-28 is 240 elapsed
   * days in a leap year (Jan 31 + Feb 29 + Mar 31 + Apr 30 + May 31 + Jun 30
   * + Jul 31 + 27 = 240). That is the 4y240d continuity threshold used by
   * later gratuity eligibility — not a statute we assert here, just the date math.
   */
  it('join 2020-01-01 / exit 2024-08-28 → 4 years + 240 days, qualifies', () => {
    const t = completedYearsWithDayCount('2020-01-01', '2024-08-28')
    expect(t.completedYears).toBe(4)
    expect(t.daysIntoCurrentYear).toBe(240)
    expect(t.qualifiesFourYear240Day).toBe(true)
  })

  it('one day short of 240 in the fifth year does not qualify', () => {
    const t = completedYearsWithDayCount('2020-01-01', '2024-08-27')
    expect(t.completedYears).toBe(4)
    expect(t.daysIntoCurrentYear).toBe(239)
    expect(t.qualifiesFourYear240Day).toBe(false)
  })

  it('a 190-day threshold (5-day week) qualifies at 4y + 190d but not a day before', () => {
    expect(completedYearsWithDayCount('2020-01-01', '2024-07-09', 190).qualifiesFourYear240Day).toBe(true)
    expect(completedYearsWithDayCount('2020-01-01', '2024-07-08', 190).qualifiesFourYear240Day).toBe(false)
    // Same tenure stays ineligible at the default 240-day threshold.
    expect(completedYearsWithDayCount('2020-01-01', '2024-07-09').qualifiesFourYear240Day).toBe(false)
  })
})

describe('nthWorkingDayFrom — the ISO date the count reaches n', () => {
  it('the 6th working day from Monday 5 Jan 2026 on a 5-day week is Monday 12 Jan', () => {
    expect(nthWorkingDayFrom('2026-01-05', 6, 5)).toBe('2026-01-12')
  })
})

describe('isIsoDate', () => {
  it('rejects a day the calendar does not have, however well formatted', () => {
    expect(isIsoDate('2022-02-30')).toBe(false)
    expect(isIsoDate('2023-02-29')).toBe(false)
    expect(isIsoDate('2022-13-01')).toBe(false)
  })
})
