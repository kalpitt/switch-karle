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
})

// Hand-derived: LWD = resignation date + notice days (calendar). From 1 Dec 2026: 2–31 Dec is
// 30 days, January 31, February 28, so +89 is 28 Feb 2027 and +90 is 1 Mar 2027.
describe('unservedFromDates', () => {
  it('leaving on 1 Feb: 28 unserved days (2 Feb to 1 Mar); on 31 Jan: 29', () => {
    expect(unservedFromDates('2026-12-01', 90, '2027-01-31')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 29 })
    expect(unservedFromDates('2026-12-01', 90, '2027-02-01')).toEqual({ status: 'ok', lastWorkingDay: '2027-03-01', unservedDays: 28 })
  })
})
