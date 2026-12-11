import { describe, expect, it } from 'vitest'
import { mondayOnOrAfter, nextWeekStart, sameWeek, weekNumber, weekStart, weekdayOf } from './week'

// Every expected day below was read off a printed calendar, not computed.

describe('weekdayOf', () => {
  it('counts Monday as 0 and Sunday as 6', () => {
    expect(weekdayOf('2026-12-07')).toBe(0) // Monday
    expect(weekdayOf('2026-12-11')).toBe(4) // Friday
    expect(weekdayOf('2026-12-13')).toBe(6) // Sunday
  })

  it('refuses a string that is not a real day', () => {
    expect(() => weekdayOf('2026-02-30')).toThrow(/YYYY-MM-DD/)
    expect(() => weekdayOf('11/12/2026')).toThrow(/YYYY-MM-DD/)
  })
})

describe('weekStart: Monday, local calendar day', () => {
  it('a Monday is its own week start', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
  })

  it('Sunday belongs to the week that began the Monday before', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
  })

  it('crosses the year end: 31 Dec 2026 (Thursday) and 3 Jan 2027 (Sunday) are in the week of 28 Dec', () => {
    expect(weekStart('2026-12-31')).toBe('2026-12-28')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })

  it('crosses a leap day: 1 Mar 2028 (Wednesday) starts on 28 Feb', () => {
    expect(weekStart('2028-03-01')).toBe('2028-02-28')
    expect(weekStart('2028-02-29')).toBe('2028-02-28')
  })

  it('crosses the dates other countries change their clocks, with no drift', () => {
    // India has no daylight saving; the dates are calendar days either way.
    // 29 Mar 2026 (Europe springs forward) and 1 Nov 2026 (US falls back) are Sundays.
    expect(weekStart('2026-03-29')).toBe('2026-03-23')
    expect(weekStart('2026-03-30')).toBe('2026-03-30')
    expect(weekStart('2026-11-01')).toBe('2026-10-26')
    expect(weekStart('2026-11-02')).toBe('2026-11-02')
  })
})

describe('sameWeek', () => {
  it('Monday to Sunday is one week; the next Monday is not', () => {
    expect(sameWeek('2026-12-07', '2026-12-13')).toBe(true)
    expect(sameWeek('2026-12-13', '2026-12-14')).toBe(false)
    expect(sameWeek('2026-12-31', '2027-01-03')).toBe(true)
  })
})

describe('weekNumber', () => {
  it('the week you start is week 1, whatever day you start on', () => {
    expect(weekNumber('2026-12-11', '2026-12-11')).toBe(1)
    expect(weekNumber('2026-12-11', '2026-12-13')).toBe(1)
  })

  it('the next Monday is week 2, even one day after starting on a Sunday', () => {
    expect(weekNumber('2026-12-13', '2026-12-14')).toBe(2)
    expect(weekNumber('2026-12-11', '2026-12-14')).toBe(2)
  })

  it('counts across the year end', () => {
    // Started Friday 11 Dec 2026 (week of 7 Dec). 4 Jan 2027 is the fifth Monday on.
    expect(weekNumber('2026-12-11', '2026-12-28')).toBe(4)
    expect(weekNumber('2026-12-11', '2027-01-03')).toBe(4)
    expect(weekNumber('2026-12-11', '2027-01-04')).toBe(5)
  })

  it('a year on is week 53 (52 Mondays later)', () => {
    expect(weekNumber('2026-12-07', '2027-12-06')).toBe(53)
  })

  it('a clock set back before the first week still reads week 1', () => {
    expect(weekNumber('2026-12-11', '2026-11-30')).toBe(1)
  })
})

describe('nextWeekStart: the day ticks clear', () => {
  it('is the Monday after this week, crossing the year end', () => {
    expect(nextWeekStart('2026-12-11')).toBe('2026-12-14')
    expect(nextWeekStart('2026-12-14')).toBe('2026-12-21')
    expect(nextWeekStart('2026-12-31')).toBe('2027-01-04')
  })
})

describe('mondayOnOrAfter: where a weekly reminder starts', () => {
  it('a Monday is itself; any other day is the coming Monday', () => {
    expect(mondayOnOrAfter('2026-12-14')).toBe('2026-12-14')
    expect(mondayOnOrAfter('2026-12-11')).toBe('2026-12-14')
    expect(mondayOnOrAfter('2026-12-13')).toBe('2026-12-14')
    expect(mondayOnOrAfter('2026-12-29')).toBe('2027-01-04')
  })
})
