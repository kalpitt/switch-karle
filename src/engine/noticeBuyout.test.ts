import { describe, expect, it } from 'vitest'
import { buyoutQuote, unservedFromDates } from './noticeBuyout'

describe('buyoutQuote', () => {
  it('basic ₹1L/mo, 30 unserved days → ₹1,00,000', () => {
    const r = buyoutQuote({
      basis: 'basic',
      unservedDays: 30,
      monthlyBasic: 100_000,
      monthlyGross: 150_000,
      mode: 'pay',
    })
    expect(r.dailyRate).toBeCloseTo(100_000 / 30)
    expect(r.amount).toBe(100_000)
    expect(r.basis).toBe('basic')
    expect(r.calendarDaysInMonth).toBe(30)
  })

  it('basic ₹1L/mo, 15 unserved days → ₹50,000', () => {
    const r = buyoutQuote({
      basis: 'basic',
      unservedDays: 15,
      monthlyBasic: 100_000,
      monthlyGross: 150_000,
      mode: 'recover',
    })
    expect(r.amount).toBe(50_000)
  })

  it('gross basis uses monthlyGross', () => {
    const r = buyoutQuote({
      basis: 'gross',
      unservedDays: 30,
      monthlyBasic: 100_000,
      monthlyGross: 120_000,
      mode: 'pay',
    })
    expect(r.amount).toBe(120_000)
    expect(r.basis).toBe('gross')
  })
})

describe('buyoutQuote — leave set against unserved notice', () => {
  const base = {
    basis: 'basic' as const,
    unservedDays: 30,
    monthlyBasic: 80_000,
    monthlyGross: 150_000,
    mode: 'pay' as const,
  }

  it('nets leave days off the bill and keeps the gross quote alongside', () => {
    const r = buyoutQuote({ ...base, leaveDaysApplied: 12 })
    expect(r.unservedDaysNet).toBe(18)
    expect(r.leaveDaysApplied).toBe(12)
    expect(r.amount).toBeCloseTo((80_000 / 30) * 18, 6)
    expect(r.amountBeforeLeave).toBeCloseTo((80_000 / 30) * 30, 6)
  })

  it('cannot apply more leave than there are unserved days', () => {
    const r = buyoutQuote({ ...base, leaveDaysApplied: 100 })
    expect(r.leaveDaysApplied).toBe(30)
    expect(r.unservedDaysNet).toBe(0)
    expect(r.amount).toBe(0)
  })

  it('is unchanged when no leave is applied', () => {
    const without = buyoutQuote(base)
    expect(without.leaveDaysApplied).toBe(0)
    expect(without.amount).toBe(without.amountBeforeLeave)
  })
})

// Hand-derived: LWD = resignation date + notice days (calendar). From 1 Dec 2026: 2–31 Dec is
// 30 days, January 31, February 28, so +89 is 28 Feb 2027 and +90 is 1 Mar 2027.
describe('unservedFromDates', () => {
  it('leaving on the resignation date leaves the whole notice unserved', () => {
    expect(unservedFromDates('2026-12-01', 90, '2026-12-01')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 90 })
  })
  it('leaving one day before the notice ends leaves one day', () => {
    expect(unservedFromDates('2026-12-01', 90, '2027-02-28')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 1 })
  })
  it('leaving on 1 Feb: 28 unserved days (2 Feb to 1 Mar); on 31 Jan: 29', () => {
    expect(unservedFromDates('2026-12-01', 90, '2027-01-31')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 29 })
    expect(unservedFromDates('2026-12-01', 90, '2027-02-01')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 28 })
  })
  it('a leap year: 1 Dec 2027 + 90 days is 29 Feb 2028', () => {
    expect(unservedFromDates('2027-12-01', 90, '2028-02-01')).toEqual({ status: 'ok', lastWorkingDay: '2028-02-29', unservedDays: 28 })
  })
  it('leaving on or after the last working day: nothing to buy out', () => {
    expect(unservedFromDates('2026-12-01', 30, '2026-12-31')).toEqual({ status: 'after-notice', lastWorkingDay: '2026-12-31' })
    expect(unservedFromDates('2026-12-01', 30, '2027-01-15')).toEqual({ status: 'after-notice', lastWorkingDay: '2026-12-31' })
  })
  it('a day before the resignation date is refused', () => {
    expect(unservedFromDates('2026-12-01', 30, '2026-11-30')).toEqual({ status: 'before-resignation' })
  })
  it('incomplete or impossible input gives no number', () => {
    expect(unservedFromDates('', 30, '2026-12-10').status).toBe('incomplete')
    expect(unservedFromDates('2026-12-01', NaN, '2026-12-10').status).toBe('incomplete')
    expect(unservedFromDates('2026-12-01', 0, '2026-12-10').status).toBe('incomplete')
    expect(unservedFromDates('2026-12-01', 30.5, '2026-12-10').status).toBe('incomplete')
    expect(unservedFromDates('2026-02-30', 30, '2026-03-10').status).toBe('incomplete')
  })
})
