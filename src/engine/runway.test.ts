import { describe, expect, it } from 'vitest'
import { RUNWAY_MAX_RUPEES, runway } from './runway'

// Hand-derived. Runway = savings ÷ monthly fixed costs, in whole rupees
// (savings rounded down, costs rounded up). Whole months are rounded down;
// what is left over is shown as days, a month counted as 30 days, also
// rounded down. Every rounding goes the way that never overstates the runway.
describe('runway (savings ÷ monthly fixed costs)', () => {
  it('3,00,000 on 60,000 a month: exactly 5 months', () => {
    expect(runway(300_000, 60_000)).toEqual({ status: 'ok', months: 5, days: 0 })
  })

  it('2,70,000 on 60,000: 4 months, and 30,000 left is half a month, 15 days', () => {
    expect(runway(270_000, 60_000)).toEqual({ status: 'ok', months: 4, days: 15 })
  })

  it('1,00,000 on 30,000: 3 months, 10,000 left × 30 ÷ 30,000 = 10 days', () => {
    expect(runway(100_000, 30_000)).toEqual({ status: 'ok', months: 3, days: 10 })
  })

  it('1,00,000 on 35,000: 2 months, 30,000 × 30 ÷ 35,000 = 25.7, rounded down to 25 days', () => {
    expect(runway(100_000, 35_000)).toEqual({ status: 'ok', months: 2, days: 25 })
  })

  it('less than a month: 50,000 on 60,000 is 0 months and 25 days', () => {
    expect(runway(50_000, 60_000)).toEqual({ status: 'ok', months: 0, days: 25 })
  })

  it('less than a day: ₹1 on 60,000 is 0 months and 0 days, still a result', () => {
    expect(runway(1, 60_000)).toEqual({ status: 'ok', months: 0, days: 0 })
  })

  it('one rupee short of 120 months: 71,99,999 on 60,000 is 119 months and 29 days', () => {
    // 119 × 60,000 = 71,40,000; 59,999 left × 30 ÷ 60,000 = 29.9995 → 29.
    expect(runway(7_199_999, 60_000)).toEqual({ status: 'ok', months: 119, days: 29 })
  })

  it('120 months or more is "long": 72,00,000 on 60,000', () => {
    expect(runway(7_200_000, 60_000)).toEqual({ status: 'long', months: 120, days: 0 })
  })

  it('rounds to whole rupees the cautious way: savings down, costs up', () => {
    // 1,00,000.90 → 1,00,000; 29,999.20 → 30,000; then 3 months 10 days.
    expect(runway(100_000.9, 29_999.2)).toEqual({ status: 'ok', months: 3, days: 10 })
    // A cost under a rupee is still a cost: 0.4 → ₹1, so ₹10 lasts 10 months.
    expect(runway(10, 0.4)).toEqual({ status: 'ok', months: 10, days: 0 })
  })

  it('no savings: no runway at all', () => {
    expect(runway(0, 60_000)).toEqual({ status: 'no-savings', months: 0, days: 0 })
    // Under a rupee rounds down to nothing.
    expect(runway(0.5, 60_000)).toEqual({ status: 'no-savings', months: 0, days: 0 })
  })

  it('zero or blank costs: nothing to divide by', () => {
    expect(runway(300_000, 0)).toEqual({ status: 'no-costs', months: 0, days: 0 })
    expect(runway(0, 0)).toEqual({ status: 'no-costs', months: 0, days: 0 })
  })

  it('negative, blank (NaN) or infinite figures are invalid', () => {
    const invalid = { status: 'invalid', months: 0, days: 0 }
    expect(runway(-1, 60_000)).toEqual(invalid)
    expect(runway(300_000, -60_000)).toEqual(invalid)
    expect(runway(Number.NaN, 60_000)).toEqual(invalid)
    expect(runway(300_000, Number.NaN)).toEqual(invalid)
    expect(runway(Number.POSITIVE_INFINITY, 60_000)).toEqual(invalid)
    expect(runway(300_000, Number.POSITIVE_INFINITY)).toEqual(invalid)
  })

  it('huge figures: up to ₹1 lakh crore is worked out exactly, above it is refused', () => {
    expect(RUNWAY_MAX_RUPEES).toBe(1_00_000_00_00_000)
    // 10^12 on ₹7 a month: 142,857,142,857 months (× 7 = 999,999,999,999), ₹1 left → 1 × 30 ÷ 7 = 4.3 → 4 days.
    expect(runway(RUNWAY_MAX_RUPEES, 7)).toEqual({ status: 'long', months: 142_857_142_857, days: 4 })
    // Costs at the cap leave the arithmetic exact too: remainder × 30 stays a safe integer.
    expect(runway(RUNWAY_MAX_RUPEES - 1, RUNWAY_MAX_RUPEES)).toEqual({ status: 'ok', months: 0, days: 29 })
    expect(runway(RUNWAY_MAX_RUPEES + 1, 60_000)).toEqual({ status: 'too-large', months: 0, days: 0 })
    expect(runway(300_000, RUNWAY_MAX_RUPEES + 1)).toEqual({ status: 'too-large', months: 0, days: 0 })
  })
})
